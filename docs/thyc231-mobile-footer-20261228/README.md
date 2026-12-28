# THYC-231 — remove duplicate mobile footer links on the applicant editor

- **Card:** [THYC-231](https://siradanai.atlassian.net/browse/THYC-231) — owner directive 2026-12-28 (“เอาตรงนี้ออกให้ที เจอหลายหน้าเลย”)
- **Repo:** Thai-YC/registration-web · branch `fix/thyc-231-mobile-footer`
- **After (branch head):** `47a4db702cd794c94055a9c31c14f9e72d8632c5`
- **Before (baseline main):** `11687ae030ad54331adbdf8eb13f378243c8ec3f`
- **Status:** local verification only · no merge · no deploy · production unchanged
- **Evidence pack:** `/Users/siradanaisutin/OpenBot/Shared/THYC-231-mobile-footer-20261228/`

## Problem

On viewports ≤760px, `RegistrationEditor` rendered a `.applicant-mobile-links` footer with three stacked links under the application content on all three steps: `สถานะใบสมัคร` (`/status`), `ข้อความถึงทีมงาน` (`/messages`), `คำถามที่พบบ่อย` (`/help`). The persistent AppShell bottom tab bar already links to those same destinations, so the block duplicated navigation and pushed content down.

## Fix (4 files, +20 / −21)

1. `src/modules/registration/components/RegistrationEditor/index.tsx`
   - Removed the three anchors (`/status`, `/messages`, `/help`) from `<footer className="applicant-mobile-links">`; kept `<p className="applicant-identity">Youth Challenge 2027</p>`.
   - Removed the now-unused `next/link` import.
2. `src/client/styles/yc27-user.css`
   - Removed dead `.applicant-mobile-links a` rules (both mobile blocks).
   - Removed unused link gap; identity keeps the 100% row, divider and 12px/11px footer styling, no top margin gap left behind.
3. `src/modules/registration/components/RegistrationEditor/index.spec.tsx`
   - Asserts the editor mobile footer has zero anchors, only the `Youth Challenge 2027` identity, no `/status`, `/messages`, `/help` anchors in editor content, and that `applicantNav` still contains all three destinations.
   - Step-3 test no longer expects a footer FAQ link.
4. `src/modules/registration/components/RegistrationEditor/styles.spec.ts`
   - Updated the mobile footer spacing assertion, asserts dead `a` rules are gone, the footer markup has only identity, and editor TSX contains no `/status`, `/messages`, `/help` hrefs.

Not changed: AppShell / bottom tab bar / sidebar navigation, `/status`, `/messages`, `/help`, `/yl/*`, homepage, API, auth, email, permissions.

## Local checks (local only — GitHub Actions billing-blocked; no CI-green claim)

| Check | Result | Log |
|---|---|---|
| Targeted specs (`RegistrationEditor/index.spec.tsx`, `styles.spec.ts`) | PASS — 2 files / 64 tests | `logs/web-targeted-test.log` |
| Full `pnpm test` | PASS — Vitest 119 files / 1053 tests + tooling ESLint 8/8 + UX 11/11 | `logs/web-test-full.log` |
| `pnpm typecheck` | PASS — exit 0 | `logs/web-typecheck.log` |
| `pnpm lint` | PASS — exit 0 · 0 errors · 1 pre-existing warning (untouched file) | `logs/web-lint.log` |
| `pnpm build` (After, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18781`) | PASS — exit 0, 24 routes | `logs/web-after-build.log` |
| `pnpm build` (Before baseline) | PASS — exit 0, 24 routes | `logs/web-before-build.log` |
| Real-app capture (18 PNG + 5-page nav check) | PASS — 0 failures, 0 console errors, 0 page errors, 0 overflowX | `logs/capture.log`, `measurements.json` |

## Real-app Before/After evidence

- **Before** = clean production build of baseline main `11687ae0` served on `127.0.0.1:4491`.
- **After** = clean production build of branch head `47a4db70` served on `127.0.0.1:4492`.
- Both point at the local synthetic API stub `api-stub.mjs` (`127.0.0.1:18781`, synthetic applicant `synthetic.applicant230@example.test`, no production calls).
- Chromium via Playwright 1.65.1, `reducedMotion: reduce`, locale `th-TH`. Viewports **1440×900** and **390×844**.
- Captured all 3 applicant steps (`ข้อมูลทั่วไป`, `เลือก Workshop`, `ใบเสร็จสมัครค่าย`) Before/After at both viewports, plus nearby pages `/status`, `/messages`, `/help` at 390×844.

### Measured results (`measurements.json`)

| Check | Before `11687ae0` | After `47a4db70` |
|---|---|---|
| Mobile footer anchors at 390×844, all 3 steps | **3** each (`/status`, `/messages`, `/help`) | **0** each |
| Mobile footer visible at 390×844 | true | true (identity only) |
| `Youth Challenge 2027` identity still present (390 + 1440) | true (`Youth Challenge 2027`) | true (`Youth Challenge 2027`) |
| Duplicate `/status`, `/messages`, `/help` links in editor content | 3 | **0** |
| Desktop 1440×900 layout/content | baseline | identical (only dead hidden anchors removed; visible desktop footer unchanged) |
| Bottom tab bar links | 5 | 5 (`/`, `/status`, `/messages`, `/help`, `/yl/groups`) |
| Nav `aria-current="page"` on all 5 routes | n/a | correct on all 5 (`/`, `/status`, `/messages`, `/help`, `/yl/groups`) |
| Nearby `/status`, `/messages`, `/help` at 390×844 | no stacked footer block (only contextual in-page link) | unchanged, no stacked footer block |
| Horizontal overflowX | 0 / 18 runs | 0 / 18 runs |
| Console errors / page errors | 0 / 0 | 0 / 0 |

All 18 screenshot captions with page/section/state/viewport/SHA/measurements are in **`captions.md`**. 18 PNG under `shots/`.

## Scope & boundaries

- Owner circled only the three links; `Youth Challenge 2027` identity was kept and spacing adjusted so no empty gap or odd divider remains.
- No merge, no deploy, no Jira status change, no production data touched.
- The nearby pages `/status`, `/messages`, `/help` have their own in-page contextual links (e.g. “ดูคำถามที่พบบ่อย”); those are not the duplicated footer block and were left untouched.
- Visual check: inspected After 390×844 step 1/2/3 and Before/After 1440×900; footer shows single centered identity above the bottom tab bar, clean spacing.
