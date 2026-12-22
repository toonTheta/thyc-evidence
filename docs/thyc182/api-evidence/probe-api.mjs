import { createHash, createHmac } from "node:crypto";
import { writeFile } from "node:fs/promises";

const API = "http://127.0.0.1:55484";
const WEB = "http://127.0.0.1:3074";
const OUT = "/Users/siradanaisutin/OpenBot/Shared/THYC-182/api-evidence";
const PASS = "Synthetic-182-Staff!";
const JWT_SECRET = "synthetic-thyc182-jwt-secret-abcdefghijklmnopqrstuvwxyz";
const DEMOTE_REASON = "ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม";
const ids = {
  p: "00000000-0000-4000-8000-000000001820",
  t: "00000000-0000-4000-8000-000000001821",
  m1: "00000000-0000-4000-8000-000000001822",
  m2: "00000000-0000-4000-8000-000000001823",
  l2: "00000000-0000-4000-8000-000000001824",
  r2: "00000000-0000-4000-8000-000000001825",
  l3: "00000000-0000-4000-8000-000000001826",
  r3: "00000000-0000-4000-8000-000000001827",
  a: "00000000-0000-4000-8000-000000002820",
  b: "00000000-0000-4000-8000-000000002821",
  c: "00000000-0000-4000-8000-000000002824",
  d: "00000000-0000-4000-8000-000000002826",
};
const report = {
  testedApi: "0c620385", testedWeb: "9d209560",
  environment: "registration-api branch fix/thyc-182-yl-demote-api + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only",
  checks: [], failures: [], calls: [],
};
const check = (name, ok, detail) => {
  const rec = { name, ok: !!ok, detail };
  report.checks.push(rec);
  if (!ok) { report.failures.push(rec); console.log("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 500)); }
  return !!ok;
};
function b64url(value) { return Buffer.from(value).toString("base64url"); }
function applicantToken(userId) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ sub: userId, iss: "registration-api", aud: "registration-api", iat: now, exp: now + 600 }));
  const sig = createHmac("sha256", JWT_SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}
const tokenCache = new Map();
async function staffLogin(username) {
  if (tokenCache.has(username)) return tokenCache.get(username);
  const r = await fetch(API + "/v1/staff/auth/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: WEB }, body: JSON.stringify({ username, password: PASS }) });
  const body = await r.json();
  if (!r.ok || !body.accessToken) throw new Error(`login ${username} failed ${r.status}`);
  tokenCache.set(username, body.accessToken);
  return body.accessToken;
}
async function call(name, method, path, body, token, extraHeaders = {}) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + token, Origin: WEB, "Content-Type": "application/json", ...extraHeaders }, body: body === undefined ? undefined : JSON.stringify(body) });
  let parsed = null; try { parsed = await r.json(); } catch { parsed = null; }
  const rec = { name, method, path, request: body ?? null, status: r.status, response: parsed };
  report.calls.push(rec);
  return { status: r.status, code: parsed?.code, body: parsed, raw: rec };
}
async function staff(method, path, body, username = "thyc182-admissions") { return call(`${username} ${method} ${path}`, method, path, body, await staffLogin(username)); }
async function roleOf(uid) { return staff("GET", `/v1/staff/applicants/${uid}/role`); }
async function group(gid) { return staff("GET", `/v1/staff/groups/${gid}`); }

// Staff login first (real auth, no production).
await staffLogin("thyc182-admissions");

// V1 / AC1: sole leader P moves cross-church into group B with source dissolve.
{
  const aBefore = await group(ids.a), bBefore = await group(ids.b);
  const pRoleBefore = await roleOf(ids.p), tRoleBefore = await roleOf(ids.t);
  const pAppBefore = await staff("GET", `/v1/staff/applicants/${ids.p}`);
  check("V1 preconditions: P is YL v1 leading A, B leader T is YL with 3 members", aBefore.body?.leaderId === ids.p && pRoleBefore.body?.role === "YL" && pRoleBefore.body?.version === 1 && bBefore.body?.leaderId === ids.t && bBefore.body?.memberCount === 3 && tRoleBefore.body?.role === "YL", { a: aBefore.body?.leaderId, p: pRoleBefore.body, b: { leader: bBefore.body?.leaderId, count: bBefore.body?.memberCount } });
  const move = await staff("PUT", `/v1/staff/applicants/${ids.p}/church`, { churchId: 9822, toGroupId: ids.b, expectedApplicationVersion: 1, expectedSourceGroupId: ids.a, expectedSourceGroupVersion: aBefore.body.version, expectedTargetGroupVersion: bBefore.body.version, confirmDissolveSource: true, reason: "V1 synthetic owner case dissolve + move" });
  check("V1 ChangeChurch dissolve+move succeeds 200 and reports dissolvedSourceGroupId + target", move.status === 200 && move.body?.source === null && move.body?.dissolvedSourceGroupId === ids.a && move.body?.target?.id === ids.b && move.body?.requiresNewChurchLetter === true, { status: move.status, code: move.code, body: move.body });
  const pRoleAfter = await roleOf(ids.p), tRoleAfter = await roleOf(ids.t);
  check("V1 AC1 P auto-demoted to member v2 selected/staffOverride, active=false, manageGroups=false", pRoleAfter.body?.role === "member" && pRoleAfter.body?.version === 2 && pRoleAfter.body?.selected === true && pRoleAfter.body?.staffOverride === true && pRoleAfter.body?.active === false && pRoleAfter.body?.capabilities?.manageGroups === false, pRoleAfter.body);
  check("V1 AC4 target leader T remains YL active v1 and target church/members include P", tRoleAfter.body?.role === "YL" && tRoleAfter.body?.active === true && tRoleAfter.body?.capabilities?.manageGroups === true && tRoleAfter.body?.version === 1 && move.body?.target?.leaderId === ids.t && move.body?.target?.churchId === 9822 && move.body?.target?.memberCount === 4 && move.body?.target?.members?.filter(m => m.id === ids.p).length === 1, { t: tRoleAfter.body, target: move.body?.target && { leaderId: move.body.target.leaderId, churchId: move.body.target.churchId, memberCount: move.body.target.memberCount } });
  const aAfter = await group(ids.a);
  check("V1 source A is dissolved (404 group read)", aAfter.status === 404 && aAfter.code === "not_found", { status: aAfter.status, code: aAfter.code });
  const pAppAfter = await staff("GET", `/v1/staff/applicants/${ids.p}`);
  check("V1 AC4 P application status Draft preserved, version incremented once by church change (1->2), profile church Y", pAppBefore.body?.application?.status === "Draft" && pAppAfter.body?.application?.status === "Draft" && pAppAfter.body?.application?.version === 2 && pAppAfter.body?.profile?.profile?.churchId === 9822, { before: pAppBefore.body?.application, after: pAppAfter.body?.application, church: pAppAfter.body?.profile?.profile?.churchId });
  // Applicant-facing API with P's DB-authoritative role.
  const pTok = applicantToken(ids.p);
  const pAccess = await call("P GET /v1/registration/yl-access", "GET", "/v1/registration/yl-access", undefined, pTok);
  check("V3 AC3 P yl-access shows member selected/override, active=false, no manageGroups", pAccess.status === 200 && pAccess.body?.role === "member" && pAccess.body?.selected === true && pAccess.body?.active === false && pAccess.body?.capabilities?.manageGroups === false, pAccess.body);
  const pList = await call("P GET /v1/yl/groups (must be 403)", "GET", "/v1/yl/groups", undefined, pTok);
  check("V3 AC3 demoted P gets 403 on YL-only list", pList.status === 403 && pList.code === "forbidden", { status: pList.status, code: pList.code });
  const pCreate = await call("P POST /v1/yl/groups (must be 403)", "POST", "/v1/yl/groups", { requestId: "00000000-0000-4000-8000-000000009901" }, pTok);
  check("V3 AC3 demoted P gets 403 on YL-only create", pCreate.status === 403 && pCreate.code === "forbidden", { status: pCreate.status, code: pCreate.code });
  const tTok = applicantToken(ids.t);
  const tAccess = await call("T GET /v1/registration/yl-access", "GET", "/v1/registration/yl-access", undefined, tTok);
  const tList = await call("T GET /v1/yl/groups", "GET", "/v1/yl/groups", undefined, tTok);
  check("V3/V4 target leader T still has active YL workspace and can list own group B", tAccess.body?.role === "YL" && tAccess.body?.active === true && tAccess.body?.capabilities?.manageGroups === true && tList.status === 200 && tList.body?.items?.some(g => g.id === ids.b), { access: tAccess.body, listStatus: tList.status });
}

// V2 / AC2: leader L2 moves with replacement R2 into group B as member.
{
  const cBefore = await group(ids.c), bBefore = await group(ids.b), tRoleBefore = await roleOf(ids.t);
  const mv = await staff("POST", "/v1/staff/groups/move", { applicantId: ids.l2, toGroupId: ids.b, expectedSourceGroupVersion: cBefore.body.version, expectedTargetGroupVersion: bBefore.body.version, replacementLeaderId: ids.r2, reason: "V2 synthetic leader move with replacement" });
  check("V2 move leader with replacement succeeds 200; C stays active, leader becomes R2, B leader still T", mv.status === 200 && mv.body?.source?.id === ids.c && mv.body?.source?.leaderId === ids.r2 && mv.body?.source?.memberCount === 1 && mv.body?.source?.dissolvedAt === undefined && mv.body?.target?.leaderId === ids.t && mv.body?.target?.memberCount === bBefore.body.memberCount + 1, { status: mv.status, code: mv.code, source: mv.body?.source && { leaderId: mv.body.source.leaderId, memberCount: mv.body.source.memberCount }, target: mv.body?.target && { leaderId: mv.body.target.leaderId, memberCount: mv.body.target.memberCount } });
  const l2Role = await roleOf(ids.l2), r2Role = await roleOf(ids.r2), tRole = await roleOf(ids.t);
  check("V2 former leader L2 demoted to member v2 inactive; replacement R2 promoted YL active; B leader T unchanged YL", l2Role.body?.role === "member" && l2Role.body?.version === 2 && l2Role.body?.active === false && r2Role.body?.role === "YL" && r2Role.body?.active === true && r2Role.body?.capabilities?.manageGroups === true && tRole.body?.role === "YL" && tRole.body?.version === tRoleBefore.body.version && tRole.body?.active === true, { l2: l2Role.body, r2: r2Role.body, t: tRole.body });
  const l2Tok = applicantToken(ids.l2);
  const l2Access = await call("L2 GET /v1/registration/yl-access", "GET", "/v1/registration/yl-access", undefined, l2Tok);
  const l2Yl = await call("L2 GET /v1/yl/groups (must be 403)", "GET", "/v1/yl/groups", undefined, l2Tok);
  check("V2/V3 demoted L2 yl-access inactive and YL list 403", l2Access.body?.role === "member" && l2Access.body?.active === false && l2Yl.status === 403, { access: l2Access.body, yl: l2Yl.status });
}

// V5 / AC5 + THYC-114: direct Staff demote blocked, replacement flow demotes atomically.
{
  const dBefore = await group(ids.d), l3RoleBefore = await roleOf(ids.l3), r3RoleBefore = await roleOf(ids.r3);
  const blocked = await staff("PUT", `/v1/staff/applicants/${ids.l3}/role`, { role: "member", expectedVersion: 1, reason: "V5 synthetic direct leader demote must block" });
  check("V5 direct Staff YL->member on active leader rejected 409 role_leader_conflict", blocked.status === 409 && blocked.code === "role_leader_conflict", { status: blocked.status, code: blocked.code, body: blocked.body });
  const l3RoleAfterBlock = await roleOf(ids.l3), dAfterBlock = await group(ids.d);
  check("V5 rejected direct demote changes neither role nor group", l3RoleAfterBlock.body?.role === "YL" && l3RoleAfterBlock.body?.version === 1 && l3RoleAfterBlock.body?.active === true && dAfterBlock.body?.version === dBefore.body.version && dAfterBlock.body?.leaderId === ids.l3, { role: l3RoleAfterBlock.body, groupVersion: dAfterBlock.body?.version });
  const stale = await staff("PUT", `/v1/staff/applicants/${ids.l3}/role`, { role: "member", expectedVersion: 0, reason: "V5 stale version" });
  check("V5 stale version returns 409 role_conflict and keeps role YL v1", stale.status === 409 && stale.code === "role_conflict" && (await roleOf(ids.l3)).body?.role === "YL" && (await roleOf(ids.l3)).body?.version === 1, { status: stale.status, code: stale.code });
  // Staff role endpoint requires admissions; finance-only forbidden.
  const finance = await staff("PUT", `/v1/staff/applicants/${ids.l3}/role`, { role: "member", expectedVersion: 1, reason: "V5 finance must fail" }, "thyc182-finance");
  check("V5 finance-only Staff role change 403", finance.status === 403 && finance.code === "forbidden", { status: finance.status, code: finance.code });
  // THYC-114 flow: appoint replacement leader -> old leader auto-demoted in same transaction.
  const replaced = await staff("PUT", `/v1/staff/groups/${ids.d}/leader`, { applicantId: ids.r3, expectedGroupVersion: dBefore.body.version, reason: "V5 synthetic replacement leader" });
  check("V5/THYC-114 appoint replacement R3 succeeds 200 and group leader becomes R3", replaced.status === 200 && replaced.body?.leaderId === ids.r3 && replaced.body?.version === dBefore.body.version + 1 && replaced.body?.leaderActive === true, { status: replaced.status, code: replaced.code, leaderId: replaced.body?.leaderId, version: replaced.body?.version });
  const l3RoleAfter = await roleOf(ids.l3), r3RoleAfter = await roleOf(ids.r3);
  check("V5/THYC-114 former leader L3 auto-demoted member v2 inactive; R3 promoted YL active", l3RoleAfter.body?.role === "member" && l3RoleAfter.body?.version === 2 && l3RoleAfter.body?.active === false && r3RoleAfter.body?.role === "YL" && r3RoleAfter.body?.active === true && r3RoleBefore.body?.role === "member", { l3Before: l3RoleBefore.body, l3After: l3RoleAfter.body, r3Before: r3RoleBefore.body, r3After: r3RoleAfter.body });
  const blockedNew = await staff("PUT", `/v1/staff/applicants/${ids.r3}/role`, { role: "member", expectedVersion: r3RoleAfter.body.version, reason: "V5 new leader also protected" });
  check("V5 new active leader R3 direct demote also rejected 409 role_leader_conflict", blockedNew.status === 409 && blockedNew.code === "role_leader_conflict", { status: blockedNew.status, code: blockedNew.code });
}

const summary = { total: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length };
report.summary = summary;
await writeFile(`${OUT}/api-probe-evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
if (report.failures.length) process.exit(1);
