import http from "node:http";

const PORT = 18780;
let mode = "yl-ready";
let requests = [];

const user = { id: "00000000-0000-4000-8000-000000000219", email: "synthetic.applicant219@example.test", createdAt: "2026-12-01T00:00:00Z" };

const profile = {
  profile: {
    firstName: "สมชาย", lastName: "ทดสอบระบบ", nickname: "ชาย", birthDate: "1990-01-01", maritalStatus: "single", gender: "male", phone: "0800000000", lineId: "",
    workDeptId: 1, occupationOther: "", addressLine: "123 ถนนทดสอบ", provinceId: 1, amphureId: null, districtId: null,
    postalCode: "10000", country: "", churchId: 101, churchOther: "", foodAllergies: "ไม่มี",
  },
  churchName: "โรงเรียนกรุงเทพคริสเตียนวิทยาลัย",
  updatedAt: "2026-12-27T01:00:00Z",
  completedAt: "2026-12-27T01:00:00Z",
  nationalIdLast4: "1234",
  nationalIdConsent: true,
  referenceCode: "YC27-SYN-0219",
};

function statusRecord(state) {
  const yl = state === "yl-ready";
  return {
    version: 12, contentVersion: 5, status: "Draft",
    admissions: { status: "Pending" }, finance: { status: "Pending" },
    deadline: "2027-12-31T16:59:59Z", seatsHeld: true, ready: false, canSubmit: false,
    requirements: {
      profileComplete: true,
      endorsementPassed: yl ? true : false,
      receiptPassed: false,
      workshopsComplete: true,
      groupConfirmed: yl ? true : false,
      groupEligible: yl ? true : false,
      endorsementPendingScan: false,
      receiptPendingScan: false,
    },
    submissionBlockers: yl ? [] : ["receipt_not_passed"],
    blockers: yl ? [] : ["group_missing", "endorsement_not_passed", "receipt_not_passed"],
  };
}

const tickets = [
  {
    id: "t-syn-001", subject: "สอบถามขั้นตอนการชำระค่าลงทะเบียน", category: "payment", status: "waiting_staff", version: 2,
    lastMessageAt: "2026-12-26T08:00:00Z", unreadCount: 0,
    lastMessage: { id: 11, authorKind: "applicant", body: "ชำระเงินแล้ว ต้องแนบสลิปตรงไหนคะ", createdAt: "2026-12-26T08:00:00Z" },
  },
  {
    id: "t-syn-002", subject: "ขอแก้ไขข้อมูลส่วนตัวหลังบันทึก", category: "application", status: "waiting_staff", version: 3,
    lastMessageAt: "2026-12-26T07:10:00Z", unreadCount: 1,
    lastMessage: { id: 21, authorKind: "applicant", body: "แก้เบอร์โทรศัพท์ในใบสมัครได้ไหมครับ", createdAt: "2026-12-26T07:10:00Z" },
  },
  {
    id: "t-syn-003", subject: "เลือก Workshop ไม่ได้ตามที่ต้องการ", category: "workshop", status: "waiting_applicant", version: 4,
    lastMessageAt: "2026-12-25T12:30:00Z", unreadCount: 1,
    lastMessage: { id: 31, authorKind: "staff", authorRole: "admissions", body: "ทีมงานเปิดรอบสำรองให้แล้ว ลองเลือกใหม่อีกครั้งครับ", createdAt: "2026-12-25T12:30:00Z" },
  },
  {
    id: "t-syn-004", subject: "ยืนยันวันเวลารับเอกสาร", category: "general", status: "waiting_applicant", version: 2,
    lastMessageAt: "2026-12-25T05:45:00Z", unreadCount: 0,
    lastMessage: { id: 41, authorKind: "staff", authorRole: "finance", body: "รบกวนยืนยันว่าสะดวกวันไหนครับ", createdAt: "2026-12-25T05:45:00Z" },
  },
  {
    id: "t-syn-005", subject: "ใบเสร็จผ่านการตรวจแล้วหรือยัง", category: "payment", status: "closed", version: 5,
    lastMessageAt: "2026-12-24T09:20:00Z", unreadCount: 0,
    lastMessage: { id: 51, authorKind: "staff", authorRole: "finance", body: "ตรวจผ่านแล้วครับ คำถามนี้ปิดได้เลย", createdAt: "2026-12-24T09:20:00Z" },
  },
  {
    id: "t-syn-006", subject: "สอบถามเอกสารประกอบการสมัคร", category: "application", status: "closed", version: 3,
    lastMessageAt: "2026-12-23T03:05:00Z", unreadCount: 0,
    lastMessage: { id: 61, authorKind: "staff", authorRole: "admissions", body: "เอกสารครบแล้วครับ", createdAt: "2026-12-23T03:05:00Z" },
  },
];

function ticketList(state) {
  if (state === "support-inbox") {
    return {
      items: tickets, page: 1, pageSize: 100, total: tickets.length,
      counts: { all: 6, waitingStaff: 2, waitingApplicant: 2, closed: 2 }, unreadCount: 2,
    };
  }
  return { items: [], page: 1, pageSize: 100, total: 0, counts: { all: 0, waitingStaff: 0, waitingApplicant: 0, closed: 0 }, unreadCount: 0 };
}

function send(res, code, body) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...res.cors });
  res.end(payload);
}
function readBody(req) {
  return new Promise(resolve => {
    let raw = "";
    req.on("data", c => { raw += c; });
    req.on("end", () => resolve(raw));
  });
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  res.cors = {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    Vary: "Origin",
  };
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (req.method === "OPTIONS") { res.writeHead(204, res.cors); res.end(); return; }
  if (url.pathname === "/__control" && req.method === "POST") {
    const data = JSON.parse((await readBody(req)) || "{}");
    if (data.mode) mode = data.mode;
    if (data.reset) requests = [];
    send(res, 200, { mode, requests });
    return;
  }
  if (url.pathname === "/__state") { send(res, 200, { mode, requests }); return; }

  const entry = { method: req.method, path: url.pathname + url.search, status: null };
  const rawBody = req.method === "POST" || req.method === "PUT" ? await readBody(req) : "";
  if (rawBody) { try { entry.body = JSON.parse(rawBody); } catch { entry.body = rawBody; } }
  if (url.pathname.startsWith("/v1/")) requests.push(entry);
  const reply = (code, body) => { entry.status = code; send(res, code, body); };

  if (url.pathname === "/v1/auth/refresh" && req.method === "POST") { reply(200, { user, accessToken: "synthetic-access-token", tokenType: "Bearer", expiresIn: 900 }); return; }
  if (url.pathname === "/v1/auth/logout" && req.method === "POST") { reply(204, undefined); return; }
  if (url.pathname === "/v1/registration/profile" && req.method === "GET") { reply(200, profile); return; }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, statusRecord(mode)); return; }
  if (url.pathname === "/v1/registration/documents" && req.method === "GET") {
    reply(200, { items: [], candidates: [], status: "Draft", applicationVersion: 12, admissions: { status: "Pending" }, finance: { status: "Pending" } });
    return;
  }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") {
    if (mode === "yl-ready") {
      reply(200, { role: "YL", version: 1, selected: true, staffOverride: false, churchId: 101, active: true, capabilities: { manageGroups: true } });
    } else {
      reply(200, { role: "member", version: 1, selected: true, staffOverride: false, churchId: 101, active: true, capabilities: { manageGroups: false } });
    }
    return;
  }
  if (url.pathname === "/v1/yl/groups" && req.method === "GET") { reply(200, { items: [], total: 0, page: 1, pageSize: 20 }); return; }
  if (url.pathname === "/v1/registration/tickets" && req.method === "GET") { reply(200, ticketList(mode)); return; }
  if (url.pathname === "/v1/workshops") { reply(200, { rounds: [] }); return; }
  if (url.pathname === "/v1/registration/reservations") { reply(200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
  if (url.pathname === "/v1/reference/provinces") { reply(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }, { id: 100, name: "ต่างประเทศ" }] }); return; }
  if (url.pathname === "/v1/reference/work-dept") { reply(200, { items: [{ id: 1, name: "ค้าขาย" }, { id: 9, name: "อื่นๆ" }] }); return; }
  if (url.pathname.startsWith("/v1/reference/")) { reply(200, { items: [] }); return; }
  reply(404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC-219..222 synthetic API stub on http://127.0.0.1:${PORT}`));
