# THYC-213 — Card 05 role-choice gap + Rev 3.1 combined role save (PR #141)

- **PR:** https://github.com/Thai-YC/registration-web/pull/141
- **Branch:** `fix/thyc-213-role-choice-gap`
- **Tested head:** `6a594605a280abe43209eb2adfb1bdfd2c80c0fe`
- **Before baseline:** `a0b3c1381b057cb9f31e702699dc0ebce474324a` (`main`)
- **Date:** 2026-12-26
- **Copy source:** Mise copy lock Rev 3.1 in `THYC-211-spec-for-Ivy.md` §3.4 / §6.

## What changed

- **P1 gap:** Card 05 role options → helper/error gap restored with `.card .options { display: grid; gap: 14px; }` and mobile `gap: 12px`. The CSS diff is exactly 2 lines (+2/−1) versus main, same as clean P1 head `ad741fbd`; no focus or skeleton rules were changed.
- **Rev 3 combined save:** removed the card's own role-save button/actions row in D1–D4. Only D5 conflict keeps `โหลดข้อมูลล่าสุด` (D6–D8 saved panel unchanged). Main `บันทึกร่าง` / `บันทึกและถัดไป` now save the pending role first, then the profile, in one click.
- **No-role rules:** draft without a role saves profile only and leaves the card at D1; save-and-next without a role shows the inline Card 05 validation alert, moves focus to the first radio, makes zero role/profile API calls, keeps step 1 and shows no toast. The form primary button is pressable (not disabled by role absence) once normal form prerequisites are met.
- **Failure handling:** role failure → D4, no profile call or toast, stays on step 1, retry through main save; `role_conflict` 409 → D5 + reload-latest, no profile call, no auto-retry; role success + profile invalid/failure → saved D6/D7/D8 stays, form errors remain, no success toast, retry saves only profile and never posts role again.
- **Saving state (D3):** card options disabled + `aria-busy="true"`; clicked main button shows `กำลังบันทึก…`; the other main save button is disabled.
- **Copy lock (Rev 3.1):** neutral helper title `เลือกได้ครั้งเดียว`; body `เมื่อเลือกแล้ว ระบบจะบันทึกตัวเลือกนี้พร้อมกับฟอร์มตอนกดบันทึกร่างหรือบันทึกและถัดไป · การเลือกบทบาทไม่ใช่การอนุมัติใบสมัครค่าย`. D4/D5/validation/saved copy unchanged from the locked spec.

## Changed files at `6a594605` vs `a0b3c138`

| File | + | − |
|---|---:|---:|
| `src/modules/registration/components/RegistrationEditor/index.spec.tsx` | 328 | 58 |
| `src/modules/registration/components/RegistrationEditor/index.tsx` | 16 | 3 |
| `src/modules/registration/components/RoleChoiceCard/index.spec.tsx` | 214 | 63 |
| `src/modules/registration/components/RoleChoiceCard/index.tsx` | 74 | 24 |
| `src/modules/registration/components/RoleChoiceCard/locales.ts` | 6 | 7 |
| `src/modules/registration/components/RoleChoiceCard/styles.module.css` | 2 | 1 |
| `src/modules/registration/components/RoleChoiceCard/styles.spec.ts` | 23 | 0 |
| `src/modules/registration/components/RoleChoiceCard/types.ts` | 10 | 0 |
| `src/modules/registration/pages/RegistrationPage/component/index.spec.tsx` | 7 | 4 |
| **Total** | **680** | **160** |

## Real-app Before/After measurements

**Before** = production build of `a0b3c138` served on `127.0.0.1:4490`; **After** = production build of `6a594605` served on `127.0.0.1:4491`; both driven by the synthetic local API stub on `127.0.0.1:18775`. DOM measurements in `measure.json`.

| Viewport | State | Before `a0b3c138` | After `6a594605` |
|---|---|---|---|
| 1440×900 | D1 / D2 / D3 helper | gap options→note **0px**, card button `บันทึกตัวเลือกบทบาท` | gap **14px**, **0** card buttons, Rev 3.1 helper |
| 1440×900 | D4 role error | gap **0px**, card button `ลองอีกครั้ง` | gap **14px**, **0** card buttons, alert only |
| 390×844 | D1 / D2 / D3 helper | gap **0px**, card button present | gap **12px**, **0** card buttons, Rev 3.1 helper |
| 390×844 | D4 role error | gap **0px**, card button present | gap **12px**, **0** card buttons, alert only |
| both | D5 conflict | card button `โหลดข้อมูลล่าสุด` | card button `โหลดข้อมูลล่าสุด` only |
| both | D6 / D7 / D8 saved | 0 card buttons | 0 card buttons; saved panel unchanged |
| both | complete without role | step advanced to 2, profile POST, toast shown | D1 inline alert `เลือกบทบาทก่อนบันทึกและถัดไป` / `กรุณาเลือกสมาชิกทั่วไปหรือผู้นำกลุ่ม (YL) ก่อนไปขั้นถัดไป`, focus first radio, step 1, **no role/profile POST**, no toast, primary `บันทึกและถัดไป` still enabled |
| both | D3 saving (After) | card button loading, main buttons idle | card options disabled, `aria-busy="true"`, main button `กำลังบันทึก…` disabled, other save disabled |
| both | combined draft success (After) | card save then main draft (2 clicks) | one click: POST `/v1/registration/role` → POST `/v1/registration/profile` → saved D7, one toast `บันทึกร่างแล้ว` |

- No horizontal overflow at either viewport for any After state.
- Console errors are only the deliberate synthetic D4 `500` and D5 `409` responses from the stub; no unexpected errors.

## Checks at `6a594605`

| Check | Result |
|---|---|
| `pnpm test` (full) | PASS — Vitest 109 files / 964 tests; Node tooling 8 + 11 tests |
| Targeted `RoleChoiceCard` + `styles.spec` + `RegistrationEditor` | PASS — 3 files / 63 tests |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm ds:check` | PASS |
| `pnpm sitemap:check` | PASS |
| `pnpm build` (Before and After, production) | PASS |

## Limitations

- Verification uses a **synthetic local API stub**, not the real API/Postgres and not a deployed environment. D4/D5/D3 timing, conflict and server-error states are produced by stub modes; the deliberate 500/409 network console messages are expected.
- The validation no-role state has no separate Framer frame; its acceptance evidence is the real-app capture + unit tests added here.
- GitHub Actions CI is billing-blocked and is not claimed green.
- Not merged, not deployed, Jira not closed by Ivy.

## Files

- `shots/` — 40 PNGs (Before/After × 1440×900 & 390×844 × D1, D2, D3 saving, D4 role error, D5 conflict, D6 member saved, D7 YL active saved, D8 YL inactive saved, complete-without-role, combined-draft success).
- `measure.json` — DOM measurements, button states, alerts/toasts, request logs for every shot.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic local API stub used for the run.
- `logs/` — full tests, typecheck, lint, ds:check, sitemap:check, production builds, capture/server logs.
