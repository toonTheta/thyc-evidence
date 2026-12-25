# THYC-207 — Web evidence: applicant birth date inside the card on iOS

- **Jira:** [THYC-207](https://siradanai.atlassian.net/browse/THYC-207)
- **PR:** [Thai-YC/registration-web#133](https://github.com/Thai-YC/registration-web/pull/133)
- **Tested commit (fixed):** `0886f4b7dae03d3d8cfad73c685c70d7fbd35421` (`fix/thyc-207-ios-birthdate-overflow`)
- **Base:** `21f4c9051f07d1fd208520153a7004ac8ec165dd` (`origin/main`, includes THYC-206)
- **Route / state:** `/` · applicant Step 1 “ข้อมูลทั่วไป” · card “ข้อมูลส่วนตัว” · field “วันเกิด *” with value `1999-12-23` (23 Dec BE 2542)
- **Scope:** Web UI CSS + style/component tests only (`RegistrationEditor/step1.module.css`, `styles.spec.ts`, `index.spec.tsx`). No API, DB, migration, permission, validation, consent wording, or shared design-system changes.

## Root cause

On iOS Safari, native `input[type="date"]` keeps the `RenderThemeIOS` painting even when author CSS sets `width: 100%`, `box-sizing: border-box`, and `min-width: 0`. The native control keeps an intrinsic minimum width and content-box sizing, so its border box becomes wider than the card content box and spills past the right edge of the card. Desktop Chromium and Playwright WebKit on macOS use desktop WebKit/Blink themes and do not show this iOS theme step.

## Fix (scoped to the applicant date control)

In `src/modules/registration/components/RegistrationEditor/step1.module.css`:

- `.shell input[type="date"].control` sets `-webkit-appearance: none; appearance: none; display: block; box-sizing: border-box; width: 100%; max-width: 100%; min-width: 0; text-align: left;`
- `::-webkit-date-and-time-value` keeps the value left-aligned with `margin: 0` and `min-height: 1.2em` / `1lh` so an empty date does not collapse on iOS.
- `::-webkit-datetime-edit`, `::-webkit-datetime-edit-fields-wrapper`, and `::-webkit-calendar-picker-indicator` keep desktop padding/indicator height stable.
- Existing `type="date"`, native date picker on tap, saved value/format, `max={todayInThailand()}`, required label “วันเกิด *”, validation, and 3px focus outline are unchanged. The selector is scoped under `.shell` in the applicant editor only; staff birth date (`ApplicantProfileEditor`) is untouched.

Regression tests:
- `RegistrationEditor/styles.spec.ts`: asserts the iOS-safe date control declarations, pseudo-element alignment/height, focus outline rule, the `textField("birthDate", …, "date")` + `max` wiring, and that staff styles are not touched.
- `RegistrationEditor/index.spec.tsx`: asserts the birth-date input is `type=date`, required, `max` equals `todayInThailand()`, label is `วันเกิด *`, default prefill/edit/save still works, and an existing saved date is preserved.

## Local checks on `0886f4b7`

| Check | Result |
| --- | --- |
| `pnpm test` | 105 files / 880 tests passed (includes tooling 8 + 11). First run hit the known flaky `groups/Workspace/index.spec.tsx` focus test; isolated rerun 45/45 passed and full rerun passed 880/880. |
| `pnpm typecheck` | passed (exit 0) |
| `pnpm lint` | 0 errors, 1 pre-existing warning `src/modules/staff/services/operations/index.ts` (exit 0) |
| `pnpm ds:check` | 5 passed, 0 failed |
| `pnpm build` | production build passed |
| Browser verification | 63/63 checks PASS (Playwright 1.65.1 Chromium + WebKit, 390×844, 430×932, 1440×900) |

Logs: `tests.log`, `typecheck.log`, `lint.log`, `ds.log`, `build.log`, `verify.log`, `manifest.json`.

## Measured geometry after fix (fixed `0886f4b7`)

Synthetic local account on local production build (`next start` 4206) + local API 18206 + seeded local Postgres 55692. No Production data.

| Browser / viewport | Date input left–right, width | Card content left–right | Reference control | Page overflow |
| --- | --- | --- | --- | --- |
| WebKit 390×844 | 35–355, 320px | 35–355 | `firstName` 35–355, 320px | none (`scrollWidth 390 = clientWidth 390`) |
| WebKit 430×932 | 35–395, 360px | 35–395 | `firstName` 35–395, 360px | none (`430 = 430`) |
| WebKit 1440×900 | 856–1359, 503px | 333–1359 | `lastName` right column 856–1359, 503px | none (`1440 = 1440`) |
| Chromium 390×844 | 35–355, 320px | 35–355 | `firstName` 35–355, 320px | none (`390 = 390`) |
| Chromium 430×932 | 35–395, 360px | 35–395 | `firstName` 35–395, 360px | none (`430 = 430`) |
| Chromium 1440×900 | 856–1359, 503px | 333–1359 | `lastName` 856–1359, 503px | none (`1440 = 1440`) |

Computed style in both engines at all three viewports: `appearance: none`, `-webkit-appearance: none`, `display: block`, `box-sizing: border-box`, `min-width: 0px`, `max-width: 100%`, `text-align: left`, height `50px` (matches other inputs). Value `1999-12-23`; `required=true`; label `วันเกิด *`; `max=2026-12-25` (today in Thailand). Setting `2099-01-01` yields `validity.rangeOverflow=true` and `checkValidity()=false`. Baseline vs fixed control deltas are ≤0.6px for every field (other fields did not move).

Focus and save checks:
- Keyboard Tab from `nickname` reaches `#birthDate`; computed outline `3px solid rgb(31, 88, 176)`, offset `2px`; screenshots captured at WebKit 390×844, WebKit 1440×900, Chromium 1440×900.
- WebKit 390×844 on synthetic account 010: edit to `1998-12-23`, click `บันทึกร่าง`, persisted DB value `1998-12-23`, reload shows `1998-12-23`; local DB fixture restored to `1990-01-01` after the test.

## Before evidence and iOS limitation (be exact)

- **Actual iPhone Safari evidence from owner:** `IMG_7205.png` in Jira THYC-207 comment 12957 (1290×2796 px = 430×932 CSS, Safari iOS, value `23 Dec BE 2542`, border spills past the right edge of the card; sha256 `7f3e5ebd705d5120068c995f7db640d31f1daebb3bc6862fb8771ebc6d6bca4e`). Kept in Jira comment 12957, not copied into this public evidence repo.
- **Baseline `21f4c905` in Playwright WebKit on macOS:** `before-webkit-*.png` / `before-chromium-*.png` are normal renders; macOS WebKit uses the Mac theme and did **not** reproduce the iOS overflow locally. This environment has no iOS runtime/real iPhone Safari attached, so real iPhone Safari was not driven by Ivy.
- **iOS content-box simulation (clearly labeled, not actual iPhone):** `before-webkit-*-ios-contentbox-sim.png` adds `box-sizing: content-box` only when computed `appearance` is `auto`, reproducing the documented iOS step on baseline `21f4c905`: at 390, date box 35–385 width 350 height 72 vs card content 35–355 (30px past content; 11px past card border right 374); at 430, 35–425 width 390 height 72 vs content 35–395 (30px past content; 11px past card border right 414); at 1440, 856–1389 width 533 vs content right 1359 (30px past content). On fixed `0886f4b7`, computed `appearance` is `none`, so the same simulation does not apply and the field stays 35–355 / 35–395 / 856–1359 with no overflow.
- **Real iPhone confirmation:** recommend owner/QA confirm the fixed build once on iPhone Safari; geometry, computed style, and the scoped CSS regression are verified locally. This limitation is also recorded in the PR and Jira Dev Result.

## Screenshot captions

All images are from the real Next.js app with synthetic local data (email blurred; birth date is synthetic test value). Tested SHA `0886f4b7`, baseline SHA `21f4c905`.

### Before — baseline `21f4c905`

- `before-webkit-390x844.png` — BEFORE mobile 390×844 · `/` Step 1 “ข้อมูลทั่วไป” · synthetic birth date 1999-12-23 = 23 Dec BE 2542 · baseline `21f4c905` · Playwright WebKit macOS normal render (no iOS theme; see limitation).
- `before-webkit-430x932.png` — BEFORE mobile 430×932 · `/` Step 1 · baseline `21f4c905` · Playwright WebKit macOS normal render.
- `before-webkit-1440x900.png` — BEFORE desktop 1440×900 · `/` Step 1 · baseline `21f4c905` · 2-column card layout.
- `before-webkit-390x844-ios-contentbox-sim.png` — BEFORE mobile 390×844 · `/` Step 1 · baseline `21f4c905` + iOS content-box quirk simulation (labeled simulation; not actual iPhone) · date box overflows right to 385 vs card right 374.
- `before-webkit-430x932-ios-contentbox-sim.png` — BEFORE mobile 430×932 · `/` Step 1 · baseline `21f4c905` + iOS content-box quirk simulation · date box overflows right to 425 vs card right 414.
- `before-webkit-1440x900-ios-contentbox-sim.png` — BEFORE desktop 1440×900 · `/` Step 1 · baseline `21f4c905` + iOS content-box quirk simulation · date box spills past right column content.
- `before-chromium-390x844.png` — BEFORE mobile 390×844 · `/` Step 1 · baseline `21f4c905` · Chromium normal render.
- `before-chromium-1440x900.png` — BEFORE desktop 1440×900 · `/` Step 1 · baseline `21f4c905` · Chromium normal render.

### After — tested `0886f4b7`

- `after-birthdate-webkit-390x844.png` — AFTER mobile 390×844 · `/` Step 1 “ข้อมูลทั่วไป” · value 23 Dec BE 2542 (1999-12-23) · tested `0886f4b7` · WebKit · date border 35–355 matches other fields and card content; native picker element kept.
- `after-birthdate-webkit-430x932.png` — AFTER mobile 430×932 · `/` Step 1 · tested `0886f4b7` · WebKit · date border 35–395 matches other fields.
- `after-birthdate-webkit-1440x900.png` — AFTER desktop 1440×900 · `/` Step 1 · tested `0886f4b7` · WebKit · 2-column layout kept, date aligns right column 856–1359.
- `after-birthdate-chromium-390x844.png` — AFTER mobile 390×844 · `/` Step 1 · tested `0886f4b7` · Chromium · no regression, calendar indicator kept.
- `after-birthdate-chromium-430x932.png` — AFTER mobile 430×932 · `/` Step 1 · tested `0886f4b7` · Chromium.
- `after-birthdate-chromium-1440x900.png` — AFTER desktop 1440×900 · `/` Step 1 · tested `0886f4b7` · Chromium 2-column layout.
- `after-birthdate-focus-webkit-390x844.png` — AFTER mobile 390×844 · `/` Step 1 · keyboard focus on “วันเกิด *” · tested `0886f4b7` · WebKit · visible 3px blue focus outline.
- `after-birthdate-focus-webkit-1440x900.png` — AFTER desktop 1440×900 · `/` Step 1 · keyboard focus on birth date · tested `0886f4b7` · WebKit.
- `after-birthdate-focus-chromium-1440x900.png` — AFTER desktop 1440×900 · `/` Step 1 · keyboard focus on birth date · tested `0886f4b7` · Chromium.
- `after-birthdate-saved-webkit-390x844.png` — AFTER mobile 390×844 · `/` Step 1 · saved draft value 1998-12-23 (23 Dec BE 2541) and reloaded · tested `0886f4b7` · WebKit.
- `after-birthdate-ios-sim-webkit-390x844.png` / `-430x932.png` / `-1440x900.png` — AFTER 390×844 / 430×932 / 1440×900 · `/` Step 1 · tested `0886f4b7` · WebKit with the iOS content-box quirk simulation check; fixed build computes `appearance:none`, simulation does not apply, field stays inside card.

## What was not changed / not claimed

- No API/DB/migration/permission/server-validation changes; `git diff` is only the three RegistrationEditor files (CSS + tests).
- No staff `ApplicantProfileEditor` change; selector stays under the applicant editor module.
- GitHub Actions CI is billing-blocked at `Resolve release tag` and is **not** claimed green.
- Real iPhone Safari was not driven by Ivy (see limitation); owner screenshot is the actual iPhone before evidence.
- No merge/deploy/Production action by Ivy.
