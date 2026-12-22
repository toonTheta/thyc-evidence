# THYC-184 Dev Result

Status: done (PRs ready for independent review; no merge/deploy/prod writes)

Result: Applicant can submit without YL group/endorsement while Staff approval gates and THYC-151 pending-scan behavior stay unchanged.

## Heads / PRs

- **Web PR #111** https://github.com/Thai-YC/registration-web/pull/111 — branch `feat/thyc-184-applicant-submit-web` — head `3151c8275eb2b2ae741fe672530e6d93053a1eac` (fresh from Web main `7e0b5ea9`; 3 commits: feature + visual baseline + Mise PASS polish)
- **API PR #70** https://github.com/Thai-YC/registration-api/pull/70 — branch `feat/thyc-184-applicant-submit-api` — head `e2dc6c3a4a5d6e7d1048c556c13a350c661671e5` (fresh from API main `91aa028a`; 2 commits: feature + Tare F-TARE-184-1 edit-transition fix)

## Tare transactional/DB review CONDITIONAL fix on API `e2dc6c3a` (Web `3151c827` paired)

Tare review on API `7c588231`: core scope independently PASS (submit without group/endorsement; draft/ineligible/eligible/non-current-new-church letter cases; fields/422 envelope; THYC-151 pending scan with no fabricated scan job; Staff approval 422 with zero mutation/no email in 4 scenarios; positive full-YL approval succeeds; idempotency/version/concurrency; YL follow-up after submit). One Medium finding **F-TARE-184-1** fixed on new API head `e2dc6c3a4a5d6e7d1048c556c13a350c661671e5`:
- `internal/application/state.go` edit transition used `Facts.Complete()` (requires YL `LetterVersion`), so a complete profile save or Workshop `Replace` on a Submitted application without endorsement flipped `Submitted` → `Changes requested`, forcing resubmit/blocking Staff approval. Now uses `Facts.ApplicantComplete()` (profile, receipt, Workshop), preserving `KeepSubmitted`.
- Regression test `complete edit after submit without endorsement keeps Submitted` in `internal/submission/thyc184_integration_test.go`: complete profile edit keeps Submitted and invalidates only admissions; complete Workshop `Replace` keeps Submitted and updates selection; readiness remains Submitted with `submissionBlockers: []`, full blockers group/endorsement, `ready: false`; incomplete applicant-owned edit still flips to `Changes requested`.
- Docs updated in `docs/submission-and-staff-documents.md`. Re-run on `e2dc6c3a`: go vet PASS, go test ./... PASS (32 packages), DB packages application/submission/admissionsreview/httpserver/mcpserver + applicantview isolated schema PASS; real API probe 15/15, DB readback 18/18, paired Web E2E 28/28 with 24 screenshots recaptured against API `e2dc6c3a`. Tare report: `Shared/THYC-184-review-tare/REPORT.md`.

## What changed

### API (`e2dc6c3a`)

- `submission.Result` adds `submissionBlockers []string` (applicant-owned subset) and keeps all existing fields/invariants: `blockers`, `ready`, `canSubmit`, `requirements`, `group`, `retention`. `blockers`/`ready` remain full Staff-approval readiness; `canSubmit` follows `submissionBlockers` only.
- Applicant-owned blockers: `profile_incomplete`, `receipt_not_passed`, `workshops_incomplete`, `application_expired`, `application_locked`, `reservation_expired`. YL follow-ups excluded from submit: `group_missing`, `group_not_confirmed`, `group_ineligible`, `endorsement_not_passed` (new-church letter remains part of endorsement readiness for Staff).
- `application.Facts.ApplicantComplete()` = profile + receipt + Workshop. Submit transition uses it; `ApplyLocked` submit-time scan validation checks receipt only (strict when Passed, verified pending-scan replacement path preserved as provisional). Review/approve still validate endorsement + receipt strictly; Staff approval still requires full `ready.Ready` (confirmed eligible group, Passed endorsement, Passed receipt, passed reviews) and returns `422 application_incomplete` with zero state mutation.
- `POST /v1/registration/submission` 422 keeps `blockers` + `submission` envelope and adds `submissionBlockers`; top-level `blockers` lists applicant-owned reasons while `submission.blockers` keeps full readiness.
- Docs updated: `docs/submission-and-staff-documents.md`, `docs/endorsements-retention.md`, `docs/applicant-status-and-staff-detail.md`; MCP `get_submission` / `submit_application` descriptions updated.
- New/updated tests: `internal/submission/thyc184_integration_test.go` (`TestApplicantSubmitWithoutGroupOrEndorsement`), `internal/admissionsreview/thyc184_integration_test.go` (`TestApprovalStillRequiresGroupAndEndorsement`), updated `internal/submission/provisional_integration_test.go` legacy-endorsement expectation for YL-only blocker classification.

### Web (`3151c827`)

- `SubmissionSummary`: uses `submissionBlockers` (with safe fallback for old payloads) for wait/blocker alerts and disabled state; YL group/endorsement/new-church items render in neutral info aside `สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ` with note they do not block submit; submit stays enabled when only YL gaps remain. `endorsement_not_passed` no longer triggers failed-evidence state (only receipt evidence failure does).
- `ApplicationStatusPage` (`/status`): requirements card now shows applicant-owned items (profile, receipt, Workshop); new non-blocking YL follow-up card lists group/endorsement gaps; Submitted pending-scan message only triggered by receipt pending scan (endorsement pending scan no longer implies finance pending).
- `RetentionStatus`: copy reflects YL responsibility; group/new-church items no longer applicant blockers.
- Staff: `ApplicantDetail`/`ApplicationDecision` checklist includes `กลุ่มยืนยันและผ่านเงื่อนไข (YL)`, missing approval items list with YL ownership, approval radio disabled until strict readiness (`ready`, no blockers, group requirements true); v2.2 `StaffApplicantDetail` adds read-only `ความพร้อมก่อนอนุมัติ` card with same missing items.
- Types/specs/snapshot updated; helper `src/modules/staff/utils/applicationBlockers/index.ts` maps blocker codes to Thai labels + owner (applicant/YL/system).

## Vera Design QA CONDITIONAL fixes on Web `3151c827` (same PR #111 branch, new head)

Vera Design QA on `fe3b6458` + API `e2dc6c3a` = CONDITIONAL (P0 0, P1 1, P2 1, P3 3 pre-existing); both must-fix Web UI defects fixed on `3151c827`:
- **P1 (/status YL new-church follow-up):** merged new-church requirement into the single endorsement row (one label, no duplicate); mobile info rows (≤640px) stack status under the full-width label so long Thai statuses wrap naturally instead of collapsing the label to a one-character column. Unit tests cover new-church-only and ineligible+missing+new-church payloads; real-app E2E 390 measures label width ≥150px, row height <150px, duplicate label count 1 for both payloads.
- **P2 (step 3 finance scan-pending vs YL endorsement pending scan):** `SubmissionSummary` finance scan-pending status/hint/note now depends only on `receiptPendingScan`; YL `endorsementPendingScan` is neutral follow-up info `จดหมายรับรองจาก YL ของกลุ่มกำลังรอตรวจไฟล์ (ไม่บล็อกการส่งใบสมัคร)`. Unit tests cover ready + Submitted; E2E route-fixture screenshots 21–24 validate no finance scan-pending wording when receipt is Passed.
- Re-ran on `3151c827`: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test 101 files/775 tests PASS, visual 37/37 PASS, build PASS; E2E **28/28** with **24 screenshots** (16 real-flow + 8 new edge-state fixtures at 1440×900 + 390×844, no overflow at 390); API unchanged `e2dc6c3a` probe 15/15, DB 18/18. Vera report: `Shared/THYC-184-review-vera-20261222/DESIGN-QA-THYC-184-fe3b6458.md`. Tare re-review on API `e2dc6c3a` = PASS (F-TARE-184-1 CLOSED, 33 packages/365 DB checks). Pending Vera re-check on new Web head + owner merge approval.

## Mise Design QA PASS polish on Web `3151c827` (same PR/branch, new head)

Mise Design QA verdict on `dc5eaf51` = PASS with 4 non-blocking suggestions; all 4 applied cleanly per Gordon on `3151c827`:
- Disabled approve radio no longer shows a gray selected dot when approval is not ready: decision radios stay unselected until Staff picks reject; added unit test `leaves decision radios unselected when approval is not ready...`.
- Follow-up copy adds “ส่วน” before Staff in step 3 `followUpNote`, `/status` `ylFollowUpNote`, and `RetentionStatus` `ylFollowUp` to avoid “ใบสมัครของคุณ Staff” misread.
- Shot 02 (390 ready) recaptured with extra scroll offset so “พร้อมส่งใบสมัครแล้ว” is fully visible below the sticky stepper; shot 04 recaptured consistently.
- Captions/files 15–16 no longer call `/staff/applicants/:id` legacy; now named v2.2 applicant detail readiness (`15-staff-applicant-detail-readiness-1440.png`, `16-staff-applicant-detail-readiness-390.png`).
- Gates re-run on `3151c827`: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test 101 files/775 tests PASS, visual 37/37 PASS, build PASS; real-app E2E 28/28 with 24 recaptured screenshots; API probe 15/15 + DB 18/18 on unchanged API `e2dc6c3a`. Mise report: `Shared/THYC-184/MISE-DESIGN-QA-dc5eaf51.md`.

## Verification Matrix (all rows run on final heads)

- **V1 / AC1:** Synthetic A (complete profile, Workshop seat, Passed receipt; no group/endorsement) — step 3 ready + enabled submit + no blocking alert; real UI POST → 200 Submitted; API probe checks 1–5; DB readback A Submitted v5. Evidence: E2E checks + shots 01/02; `api-evidence/api-probe-evidence.json`; `web-evidence/e2e-evidence.json`.
- **V2 / AC2:** Synthetic B (draft group 3 members, no endorsement) — GET `canSubmit: true`, `submissionBlockers: []`, full blockers `group_not_confirmed` + `endorsement_not_passed`, ready false; UI no group/endorsement blocking alert (A flow has no group too; B API probe); integration tests cover draft/ineligible groups. Evidence: API probe B checks; integration tests; shots 01/02/09/10.
- **V3 / AC3:** A `/status` shows `ส่งแล้ว รอ Staff ตรวจ` + `ส่งใบสมัครแล้ว รอ Staff ตรวจ` and YL follow-up card as info, not failure; step 3 after submit shows terminal status + YL info. Evidence: E2E checks + shots 03–08.
- **V4 / AC4:** YL `/yl/groups` still shows draft group + `เปิดกลุ่ม`; group detail still has `ยืนยันกลุ่ม` + `จดหมายรับรองของกลุ่ม`. Staff detail/manage shows missing group/endorsement with YL ownership; approve radio disabled; real Staff approve returns 422 `application_incomplete` with no state change. Evidence: E2E checks + shots 09–16; API probe Staff checks; `TestApprovalStillRequiresGroupAndEndorsement`.
- **V5 / AC5:** C (no receipt/Workshop) GET `canSubmit: false`, `submissionBlockers` receipt/workshops; POST 422 top-level applicant-owned blockers; integration test applicant-owned blockers; THYC-151 pending-scan receipt without group/endorsement submits 200 and creates no scan job/fabricated evidence. Evidence: API probe C checks; `TestApplicantSubmitWithoutGroupOrEndorsement`; `TestProvisionalSubmitScanGateAndReplacement` still passing.
- **V6 / AC6:** A submit updates application status/version/history/audit once; idempotent replay returns original; reused requestId diff version 409 `request_conflict`; stale version 409 `version_conflict`; DB readback shows group/document/seat/role/deadline unchanged (A no group membership, only original draft group unchanged, receipt file unchanged, no endorsement file, seats unchanged, one submission request row). Evidence: API probe + `verify-db.sh` 18/18; integration test DB diff asserts.
- **V7 / AC7:** Web gates on `3151c827`: ds:check PASS, lint 0 errors/1 pre-existing warning, typecheck PASS, test 101 files/775 tests, visual 37/37, production build PASS; E2E 28/28 with 24 screenshots 1440×900 + 390×844, captioned with page/state/viewport/tested SHAs, embedded inline in Web PR #111 and sent to Rhea for Jira. API gates on `e2dc6c3a`: vet PASS, unit 32 packages PASS, DB packages application/submission/admissionsreview/httpserver/mcpserver/applicantview PASS. Logs in `api-evidence/logs/` and `web-evidence/logs/`.

## Evidence index

- API: `api-evidence/README.md`, `probe-api.mjs`, `api-probe-evidence.json`, `probe-api-run.log`, `verify-db.sh`, `db-verify.log`, `logs/`, `SHA256SUMS`.
- Web: `web-evidence/README.md`, `e2e.mjs`, `e2e-evidence.json`, `e2e-run.log`, `seed-e2e.sql`, `shots/` (16 PNG), `logs/`, `SHA256SUMS`.
- Hosted copy: `docs/thyc184/` in `toonTheta/thyc-evidence`; PR comments updated with hosted raw URLs + inline captions.

## Notes / limits

- Screenshots use synthetic seeded receipt row + local dummy S3 config so the existing receipt lists; no real upload/scan/external storage.
- No merge, tag, deploy, production reads/writes, migrations, or reconcile actions performed.
- Pending independent reviews (Tare/Mara functional, Mise/Vera design) and owner merge approval.
