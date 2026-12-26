# THYC-213 combined hotfix evidence — Card 05 gap + remove role save button + role-first combined save

- **Repo:** `Thai-YC/registration-web` · PR [#141](https://github.com/Thai-YC/registration-web/pull/141) (branch `fix/thyc-213-role-choice-gap`)
- **Base:** `main` `a0b3c1381b057cb9f31e702699dc0ebce474324a`
- **Tested head:** `1f5a8750fb533e36a9f3d6138b2fd11a1f8f3d80` (4 commits: gap `ad741fbd`, combined save + no card button `b96a6ef2`, Rev 3.1 copy + sync no-role path `ce922ad9`, unresolved D5 blocks draft `1f5a8750`)
- **Spec/copy input:** THYC-211 spec Rev 3 (`Shared/THYC-211/spec/THYC-211-spec-for-Ivy.md`, 26 Dec 2026) + Gordon Rev 3.1 helper-body lock (26 Dec 2026):
  - Helper: title `เลือกได้ครั้งเดียว` · body `เมื่อเลือกแล้ว ระบบจะบันทึกตัวเลือกนี้พร้อมกับฟอร์มตอนกดบันทึกร่างหรือบันทึกและถัดไป · การเลือกบทบาทไม่ใช่การอนุมัติใบสมัครค่าย`
  - Validation no-selection + complete: title `เลือกบทบาทก่อนบันทึกและถัดไป` · body `กรุณาเลือกสมาชิกทั่วไปหรือผู้นำกลุ่ม (YL) ก่อนไปขั้นถัดไป`
  - D4: `บันทึกตัวเลือกบทบาทไม่สำเร็จ` / `ระบบยังบันทึกตัวเลือกบทบาทไม่ได้ กรุณากดบันทึกอีกครั้ง`
  - D5: `ข้อมูลบทบาทเปลี่ยนจากอีกหน้าต่าง` / `เพื่อไม่ให้บันทึกทับข้อมูลใหม่ กรุณาโหลดข้อมูลล่าสุดก่อนดำเนินการต่อ` + `โหลดข้อมูลล่าสุด`

## Environment (isolated, synthetic only)

- Web BEFORE: production build of `a0b3c138` on `127.0.0.1:4480`
- Web AFTER: production build of `1f5a8750` on `127.0.0.1:4481`
- API: `registration-api` `origin/main` `cd7a68b` built locally (`go build ./cmd/api`), running on `127.0.0.1:18780`
- DB: isolated PostgreSQL 17 cluster on `127.0.0.1:55750`, DB `registration_feature_test`, cloned from the local synthetic fixture DB (`pg_dump`/`psql`); synthetic `@example.test` accounts only
- Browser: Playwright Chromium 1.65.1, viewports `1440x900` + `390x844`, `reducedMotion`, `th-TH`, `Asia/Bangkok`
- Synthetic accounts: `...0007` (unselected profile), `...0001` (YL active), `...0011` (YL inactive / no church). `...0007` role/profile fields are reset in the isolated clone between scenarios.
- Failure injection: only role transport failure (D4) uses Playwright `route.fulfill(500)` on `POST /v1/registration/role`. D5 is a real API 409 after bumping `users.role_version` in the isolated DB between page load and save. Profile invalid is a real API 422 (`first_name=""`). Everything else is real API + DB.
- No production/staging data, no secrets in this bundle; synthetic account email is blurred in screenshots.

## Result

- Real-app checks: **222 / 222 passed** (`manifest.json`, `logs/capture.log`)
- Screenshots: **50 PNG** in `shots/` (14 Before/After state pairs × 2 viewports = 28, 22 After flow images)
- Console/page errors: **0**
- Checks at `1f5a8750`:
  - `pnpm test`: **pass** — Vitest 109 files / 965 tests + tooling eslint 8/8 + tooling ux 11/11 (`logs/pnpm-test.log`)
  - targeted Vitest (`RegistrationEditor`, `RoleChoiceCard`, `RegistrationPage`): **4 files / 75 tests pass** (`logs/vitest-targeted.log`)
  - `pnpm typecheck`: pass · `pnpm lint`: 0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts` (not touched) · `pnpm ds:check`: pass · `pnpm sitemap:check`: pass (31 routes, 85 local links)
  - `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780 pnpm build` at `1f5a8750`: pass (`logs/build-after-1f5a8750.log`)
  - Note: under heavy host CPU contention, unrelated real-timer specs (`Workspace`, `WorkshopSelection`) flaked on some full runs; the clean full `pnpm test` rerun at the final head passed 965/965. Baseline `a0b3c138` full suite also passed 952/952.

## Measured Before → After (Card 05, `/` step 1)

| State | Viewport | BEFORE `a0b3c138` | AFTER `1f5a8750` | Evidence |
| --- | --- | --- | --- | --- |
| D1 unselected | 1440×900 | gap options→helper **0px**; card button `บันทึกตัวเลือกบทบาท` disabled | gap **14px**; **no card button**; helper Rev 3.1 | `before/after-d1-unselected-1440x900.png` |
| D1 unselected | 390×844 | gap **0px**; card button disabled | gap **12px**; **no card button**; helper Rev 3.1 | `before/after-d1-unselected-390x844.png` |
| D2 YL selected (unsaved) | 1440×900 | gap **0px**; card button enabled; selecting fires **0** role POST | gap **14px**; **no card button**; **0** role POST on select | `before/after-d2-yl-selected-1440x900.png` |
| D2 YL selected (unsaved) | 390×844 | gap **0px**; card button enabled | gap **12px**; **no card button** | `before/after-d2-yl-selected-390x844.png` |
| D4 role save error | 1440×900 | gap **0px**; old error copy; card button `ลองอีกครั้ง` | gap **14px**; Rev 3 copy; **no card retry button**; role-first role POST 1 / profile POST 0; no toast; step 1; focus card | `before/after-d4-error-1440x900.png` |
| D4 role save error | 390×844 | gap **0px**; `ลองอีกครั้ง` | gap **12px**; no card button; role POST 1 / profile 0; no toast; focus card | `before/after-d4-error-390x844.png` |
| D5 conflict 409 | 1440×900 | conflict alert old body; only `โหลดข้อมูลล่าสุด` | conflict alert Rev 3 body; only `โหลดข้อมูลล่าสุด`; role POST 1 / profile 0; no toast; focus reload | `before/after-d5-conflict-1440x900.png` |
| D5 conflict 409 | 390×844 | conflict alert old body; only reload button | conflict alert new body; only reload button; profile 0 | `before/after-d5-conflict-390x844.png` |
| D6 saved member | both | locked panel, no card buttons | unchanged locked panel, no card buttons | `before/after-d6-saved-member-*.png` |
| D7 saved YL active | both | locked panel + `เข้าสู่พื้นที่ YL` → `/yl/groups`, no save button | same; only one link, no save/retry button | `before/after-d7-saved-yl-active-*.png` |
| D8 saved YL inactive checklist | both | warm panel + 1-item checklist + in-page church link, no save button | same; no card save button | `before/after-d8-saved-yl-inactive-*.png` |

## Flows at AFTER `1f5a8750` (real app + API + DB; 1440×900 and 390×844)

| Flow | Result (both viewports checked) | Evidence |
| --- | --- | --- |
| Complete without role | Blocked: inline alert `เลือกบทบาทก่อนบันทึกและถัดไป` / `กรุณาเลือกสมาชิกทั่วไปหรือผู้นำกลุ่ม (YL) ก่อนไปขั้นถัดไป`; focus first radio (`member`); **0 POST** (role/profile); step stays 1; no toast | `after-flow-validation-complete-no-role-*.png` |
| Role fail during complete (POST `/role` → 500) | D4 alert; **role POST 1 / profile POST 0**; no toast; step 1; focus card; no card retry button | `after-flow-role-fail-d4-*.png` |
| Retry after role fail via main save | Role-first retry succeeds → profile `complete` succeeds → posts `[role, role, profile complete]`; toast `บันทึกข้อมูลทั่วไปแล้ว` once; advances to step 2 (`เลือก Workshop`); DB role `YL|1|true|false` | `after-flow-role-fail-retry-success-*.png` |
| Real 409 conflict | D5 alert + `โหลดข้อมูลล่าสุด`; posts `[role]`; profile 0; no toast; step 1. A further draft click while D5 is unresolved is blocked (profile 0, no toast, focus card) | `after-flow-conflict-d5-*.png` |
| Conflict recovery | `โหลดข้อมูลล่าสุด` → D1 v2 → choose YL → draft saves role with `{role:"YL",expectedVersion:2}` then profile draft; posts `[role v0 (409), role v2 (ok), profile draft]`; D7 saved state; toast `บันทึกร่างแล้ว` once; DB role selected | `after-flow-conflict-reloaded-save-*.png` |
| Role ok + profile invalid (real 422 firstName) | Role saved D7; profile POST 1; field error `กรุณากรอกข้อมูลนี้` + form notice `กรุณาตรวจสอบช่องที่มีข้อความแจ้งเตือน`; no toast; step 1; no role rollback; DB role selected | `after-flow-role-ok-profile-invalid-card-*.png`, `...-field-*.png` |
| Retry after profile invalid fixed | Posts `[role, profile complete (422), profile complete (ok)]`; **no role repost**; advances to step 2; toast `บันทึกข้อมูลทั่วไปแล้ว` once | `after-flow-role-ok-profile-retry-success-*.png` |
| Role + profile draft success in one click | Posts `[role YL {expectedVersion:0}, profile draft]`; D7 saved state; toast `บันทึกร่างแล้ว` once; step 1 | `after-flow-role-profile-success-draft-*.png` |
| Role + profile complete success in one click | Posts `[role YL {expectedVersion:0}, profile complete]`; toast `บันทึกข้อมูลทั่วไปแล้ว` once; advances to step 2; DB role selected + national ID consent saved | `after-flow-role-profile-success-complete-*.png` |
| Draft without role | Posts `[profile draft]` only; role POST 0; card stays D1; normal toast `บันทึกร่างแล้ว`; DB remains `member|0|false|false` | `after-flow-draft-no-role-*.png` |

## Scope notes

- Changed files (9): `RoleChoiceCard/{index.tsx,index.spec.tsx,locales.ts,styles.module.css,styles.spec.ts,types.ts}`, `RegistrationEditor/{index.tsx,index.spec.tsx}`, `RegistrationPage/component/index.spec.tsx`.
- No API/DB/migration/permission/group/dialog changes; no merge/deploy/Jira close.
- Limitations: synthetic local API + isolated cloned synthetic DB only, not staging/production; D4 failure uses a controlled 500 on `POST /role`; CI Actions billing-blocked (local checks only); exact copy follows THYC-211 Rev 3 + Gordon Rev 3.1 helper lock.
