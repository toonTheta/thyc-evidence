import http from "node:http";

const PORT = 18776;
let mode = "normal";
let epoch = 0;
let requests = [];

const user = { id: "00000000-0000-4000-8000-000000000121", email: "synthetic.applicant@example.test", createdAt: "2026-12-01T00:00:00Z" };
const churches = [
  { id: 101, name: "โรงเรียนกรุงเทพคริสเตียนวิทยาลัย" },
  { id: 102, name: "คริสตจักรพระพร" },
  { id: 103, name: "คริสตจักรตัวอย่าง" },
];
let profile = {
  profile: {
    firstName: "", lastName: "", nickname: "", birthDate: "1990-01-01", maritalStatus: "", gender: "", phone: "", lineId: "",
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
    if (data.reset) {
      epoch += 1;
      requests = [];
      profile = { ...profile, churchName: "", updatedAt: null, completedAt: null, nationalIdLast4: "", nationalIdConsent: false,
        profile: { ...profile.profile, churchId: null, churchOther: "" } };
    }
    send(res, 200, { mode, requests });
    return;
  }
  if (url.pathname === "/__state") { send(res, 200, { mode, requests }); return; }

  const entry = { method: req.method, path: url.pathname + url.search, body: null, status: null };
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
    if (mode === "churchError") {
      reply(422, { code: "validation_error", message: "synthetic church validation", fields: { churchId: "กรุณาเลือกคริสตจักร" } });
      return;
    }
    const myEpoch = epoch;
    await new Promise(resolve => {
      const timer = setTimeout(resolve, 120);
      res.on("close", () => { clearTimeout(timer); resolve(); });
    });
    if (myEpoch !== epoch || res.destroyed || res.writableEnded) return;
    const body = entry.body ?? {};
    const nextProfile = { ...profile.profile, ...(body.profile ?? {}) };
    profile = {
      ...profile,
      profile: nextProfile,
      churchName: churches.find(c => c.id === nextProfile.churchId)?.name ?? "",
      updatedAt: "2026-12-26T13:00:00Z",
      completedAt: body.intent === "complete" ? "2026-12-26T13:00:00Z" : null,
      nationalIdLast4: body.nationalId ? String(body.nationalId).slice(-4) : profile.nationalIdLast4,
      nationalIdConsent: body.nationalIdConsent === true ? true : profile.nationalIdConsent,
    };
    reply(200, profile);
    return;
  }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { reply(200, status); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") {
    reply(200, { role: "member", version: 1, selected: true, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } });
    return;
  }
  if (url.pathname === "/v1/registration/endorsement") { reply(200, { applicationVersion: 1, source: null, sourceVersion: 0, bindingVersion: 0, current: null, requiresNewChurchLetter: false, canUploadSelf: false, blockers: [], replacementRequirement: null }); return; }
  if (url.pathname === "/v1/workshops") { reply(200, { rounds: [] }); return; }
  if (url.pathname === "/v1/registration/documents") { reply(200, { items: [], candidates: [], status: "Draft", applicationVersion: 0, admissions: { status: "pending" }, finance: { status: "pending" } }); return; }
  if (url.pathname === "/v1/registration/reservations") { reply(200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
  if (url.pathname === "/v1/reference/churchs") {
    const q = (url.searchParams.get("q") ?? "").trim();
    const matches = churches.filter(item => q.length >= 2 && (item.name.includes(q) || q.includes(item.name)));
    const items = matches.length ? matches : q.length >= 2 && churches[0].name.includes(q) ? [churches[0]] : [];
    reply(200, { items });
    return;
  }
  if (url.pathname.startsWith("/v1/reference/")) {
    if (url.pathname === "/v1/reference/provinces") { reply(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }, { id: 100, name: "ต่างประเทศ" }] }); return; }
    if (url.pathname === "/v1/reference/work-dept") { reply(200, { items: [{ id: 1, name: "ค้าขาย" }, { id: 9, name: "อื่นๆ" }] }); return; }
    reply(200, { items: [] });
    return;
  }
  reply(404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`THYC-121 synthetic API stub on http://127.0.0.1:${PORT}`));
