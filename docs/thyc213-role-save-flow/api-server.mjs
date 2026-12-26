import http from "node:http";

const PORT = 18775;
let mode = "normal";
let epoch = 0;
let roleAccess = unselected();
let requests = [];

const user = { id: "00000000-0000-4000-8000-000000000213", email: "synthetic.applicant@example.test", createdAt: "2026-12-01T00:00:00Z" };
function unselected() {
  return { role: "member", version: 0, selected: false, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
}
function savedAccess(kind) {
  if (kind === "member") return { role: "member", version: 3, selected: true, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
  if (kind === "ylInactive") return { role: "YL", version: 3, selected: true, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
  return unselected();
}
const profile = {
  profile: {
    firstName: "", lastName: "", nickname: "", birthDate: "", maritalStatus: "", gender: "", phone: "", lineId: "",
    workDeptId: null, occupationOther: "", addressLine: "", provinceId: null, amphureId: null, districtId: null,
    postalCode: "", country: "", churchId: null, churchOther: "", foodAllergies: "",
  },
  churchName: "", updatedAt: null, completedAt: null, nationalIdLast4: "", nationalIdConsent: false,
};
const status = {
  version: 0, contentVersion: 0, status: "Draft", admissions: { status: "pending" }, finance: { status: "pending" },
  deadline: "2027-12-31T16:59:59Z", seatsHeld: false, ready: false, canSubmit: false,
  requirements: { profileComplete: false, endorsementPassed: false, receiptPassed: false, workshopsComplete: false },
  blockers: [],
};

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

const timers = new Set();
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
    if (data.reset) { epoch += 1; roleAccess = unselected(); requests = []; }
    if (data.access) roleAccess = savedAccess(data.access);
    send(res, 200, { mode, roleAccess, requests });
    return;
  }
  if (url.pathname === "/__state") { send(res, 200, { mode, roleAccess, requests }); return; }

  const entry = { method: req.method, path: url.pathname, body: null, status: null };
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
  if (url.pathname === "/v1/registration/profile" && req.method === "POST") {
    const myEpoch = epoch;
    await new Promise(resolve => {
      const timer = setTimeout(resolve, 120);
      res.on("close", () => { clearTimeout(timer); resolve(); });
    });
    if (myEpoch !== epoch || res.destroyed || res.writableEnded) return;
    const body = entry.body ?? {};
    const next = {
      ...profile,
      profile: { ...profile.profile, ...(body.profile ?? {}) },
      updatedAt: "2026-12-26T10:00:00Z",
      completedAt: body.intent === "complete" ? "2026-12-26T10:00:00Z" : null,
      nationalIdLast4: body.nationalId ? String(body.nationalId).slice(-4) : profile.nationalIdLast4,
      nationalIdConsent: body.nationalIdConsent === true ? true : profile.nationalIdConsent,
    };
    reply(200, next);
    return;
  }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, status); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") { reply(200, roleAccess); return; }
  if (url.pathname === "/v1/registration/role" && req.method === "POST") {
    const body = entry.body ?? {};
    if (mode === "conflict") {
      reply(409, { code: "role_conflict", message: "synthetic role conflict" });
      return;
    }
    if (mode === "error") {
      reply(500, { code: "internal_error", message: "synthetic role save failure" });
      return;
    }
    const delay = mode === "saving" ? 15000 : 150;
    const myEpoch = epoch;
    await new Promise(resolve => {
      const timer = setTimeout(resolve, delay);
      res.on("close", () => { clearTimeout(timer); resolve(); });
    });
    if (myEpoch !== epoch || res.destroyed || res.writableEnded) return;
    const role = body.role === "member" ? "member" : "YL";
    roleAccess = {
      ...roleAccess,
      role,
      version: roleAccess.version + 1,
      selected: true,
      churchId: role === "YL" ? 7 : null,
      active: role === "YL",
      capabilities: { manageGroups: role === "YL" },
    };
    reply(200, roleAccess);
    return;
  }
  if (url.pathname === "/v1/registration/endorsement") { reply(200, { applicationVersion: 1, source: null, sourceVersion: 0, bindingVersion: 0, current: null, requiresNewChurchLetter: false, canUploadSelf: false, blockers: [], replacementRequirement: null }); return; }
  if (url.pathname === "/v1/workshops") { reply(200, { rounds: [] }); return; }
  if (url.pathname === "/v1/registration/documents") { reply(200, { items: [], candidates: [], status: "Draft", applicationVersion: 0, admissions: { status: "pending" }, finance: { status: "pending" } }); return; }
  if (url.pathname === "/v1/registration/reservations") { reply(200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
  if (url.pathname.startsWith("/v1/reference/")) {
    if (url.pathname === "/v1/reference/provinces") { reply(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }, { id: 100, name: "ต่างประเทศ" }] }); return; }
    if (url.pathname === "/v1/reference/work-dept") { reply(200, { items: [{ id: 1, name: "ค้าขาย" }, { id: 9, name: "อื่นๆ" }] }); return; }
    reply(200, { items: [] });
    return;
  }
  reply(404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`combined synthetic API stub on http://127.0.0.1:${PORT}`));
