import http from "node:http";

const PORT = Number(process.env.SYNTHETIC_API_PORT || 18780);
let requests = [];
let mode = { status: 429, body: { code: "email_quota_exhausted", message: "เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้", retryAt: "2026-12-31T00:05:00Z" } };

const readBody = req => new Promise(resolve => { let raw = ""; req.on("data", c => { raw += c; }); req.on("end", () => resolve(raw)); });
const send = (res, code, body, headers = {}) => {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...res.cors, ...headers });
  res.end(body === undefined ? "" : JSON.stringify(body));
};

http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  res.cors = {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,Idempotency-Key",
    Vary: "Origin",
  };
  if (req.method === "OPTIONS") { res.writeHead(204, res.cors); res.end(); return; }
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname === "/__control" && req.method === "POST") {
    const data = JSON.parse((await readBody(req)) || "{}");
    if (data.reset) requests = [];
    if (data.mode) mode = data.mode;
    send(res, 200, { requests, mode });
    return;
  }
  if (url.pathname === "/__state") { send(res, 200, { requests, mode }); return; }
  const rawBody = req.method === "POST" ? await readBody(req) : "";
  const entry = { method: req.method, path: url.pathname, body: rawBody || null, status: null };
  if (url.pathname.startsWith("/v1/")) requests.push(entry);
  const reply = (code, body, headers = {}) => {
    entry.status = code;
    const payload = body === undefined ? "" : JSON.stringify(body);
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...res.cors, ...headers });
    res.end(payload);
  };
  if (url.pathname === "/v1/auth/refresh" && req.method === "POST") { reply(401, { code: "unauthenticated", message: "Please sign in" }); return; }
  if (url.pathname === "/v1/auth/otp/request" && req.method === "POST") {
    if (mode.status === 202) {
      const now = Date.now();
      reply(202, { challengeId: "synthetic-challenge-234", expiresAt: new Date(now + 600_000).toISOString(), resendAvailableAt: new Date(now + 60_000).toISOString() });
    } else {
      reply(mode.status, mode.body, mode.retryAt ? { "Retry-After": "600" } : {});
    }
    return;
  }
  reply(401, { code: "unauthenticated", message: "Please sign in" });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC-234 synthetic API stub on http://127.0.0.1:${PORT}`));
