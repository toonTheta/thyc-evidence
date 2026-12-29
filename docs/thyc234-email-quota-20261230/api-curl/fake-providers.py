import json, socket, ssl, threading, sys
from http.server import BaseHTTPRequestHandler, HTTPServer

RESEND_PORT = 29191
PROXY_PORT = 29192
requests = []

class ResendHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        try:
            body = json.loads(raw or b"{}")
        except Exception:
            body = {}
        entry = {
            "idempotency_key": self.headers.get("Idempotency-Key"),
            "to": body.get("to"),
            "subject": body.get("subject"),
            "auth_present": bool(self.headers.get("Authorization")),
        }
        requests.append(entry)
        payload = json.dumps({"statusCode": 429, "name": "daily_quota_exceeded", "message": "You have reached your daily email quota"}).encode()
        self.send_response(429)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
        with open(sys.argv[1], "a") as f:
            f.write(json.dumps(entry) + "\n")

class TurnstileProxy:
    def __init__(self, cert, key):
        self.ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        self.ctx.load_cert_chain(certfile=cert, keyfile=key)
    def handle(self, conn):
        try:
            data = b""
            while b"\r\n\r\n" not in data:
                chunk = conn.recv(4096)
                if not chunk:
                    return
                data += chunk
            line = data.split(b"\r\n", 1)[0].decode()
            if not line.startswith("CONNECT "):
                conn.close()
                return
            conn.sendall(b"HTTP/1.1 200 Connection Established\r\n\r\n")
            tls = self.ctx.wrap_socket(conn, server_side=True)
            request = b""
            while b"\r\n\r\n" not in request:
                chunk = tls.recv(4096)
                if not chunk:
                    break
                request += chunk
            body = json.dumps({"success": True, "hostname": "example.com", "action": "request_otp"}).encode()
            response = b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: " + str(len(body)).encode() + b"\r\nConnection: close\r\n\r\n" + body
            tls.sendall(response)
            tls.close()
        except Exception as exc:
            print("proxy error", exc, flush=True)
            try: conn.close()
            except Exception: pass
    def serve(self):
        s = socket.socket()
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(("0.0.0.0", PROXY_PORT))
        s.listen(20)
        print("turnstile proxy ready", flush=True)
        while True:
            conn, _ = s.accept()
            threading.Thread(target=self.handle, args=(conn,), daemon=True).start()

log_path = sys.argv[1]
httpd = HTTPServer(("0.0.0.0", RESEND_PORT), ResendHandler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
print("fake resend ready", flush=True)
TurnstileProxy(sys.argv[2], sys.argv[3]).serve()
