# THYC-208 — LINE ID optional field + Staff read-only evidence

**Tested commits**
- Web: `9f8d895b66f61dde865a9bccf9207b9bc45bc3da` (`fix/thyc-208-line-id-web`, base `21f4c9051f07d1fd208520153a7004ac8ec165dd`)
- API: `9b7d26bbfcb121ccccd5132fa00780d164fcfab8` (`fix/thyc-208-line-id-api`, base `6fd4b0cb779ffa8a64de37e488abe27f2254d057`)
- Migration: `000038_profile_line_id` (schema 37 → 38) with up/down SQL

**Environment:** local Next.js production build (`127.0.0.1:4208`) + local API (`127.0.0.1:18208`) + local seeded Postgres (`127.0.0.1:55692`, database `registration_feature_test`). Synthetic `@example.test` accounts and synthetic `thyc208.staff` account only; no Production/real applicant data. Database tests ran on a separate disposable local Postgres cluster (`127.0.0.1:55695`) with migrations `000001`–`000038` applied.

## What changed

- **Applicant Web (`RegistrationEditor` Step 1):** optional `LINE ID` text field beside `เบอร์โทรศัพท์`; no required star, no helper/reason text; max length 100; trims leading/trailing spaces before save; blank draft/complete allowed; saved value reloads; clearing sends explicit empty string.
- **API/DB:** migration `000038_profile_line_id.up.sql` adds nullable `registration_profiles.line_id text`; down drops it. `Profile.lineId` is included in owner profile GET/POST JSON, trimmed, max 100 runes, no format pattern; omitted/null preserves stored value, explicit empty string clears. Draft/complete with blank line ID passes.
- **Staff Web:** `ApplicantDetail` (manage view) and `StaffApplicantDetail` (overview view) show `LINE ID` read-only in the general/personal information area with `—` fallback when blank or missing. Existing staff permissions remain the boundary; staff edit whitelist does not allow changing LINE ID.
- **No LINE Login/OAuth, no notifications, no import, no staff edit, no public/YL exposure, no other fields/permissions changed.**

## Verification matrix

| # | Result | Evidence |
| --- | --- | --- |
| V1 | PASS — “LINE ID” visible, optional (no star), no helper/reason text; 1440×900 and 390×844 inside card, matches adjacent field edges/height, no overflow | 14 inline screenshots + `verify.log` 48/48 PASS; Web component tests 105 files / 882 passed |
| V2 | PASS — blank LINE ID draft save returns 200 with `lineId:""` and no field error; API integration test complete with blank passes; other fields unchanged | `curl-transcript.txt` (blank POST HTTP 200), `manifest.json`, `tests-api-db-registration.log` (`TestLineIDDatabase`) |
| V3 | PASS — typing `"  @synthetic_line  "` sends trimmed `@synthetic_line`; persisted in DB and shown after reload; clear sends `""`, DB cleared and reload blank; 100 runes accepted, 101 rejected with `lineId` error | `verify.log`, `manifest.json`, `tests-web.log`, `migration-and-lineid-api-tests.log`, `tests-api-db-registration.log` |
| V4 | PASS — Staff overview and manage detail show `@synthetic_line` read-only and `—` when blank; other applicant GET returns own empty `lineId`; staff API without token 401; migration up/down 37→38 tested; missing/null `lineId` preserves existing value in store, HTTP decode and staff edit tests | Staff screenshots (desktop/mobile), `curl-transcript.txt`, `migration-and-lineid-api-tests.log`, `tests-api-db-staffprofile.log`, `tests-api-db-applicantview.log` |
| V5 | PASS — Web and API lint/typecheck/tests/build pass; evidence images inline in PR and Jira with page/state/viewport/SHA. Independent Vera/Mara review requested; no merge/deploy by Ivy | `tests-web.log`, `tests-api-unit.log`, DB test logs, `vet-api.log`, `build-*.log`, PR/Jira |

## Measurements (from `manifest.json`)

- 390×844: LINE ID border `left 35 / right 355 / width 320 / height 50`, equals first name and card content `35–355`; no horizontal overflow.
- 1440×900: LINE ID border `left 856 / right 1359 / width 503 / height 50`, equals last name (right column) and card content right `1359`; no horizontal overflow.
- Computed padding `10px 14px`, radius `14px`, border `1px`, matching the phone input in the same form.
- WebKit viewport checks: saved line ID `@webkit_line` at 390×844 `35–355` and 1440×900 `856–1359`; no overflow.

## Checks

- Web (`9f8d895b`): `pnpm test` 105 files / 882 passed (first run hit known flaky `groups/Workspace` focus test; isolated 45/45 and full rerun 882/882 passed), `pnpm typecheck` passed, `pnpm lint` 0 errors / 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`), `pnpm ds:check` 5 passed, `pnpm build` passed.
- API (`9b7d26bb`): `go vet ./...` passed, `go build ./...` passed, `go test ./...` unit passed; isolated DB tests passed for `internal/registration` (migration 37→38 + line ID store/validation), `internal/httpserver` (JSON presence), `internal/staffprofile` (staff edit preserves line ID), `internal/applicantview` (staff detail read).
- Browser: Playwright 1.65.1 Chromium + WebKit, 390×844 and 1440×900, 48/48 checks PASS on local production app + local API/Postgres; synthetic data only.

## Limitations / boundaries

- Local verification only; no staging or Production migration/deploy/merge performed by Ivy.
- GitHub Actions CI is billing-blocked in these repositories; CI green is not claimed.
- Web screenshots use Chromium; WebKit checks cover layout/save/reload geometry. No real iPhone was required for this task and no LINE picker flow was added (plain text field).
- Staff screenshots use a local synthetic staff account `thyc208.staff` and synthetic applicant accounts; email addresses are blurred.

## Evidence images (tested Web `9f8d895b66f61dde865a9bccf9207b9bc45bc3da` / API `9b7d26bbfcb121ccccd5132fa00780d164fcfab8`)

| File | Page / state / viewport |
| --- | --- |
| `applicant-before-blank-chromium-1440x900.png` | `/` Step 1 ข้อมูลทั่วไป · LINE ID blank optional no star/no helper · 1440×900 |
| `applicant-before-blank-chromium-390x844.png` | `/` Step 1 · LINE ID blank optional · 390×844 |
| `applicant-after-fill-chromium-1440x900.png` | `/` Step 1 · typed `@synthetic_line` (unsaved) · 1440×900 |
| `applicant-after-fill-chromium-390x844.png` | `/` Step 1 · typed `@synthetic_line` (unsaved) · 390×844 |
| `applicant-saved-reload-chromium-1440x900.png` | `/` Step 1 · saved + reload shows `@synthetic_line` · 1440×900 |
| `applicant-saved-reload-chromium-390x844.png` | `/` Step 1 · saved + reload shows `@synthetic_line` · 390×844 |
| `applicant-cleared-blank-chromium-1440x900.png` | `/` Step 1 · cleared + reload blank · 1440×900 |
| `applicant-cleared-blank-chromium-390x844.png` | `/` Step 1 · cleared + reload blank · 390×844 |
| `staff-overview-sees-lineid-chromium-1440x900.png` | `/staff/applicants/{id}` overview · `LINE ID @synthetic_line` read-only · 1440×900 |
| `staff-overview-sees-lineid-chromium-390x844.png` | `/staff/applicants/{id}` overview · `LINE ID @synthetic_line` read-only · 390×844 |
| `staff-manage-sees-lineid-chromium-1440x900.png` | `/staff/applicants/{id}/manage` detail · `LINE ID @synthetic_line` read-only · 1440×900 |
| `staff-manage-sees-lineid-chromium-390x844.png` | `/staff/applicants/{id}/manage` detail · `LINE ID @synthetic_line` read-only · 390×844 |
| `staff-lineid-blank-fallback-chromium-1440x900.png` | `/staff/applicants/{id}` overview · blank LINE ID fallback `—` · 1440×900 |
| `staff-lineid-blank-fallback-chromium-390x844.png` | `/staff/applicants/{id}` overview · blank LINE ID fallback `—` · 390×844 |
