# THYC-184 API evidence

Card: THYC-184 — applicant submit only checks applicant-owned prerequisites; YL group/endorsement follow-ups stay in full Staff approval readiness; Staff approval strict/unchanged; THYC-151 pending-scan preserved; response fields preserved (additive `submissionBlockers`).

Tested head (exact):
- API: `7c588231f50106c9c2052be0fb4c324f5d8c37dd` — PR #70, branch `feat/thyc-184-applicant-submit-api`
- Paired Web tested in E2E: `fe3b645825a30a85b8ce492cf45967d61e8e55e6` — PR #111

Environment: registration-api built from tested head, isolated local PostgreSQL 17.6 `registration_feature_test` with migrations + `web-evidence/seed-e2e.sql`. Synthetic fixtures only; no production reads/writes.

## Real API probe

Command: after reset/seed + API start, `node probe-api.mjs` (`probe-api-run.log`).
Result: `api-probe-evidence.json` summary `total: 15, passed: 15, failed: 0`.

Checks covered:
- A (complete profile + held Workshop seat + Passed receipt; no group, no endorsement): `GET /v1/registration/submission` → `canSubmit: true`, `ready: false`, `submissionBlockers: []`, full `blockers` include `group_missing` + `endorsement_not_passed`, `requirements` profile/receipt/workshops true and endorsement/group false.
- A `POST /v1/registration/submission` → `200` `Submitted`, version 4→5, `canSubmit: false`, `ready: false`, `submissionBlockers: []`, full blockers still include YL items.
- Idempotent replay same `requestId` + expectedVersion 4 → `200` original Submitted v5; same requestId with version 5 → `409 request_conflict`; stale expectedVersion new requestId → `409 version_conflict`.
- `/v1/registration/status` after submit → Submitted, YL blockers visible, `submissionBlockers: []`, `ready: false`.
- B (draft group 3 members, no endorsement): GET submission → `canSubmit: true`, `submissionBlockers: []`, full `blockers` include `group_not_confirmed` + `endorsement_not_passed`, `group.status: draft`, `ready: false`.
- C (profile complete, no receipt/Workshop in draft group): `canSubmit: false`, `submissionBlockers` = `receipt_not_passed`, `workshops_incomplete`; POST → `422 application_incomplete` with top-level `blockers` = applicant-owned subset only and `submission.submissionBlockers` present.
- Staff admissions `GET /v1/staff/applicants/{A}` → Submitted, `ready: false`, blockers group/endorsement, requirements group false/endorsement false.
- Staff `POST /v1/staff/applicants/{A}/approve` → `422 application_incomplete`; subsequent detail still Submitted same version with Pending admissions/finance (zero state change).

## DB readback

Command: `./verify-db.sh` → `db-verify.log` summary `DB_VERIFY total=18 pass=18 fail=0`.
Checks: A Submitted v5 snapshot/journal/audit once at v5; C no submit history; B no submit audit; A has no group membership; only original draft group exists unchanged (draft v1 leader B, 3 members); A receipt file unchanged current/Passed/activated and no endorsement file created; A/B Workshop seats unchanged; deadline unchanged; roles/church_letter_required unchanged; A submission request row recorded once (replay did not duplicate).

## Go gates on tested API head `7c588231` (logs in `logs/`)

- `go vet ./...` PASS (`go-vet.log`)
- `go test ./... -count=1` PASS — 32 packages (`go-unit-tests.log`)
- DB integration packages PASS on isolated PostgreSQL 17.6 (`go-db-tests.log`):
  - `internal/application`, `internal/submission`, `internal/admissionsreview`, `internal/httpserver`, `internal/mcpserver` on `registration_feature_test` public schema
  - `internal/applicantview` on isolated schema `avtest` (`search_path=avtest`)
- New tests:
  - `internal/submission/TestApplicantSubmitWithoutGroupOrEndorsement` — applicant-owned blockers; no group, draft group, confirmed ineligible group with no endorsement; pending-scan receipt without group/endorsement (THYC-151); idempotency/version conflict/audit/DB diff invariant.
  - `internal/admissionsreview/TestApprovalStillRequiresGroupAndEndorsement` — approval denied `ErrIncomplete` with zero state mutation for no group and draft group.
  - Updated `TestLegacyEndorsementChurchChangeNotProvisional` for YL-only blocker classification.

## Contract notes

- `submission.Result` keeps all existing fields (`blockers`, `ready`, `canSubmit`, `requirements`, `group`, `retention`, etc.) and adds `submissionBlockers` (applicant-owned subset). `blockers`/`ready` remain the strict Staff approval readiness view; `canSubmit` and POST gate follow `submissionBlockers` only.
- 422 `application_incomplete` keeps `blockers` + `submission` envelope and adds `submissionBlockers`; top-level `blockers` lists applicant-owned reasons, while `submission.blockers` retains the full readiness list.
- Application layer: submit transition uses `Facts.ApplicantComplete()` (profile, receipt, Workshop); apply-time scan validation for submit checks only the receipt; `approve`/`review-admissions` still validate endorsement and receipt strictly and `approve` still requires full `ready.Ready`.

No merge/deploy/production writes. `SHA256SUMS` covers `probe-api.mjs`, `api-probe-evidence.json`, `probe-api-run.log`, `verify-db.sh`, `db-verify.log`, `logs/`.
