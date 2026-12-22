# THYC-182 API evidence — real API + isolated database, synthetic only

Tested heads (exact): API `7637c095582ac63d55ed942436a20790efc4cb06` (branch `fix/thyc-182-yl-demote-api`; second commit fixes AC6 SQL + MCP metadata), Web `9d209560da8ff5f9633370f01d591a2a3a2c6e34`.
Environment: API built from tested head on `127.0.0.1:55484`; isolated PostgreSQL 17.6 `registration_feature_test` on `127.0.0.1:55433`; synthetic fixtures only (`../web-evidence/seed-e2e.sql`). No production access/writes; no migration added (none required).

## HTTP evidence (`probe-api.mjs` → `api-probe-evidence.json`, 20/20 PASS)

Raw request/response pairs are stored in `api-probe-evidence.json` under `calls` (synthetic IDs only). Summary:

- V1/AC1: Staff `PUT /v1/staff/applicants/{P}/church` (sole leader cross-church dissolve + move into leader T's group B) → 200 `{source:null, dissolvedSourceGroupId:A, target:B(4 members, leader T), requiresNewChurchLetter:true}`.
  - P `/v1/staff/applicants/{P}/role` → `member`, version 2, selected true, staffOverride true, active false, manageGroups false.
  - T role → `YL`, version 1, active true, manageGroups true (unchanged).
  - Source group A `GET` → 404 `not_found` (dissolved).
  - P application remains Draft, version 2 (single church-change bump), profile church = Y.
- V3/AC3: P `GET /v1/registration/yl-access` → member selected/override, active false, no manageGroups; `GET /v1/yl/groups` → 403 `forbidden`; `POST /v1/yl/groups` → 403 `forbidden`. T `yl-access` → YL active and `GET /v1/yl/groups` → 200 containing group B.
- V2/AC2: Staff `POST /v1/staff/groups/move` leader L2 with `replacementLeaderId:R2` into group B → 200; source C stays active with leader R2 and 1 member; target B leader still T, member count 4→5. L2 role → `member` v2 inactive; R2 → `YL` active; T still YL v1. L2 YL list → 403.
- V5/AC5 + THYC-114: Staff direct `PUT /v1/staff/applicants/{L3}/role` member on active leader → 409 `role_leader_conflict`; role stays YL v1, group unchanged. Stale version → 409 `role_conflict`. Finance role → 403. Replacement appointment `PUT /v1/staff/groups/{D}/leader` R3 → 200 (leader R3, v2, leaderActive true); L3 auto-demoted `member` v2 inactive; R3 promoted `YL` v2 active; direct demotion of new leader R3 → 409 `role_leader_conflict`.

## DB readback (`verify-db.sh` → `db-verify.log`, 17/17 PASS)

- P/L2/L3 roles, versions, selected/staffOverride flags, single audit `applicant_role.set` with reason `ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม`, staff actor, version = user role_version.
- Dissolved A keeps historical `leader_id=P`, zero members, snapshot v2 keeps leaderId P and empty memberIds.
- Group B leader T YL v1 unchanged, 5 members, M1/M2 still member v1; group C active with leader R2; group D leader R3; zero active groups with non-YL leader; zero stale YL without active leadership.
- P application Draft v2, profile church Y; P current group B.

## Automated tests (`logs/`)

- `logs/go-vet.log` PASS; `logs/go-unit-tests.log` PASS (32 packages ok).
- `logs/go-db-tests.log` PASS on freshly migrated disposable DB: `TestRolesDatabase`, `TestGroupDatabase`, `TestGroupDissolveDatabase`, `./internal/httpserver`, `./internal/mcpserver`.
  - New/updated coverage: sole-leader dissolve demotion + audit/version + target leader unchanged; leader move with replacement demotion + replacement promotion; direct Staff leader demote rejected (`ErrLeadsGroup`/409 `role_leader_conflict`) with no version/audit change; replacement appointment demotes former leader; stale version 409 no change; injected audit failure mid-transaction rolls back role, membership, dissolve, application history and versions; replay rejected without second demotion/audit.

## Tare CONDITIONAL fixes on API `7637c095`

- **F-TARE-182-1 (Medium, AC6 SQL):** Q2 no longer selects non-existent `cg.name`; it joins `churchs cc ON cc.id = cg.church_id` and selects `cc.name AS current_group_church_name`. Q4 selects `g.church_id AS group_church_id` and drops the incorrect leader-profile church alias; uses psql variable `:'group_name'`. Validated on isolated synthetic PostgreSQL with `ON_ERROR_STOP=1`: Q1–Q5 execute with zero errors and return injected stale rows (`validate-reconcile-sql.sh`, `reconcile-sql-validation.log`, `RECONCILE_SQL_VALIDATION_PASS`).
- **Low MCP (a):** `set_group_leader` description now says the new leader is promoted to YL and former leader auto-demoted to member in the same transaction when no active group remains led (no more “does not silently downgrade”).
- **Low MCP (b):** `internal/mcpserver/errorCode` maps `applicantrole.ErrLeadsGroup` to `role_leader_conflict`; unit test `TestErrorCodeLeaderConflict` covers direct + wrapped errors.
- Re-run on `7637c095`: `go vet ./...` PASS; `go test ./...` PASS (32 packages); DB tests `applicantrole/groups/httpserver/mcpserver` PASS; API probe 20/20 PASS; DB readback 17/17 PASS. No HTTP endpoint behavior changed vs `0c620385`; Web PR #110 screenshots remain on Web `9d209560` (captured against API `0c620385`; API probe re-run on `7637c095`).

## Production reconciliation (AC6)

Read-only SQL + plan only: `../RECONCILE-PLAN.md` and `../reconcile-readonly.sql`. Not run against production; no production data modified. Any reconcile needs separate owner approval (Theo runs read-only first).
