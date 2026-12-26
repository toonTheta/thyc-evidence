import http from "node:http";

const PORT = 18779;
let mode = "missing";
let requests = [];

const user = { id: "00000000-0000-4000-8000-000000000218", email: "synthetic.applicant218@example.test", createdAt: "2026-12-01T00:00:00Z" };

const profile = {
  profile: {
    firstName: "สมชาย", lastName: "ทดสอบระบบ", nickname: "ชาย", birthDate: "1990-01-01", maritalStatus: "single", gender: "male", phone: "0800000000", lineId: "",
    workDeptId: 1, occupationOther: "", addressLine: "123 ถนนทดสอบ", provinceId: 1, amphureId: null, districtId: null,
    postalCode: "10000", country: "", churchId: 101, churchOther: "", foodAllergies: "ไม่มี",
  },
  churchName: "โรงเรียนกรุงเทพคริสเตียนวิทยาลัย",
  updatedAt: "2026-12-27T09:00:00Z",
  completedAt: "2026-12-27T09:00:00Z",
  nationalIdLast4: "1234",
  nationalIdConsent: true,
  referenceCode: "YC27-SYN-0218",
};

const baseRequirements = {
  profileComplete: true,
  endorsementPassed: true,
  receiptPassed: true,
  workshopsComplete: true,
  groupConfirmed: true,
  groupEligible: true,
  endorsementPendingScan: false,
  receiptPendingScan: false,
};

function submissionState(state) {
  const base = {
    version: 12, contentVersion: 5, status: "Draft",
    admissions: { status: "Pending" }, finance: { status: "Pending" },
    deadline: "2027-12-31T16:59:59Z", seatsHeld: true,
    ready: false, canSubmit: false,
    requirements: { ...baseRequirements },
    submissionBlockers: [],
    blockers: [],
  };
  if (state === "scanning") {
    // Real /v1/registration/status contract: latest non-activated receipt Pending/Scanning
    // sets receiptPendingScan=true and adds NO receipt_not_passed blocker (provisional submit allowed).
    return {
      ...base,
      ready: false,
      canSubmit: true,
      requirements: { ...base.requirements, receiptPassed: false, receiptPendingScan: true, groupConfirmed: false, groupEligible: false, endorsementPassed: false },
      submissionBlockers: [],
      blockers: ["group_missing", "endorsement_not_passed"],
    };
  }
  if (state === "wrapped") {
    // Real status codes with long status-driven YL items:
    // group_ineligible (confirmed group outside size rule) + endorsement_pending_scan
    // (provisional endorsement scan, so server adds no endorsement_not_passed).
    return {
      ...base,
      ready: false,
      canSubmit: false,
      requirements: { ...base.requirements, receiptPassed: false, receiptPendingScan: false, groupConfirmed: true, groupEligible: false, endorsementPassed: false, endorsementPendingScan: true },
      submissionBlockers: ["receipt_not_passed"],
      blockers: ["group_ineligible", "receipt_not_passed"],
    };
  }
  // missing and rejected: no Passed receipt and no provisional Pending/Scanning receipt
  // => server adds receipt_not_passed; YL follow-ups stay visible for Staff approval.
  return {
    ...base,
    requirements: { ...base.requirements, receiptPassed: false, receiptPendingScan: false, groupConfirmed: false, groupEligible: false, endorsementPassed: false },
    submissionBlockers: ["receipt_not_passed"],
    blockers: ["group_missing", "endorsement_not_passed", "receipt_not_passed"],
  };
}

function documentList(state) {
  const base = {
    items: [], candidates: [],
    status: "Draft", applicationVersion: 12,
    admissions: { status: "Pending" }, finance: { status: "Pending" },
  };
  if (state === "scanning") {
    return {
      ...base,
      candidates: [{ id: "doc-receipt-scanning", kind: "receipt", version: 1, name: "receipt-scanning.pdf", contentType: "application/pdf", size: 245760, createdAt: "2026-12-27T08:30:00Z", scanStatus: "Scanning", active: false }],
    };
  }
  if (state === "rejected") {
    return {
      ...base,
      candidates: [{ id: "doc-receipt-rejected", kind: "receipt", version: 1, name: "receipt-rejected.pdf", contentType: "application/pdf", size: 245760, createdAt: "2026-12-27T08:30:00Z", scanStatus: "Rejected", scanReason: "security threat detected", active: false }],
    };
  }
  return base;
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

  if (url.pathname === "/v1/auth/refresh" && req.method === "POST") {
    reply(200, { user, accessToken: "synthetic-access-token", tokenType: "Bearer", expiresIn: 900 });
    return;
  }
  if (url.pathname === "/v1/auth/logout" && req.method === "POST") { reply(204, undefined); return; }
  if (url.pathname === "/v1/registration/profile" && req.method === "GET") { reply(200, profile); return; }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, submissionState(mode)); return; }
  if (url.pathname === "/v1/registration/documents" && req.method === "GET") { reply(200, documentList(mode)); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") {
    reply(200, { role: "member", version: 1, selected: true, staffOverride: false, churchId: 101, active: true, capabilities: { manageGroups: false } });
    return;
  }
  if (url.pathname === "/v1/workshops") { reply(200, { rounds: [] }); return; }
  if (url.pathname === "/v1/registration/reservations") { reply(200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
  if (url.pathname === "/v1/reference/provinces") { reply(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }, { id: 100, name: "ต่างประเทศ" }] }); return; }
  if (url.pathname === "/v1/reference/work-dept") { reply(200, { items: [{ id: 1, name: "ค้าขาย" }, { id: 9, name: "อื่นๆ" }] }); return; }
  if (url.pathname.startsWith("/v1/reference/")) { reply(200, { items: [] }); return; }
  reply(404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC-218 r3 synthetic API stub on http://127.0.0.1:${PORT}`));
