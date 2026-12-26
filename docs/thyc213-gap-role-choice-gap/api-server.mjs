import http from "node:http";

const PORT = 18772;
let mode = "normal";
let rolePosts = 0;

const user = { id: "00000000-0000-4000-8000-000000000213", email: "synthetic.applicant@example.test", createdAt: "2026-12-01T00:00:00Z" };
const unselected = { role: "member", version: 0, selected: false, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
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

const timers = new Set();
http.createServer((req, res) => {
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
    let raw = "";
    req.on("data", c => { raw += c; });
    req.on("end", () => {
      const data = raw ? JSON.parse(raw) : {};
      if (data.mode) mode = data.mode;
      if (data.reset) rolePosts = 0;
      send(res, 200, { mode, rolePosts });
    });
    return;
  }
  if (url.pathname === "/__state") { send(res, 200, { mode, rolePosts }); return; }

  console.log(`${req.method} ${url.pathname} (mode=${mode})`);
  if (url.pathname === "/v1/auth/refresh" && req.method === "POST") {
    send(res, 200, { user, accessToken: "synthetic-access-token", tokenType: "Bearer", expiresIn: 900 });
    return;
  }
  if (url.pathname === "/v1/auth/logout" && req.method === "POST") { send(res, 204, undefined); return; }
  if (url.pathname === "/v1/registration/profile" && req.method === "GET") { send(res, 200, profile); return; }
  if (url.pathname === "/v1/registration/status" && req.method === "GET") { send(res, 200, status); return; }
  if (url.pathname === "/v1/registration/yl-access" && req.method === "GET") { send(res, 200, unselected); return; }
  if (url.pathname === "/v1/registration/role" && req.method === "POST") {
    let raw = "";
    req.on("data", c => { raw += c; });
    req.on("end", () => {
      rolePosts += 1;
      console.log(`role POST #${rolePosts} body=${raw} mode=${mode}`);
      const reply = () => {
        if (res.destroyed || res.writableEnded) return;
        if (mode === "normal") {
          send(res, 200, { ...unselected, role: JSON.parse(raw || "{}").role ?? "YL", version: 1, selected: true, active: true, churchId: 7, capabilities: { manageGroups: true } });
        } else {
          send(res, 500, { code: "internal_error", message: "synthetic save failure" });
        }
      };
      const delay = mode === "saving" ? 15000 : 150;
      const timer = setTimeout(() => { timers.delete(timer); reply(); }, delay);
      timers.add(timer);
      res.on("close", () => { if (!res.writableEnded) { clearTimeout(timer); timers.delete(timer); } });
    });
    return;
  }
  if (url.pathname.startsWith("/v1/reference/") || url.pathname === "/v1/workshops" || url.pathname === "/v1/registration/documents" || url.pathname === "/v1/registration/reservations") {
    if (url.pathname === "/v1/workshops") { send(res, 200, { rounds: [] }); return; }
    if (url.pathname === "/v1/registration/documents") { send(res, 200, { items: [], candidates: [], status: "Draft", applicationVersion: 0, admissions: { status: "pending" }, finance: { status: "pending" } }); return; }
    if (url.pathname === "/v1/registration/reservations") { send(res, 200, { version: 0, status: "None", deadline: null, seats: [] }); return; }
    send(res, 200, { items: [] });
    return;
  }
  send(res, 404, { code: "not_found", message: `synthetic stub has no route for ${req.method} ${url.pathname}` });
}).listen(PORT, "127.0.0.1", () => console.log(`synthetic API stub on http://127.0.0.1:${PORT}`));
