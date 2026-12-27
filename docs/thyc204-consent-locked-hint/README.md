# THYC-204 — Remove “บันทึกความยินยอมแล้ว · ไม่สามารถยกเลิกได้” hint on step 1/3 card 04 (PR #145)

- **PR:** https://github.com/Thai-YC/registration-web/pull/145
- **Branch:** `fix/thyc-204-remove-consent-locked-hint`
- **Tested head:** `3314f18e41364cd132cd09fd7590fee7a32d0983`
- **Before baseline:** `e41ae3c0b797064aaad2002a7bc559669d5df5a7` (`origin/main`)
- **Date:** 2026-12-27
- **Page:** `/` → step 1/3 `ข้อมูลทั่วไป` → card `04 เลขบัตรประชาชน` (`RegistrationEditor`)
- **Scope:** owner instruction 27 Dec 2026 08:16 (recorded in THYC-204 comment 13059) to remove **only** the locked hint line `บันทึกความยินยอมแล้ว · ไม่สามารถยกเลิกได้` from the applicant page. Consent/checkbox logic, submit flow, API and other PDPA flow are unchanged; this PR does **not** complete the wider THYC-204 decision/consent work.

## Changed files (3 files, +17/−3)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/RegistrationEditor/locales.ts` | 0 | 1 | Remove unused `nationalIdConsentLocked` string |
| `src/modules/registration/components/RegistrationEditor/index.tsx` | 1 | 1 | Saved consent checkbox no longer receives a hint (`hint={consentSaved ? undefined : locales.nationalIdConsentHint}`) |
| `src/modules/registration/components/RegistrationEditor/index.spec.tsx` | 16 | 1 | Assert old locked hint is absent after save and on an already-saved profile; keep checkbox checked/disabled; pre-consent hint still present |

### What stays the same

- `consentSaved` still locks the checkbox: `checked=true`, `disabled=true`, clicking cannot uncheck.
- Before consent: hint `ต้องยินยอมก่อนบันทึกและถัดไป` still renders and checkbox remains enabled/unchecked.
- National ID input, saved hint (`บันทึกแล้ว (ลงท้าย …)`), save/submit/PDPA logic and API calls are untouched.
- `EditorialCheckbox` already omits the hint node and drops `nationalIdConsent-hint` from `aria-describedby` when `hint` is undefined; no shared design-system change needed.

## Real-app Before/After measurements

**Before** = production build of `e41ae3c0` on `127.0.0.1:4492`; **After** = production build of `3314f18e` on `127.0.0.1:4493`; both on `/` against synthetic local API stub `127.0.0.1:18780` (`NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`). Synthetic modes: `saved-consent` (`nationalIdConsent:true`, `nationalIdLast4:"1234"`) and `pre-consent` (`nationalIdConsent:false`, `nationalIdLast4:""`).

| Viewport | State | Metric | Before `e41ae3c0` | After `3314f18e` |
|---|---|---|---|---|
| 1440×900 | saved-consent | Locked hint text / count | `บันทึกความยินยอมแล้ว · ไม่สามารถยกเลิกได้` · count 1 (`oldLockedHint` matches 2) | **absent · count 0 (`oldLockedHint` 0)** |
| 1440×900 | saved-consent | `#nationalIdConsent-hint` | 1 node, visible | **0 nodes** |
| 1440×900 | saved-consent | `aria-describedby` on checkbox | `nationalIdConsent-hint` | **`null`** |
| 1440×900 | saved-consent | Checkbox `checked` / `disabled` | `true` / `true` | **`true` / `true`** |
| 1440×900 | saved-consent | Card 04 height | 337.3px | **311.3px (−26px)** |
| 390×844 | saved-consent | Locked hint text / count | old line · count 1 | **absent · count 0** |
| 390×844 | saved-consent | `#nationalIdConsent-hint` / `aria-describedby` | 1 visible / `nationalIdConsent-hint` | **0 / `null`** |
| 390×844 | saved-consent | Checkbox `checked` / `disabled` | `true` / `true` | **`true` / `true`** |
| 390×844 | saved-consent | Card 04 height | 331.39px | **305.39px (−26px)** |
| 1440×900 | pre-consent | Hint text / count | `ต้องยินยอมก่อนบันทึกและถัดไป` · 1 | **same · 1** |
| 1440×900 | pre-consent | Checkbox `checked` / `disabled` / `aria-describedby` | `false` / `false` / `nationalIdConsent-hint` | **same** |
| 1440×900 | pre-consent | Card 04 height | 337.3px | **337.3px** |
| 390×844 | pre-consent | Hint text / count | `ต้องยินยอมก่อนบันทึกและถัดไป` · 1 | **same · 1** |
| 390×844 | pre-consent | Checkbox `checked` / `disabled` | `false` / `false` | **same** |
| 390×844 | pre-consent | Card 04 height | 331.39px | **331.39px** |

- **No horizontal overflow** (`scrollWidth` 1440 / 390); **console errors 0** in all 8 captures.
- The removed hint is the only visual delta: the saved checkbox row stays visible and locked; the national ID saved hint (`บันทึกแล้ว (ลงท้าย 1234) · หากแก้ไขให้กรอกใหม่ทั้ง 13 หลัก`) remains.
- No change in network requests (same GET reads only).

## Checks on clean archive of `3314f18e`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) |
| `pnpm test` | PASS — Vitest **112 files / 998 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | PASS (exit 0) |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | PASS — 31 routes, 89 local links |
| `pnpm build` | PASS (exit 0) |

Logs: `logs/` (`install-clean.log`, `test-clean.log`, `typecheck-clean.log`, `lint-clean.log`, `sitemap-check-clean.log`, `build-clean.log`, capture builds/servers/api/capture).

## Limitations

- Verification uses a **synthetic local API stub** on `127.0.0.1:18780` with synthetic applicant data, not real API/Postgres/deploy; no production applicant data read or written.
- Scope is only the owner-ordered hint removal; THYC-204 broader PDPA decision/consent changes remain untouched (card remains To Do for that work).
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed; owner/Gordon approval required before merge/deploy.

## Files

- `shots/` — 8 PNGs: `saved-consent` and `pre-consent` × 2 viewports (1440×900, 390×844) × Before/After.
- `measure.json` — hint count/text, `aria-describedby`, checkbox checked/disabled, card height, old hint matches, overflow, console errors, requests.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic API stub.
- `logs/` — clean-archive checks + capture logs.
