# THYC-213 hotfix — Card 05 gap + owner button removal / combined role→profile save

## Scope and tested heads

- Page: `/` (applicant step 1), Card 05 "สมัครในฐานะ" (`RoleChoiceCard`) inside `RegistrationEditor`.
- Before: production build of base `main` `a0b3c1381b057cb9f31e702699dc0ebce474324a` served on `127.0.0.1:4470`.
- After: production build of PR #141 head `b96a6ef28173583ce61175a60619d58fd285a1f0` (`fix/thyc-213-role-choice-gap`) served on `127.0.0.1:4471`.
- Both builds ran against the same synthetic local API stub (`api-server.mjs`, `127.0.0.1:18772`, mocked auth/profile/status/role/reference endpoints; no real DB, applicant data or shared service touched).
- Browser: Playwright Chromium headless, reduced motion, viewports 1440×900 and 390×844; full app at `/`.
- Spec reference: `Shared/THYC-211/spec/THYC-211-spec-for-Ivy.md` Rev 3 (26 Dec 2026) + Gordon brief (Option B + role-first + partial failure). P1 gap evidence from `70a71ac5` remains at `docs/thyc213-gap-role-choice-gap` (mirror commit `0e40ae21a73c2c4c9291160c2d010c6fbb75638f`).

## What changed (head `b96a6ef2`)

- Added on top of the P1 gap fix (`ad741fbd`, already in PR #141): removed the card's own `บันทึกตัวเลือกบทบาท` / saving / retry action row. The option is local state until the main `บันทึกร่าง` or `บันทึกและถัดไป` is pressed.
- `RegistrationEditor` now saves role-first in one click: pending role `POST /v1/registration/role` → profile `POST /v1/registration/profile` with the same intent. Draft works without a role and while role access is loading / load error. Complete (`บันทึกและถัดไป` + form submit) requires a chosen or saved role; otherwise it shows the inline validation alert on Card 05, focuses the card/first radio and calls neither API. Role error shows D4 and skips profile; conflict shows D5 + reload only; role success followed by profile failure keeps the saved D6/D7/D8 panel, shows the form error, emits no success toast and retries profile only.
- Copy updated to Rev 3: helper, validation, D4 error and D5 conflict body. CSS gap on `.card .options` remains 14px desktop / 12px mobile.

## Measured results (DOM + stub request log)

### Card states, buttons and gap

| State | Viewport | Before `a0b3c138` | After `b96a6ef2` |
|---|---|---|---|
| D1 unselected | 1440×900 | 1 card button `บันทึกตัวเลือกบทบาท` (disabled); gap options→helper 0px; old helper copy | 0 card buttons; gap **14px**; new helper copy; no POST |
| D1 unselected | 390×844 | 1 card button `บันทึกตัวเลือกบทบาท` (disabled); gap 0px | 0 card buttons; gap **12px**; no POST |
| D2 YL selected | 1440 / 390 | 1 card button `บันทึกตัวเลือกบทบาท` (enabled); gap 0px | 0 card buttons; gap **14px / 12px**; no POST until main save |
| D3 saving | 1440 / 390 | Card button `กำลังบันทึก…` loading; card `aria-busy=true`; options disabled; main `บันทึกร่าง` idle/enabled | 0 card buttons; options disabled + card `aria-busy=true`; main `บันทึกร่าง` = `กำลังบันทึก…`, `aria-busy=true`, disabled; `บันทึกและถัดไป` disabled |
| D4 role error | 1440 / 390 | 1 card retry button `ลองอีกครั้ง`; old copy `ยังบันทึกตัวเลือกไม่สำเร็จ`; 0 profile POST | 0 card buttons; alert `บันทึกตัวเลือกบทบาทไม่สำเร็จ` / `ระบบยังบันทึกตัวเลือกบทบาทไม่ได้ กรุณากดบันทึกอีกครั้ง`; focus on Card 05; role POST 500, 0 profile POST, 0 toast |
| D5 conflict | 1440 / 390 | 1 card button `โหลดข้อมูลล่าสุด`; old body `…ก่อนเลือกอีกครั้ง`; role POST 409, 0 profile POST | 1 card button `โหลดข้อมูลล่าสุด` only; new body `…ก่อนดำเนินการต่อ`; role POST 409, 0 profile POST, 0 toast |
| Saved D7 YL active | 1440 / 390 | Reload shows locked D7; role POST 1, profile POST 0 (role-only card save) | Reload shows locked D7; one main draft click did role POST 1 then profile POST 1; 0 card buttons |
| Block complete without role | 1440×900 | Main complete advanced to step 2 (Workshop), toast `บันทึกข้อมูลทั่วไปแล้ว`, profile POST 1, role POST 0 | Stays step 1; inline alert `เลือกบทบาทก่อนบันทึกและถัดไป` / `กรุณาเลือกสมาชิกทั่วไปหรือผู้นำกลุ่ม (YL) ก่อนไปขั้นถัดไป`; focus first radio; 0 role POST, 0 profile POST, 0 toast |
| Block complete without role | 390×844 | Same: advanced to Workshop with toast, profile POST 1 | Same as desktop: stays step 1, inline alert, focus first radio, 0 POST, 0 toast |
| Role+profile success (draft) | 1440 / 390 | 2 clicks (card save then main draft); role POST then profile POST; D7 + toast `บันทึกร่างแล้ว` once | 1 click (main draft); role POST then profile POST; D7 + toast `บันทึกร่างแล้ว` once |

### Notes on measurements

- Gap measured live as `note.getBoundingClientRect().top - grid.getBoundingClientRect().bottom`; computed options gap is 14px desktop / 12px mobile.
- Card 05 buttons counted from live `[data-role-card] button`; card focus and aria-busy from DOM attributes; API order/status from stub `/__state`.
- D4 is a deliberate stub HTTP 500; D5 is a deliberate stub HTTP 409 `role_conflict`; console shows only the expected error response for the deliberate failures.
- 32 screenshots: 8 states × 2 viewports × Before/After; `measure.json` holds every per-shot value, including overflow checks (no horizontal overflow), label heights (96px desktop / 84px mobile) and focus target.

## Files

- `shots/before-*.png`, `shots/after-*.png` — 32 real-app screenshots.
- `measure.json` — per-shot DOM measurements, request logs, console errors, active element.
- `capture.mjs`, `api-server.mjs` — replay scripts (synthetic local API stub).
- `logs/` — typecheck, lint, ds:check, sitemap:check, targeted and full vitest, production build after, capture log.
- `README.md`, `SHA256SUMS`.

## Checks at `b96a6ef2`

| Check | Result |
|---|---|
| `pnpm typecheck` | PASS exit 0 |
| `pnpm lint` | PASS 0 errors; 1 pre-existing warning `src/modules/staff/services/operations/index.ts` |
| `pnpm ds:check` | PASS |
| `pnpm sitemap:check` | PASS (31 routes, 85 local links) |
| Targeted vitest (`RoleChoiceCard`, `RegistrationEditor`, `RegistrationPage/component`) | PASS 5 files / 84 tests |
| Full `pnpm exec vitest run` | PASS 109 files / 965 tests |
| `NEXT_PUBLIC_API_URL=http://127.0.0.1:18772 pnpm build` | PASS (After at `b96a6ef2`; Before at `a0b3c138` earlier) |
| Real-app verify | PASS 32 screenshots / 16 state-viewports |
| CI | GitHub billing-blocked; not counted as green |

## Limits

- Local synthetic API stub only (mocked responses; no real DB, deploy or production data). D4/D5 use deliberate stub 500/409.
- Verification proves UI/CSS/state-machine behavior of production builds, not a live deployment.
- Merge, Web deploy and Jira closure remain with owner approval after Mara + Vera independent review.
