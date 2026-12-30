import http from "node:http";

const PORT = Number(process.env.STUB_PORT || 8080);
const names = [
  "การรับใช้กับคนต่างวัย",
  "Digital Platform เพื่อการประกาศ",
  "การประกาศกับวัยรุ่น",
  "ความยั่งยืนในการรับใช้",
  "ส่องสว่างผู้เผชิญปัญหาสุขภาพจิตเด็กวัยรุ่น",
  "การประกาศกับผู้มีความหลากหลายทางเพศ",
  "การรับใช้ด้วยชีวิตสมดุล",
  "Simple Life พร้อมรับใช้ทุกสถานการณ์",
  "ฆราวาสรับใช้",
  "การทำพันธกิจกับเด็ก",
];
const occupancies = [80, 78, 75, 72, 70, 68, 65, 60, 40, 35];
const roomOrder = [
  ["bethel", "Bethel", 100],
  ["bethlehem", "Bethlehem", 100],
  ["david1", "David1", 100],
  ["david2", "David2", 100],
  ["grandpark_main", "GrandPark main", 100],
  ["jerusalem", "Jerusalem", 100],
  ["nazareth", "Nazareth", 100],
  ["avana_church", "Avana Church", 80],
  ["a003_tv", "A003+TV", 50],
  ["gp06_tv", "GP06+TV", 50],
];
const rooms = [
  ["david1", "David1", 100], ["david2", "David2", 100], ["avana_church", "Avana Church", 80],
  ["nazareth", "Nazareth", 100], ["bethlehem", "Bethlehem", 100], ["bethel", "Bethel", 100],
  ["jerusalem", "Jerusalem", 100], ["grandpark_main", "GrandPark main", 100], ["gp06_tv", "GP06+TV", 50], ["a003_tv", "A003+TV", 50],
].map(([id, name, capacity]) => ({ id, name, capacity, enabled: true }));
const workshops = names.map((name, i) => {
  const pending = occupancies[i];
  const capacity = i < 8 ? 100 : 50;
  const room = roomOrder[i];
  return {
    id: `w${String(i + 1).padStart(2, "0")}`, name, description: "Synthetic API stub fixture (not production data)",
    capacity, pending, confirmed: 0, available: capacity - pending, published: true,
    room: { id: room[0], name: room[1], capacity: room[2], status: "provisional" },
  };
});
const catalog = { rounds: [{ id: "yc27-workshop-2027", name: "รอบที่ 1", startsAt: "2027-01-03T17:00:00Z", endsAt: "2027-04-04T16:59:59Z", published: true, open: true, dynamicSeating: true, workshops }], rooms };
const requests = [];
const readBody = req => new Promise(resolve => { let raw = ""; req.on("data", c => { raw += c; }); req.on("end", () => resolve(raw)); });
http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const cors = {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,Idempotency-Key",
    Vary: "Origin",
  };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); res.end(); return; }
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname === "/__state") { res.writeHead(200, { "Content-Type": "application/json", ...cors }); res.end(JSON.stringify({ requests, catalog })); return; }
  if (url.pathname === "/__control" && req.method === "POST") { await readBody(req); requests.length = 0; res.writeHead(200, { "Content-Type": "application/json", ...cors }); res.end(JSON.stringify({ ok: true })); return; }
  const entry = { method: req.method, path: url.pathname, status: null };
  if (url.pathname.startsWith("/v1/")) requests.push(entry);
  const reply = (code, body, headers = {}) => {
    entry.status = code;
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors, ...headers });
    res.end(body === undefined ? "" : JSON.stringify(body));
  };
  if (url.pathname === "/v1/staff/auth/refresh" && req.method === "POST") {
    const now = Date.now();
    reply(200, { staff: { id: "synthetic-staff-234", username: "synthetic.admissions", roles: ["admissions"], mustChangePassword: false }, accessToken: "synthetic-staff-token", accessExpiresAt: new Date(now + 900_000).toISOString(), sessionExpiresAt: new Date(now + 28_800_000).toISOString() }, { "Set-Cookie": "staff_refresh=synthetic; Path=/v1/staff/auth; HttpOnly; SameSite=Strict" });
    return;
  }
  if (url.pathname === "/v1/staff/auth/session" && req.method === "GET") {
    reply(200, { staff: { id: "synthetic-staff-234", username: "synthetic.admissions", roles: ["admissions"], mustChangePassword: false } });
    return;
  }
  if (url.pathname === "/v1/staff/workshops" && req.method === "GET") { reply(200, catalog); return; }
  reply(404, { code: "not_found", message: "synthetic stub" });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC dynamic seating stub on http://127.0.0.1:${PORT}`));
