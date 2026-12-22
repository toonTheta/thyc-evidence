import { createHash, createHmac } from "node:crypto";
import { writeFile } from "node:fs/promises";

const API = "http://127.0.0.1:55484";
const WEB = "http://127.0.0.1:3074";
const OUT = "/Users/siradanaisutin/OpenBot/Shared/THYC-184/api-evidence";
const PASS = "Synthetic-184-Staff!";
const JWT_SECRET = "synthetic-thyc184-jwt-secret-abcdefghijklmnopqrstuvwxyz";
const ids = {
  a: "00000000-0000-4000-8000-000000001840",
  b: "00000000-0000-4000-8000-000000001841",
  c: "00000000-0000-4000-8000-000000001842",
  d: "00000000-0000-4000-8000-000000001843",
};
const report = {
  testedApi: "e2dc6c3a",
  testedWeb: "3151c827",
  environment: "registration-api branch feat/thyc-184-applicant-submit-api e2dc6c3a + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only",
  checks: [], failures: [], calls: [],
};
const check = (name, ok, detail) => {
  const rec = { name, ok: !!ok, detail };
  report.checks.push(rec);
  if (!ok) { report.failures.push(rec); console.log("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 600)); }
  return !!ok;
};
const has = (arr, want) => Array.isArray(arr) && arr.includes(want);
function b64url(value) { return Buffer.from(value).toString("base64url"); }
function applicantToken(userId) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ sub: userId, iss: "registration-api", aud: "registration-api", iat: now, exp: now + 600 }));
  const sig = createHmac("sha256", JWT_SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}
let staffToken = "";
async function staffLogin(username = "thyc184-admissions") {
  if (staffToken) return staffToken;
  const r = await fetch(API + "/v1/staff/auth/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: WEB }, body: JSON.stringify({ username, password: PASS }) });
  const body = await r.json();
  if (!r.ok || !body.accessToken) throw new Error(`login ${username} failed ${r.status}`);
  staffToken = body.accessToken;
  return staffToken;
}
async function call(name, method, path, body, token, extraHeaders = {}) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + token, Origin: WEB, "Content-Type": "application/json", ...extraHeaders }, body: body === undefined ? undefined : JSON.stringify(body) });
  let parsed = null; try { parsed = await r.json(); } catch { parsed = null; }
  const rec = { name, method, path, request: body ?? null, status: r.status, response: parsed };
  report.calls.push(rec);
  return { status: r.status, code: parsed?.code, body: parsed };
}
async function staff(method, path, body) { return call(`staff ${method} ${path}`, method, path, body, await staffLogin()); }

await staffLogin();
const tokenA = applicantToken(ids.a);
const tokenB = applicantToken(ids.b);
const tokenC = applicantToken(ids.c);

// V1 / AC1: A has complete profile, Workshop seat and passed receipt but NO group and NO endorsement.
const aBefore = await call("A GET /v1/registration/submission before submit", "GET", "/v1/registration/submission", undefined, tokenA);
check("V1 A GET submission: 200, canSubmit=true, ready=false, submissionBlockers=[]",
  aBefore.status === 200 && aBefore.body?.canSubmit === true && aBefore.body?.ready === false && Array.isArray(aBefore.body?.submissionBlockers) && aBefore.body.submissionBlockers.length === 0,
  aBefore.body);
check("V1 A full blockers keep group_missing + endorsement_not_passed (Staff approval readiness)",
  has(aBefore.body?.blockers, "group_missing") && has(aBefore.body?.blockers, "endorsement_not_passed") && !has(aBefore.body?.submissionBlockers, "group_missing") && !has(aBefore.body?.submissionBlockers, "endorsement_not_passed"),
  { blockers: aBefore.body?.blockers, submissionBlockers: aBefore.body?.submissionBlockers });
check("V1 A requirements: profile/receipt/workshops true; endorsement/group false",
  aBefore.body?.requirements?.profileComplete === true && aBefore.body?.requirements?.receiptPassed === true && aBefore.body?.requirements?.workshopsComplete === true && aBefore.body?.requirements?.endorsementPassed === false && aBefore.body?.requirements?.groupConfirmed === false && aBefore.body?.requirements?.groupEligible === false,
  aBefore.body?.requirements);

// AC1: real POST submit succeeds without group/endorsement.
const requestId = "00000000-0000-4000-8000-000000009184";
const aSubmit = await call("A POST /v1/registration/submission (no group, no endorsement)", "POST", "/v1/registration/submission", { expectedVersion: aBefore.body?.version, requestId }, tokenA);
check("V1 AC1 A POST submit 200, status Submitted, version+1, canSubmit=false",
  aSubmit.status === 200 && aSubmit.body?.status === "Submitted" && aSubmit.body?.version === aBefore.body?.version + 1 && aSubmit.body?.canSubmit === false,
  aSubmit.body);
check("V1 AC1 post-submit response keeps full blockers/requirements while submissionBlockers=[] and ready=false",
  aSubmit.body?.ready === false && Array.isArray(aSubmit.body?.submissionBlockers) && aSubmit.body.submissionBlockers.length === 0 && has(aSubmit.body?.blockers, "group_missing") && has(aSubmit.body?.blockers, "endorsement_not_passed") && aSubmit.body?.requirements?.endorsementPassed === false,
  { blockers: aSubmit.body?.blockers, submissionBlockers: aSubmit.body?.submissionBlockers, ready: aSubmit.body?.ready, requirements: aSubmit.body?.requirements });

// AC6: idempotent replay, request reuse conflict, stale version conflict.
const replay = await call("A idempotent replay same requestId+expectedVersion", "POST", "/v1/registration/submission", { expectedVersion: 4, requestId }, tokenA);
check("V6 same requestId+expectedVersion returns original 200 Submitted version 5 without another transition",
  replay.status === 200 && replay.body?.status === "Submitted" && replay.body?.version === aSubmit.body?.version, replay.body);
const reuse = await call("A reused requestId with different expectedVersion", "POST", "/v1/registration/submission", { expectedVersion: 5, requestId }, tokenA);
check("V6 reused requestId with different version returns 409 request_conflict", reuse.status === 409 && reuse.code === "request_conflict", { status: reuse.status, code: reuse.code });
const stale = await call("A stale expectedVersion new requestId", "POST", "/v1/registration/submission", { expectedVersion: 4, requestId: "00000000-0000-4000-8000-000000009185" }, tokenA);
check("V6 stale expectedVersion returns 409 version_conflict", stale.status === 409 && stale.code === "version_conflict", { status: stale.status, code: stale.code });

// AC3: applicant status projection.
const aStatus = await call("A GET /v1/registration/status after submit", "GET", "/v1/registration/status", undefined, tokenA);
check("V3 AC3 A status: Submitted, YL blockers visible as full blockers, submissionBlockers=[], ready=false",
  aStatus.status === 200 && aStatus.body?.status === "Submitted" && has(aStatus.body?.blockers, "group_missing") && has(aStatus.body?.blockers, "endorsement_not_passed") && Array.isArray(aStatus.body?.submissionBlockers) && aStatus.body.submissionBlockers.length === 0 && aStatus.body?.ready === false,
  { status: aStatus.body?.status, blockers: aStatus.body?.blockers, submissionBlockers: aStatus.body?.submissionBlockers });

// AC2: B has draft group + no endorsement, still canSubmit on GET (draft group is YL work).
const bBefore = await call("B GET /v1/registration/submission (draft group, no endorsement)", "GET", "/v1/registration/submission", undefined, tokenB);
check("V2 AC2 B draft group/no endorsement: canSubmit=true, submissionBlockers=[], full blockers group_not_confirmed+endorsement_not_passed",
  bBefore.status === 200 && bBefore.body?.canSubmit === true && Array.isArray(bBefore.body?.submissionBlockers) && bBefore.body.submissionBlockers.length === 0 && has(bBefore.body?.blockers, "group_not_confirmed") && has(bBefore.body?.blockers, "endorsement_not_passed") && bBefore.body?.requirements?.groupConfirmed === false && bBefore.body?.ready === false,
  { canSubmit: bBefore.body?.canSubmit, blockers: bBefore.body?.blockers, requirements: bBefore.body?.requirements, group: bBefore.body?.group });

// AC5: C has profile complete but no receipt/Workshop; applicant-owned blockers still deny submit.
const cBefore = await call("C GET /v1/registration/submission (applicant-owned blockers)", "GET", "/v1/registration/submission", undefined, tokenC);
check("V5 AC5 C applicant-owned blockers: canSubmit=false, submissionBlockers receipt_not_passed+workshops_incomplete",
  cBefore.status === 200 && cBefore.body?.canSubmit === false && has(cBefore.body?.submissionBlockers, "receipt_not_passed") && has(cBefore.body?.submissionBlockers, "workshops_incomplete") && has(cBefore.body?.blockers, "group_not_confirmed") && has(cBefore.body?.blockers, "endorsement_not_passed"),
  { canSubmit: cBefore.body?.canSubmit, blockers: cBefore.body?.blockers, submissionBlockers: cBefore.body?.submissionBlockers });
const cSubmit = await call("C POST /v1/registration/submission (must be 422)", "POST", "/v1/registration/submission", { expectedVersion: cBefore.body?.version, requestId: "00000000-0000-4000-8000-000000009186" }, tokenC);
check("V5 AC5 C POST 422 application_incomplete with applicant-owned top-level blockers + submission result",
  cSubmit.status === 422 && cSubmit.code === "application_incomplete" && has(cSubmit.body?.blockers, "receipt_not_passed") && has(cSubmit.body?.blockers, "workshops_incomplete") && !has(cSubmit.body?.blockers, "group_not_confirmed") && !has(cSubmit.body?.blockers, "endorsement_not_passed") && has(cSubmit.body?.submissionBlockers, "receipt_not_passed") && has(cSubmit.body?.submission?.submissionBlockers, "workshops_incomplete"), cSubmit.body);

// AC4: Staff detail shows missing items; approval still blocked 422 application_incomplete with zero state change.
const detail = await staff("GET", `/v1/staff/applicants/${ids.a}`);
const app = detail.body?.application;
check("V4 AC4 Staff detail A: Submitted, ready=false, missing group/endorsement visible for YL follow-up",
  detail.status === 200 && app?.status === "Submitted" && app?.ready === false && has(app?.blockers, "group_missing") && has(app?.blockers, "endorsement_not_passed") && app?.requirements?.groupConfirmed === false && app?.requirements?.groupEligible === false && app?.requirements?.endorsementPassed === false && app?.requirements?.profileComplete === true && app?.requirements?.receiptPassed === true && app?.requirements?.workshopsComplete === true,
  { status: app?.status, ready: app?.ready, blockers: app?.blockers, requirements: app?.requirements });
const approve = await staff("POST", `/v1/staff/applicants/${ids.a}/approve`, { expectedVersion: app?.version, reason: "ตรวจสอบหลักฐาน THYC-184 ก่อนอนุมัติ" });
check("V4 AC4 Staff approve without group/endorsement returns 422 application_incomplete", approve.status === 422 && approve.code === "application_incomplete", { status: approve.status, code: approve.code });
const detailAfter = await staff("GET", `/v1/staff/applicants/${ids.a}`);
check("V4 AC4 failed approve leaves A Submitted at same version (no state mutation)",
  detailAfter.body?.application?.status === "Submitted" && detailAfter.body?.application?.version === app?.version && detailAfter.body?.application?.admissions?.status === "Pending" && detailAfter.body?.application?.finance?.status === "Pending",
  { status: detailAfter.body?.application?.status, version: detailAfter.body?.application?.version, admissions: detailAfter.body?.application?.admissions?.status, finance: detailAfter.body?.application?.finance?.status });

const summary = { total: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length };
report.summary = summary;
await writeFile(`${OUT}/api-probe-evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
if (report.failures.length) process.exit(1);
