# THYC-180 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: All three applicant registration steps use the same horizontal top stepper 1 → 2 → 3; vertical sidebar stepper removed; navigation, status, validation, draft, Workshop, receipt and API behavior unchanged; mobile sticky preserved below the fixed header.

## Head / PR

- **Web PR #112** https://github.com/Thai-YC/registration-web/pull/112 — branch `fix/thyc-180-horizontal-stepper-web` — head `4ca99e8a7e4d7970c2c9b60e266d43ef52f877c3` (fresh from Web main `5130904b`)
- CI: Lint, typecheck, test SUCCESS; OPEN/MERGEABLE/CLEAN
- Web-only card: no API, database, migration, permission or deploy changes; synthetic isolated data only.

## What changed

- `src/modules/registration/components/RegistrationEditor/index.tsx`:
  - Removed `aside.steps-panel` / `.registration-stepper` vertical stepper for steps 1–2.
  - Rendered one shared top horizontal `step1-stepper` nav (`data-step-sticky`, `aria-label="ขั้นตอนการสมัคร"`, `aria-current="step"` on active step, single polite live region) inside the same editorial `.shell` for steps 1, 2 and 3.
  - Preserved step 1 hero/formIntro and step 2/3 headers, existing `application-content` wrappers, WorkshopSelection, DocumentUpload, SubmissionSummary, hidden mounted state, footers and all handlers/save/submit logic unchanged.
- `src/modules/registration/components/RegistrationEditor/step1.module.css`: mobile `.stepperNav` sticky pinned at `top: 58px` (below fixed 58px AppShell header), z-index 35, full-width solid canvas bar with subtle bottom border, 44px+ targets; reduced-motion rule unchanged.
- Tests: `index.spec.tsx` updated old `.steps-panel` selectors and added explicit test asserting the same single top horizontal stepper (order/labels/current/above content/no aside) on all 3 steps; `styles.spec.ts` replaced stale aside sticky expectations with shared top stepper + mobile sticky-below-header CSS assertions.

## Verification Matrix (all rows run on tested head `4ca99e8a`)

- **V1 / AC1 (step 1):** one horizontal top stepper at 1440×900 + 390×844, order ข้อมูลทั่วไป → เลือก Workshop → ใบเสร็จสมัครค่าย, current=1, no aside/vertical duplicate, no overflow. Evidence: E2E checks 37/37; shots 01/02; `e2e-evidence.json`.
- **V2 / AC1 (step 2 Workshop):** same single top horizontal stepper (current=2; order/alignment/width same as step 1), no vertical sidebar. Evidence: E2E geometry checks; shots 03/04.
- **V3 / AC1 (step 3 receipt):** same single top horizontal stepper (current=3), receipt card/readiness intact, no vertical sidebar. Evidence: E2E; shots 05/06.
- **V4 / AC2, AC4 (navigation/values):** keyboard Tab reaches step 2 button with visible focus ring; Enter activates step 2; focus + Enter activates step 3; back navigation preserves first name and Workshop selection; no profile POSTs from step navigation; exactly one `aria-current="step"` each step. Evidence: E2E checks; unit tests.
- **V5 / AC3, AC4 (responsive/sticky/validation/draft):** 1440×900 and 390×844 no horizontal overflow; stepper buttons ≥44px; mobile sticky pins at top 58px below fixed header while scrolling; validation 422 + aria-invalid + stays step 1; draft save 200 + stays step 1; receipt/Workshop unchanged. Evidence: shots 07/08 + E2E; unit tests 777 pass.
- **V6 / AC5 (gates/evidence):** Web gates on same head: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test 101 files/777 tests PASS, test:visual 37/37 PASS, production build PASS; real-app E2E 38/38 with 10 screenshots 1440×900 + 390×844 captioned with page/state/viewport/tested SHA; inline in PR #112 comment + sent to Rhea for Jira. Logs in `web-evidence/logs/`.

## Vera Design QA P2 fix on `4ca99e8a` (same PR #112 branch, new head; no other code change)

Vera Design QA on `20525449`: CONDITIONAL with one P2 must-fix (P0 0, P1 0, P2 1, P3 3 pre-existing). Fixed on `4ca99e8a`:
- Upcoming step discs were rendered with completed ink fill rgb(34,32,33)+white digit because bare `.disc` in `.stepCurrent .stepNumber, .disc` / `.stepDone .stepNumber, .disc` overrode the base sunken/muted disc style on all steps. Scoped selectors to `.stepCurrent .disc` / `.stepDone .disc` only; upcoming discs now use base sunken/muted style (visible in shots 09/10), current remains brand orange, completed remains ink + ✓.
- Added CSS assertion test (only current/completed rules scoped to their disc; base sunken/muted preserved) and E2E computed-style checks at 1440/390 for fresh applicant: upcoming discs same sunken background, not ink fill/white digit; current disc orange.
- Re-ran on `4ca99e8a`: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test **101 files/777 tests PASS**, visual **37/37 PASS**, production build PASS; real-app E2E **38/38 checks**, **10 recaptured screenshots** (same Web code except disc CSS), no overflow/0 pageerror. P3 observations left non-blocking/pre-existing (step 2 no H1 after sidebar removal, clipped JaoLatte heading on base, legacy focus hue). Vera report: `Shared/THYC-180-review-vera-20261222/DESIGN-QA-THYC-180-20525449.md`.

## Evidence clarity update (Mise non-blocking suggestions, no code change)

Mise Design QA PASS on `20525449` suggested clarifying evidence: (1) shots 01–08 are a returning synthetic applicant with profile/Workshop/receipt already saved, so completed steps 2–3 show “บันทึกครบแล้ว” — all captions now state “Returning synthetic applicant…” explicitly; (2) add screenshot of upcoming state for a new applicant — added fresh synthetic applicant `1850` (no profile/Workshop/receipt) and shots `09-applicant-new-upcoming-1440.png` / `10-applicant-new-upcoming-390.png` showing step 1 current and steps 2–3 upcoming “ยังไม่เริ่ม”; E2E asserts statuses/labels/targets. Re-ran E2E on same Web head `4ca99e8a`: **38/38 checks, 10 screenshots** (no Web code/head change; user `1850` + refresh session added only to synthetic seed). PR #112 inline comment updated with 10 captioned images; Rhea notified for Jira.

## Evidence

- `web-evidence/README.md`, `e2e.mjs`, `e2e-evidence.json`, `e2e-run.log`, `seed-e2e.sql`, `shots/` (10 PNG), `logs/` (ds-check, lint, typecheck, test, test-visual, build), `SHA256SUMS`.
- Hosted copy in `toonTheta/thyc-evidence` under `docs/thyc180/`.
- PR #112 inline captioned screenshots comment + API not applicable (Web-only).

## Returning applicant vs new applicant (evidence clarity update)

- Shots 01–08 are a **returning synthetic applicant** with profile, Workshop and passed receipt already saved, so completed steps 2–3 show “บันทึกครบแล้ว”; every caption now states this explicitly.
- Shots 09–10 add a **new synthetic applicant** (`1850`, no profile/Workshop/receipt saved) showing step 1 current and steps 2–3 upcoming “ยังไม่เริ่ม” at 1440×900 and 390×844; E2E asserts the upcoming labels/statuses and 44px+ targets. No Web code/head change (`4ca99e8a`); evidence re-run 38/38 checks, 10 screenshots.
- E2E fixture seed adds fresh synthetic user `1850` + browser refresh session for this state. No production/synthetic-private data.

## Notes / limits

- Paired synthetic local backend binary is `e2dc6c3a` (THYC-184 API content, unchanged by this card); not part of THYC-180 scope.
- Dead legacy `.steps-panel`/`.registration-stepper` CSS rules remain in generic stylesheets untouched (no rendered element uses them); no behavior depends on them. No merge/deploy/prod writes.
