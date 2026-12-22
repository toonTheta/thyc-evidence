# THYC-182 Dev Result — auto-demote former YL leaders (absorbs THYC-114)

**Status: done — Web PR #110 `9d209560da8ff5f9633370f01d591a2a3a2c6e34` (second commit addressing Mise Conditional fixes) + API PR #69 `7637c095582ac63d55ed942436a20790efc4cb06` (second commit: Tare AC6 SQL + MCP fixes), ready for independent review; no merge/deploy; no production read/write.**

## Result

- **API (`7637c095`, 11 files):** one role/leader rule:
  - In the same transaction that a leader is replaced (`Leader` endpoint / `move` with replacement), moved as a member into another group (`Move`), or dissolved as a sole leader (`ChangeChurch` dissolve branch), the former leader is demoted `YL -> member` with `role_version + 1` and audit `applicant_role.set` reason `ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม` when no active group still points to them as leader. Replacement/new leader keeps/gets YL via existing promote rule. Target/destination leader unchanged. Dissolved group keeps historical `leader_id`; zero members; version snapshot intact.
  - **THYC-114 absorbed (Gordon-approved single rule, safest variant without migration):** Staff direct `YL -> member` on a user who still leads an active group is rejected `409 role_leader_conflict` (`ErrLeadsGroup`), role/group/audit unchanged. Staff must appoint a replacement leader (old leader auto-demoted atomically) or move/dissolve the group through the audited group flow. `member -> YL` never appoints a leader automatically. `docs/groups.md` and MCP `set_applicant_role` description updated. **No migration required.**
  - `ApplicantRole` YL authorization stays DB-authoritative (`role=YL && canonical church`); after demotion `yl-access` reports member/inactive/manageGroups false and YL routes return 403.
- **Web (`9d209560`, 8 files):** `RoleSelection` shows the YL entry only when server `active && role==="YL" && capabilities.manageGroups`; workspace header account detail reflects loaded access (`สมาชิกทั่วไป` for demoted member, `ผู้นำกลุ่ม` for active YL) via optional `onAccess`; Staff `ApplicantRole` maps `role_leader_conflict` to Thai explanation and keeps current role. Shared `AppShell` tone default untouched (Staff/YL unchanged).
- **Production reconciliation (AC6):** read-only only — `Shared/THYC-182/RECONCILE-PLAN.md` + `reconcile-readonly.sql` (Q1–Q5 counts/affected lists/owner case lookup). **Not executed on production; no prod writes.** Theo/owner may run read-only separately; any reconcile needs separate owner approval.
- **Out of scope preserved:** group size 3–5 rules, approval/seat/expiry, documents/applications/workshops, no auto appointment of a new leader without existing flow, no deploy/merge.

## Evidence

- PRs: Web https://github.com/Thai-YC/registration-web/pull/110 · API https://github.com/Thai-YC/registration-api/pull/69
- Local evidence: `Shared/THYC-182/api-evidence/` (probe script, 20/20 checks JSON with raw request/response, DB verify 17/17, logs) and `Shared/THYC-182/web-evidence/` (Playwright real-app E2E 20/20, 12 screenshots 1440×900 + 390×844, `e2e-evidence.json`, logs, synthetic seed); read-only reconcile plan/sql in `Shared/THYC-182/`.
- Hosted evidence copy: `docs/thyc182/` in evidence repo (PR comments embed captioned screenshots pinned to the hosted evidence commit; this Dev Result is at the latest hosted commit).

## Verification Matrix on tested heads

| ID | Check / AC | Result | Evidence |
| --- | --- | --- | --- |
| V1 | AC1 sole leader cross-church dissolve+move into target group | PASS | Real API `PUT /v1/staff/applicants/{P}/church` 200; P `member` v2 selected/override/inactive; audit `applicant_role.set` staff reason exact once; A dissolved 404 keeps leader_id P + snapshot; P in B; target leader T stays YL v1; P Draft v2/profile church Y. DB readback 17/17. |
| V2 | AC2 leader move with replacement leader | PASS | Real API `POST /v1/staff/groups/move` with replacement R2 200; C active leader R2 member 1; L2 `member` v2; R2 `YL` active; target B leader T unchanged; B 5 members. |
| V3 | AC3 demoted member applicant/YL views + YL API 403 | PASS | Web screenshots 01–04 at 1440/390: no “เข้าสู่พื้นที่ YL”, role card `สมาชิกทั่วไป · บันทึกบทบาทแล้ว…`, `/yl` header `สมาชิกทั่วไป` + unavailable note, no manage link; API `yl-access` member inactive; `GET/POST /v1/yl/groups` 403 `forbidden`. |
| V4 | AC4 group/member/application preservation | PASS | DB verify: B leader T YL v1 unchanged, 5 members, M1/M2 member v1; P application Draft v2; target leader T active YL still sees YL entry/workspace (screenshots 05–06); Staff group B shows leader + 5 members (07–08). |
| V5 | AC5 version mismatch / retry / rollback + THYC-114 guard | PASS | Integration DB tests: injected audit failure on demote rolls back role/membership/dissolve/application history/version; stale version 409/conflict no role/group change; replay rejected without duplicate demote/audit; direct Staff leader demote 409 `role_leader_conflict` no change; replacement appointment auto-demotes former leader; new leader also protected; finance 403. Web Staff guard screenshots 09–10. |
| V6 | AC6 production read-only query + reconcile plan | PASS (artifact only, prod not run) | `RECONCILE-PLAN.md` + `reconcile-readonly.sql` Q1–Q5. Not executed on production per scope; owner/Theo may run read-only; reconcile needs owner approval. |
| V7 | AC7 Web 390/1440, a11y/focus, no UUID leak, gates | PASS | 10 real screenshots 1440×900 + 390×844, no horizontal overflow, buttons/radios accessible labels, error alert visible; Web ds:check/lint (0 errors, 1 pre-existing warning)/typecheck/test 101 files 769 tests/test:visual 37/37/build PASS; API vet/test 32 packages PASS + DB tests applicantrole/groups/httpserver/mcpserver PASS. |

## Mise Design QA CONDITIONAL fixes on Web `9d209560` (API `0c620385` unchanged)

- **Fix 1 — 409 state no conflicting signals:** `role_leader_conflict` now resets the radio to current role (YL), clears the reason and disables resubmit; alert renders as strong title for mobile scanning. Unit test asserts YL checked / member unchecked / reason empty / submit disabled; screenshots 09/10 recaptured at 1440/390 show YL selected, empty reason, disabled button and strong Thai alert while role remains YL · v2.
- **Fix 2 — neutral `/yl` header on access error:** `App` maps `onAccess(null)` to `ตรวจสอบสิทธิ์ไม่สำเร็จ` (callback stabilized with `useCallback`); access-failure state shows “โหลดบทบาทไม่สำเร็จ กรุณาลองใหม่” + reload. Unit test asserts header is neither `สมาชิกทั่วไป` nor `ผู้นำกลุ่ม`; screenshots 11/12 recaptured at 1440/390 show neutral header (desktop) / hidden account detail (mobile) with error content and no member label.
- Gates rerun on `9d209560`: ds:check/lint 0 errors/typecheck/test 101 files 769 tests/test:visual 37/37/build PASS; E2E 20/20; API probe 20/20; DB readback 17/17. Non-blocking suggestions (staffOverride wording, legacy Staff radio layout/duplicate heading, auth-error alert) remain out of scope/tracked separately; Alert title was applied to the 409 message.

## Tare transactional/DB review CONDITIONAL fixes on API `7637c095` (Web `9d209560` unchanged)

- **F-TARE-182-1 (Medium AC6 artifact):** fixed `reconcile-readonly.sql` Q2 to join `churchs cc ON cc.id = cg.church_id` and select `cc.name AS current_group_church_name` (previously non-existent `cg.name`); Q4 now selects `g.church_id AS group_church_id` and uses psql variable `:'group_name'`. Validated on isolated synthetic PostgreSQL with `ON_ERROR_STOP=1`: Q1–Q5 zero errors, Q2 returns stale YL member with joined group church name, Q3/Q4 return active group with non-YL leader and `g.church_id` 9822 (`api-evidence/validate-reconcile-sql.sh`, `reconcile-sql-validation.log`, `RECONCILE_SQL_VALIDATION_PASS`). `RECONCILE-PLAN.md` updated with validation note.
- **Low MCP (a):** `set_group_leader` tool description updated to state new leader promoted to YL and former leader auto-demoted to member in same transaction when no active group remains led.
- **Low MCP (b):** `errorCode(applicantrole.ErrLeadsGroup)` now returns `role_leader_conflict`; unit test `TestErrorCodeLeaderConflict` covers direct/wrapped.
- Re-run on `7637c095`: go vet PASS; go test ./... PASS (32 packages); DB tests applicantrole/groups/httpserver/mcpserver PASS; API probe 20/20; DB readback 17/17. No HTTP endpoint behavior changed; Web screenshots remain on Web `9d209560` captured with API `0c620385` (API probe re-run 20/20 on `7637c095`). No production reads/writes; reconcile still unexecuted on production.

## Independent review status (updated 2026-12-22)

- **Vera Design QA PASS on Web `9d209560`:** P0 0 / P1 0 / P2 0 / P3 4 pre-existing/out-of-scope; both Mise must-fixes verified (409 resets YL checked/member unchecked/reason cleared/submit disabled + strong alert + recovery succeeds; `/yl` access-error header neutral `ตรวจสอบสิทธิ์ไม่สำเร็จ`, single GET, retry recovers header to `ผู้นำกลุ่ม`); prior AC3/AC4 applicant/YL states, role_conflict reload and finance-only Staff regression pass. Independent QA 102/102 (51/viewport) at 1440×900 + 390×844; gates ds 5/5, lint 0 errors, typecheck, test 101 files/769 tests, visual 37/37, build; CI SUCCESS MERGEABLE/CLEAN; web evidence SHA 23/23, E2E 20/20, DEV-RESULT byte-identical pin `7b77b5f7`, PR comment `7944139900` 12 inline images. Report `Shared/THYC-182-review-vera-20261222/DESIGN-QA-THYC-182-9d209560.md` + `verdict-9d209560.json` + `SHA256SUMS` 38/38 + `checks/qa-182.json` + `raw/` 24 PNGs.
- Pending: Tare re-check on API `7637c095` (CONDITIONAL fixes committed), Mara re-check on API `7637c095` + Web `9d209560`, Mise delta on Web `9d209560`, owner merge approval. No merge/deploy/prod writes.

## Notes / limits

- No new migration: current schema (`registration_groups_active_owner` CHECK requires active leader) is kept; legacy THYC-114 groups with no eligible replacement member need owner decision/migration separately (documented in reconcile plan).
- Production existing stale rows are not auto-fixed by deploy; reconcile is separate and read-only assessment is ready for Theo/owner.
- Local isolated evidence only (not deployed); no QA/design self-approval — independent reviews by reviewer team requested via Gordon.
- Known non-blocking: lint pre-existing warning in `src/modules/staff/services/operations/index.ts` untouched; Web `/yl` workspace note for demoted member is the existing unavailable text with header detail corrected.
