import http from "node:http";

const PORT = 18783;
let mode = "receipt-missing";
let ylManageGroups = false;
let requests = [];

const user = { id: "00000000-0000-4000-8000-000000000223", email: "synthetic.applicant224@example.test", createdAt: "2026-12-01T00:00:00Z" };

const baseProfile = {
  firstName: "สมหญิง", lastName: "ทดสอบระบบ", nickname: "หญิง", birthDate: "1990-01-01", maritalStatus: "single", gender: "female", phone: "0800000223", lineId: "",
  workDeptId: 1, occupationOther: "", addressLine: "123 ถนนทดสอบ", provinceId: 1, amphureId: null, districtId: null,
  postalCode: "10000", country: "", churchId: 101, churchOther: "", foodAllergies: "ไม่มี",
};

function profileRecord() {
  const completed = mode !== "profile-missing";
  return {
    profile: completed ? baseProfile : { ...baseProfile, firstName: "", lastName: "", nickname: "", phone: "", addressLine: "", provinceId: null, postalCode: "", churchId: null },
    churchName: completed ? "โรงเรียนกรุงเทพคริสเตียนวิทยาลัย" : "",
    updatedAt: "2026-12-27T01:00:00Z",
    completedAt: completed ? "2026-12-27T01:00:00Z" : null,
    nationalIdLast4: "1234",
    nationalIdConsent: true,
    referenceCode: "YC27-SYN-0223",
  };
}

function statusRecord() {
  const base = {
    version: 12, contentVersion: 5, status: "Draft",
    admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 },
    deadline: "2027-12-31T16:59:59Z", deadlineStoppedAt: null, deadlinePaused: false,
    seatsHeld: false, ready: false, canSubmit: false,
    requirements: { profileComplete: false, endorsementPassed: false, receiptPassed: false, workshopsComplete: false, receiptPendingScan: false },
    blockers: [], submissionBlockers: [],
    workshops: [{ roundId: "r1", roundName: "รอบที่ 1", workshopId: "w1", workshopName: "Workshop ตัวอย่าง synthetic", description: "ข้อมูลสังเคราะห์เพื่อทดสอบหน้าสถานะ", status: "Pending verification" }],
    updatedAt: "2026-12-27T01:00:00Z",
  };

  if (mode === "profile-missing") {
    return {
      ...base, seatsHeld: false,
      requirements: { profileComplete: false, endorsementPassed: false, receiptPassed: false, workshopsComplete: false, receiptPendingScan: false },
      blockers: ["profile_incomplete", "workshops_incomplete", "receipt_not_passed"],
    };
  }
  if (mode === "workshop-missing") {
    return {
      ...base, seatsHeld: false,
      requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: false, workshopsComplete: false, receiptPendingScan: false },
      blockers: ["workshops_incomplete", "receipt_not_passed"],
    };
  }
  if (mode === "receipt-missing") {
    return {
      ...base, seatsHeld: true,
      requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: false, workshopsComplete: true, receiptPendingScan: false },
      blockers: ["receipt_not_passed"],
    };
  }
  if (mode === "receipt-pending-scan") {
    return {
      ...base, seatsHeld: true, canSubmit: true,
      requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: false, workshopsComplete: true, receiptPendingScan: true },
      blockers: [], submissionBlockers: [],
    };
  }
  if (mode === "all-ready") {
    return {
      ...base, seatsHeld: true, ready: true, canSubmit: true,
      finance: { status: "Passed", version: 2, at: "2026-12-27T01:30:00Z" },
      deadline: null, deadlineStoppedAt: "2026-12-27T01:30:00Z", deadlinePaused: true,
      requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: true, workshopsComplete: true, receiptPendingScan: false },
      blockers: [], submissionBlockers: [],
    };
  }
  if (mode === "submitted") {
    return {
      ...base, status: "Submitted", seatsHeld: true,
      requirements: { profileComplete: true, endorsementPassed: false, receiptPassed: true, workshopsComplete: true, receiptPendingScan: false },
      blockers: ["endorsement_not_passed"], submissionBlockers: [],
    };
  }
  return base;
}

function documentsList() {
  if (mode === "all-ready" || mode === "submitted") {
    return {
      items: [{
        id: "doc-syn-receipt-001", kind: "receipt", version: 1, name: "synthetic-receipt.pdf", contentType: "application/pdf", size: 12345,
        createdAt: "2026-12-27T01:20:00Z", scanStatus: "Passed", active: true,
      }],
      candidates: [], status: mode === "submitted" ? "Submitted" : "Draft", applicationVersion: 12,
      admissions: { status: "Pending" }, finance: { status: mode === "all-ready" ? "Passed" : "Pending" },
    };
  }
  return { items: [], candidates: [], status: "Draft", applicationVersion: 12, admissions: { status: "Pending" }, finance: { status: "Pending" } };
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
    if (typeof data.ylManageGroups === "boolean") ylManageGroups = data.ylManageGroups;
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
  if (url.pathname === "/v1/registration/profile" && req.method === "GET") { reply(200, profileRecord()); return; }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, statusRecord()); return; }
  if (url.pathname === "/v1/registration/documents" && req.method === "GET") { reply(200, documentsList()); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") {
    reply(200, { role: ylManageGroups ? "YL" : "member", version: 1, selected: true, staffOverride: false, churchId: 101, active: true, capabilities: { manageGroups: ylManageGroups } });
    return;
  }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "POST") {
    reply(200, { role: ylManageGroups ? "YL" : "member", version: 2, selected: true, staffOverride: false, churchId: 101, active: true, capabilities: { manageGroups: ylManageGroups } });
    return;
  }
  if (url.pathname === "/v1/workshops" && req.method === "GET") { reply(200, { rounds: [] }); return; }
  if (url.pathname === "/v1/registration/reservations" && req.method === "GET") { reply(200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
  if (url.pathname === "/v1/reference/provinces") { reply(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }, { id: 100, name: "ต่างประเทศ" }] }); return; }
  if (url.pathname === "/v1/reference/work-dept") { reply(200, { items: [{ id: 1, name: "ค้าขาย" }, { id: 9, name: "อื่นๆ" }] }); return; }
  if (url.pathname.startsWith("/v1/reference/")) { reply(200, { items: [] }); return; }
  reply(404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC-224 synthetic API stub on http://127.0.0.1:${PORT}`));
