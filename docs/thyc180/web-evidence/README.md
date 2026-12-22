# THYC-180 Web evidence

Card: THYC-180 — every applicant registration step uses the same horizontal top stepper (1 → 2 → 3); no vertical sidebar duplicate; keep navigation/status/validation/draft/Workshop/receipt/API behavior and mobile sticky behavior.

Tested head (exact): Web `4ca99e8a7e4d7970c2c9b60e266d43ef52f877c3` — PR #112, branch `fix/thyc-180-horizontal-stepper-web`, fresh from Web main `5130904b` (post-THYC-184 deploy).

Web-only card; no API/source changes. Synthetic fixture API binary built from `e2dc6c3a` (THYC-184 API content) is used only as the isolated local backend for fixture data, not under test.

Environment: Next.js production build from tested Web head (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`), isolated local PostgreSQL 17.6 `registration_feature_test` migrated + `seed-e2e.sql`, synthetic applicant only (`thyc184-a@example.test`, token synthetic). No production access/writes.

## Real-app E2E (Playwright, Chromium)

Command: `node e2e.mjs` after reset/seed + API on 55484 + Web on 3075.
Result: `e2e-evidence.json` summary `total: 38, passed: 38, failed: 0, screenshots: 10`.

Checks on exact head:
- Single top horizontal stepper on steps 1, 2, 3 at 1440×900 and 390×844: exactly one `[data-step-sticky]`, zero `aside.steps-panel`, zero `.registration-stepper`; order left→right ข้อมูลทั่วไป → เลือก Workshop → ใบเสร็จสมัครค่าย; same y/row for all 3 buttons (≤2px difference), x strictly increasing; 3 buttons all height ≥44px; stepper bounds within viewport; stepper bottom above visible step heading; no horizontal overflow at 1440/390.
- Status/current semantics: exactly one `[aria-current="step"]` matching active step (1 → 2 → 3); completed steps remain completed where applicable.
- Keyboard: Tab reaches step 2 button with visible focus ring (outline style/width computed), Enter activates step 2; focusing step 3 button + Enter activates step 3; accessible names/labels preserved.
- Navigation/value preservation: step 1 → step 2 → step 3 → back to step 1 shows saved first name “ศิรดนัย”; Workshop radio remains checked after navigating all steps; step navigation triggers zero profile saves.
- Validation: clearing required `firstName` and submitting stays on step 1, field `aria-invalid="true"`, error state shown, API returns 422 (unchanged validation behavior); stepper stays current=1.
- Draft: restoring value + `บันทึกร่าง` posts profile 200 and stays on step 1.
- Receipt/Workshop behavior: receipt file row + ready-to-submit summary unchanged; Workshop selection/controls unchanged.
- Mobile sticky: at 390 scrolling step 3 pins the horizontal stepper below the fixed 58px header (nav top 58px, `position: sticky`, solid canvas bar, 3 buttons height ≥44px, same row); no vertical sidebar/overflow.
- Runtime: 0 `pageerror` across applicant flow.

## Screenshots (exact viewport sizes)

All in `shots/`; exact captions with page/state/viewport/tested SHAs in `e2e-evidence.json`:

| Files | State |
|---|---|
| `01/02-applicant-step1-general-{1440,390}.png` | Returning applicant (profile/Workshop/receipt already saved) — step 1 ข้อมูลทั่วไป top horizontal stepper; steps 2–3 completed |
| `03/04-applicant-step2-workshop-{1440,390}.png` | Returning applicant — step 2 เลือก Workshop same top horizontal stepper, no left vertical stepper |
| `05/06-applicant-step3-receipt-{1440,390}.png` | Returning applicant — step 3 ใบเสร็จสมัครค่าย same top horizontal stepper, receipt/readiness intact |
| `07-applicant-step3-sticky-390.png` | Step 3 mobile scrolled — horizontal stepper pinned below fixed header |
| `08-applicant-step1-validation-390.png` | Step 1 mobile validation error — stays on step 1 with shared horizontal stepper |
| `09-applicant-new-upcoming-1440.png` | New applicant (no profile/Workshop/receipt) — step 1 current, steps 2–3 upcoming “ยังไม่เริ่ม” · 1440×900 |
| `10-applicant-new-upcoming-390.png` | New applicant — steps 2–3 upcoming “ยังไม่เริ่ม” in horizontal top stepper · 390×844 |

All 10 PNGs are exact 1440×900 or 390×844; visually inspected; no horizontal overflow or clipped labels.

## Gates on tested Web head `4ca99e8a` (logs in `logs/`)

- `npm run ds:check` PASS
- `npm run lint` PASS (0 errors; 1 pre-existing warning `import/no-anonymous-default-export` in `src/modules/staff/services/operations/index.ts`)
- `npm run typecheck` PASS
- `npm test` PASS — 101 test files / 777 tests (plus tooling specs)
- `npm run test:visual` PASS — 37/37
- production build PASS (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`)

## Implementation notes

- `RegistrationEditor` renders one shared `step1-stepper` horizontal nav (`data-step-sticky`, `aria-label="ขั้นตอนการสมัคร"`, one polite live region, `aria-current="step"` on active step) in a single editorial `.shell` for all steps; old `aside.steps-panel`/vertical `registration-stepper` is no longer rendered.
- Steps 2–3 retain their existing `application-content` wrapper and WorkshopSelection/DocumentUpload/SubmissionSummary components unchanged; only the stepper placement/layout wrapper changed.
- Mobile `.stepperNav` is sticky at `top: 58px` (below fixed AppShell header), z-index 35, full-width solid canvas bar with border; 44px+ targets; `prefers-reduced-motion` styles preserved.
- Unit/styles tests updated: shared top stepper on all 3 steps (DOM order above content, one current, no aside/vertical duplicate) and mobile sticky CSS pinned below header.

## Returning applicant vs new applicant (evidence clarity update)

- Shots 01–08 are a **returning synthetic applicant** with profile, Workshop and passed receipt already saved, so completed steps 2–3 show “บันทึกครบแล้ว”; every caption now states this explicitly.
- Shots 09–10 add a **new synthetic applicant** (`1850`, no profile/Workshop/receipt saved) showing step 1 current and steps 2–3 upcoming “ยังไม่เริ่ม” at 1440×900 and 390×844; E2E asserts the upcoming labels/statuses and 44px+ targets. No Web code/head change (`4ca99e8a`); evidence re-run 38/38 checks, 10 screenshots.
- E2E fixture seed adds fresh synthetic user `1850` + browser refresh session for this state. No production/synthetic-private data.

## Notes / limits

- No merge/deploy/prod writes; Web-only change; synthetic data only.
- Paired API is unchanged; `e2dc6c3a` in evidence JSON refers to the synthetic local backend fixture used for E2E.
- `seed-e2e.sql`, `e2e.mjs`, `e2e-evidence.json`, `e2e-run.log`, `shots/`, `logs/` covered by `SHA256SUMS`.
