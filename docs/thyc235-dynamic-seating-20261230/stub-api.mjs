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

// Applicant/YL public catalog fixture (never includes room names/inventory).
// The 8th workshop is capped at Avana Church's 80 seats and is full (available 0).
const publicWorkshops = names.map((name, i) => {
  const room = roomOrder[i];
  if (i === 7) {
    return { id: "w08", name, description: "Synthetic public catalog fixture (not production data)", capacity: 80, pending: 0, confirmed: 80, available: 0, published: true };
  }
  const capacity = i < 7 ? 100 : 50;
  const pending = Math.min(occupancies[i], capacity - 1);
  return { id: `w${String(i + 1).padStart(2, "0")}`, name, description: "Synthetic public catalog fixture (not production data)", capacity, pending, confirmed: 0, available: capacity - pending, published: true };
});
const publicCatalog = { rounds: [{ id: "yc27-workshop-2027", name: "รอบที่ 1", startsAt: "2027-01-03T17:00:00Z", endsAt: "2027-04-04T16:59:59Z", published: true, open: true, dynamicSeating: true, workshops: publicWorkshops }] };
const profile = {
  profile: {
    firstName: "ผู้สมัคร", lastName: "ทดสอบ", nickname: "ทดสอบ", birthDate: "1990-01-01",
    maritalStatus: "single", gender: "male", phone: "0800000000", lineId: "",
    workDeptId: null, occupationOther: "", addressLine: "ที่อยู่ทดสอบ", provinceId: null, amphureId: null,
    districtId: null, postalCode: "10000", country: "ไทย", churchId: null, churchOther: "คริสตจักรทดสอบ",
    foodAllergies: "",
  },
  churchName: "คริสตจักรทดสอบ", updatedAt: "2026-12-30T05:00:00Z", completedAt: "2026-12-30T05:00:00Z",
  nationalIdLast4: "0016", nationalIdConsent: true,
};
const submission = {
  version: 1, contentVersion: 1, status: "Draft",
  admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 },
  deadline: "2027-02-01T00:00:00Z", seatsHeld: false, ready: false, canSubmit: false,
  requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: false, workshopsComplete: false },
  blockers: ["workshops_incomplete"], submissionBlockers: [],
};
const reservation = { version: 1, status: "Draft", deadline: "2027-02-01T00:00:00Z", seats: [] };
const ylGroup = {
  id: "g-synthetic-235", leaderId: "u-leader-synthetic", churchId: 1, churchName: "คริสตจักรทดสอบ",
  status: "confirmed", version: 2, staffSizeException: false, mixedChurchException: false,
  leaderActive: true, eligible: true, memberCount: 1,
  members: [{
    id: "u-member-synthetic", firstName: "สมาชิก", lastName: "ทดสอบ", nickname: "",
    churchId: 1, churchName: "คริสตจักรทดสอบ", profileComplete: true, applicationStatus: "Draft",
    applicationVersion: 1, requiresNewChurchLetter: false, workshops: [],
  }],
};
const delegatedReservations = {
  applicantId: "u-member-synthetic", version: 1, groupVersion: 2, status: "Draft",
  deadline: "2027-02-01T00:00:00Z", deadlineStoppedAt: null, seats: [],
};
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
  if (url.pathname === "/__state") { res.writeHead(200, { "Content-Type": "application/json", ...cors }); res.end(JSON.stringify({ requests, catalog, publicCatalog })); return; }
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
  if (url.pathname === "/v1/auth/refresh" && req.method === "POST") {
    const now = Date.now();
    reply(200, { user: { id: "u-leader-synthetic", email: "leader.synthetic@example.test", createdAt: "2026-01-01T00:00:00Z" }, accessToken: "synthetic-applicant-token", tokenType: "Bearer", expiresIn: 900 });
    return;
  }
  if (url.pathname === "/v1/workshops" && req.method === "GET") { reply(200, publicCatalog); return; }
  if (url.pathname === "/v1/registration/profile" && req.method === "GET") { reply(200, profile); return; }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, submission); return; }
  if (url.pathname === "/v1/registration/reservations" && req.method === "GET") { reply(200, reservation); return; }
  if (url.pathname === "/v1/registration/documents" && req.method === "GET") { reply(200, { items: [], candidates: [], status: "Draft", applicationVersion: 1, admissions: { status: "Pending" }, finance: { status: "Pending" } }); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") { reply(200, { role: "member", version: 1, selected: true, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } }); return; }
  if (url.pathname.startsWith("/v1/reference/") && req.method === "GET") { reply(200, { items: [] }); return; }
  if (url.pathname === "/v1/yl/groups/g-synthetic-235" && req.method === "GET") { reply(200, ylGroup); return; }
  if (url.pathname === "/v1/yl/groups/g-synthetic-235/members/u-member-synthetic/reservations" && req.method === "GET") { reply(200, delegatedReservations); return; }
  reply(404, { code: "not_found", message: "synthetic stub" });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC dynamic seating stub on http://127.0.0.1:${PORT}`));
