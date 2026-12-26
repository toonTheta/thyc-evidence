# THYC-121 — Remove `เลือกแล้ว: <ชื่อคริสตจักร>` line under ChurchSearch (PR #142)

- **PR:** https://github.com/Thai-YC/registration-web/pull/142
- **Branch:** `fix/thyc-121-remove-selected-church-line`
- **Tested head:** `852c910f648ac1a43f2717f7c3aed63638d2a38e`
- **Before baseline:** `f43057de1cc689768ed4b780c82a18b33796643e` (`main`)
- **Date:** 2026-12-26
- **Page:** `/` applicant step 0 `ข้อมูลทั่วไป` → Card `03 คริสตจักร` (`ChurchSearch`)

## What changed (5 files, +78/−4)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/ChurchSearch/index.tsx` | 3 | 2 | Do not render `#church-help` when a church is selected; build `aria-describedby` from existing ids only (`church-error` / `church-help`) |
| `src/modules/registration/components/ChurchSearch/locales.ts` | 0 | 1 | Remove unused `selected: (v) => \`เลือกแล้ว: ${v}\`` locale |
| `src/modules/registration/components/ChurchSearch/index.spec.tsx` | 68 | 0 | Negative assertions (no `เลือกแล้ว`, no `#church-help` when selected), hint/aria/error/manual tests, change/clear flow |
| `src/common/design-system/editorial/components.tsx` | 1 | 1 | `EditorialInput` / `YCInput`: preserve caller-provided `aria-describedby` alongside generated hint/error ids instead of overwriting it with `undefined` |
| `src/common/design-system/editorial/components.spec.tsx` | 6 | 0 | Regression test for caller `aria-describedby` merge |

`docs/yc27-user-ui.md` was checked: it does not mention the `เลือกแล้ว` line or the church search hint, so no doc edit was needed.

### Why the shared primitive line was included

In the Before build, `ChurchSearch` already passed `aria-describedby={error ? "church-error church-help" : "church-help"}` to `YCInput`, but the rendered DOM had **no** `aria-describedby` attribute in any state (measured `null` even in error state). `EditorialInput` rendered `<input {...props} ... aria-describedby={describedBy} />`, overwriting the caller value. AC2 requires `aria-describedby` to point only to ids that exist, including `church-error` when there is an error. The 1-line merge fix makes the attribute real in the DOM; the `Before` real-app data below is the evidence of the original behavior.

## Real-app Before/After measurements

**Before** = production build of `f43057de` served on `127.0.0.1:4492`; **After** = production build of `852c910f` served on `127.0.0.1:4493`; both at `/` against the synthetic local API stub on `127.0.0.1:18776` (no real DB/deploy). DOM measurements in `measure.json`.

| Viewport | State | Before `f43057de` | After `852c910f` |
|---|---|---|---|
| 1440×900 | unselected | hint shown (`#church-help` = 1), no selected line; `aria-describedby` = `null` | hint shown (`#church-help` = 1, `เลือกชื่อจากผลค้นหา หรือเลือก “ระบุเอง”`), `aria-describedby="church-help"` |
| 1440×900 | selected school | input value `โรงเรียนกรุงเทพคริสเตียนวิทยาลัย`; `เลือกแล้ว:` line **1**; `#church-help` = 1; card h 313.3 | input value same; `เลือกแล้ว:` **0**; `#church-help` **0**; card h **287.3** (−26 px); gap to next card still 20 px; no overflow |
| 1440×900 | changed church | input value `คริสตจักรพระพร`; `เลือกแล้ว:` line **1** | input value `คริสตจักรพระพร`; `เลือกแล้ว:` **0**; `#church-help` **0**; card h 287.3 |
| 1440×900 | cleared input | hint shown | hint shown again (`#church-help` = 1, `aria-describedby="church-help"`), card h back to 313.3 |
| 1440×900 | unselected + error | alert `กรุณาเลือกคริสตจักร`, `aria-invalid="true"`, `aria-describedby` = `null` | alert `กรุณาเลือกคริสตจักร` (`role="alert"`), `aria-invalid="true"`, `aria-describedby="church-error church-help"`, no selected line |
| 1440×900 | selected + error | alert + `เลือกแล้ว:` line both shown; `aria-describedby` = `null` | alert shown; `เลือกแล้ว:` **0**; `#church-help` **0**; `aria-describedby="church-error"`; `aria-invalid="true"`; card h 346.09 → **320.09** |
| 390×844 | selected / changed / cleared | `เลือกแล้ว:` line shown; card h 354.39 | line 0, `#church-help` 0, card h 328.39 (−26 px); cleared restores hint + h 354.39; no overflow |
| 390×844 | selected + error | alert + selected line; `aria-describedby` = `null` | alert only, `aria-describedby="church-error"`, `#church-help` 0; card h 387.19 → 361.19 |
| 320×844 | selected / changed / cleared | `เลือกแล้ว:` line shown; card h 378.19 | line 0, `#church-help` 0, card h 352.19 (−26 px); cleared restores hint; no overflow |
| 320×844 | selected + error | alert + selected line; `aria-describedby` = `null` | alert only, `aria-describedby="church-error"`, `#church-help` 0; card h 410.98 → 384.98 |

- **Request parity (AC3):** changing a church issues the same `GET /v1/reference/churchs?q=…` requests in Before and After; clearing the input clears `profile.churchId` (`onChange(null, "")`) and restores the hint; no extra API/DB/contract change. Error states use the deliberate synthetic profile `POST` → `422` with `fields.churchId`; the resulting 422 console message is the only expected console error.
- **No horizontal overflow** in any captured state at 1440 / 390 / 320.
- **Spacing:** after selection the card shrinks by exactly the removed 20 px hint line + 6 px grid gap (−26 px); gap to the next card remains 20 px and no empty placeholder remains.

## Checks on clean archive of `852c910f`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) |
| `pnpm test` | PASS — Vitest **109 files / 970 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | PASS (exit 0) |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | PASS — 31 routes, 85 local links |
| `pnpm build` | PASS (exit 0) |

Logs: `logs/` (install, test, typecheck, lint, sitemap-check, build, API stub, web servers, capture).

## Limitations

- Verification uses a **synthetic local API stub** on `127.0.0.1:18776`, not the real API/Postgres and not a deployed environment. The church error state is produced by a deliberate stub `422 fields.churchId`; the real API validator was not exercised.
- `docs/yc27-user-ui.md` had no mention of the selected line/hint, so it is unchanged.
- GitHub Actions CI is billing-blocked and is not claimed green.
- Not merged, not deployed, Jira not closed by Ivy.

## Files

- `shots/` — 36 PNGs: 6 states (`unselected`, `selected`, `changed`, `cleared`, `unselected-error`, `selected-error`) × 3 viewports (1440×900, 390×844, 320×844) × Before/After.
- `measure.json` — DOM measurements, aria attributes, card heights, requests, console errors for every shot.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic API stub.
- `logs/` — clean-archive checks + capture/server logs.
