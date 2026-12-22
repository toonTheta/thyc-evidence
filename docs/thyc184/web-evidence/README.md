# THYC-184 Web evidence

Card: THYC-184 — applicant submits without waiting for YL group/endorsement; YL follow-up shown as info; Staff approval gates unchanged.

Tested heads (exact):
- Web: `3151c8275eb2b2ae741fe672530e6d93053a1eac` — PR #111, branch `feat/thyc-184-applicant-submit-web`
- API: `e2dc6c3a4a5d6e7d1048c556c13a350c661671e5` — PR #70, branch `feat/thyc-184-applicant-submit-api`

Environment: Next.js production build from the tested Web head (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`), API binary built from the tested API head, isolated local PostgreSQL 17.6 `registration_feature_test` with migrations + `seed-e2e.sql`. Synthetic fixtures only; no production data or services touched.

## Real-app E2E (Playwright, Chromium)

Command: `node e2e.mjs` (after `reset-db.sh` which migrates, seeds, creates synthetic Staff accounts, starts API on 127.0.0.1:55484 and Web on 127.0.0.1:3075).

Result: `e2e-evidence.json` summary `total: 19, passed: 19, failed: 0, screenshots: 16`.

Flows exercised through the real UI + real API:
- Applicant A (`1840`): profile complete, Workshop seat held, receipt Passed; no group and no endorsement. Step 3 shows ready + enabled `ส่งใบสมัคร`; YL group/endorsement items appear only in a neutral info block. Submits via confirmation (`POST /v1/registration/submission` → 200 Submitted with `submissionBlockers: []`, full `blockers` keep `group_missing` + `endorsement_not_passed`, `ready: false`). After submit, step 3 shows terminal Submitted status + YL info. `/status` shows `ส่งแล้ว รอ Staff ตรวจ` + `ส่งใบสมัครแล้ว รอ Staff ตรวจ` and a non-blocking YL follow-up card (`ยังไม่มีกลุ่ม`, `ยังไม่มีจดหมายรับรอง`), applicant requirements only 3 ready items.
- YL B (`1841`): leader of draft group (`synthetic` 3 members). `/yl/groups` still shows draft group + 3 members + `เปิดกลุ่ม`; group detail still exposes `ยืนยันกลุ่ม` and `จดหมายรับรองของกลุ่ม` (YL tasks unchanged).
- Staff admissions (`thyc184-admissions`): `/staff/applicants/{A}/manage` after applicant submit shows `ส่งตรวจแล้ว`, checklist marks group + endorsement `(YL): ยังไม่ครบ`, approval blocker list `ยังอนุมัติไม่ได้ เพราะยังขาดรายการต่อไปนี้` names missing group/endorsement as YL work; final decision `อนุมัติใบสมัคร` radio disabled with missing-items list. Legacy `/staff/applicants/{A}` shows the new read-only readiness card with the same missing items.

## Screenshots (1440×900 and 390×844)

All 16 PNGs are in `shots/`; exact captions (page/state/viewport/tested SHAs) are in `e2e-evidence.json` → `screenshots[]`:

| Files | State |
|---|---|
| `01/02-applicant-step3-ready-{1440,390}.png` | Applicant step 3 before submit: ready, submit enabled, only YL follow-up info (no blocking alert) |
| `03/04-applicant-step3-submitted-{1440,390}.png` | Applicant step 3 after submit: Submitted status + YL follow-up info |
| `05/06-applicant-status-submitted-{1440,390}.png` | `/status` overview after submit: `ส่งแล้ว รอ Staff ตรวจ` |
| `07/08-applicant-status-yl-followup-{1440,390}.png` | `/status` non-blocking YL follow-up card (group/endorsement) |
| `09/10-yl-groups-draft-{1440,390}.png` | YL `/yl/groups` draft group still listed with management entry |
| `11/12-staff-manage-missing-items-{1440,390}.png` | Staff manage completeness checklist + missing approval items with YL ownership |
| `13/14-staff-manage-approval-blocked-{1440,390}.png` | Staff final decision disabled + missing-items list |
| `15/16-staff-applicant-detail-readiness-{1440,390}.png` | Staff v2.2 applicant detail readiness card |
| `17/18-applicant-status-new-church-only-{1440,390}.png` | /status YL follow-up new-church letter only: single endorsement row, mobile wraps cleanly |
| `19/20-applicant-status-ineligible-new-church-{1440,390}.png` | /status YL follow-up ineligible group + missing endorsement + new-church letter |
| `21/22-applicant-step3-endorsement-pending-scan-ready-{1440,390}.png` | Step 3 ready with only YL endorsement pending scan: no finance scan note, YL follow-up info |
| `23/24-applicant-step3-endorsement-pending-scan-submitted-{1440,390}.png` | Step 3 Submitted with only YL endorsement pending scan: normal finance status, YL follow-up info |

Screenshots were visually reviewed (desktop/mobile); no horizontal overflow on 390 checked in E2E; runtime `pageerror` count 0 across applicant/YL/Staff contexts.

## Gates on tested Web head `3151c827` (logs in `logs/`)

- `npm run ds:check` PASS
- `npm run lint` PASS (0 errors; 1 pre-existing warning `import/no-anonymous-default-export` in `src/modules/staff/services/operations/index.ts`)
- `npm run typecheck` PASS
- `npm test` PASS — 101 test files / 775 tests (plus tooling specs)
- `npm run test:visual` PASS — 37/37 (updated Staff applicant-detail `1440.png` baseline for the intentional readiness card)
- production build PASS (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`)

## Vera Design QA CONDITIONAL fixes on `3151c827` (same PR #111 branch, new head)

Vera Design QA on `fe3b6458` = CONDITIONAL (P1 + P2 must-fix); both fixed on `3151c827`:
- **P1 /status new-church follow-up:** merged new-church requirement into the single endorsement row (no duplicate endorsement label); mobile info rows stack label/status at ≤640px so long Thai statuses wrap under the full-width label without collapsing. E2E 390 checks label width ≥150px and row height <150px for both new-church-only and ineligible+missing+new-church payloads.
- **P2 step 3 endorsement pending scan:** `SubmissionSummary` finance scan-pending status/note/hint uses only `receiptPendingScan`; YL `endorsementPendingScan` is shown as neutral follow-up info `จดหมายรับรองจาก YL ของกลุ่มกำลังรอตรวจไฟล์ (ไม่บล็อกการส่งใบสมัคร)`. Added unit tests for ready + submitted states and real-app E2E route-fixture screenshots 21–24.
- Re-ran on `3151c827`: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test **101 files / 775 tests** PASS, visual 37/37 PASS, build PASS; real-app E2E **28/28** with **24 screenshots** (16 real-flow + 8 new edge-state fixtures at 1440×900 + 390×844); API unchanged `e2dc6c3a` probe 15/15 + DB 18/18.

## Mise Design QA PASS polish on `3151c827`

- Disabled approve radio stays unselected while approval is not ready (effective action null); Staff can only choose reject until strict readiness returns; unit test added.
- Copy clarified with “ส่วน” before Staff in step 3, /status, RetentionStatus.
- Shot 02/04 recaptured so the ready/status content is fully visible below the mobile sticky stepper.
- Shots 15/16 renamed/captioned as v2.2 Staff applicant detail readiness (no “legacy” wording).
- Re-ran on `3151c827`: ds:check, lint 0 errors (1 pre-existing warning), typecheck, test 101 files / 775 tests, visual 37/37, build; E2E 28/28 with 24 screenshots; API probe 15/15 + DB 18/18 (API unchanged `e2dc6c3a`).

## Paired API update (Tare F-TARE-184-1)

- API PR #70 moved to `e2dc6c3a4a5d6e7d1048c556c13a350c661671e5` fixing edit-transition completeness for Submitted applications without endorsement. App runtime was later updated on Web `3151c827` for Vera fixes; E2E 28/28 (24 screenshots) was re-run with Web `3151c827` / API `e2dc6c3a`.

## Notes / limits

- No merge/deploy/production writes; synthetic data only.
- Real E2E uses a synthetic seeded receipt row + local dummy S3 config so `GET /v1/registration/documents` lists the existing receipt; no real upload/scan or external storage was invoked.
- `seed-e2e.sql`, `e2e.mjs`, `e2e-evidence.json`, `e2e-run.log`, `shots/`, `logs/` are covered by `SHA256SUMS`.
