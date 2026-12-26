# THYC-218 — Step 3 “ใบเสร็จสมัครค่าย”: align banner left edges + shorten YL follow-up copy (PR #144)

- **PR:** https://github.com/Thai-YC/registration-web/pull/144
- **Branch:** `fix/thyc-218-step3-banner-alignment-copy`
- **Tested head:** `a2339d86fbf9ccca1b8eeac1774b289f6952c796`
- **Before baseline:** `7f9a911ea89f03e843587a0a916cc5a4e4cf6891` (`origin/main` when started)
- **Date:** 2026-12-27
- **Page:** `/` → step 3 `ใบเสร็จสมัครค่าย` → action bar below the receipt uploader (`SubmissionSummary`: `.receipt-submit-blockers` yellow warning + `.receipt-submit-followups` gray YL panel)

## What changed (4 files, +62/−6)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/SubmissionSummary/styles.css` | 2 | 2 | Both `.receipt-submit-blockers ul` and `.receipt-submit-followups ul`: `padding-left: 18px` → `padding-left: 0; list-style: none;` so heading, list items and footer text share the same left edge. Icons, gaps, colors and panel layout untouched. |
| `src/modules/registration/components/SubmissionSummary/locales.ts` | 4 | 4 | Shortened gray-panel heading, the two items shown in the owner screenshot (`group_missing`, `endorsement_not_passed`) and the footer note. Other status-specific items and all submit/approval logic untouched. |
| `src/modules/registration/components/SubmissionSummary/index.spec.tsx` | 27 | 0 | Regression test for exact new copy, absence of the old copy, and status-driven list (both / group only / endorsement only / `group_not_confirmed`). |
| `src/modules/registration/components/SubmissionSummary/styles.spec.ts` | 29 | 0 | CSS regression test: both lists align at `padding-left: 0`, no `18px` indent remains, icon slots and panel flex layout kept. |

### Copy (gray panel)

| Element | Before `7f9a911e` | After `a2339d86` |
|---|---|---|
| Heading | `สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ` | `สิ่งที่ YL ต้องทำ` |
| Group task (`group_missing`) | `สร้างกลุ่มและเพิ่มสมาชิกให้ครบเงื่อนไข` | `สร้างกลุ่มและเพิ่มสมาชิกให้ครบ` |
| Endorsement task (`endorsement_not_passed`) | `อัปโหลดจดหมายรับรองจาก YL ของกลุ่ม` | `อัปโหลดจดหมายรับรอง` |
| Footer | `รายการเหล่านี้เป็นงานของ YL จึงไม่บล็อกการส่งใบสมัครของคุณ ส่วน Staff ยังตรวจเงื่อนไขกลุ่มและจดหมายตามเดิมก่อนอนุมัติ` | `ส่งใบสมัครได้ก่อน ทีมงานจะตรวจกลุ่มและจดหมายก่อนอนุมัติ` |

- The list is still driven by the real status response (`group_missing`, `group_not_confirmed`, `group_ineligible`, `endorsement_not_passed`, `new_church_letter_required`, `endorsement_pending_scan`); only the two items shown in the screenshot were reworded. `group_not_confirmed` (`ยืนยันกลุ่ม`), `group_ineligible`, `new_church_letter_required` and `endorsement_pending_scan` keep their existing accurate copy.
- No change to `canSubmit`, blocker filtering, `submitDisabled`, confirmation flow, or API requests; the only browser requests remain the same `GET` reads (profile, status, documents, references, workshops/reservations, yl-access) in Before and After.
- `ApplicationStatusPage` has its own separate status-page YL copy and was not touched (out of scope: this card is step 3 `ใบเสร็จสมัครค่าย`).

## Real-app Before/After measurements

**Before** = production build of `7f9a911e` served on `127.0.0.1:4492`; **After** = production build of `a2339d86` served on `127.0.0.1:4493`; both on `/` against the synthetic local API stub on `127.0.0.1:18777` (built with `NEXT_PUBLIC_API_URL=http://127.0.0.1:18777`). DOM measurements in `measure.json`.

States (synthetic `/v1/registration/status` responses):
- **`warning-only`:** blocked only by `receipt_not_passed` → yellow banner only, submit disabled.
- **`yl-only`:** `canSubmit: true`, blockers `group_missing` + `endorsement_not_passed`, receipt already passed → gray panel only, ready line visible, submit enabled.
- **`both`:** yellow + gray both visible (`submissionBlockers: ["receipt_not_passed"]`, blockers also include the two YL codes), submit disabled.

Measured text left edges are DOM Range bounding boxes of each rendered text block (title, every list item, footer note) relative to the viewport; `Δ` is max minus min across those blocks within one panel.

| Viewport | State | Panel | Before `7f9a911e` | After `a2339d86` |
|---|---|---|---|---|
| 1440×900 | warning-only | Yellow | title x=382, item x=400 (`Δ=18px`), icon x=354, box h=70.59 | title x=382, item x=382 (**`Δ=0px`**), icon x=354, box h=70.59 |
| 1440×900 | yl-only | Gray | title x=383, items x=401, footer x=383 (`Δ=18px`), icon x=355, box h=119.84 | title x=383, items x=383, footer x=383 (**`Δ=0px`**), icon x=355, box h=119.84 |
| 1440×900 | both | Yellow + Gray | Yellow `Δ=18px` (h 70.59), Gray `Δ=18px` (h 119.84) | Yellow `Δ=0px` (h 70.59), Gray `Δ=0px` (h 119.84) |
| 390×844 | warning-only | Yellow | title x=80, item x=98 (`Δ=18px`), icon x=52, box h=89.84 | title x=80, item x=80 (**`Δ=0px`**), icon x=52, box h=89.84 |
| 390×844 | yl-only | Gray | title x=83, items x=101, footer x=83 (`Δ=18px`), icon x=55, box h=159.84 | title x=83, items x=83, footer x=83 (**`Δ=0px`**), icon x=55, box h=**139.84** (−20px; footer wraps 3→2 lines) |
| 390×844 | both | Yellow + Gray | Yellow `Δ=18px` (h 89.84), Gray `Δ=18px` (h 159.84) | Yellow `Δ=0px` (h 89.84), Gray `Δ=0px` (h 139.84) |

- **No horizontal overflow** in any state/viewport: `scrollWidth` = 1440 at 1440, 390 at 390.
- **Console errors:** 0 in all 12 captures.
- **Icons/status unchanged:** icon left x stays 354/355 (1440) and 52/55 (390); yellow and gray panel outer left x (340 / 40) and box widths unchanged; warning copy unchanged.
- **Submit state unchanged:** `warning-only` and `both` → “ส่งใบสมัคร” disabled; `yl-only` → enabled and “พร้อมส่งใบสมัครแล้ว · ตรวจสอบข้อมูลอีกครั้งก่อนกดส่ง” still shown. “ตรวจข้อมูลล่าสุด” present in every state.
- **List markers:** computed `list-style-type: none` in both Before and After; the 18px left indent was the `ul` padding-left, now 0.

## Checks on clean archive of `a2339d86`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) |
| `pnpm test` | PASS — Vitest **111 files / 989 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | PASS (exit 0) |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | PASS — 31 routes, 89 local links |
| `pnpm build` | PASS (exit 0) |

Logs: `logs/` (`install-clean.log`, `test-clean.log`, `typecheck-clean.log`, `lint-clean.log`, `sitemap-check-clean.log`, `build-clean.log`, exit codes, plus capture builds/servers/API stub/capture logs). The capture builds additionally set `NEXT_PUBLIC_API_URL=http://127.0.0.1:18777` (see `build-before-capture.log`, `build-after-capture.log`).

## Limitations

- Verification uses a **synthetic local API stub** on `127.0.0.1:18777` with synthetic applicant data, not the real API/Postgres and not a deployed environment.
- The synthetic applicant is used only to reach step 3; no production applicant data was read or written.
- GitHub Actions CI is billing-blocked and is not claimed green.
- Not merged, not deployed, Jira not closed. Owner approval is required again before merge/deploy; Vera independent QA follows.
- `docs/` has no mention of the step-3 banner copy or indent, so no doc edit was needed.

## Files

- `shots/` — 12 PNGs: 3 states (`warning-only`, `yl-only`, `both`) × 2 viewports (1440×900, 390×844) × Before/After.
- `measure.json` — rendered text left edges, deltas, panel heights, icon positions, submit/ready state, overflow, console errors, requests for every shot.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic API stub.
- `logs/` — clean-archive checks + capture builds/servers/capture logs.
