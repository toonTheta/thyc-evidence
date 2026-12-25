# THYC-210 — Staff Finance flow UI evidence

**Tested commit:** Web `b5b7af2a1aa1112190698ea2a9c38f7f331660be` (`fix/thyc-210-finance-review-copy`; review-fix on original `fffac82adf5ca5ede36193f2ceae158ae8dcc06d`)
**Base:** `main` `a10f8d455d2cdb7a5271ceee1ca56f65a71d0dcb` (includes THYC-208 LINE ID merge; rebased clean)
**Scope:** UI only — 19 files in `src/modules/staff/components/...` and partner specs/snapshots. No API, DB, permissions, approval rules, CSV content or password changes.

**Environment:** local production builds (`after` `http://127.0.0.1:4208` at `fffac82a`; `before` `http://127.0.0.1:4210` at base `a10f8d45`), local API `http://127.0.0.1:18210`, local Postgres `127.0.0.1:55692`, local synthetic S3 `127.0.0.1:18300`. Synthetic accounts `thyc210.finance` (finance-only), `thyc210.admissions` (admissions-only), applicant `00000000-0000-4000-8000-000000000021` (`ivy-submitted@example.test`), synthetic receipt PNG `receipt-synthetic-masked.png`; emails blurred. No Production/real applicant data; no payment result saved and no CSV downloaded. Browser: Playwright 1.65.1 Chromium + WebKit, 1440×900 and 390×844.

## Review-fix addendum — `b5b7af2a1aa1112190698ea2a9c38f7f331660be` (fixes Vera Design QA blockers)

- **P1 mobile finance confirm vs fixed tabbar:** `PaymentReview/index.tsx` now scrolls the confirmation panel into view (`scrollIntoView({ block: "center", inline: "nearest" })`) and focuses the primary CTA (`ยืนยันบันทึกผลการเงิน`, `preventScroll: true`) when confirmation appears; `PaymentReview/styles.css` adds `scroll-margin-bottom: 96px` to `.staff-payment-confirm` and its embedded variant. At Chromium 390×844 after clicking `ตรวจสอบก่อนบันทึก` without manual scrolling: panel **y 255.1–492.5**, primary **y 362.5–412.5**, secondary `กลับไปแก้ไขผลตรวจ` **y 422.5–476.5**; fixed mobile tabbar is y 776–844. Both buttons are fully above the tabbar and `elementFromPoint` at center/top/bottom of each button hits that button's own label. Regression test added in `PaymentReview/index.spec.tsx` (asserts `scrollIntoView` + primary focus).
- **P2 mobile queue heads:** `staff-pages.css` keeps the section title and its right-side action on one row (`flex-wrap: nowrap` + title block `min-width: 0`): finance overview `เปิดคิว ›` at x 296.8–372 / y 752–796 beside title; finance applicants `รอตรวจ 1 คน` badge at x 260.3–355 / y 769–795 beside title (title right 252.3). No overflow; controls ≥44px.
- **Checks at b5b7af2a:** `pnpm typecheck` passed; `pnpm lint` 0 errors / 1 pre-existing warning; targeted Vitest `PaymentReview` + `StaffPages` **67/67 passed**; browser re-check (Chromium 390×844/1440×900) `check-fixed-b5b7af2a.json`; fixed screenshot `after-detail-finance-confirm-fixed-390x844.png` (35th screenshot).
- **AC5 `/staff/messages`:** remains THYC-209-owned; unchanged in this PR. `pending209` (13 measurements) remains in `manifest.json` until THYC-209 lands and V5 is re-run on the combined branch.

## Verification summary

- **V1 (AC1):** Finance-only `/staff` and `/staff/applicants` show `ฝ่ายการเงิน`, finance lead copy, `คิวตรวจการเงิน` before `รายการใบสมัครล่าสุด`, queue row + `เปิดคิวตรวจการเงิน ›` / mobile `เปิดคิว ›`, finance scope cards, no `จดหมายรับรอง` / `ตัดสินใจผลการรับสมัคร` prompts. API counts match (`total 16`, `financePending 1`) and queue/status filter clicks keep the same counts. Admission-only views keep admissions copy and have no finance queue. `Confirmed` is replaced by `ยืนยันที่นั่งแล้ว`; admissions-only detail has no finance shortcut.
- **V2 (AC2):** Local before/after on `/staff/applicants/[id]` finance-only:
  - 390×844: card top **1327.5 → 293.9**, entry button **1428.1–1482.1 → 407.7–461.7** (above fold 844); desktop 1440×900: card top **890.6 → 219.0**, button **915.6–967.6 → 244–296**.
  - Finance card is first under PageHeader; header badges `ผลสแกน: ผ่านแล้ว` and `ผลการเงิน: รอตรวจ`; sub `ดูใบเสร็จและบันทึกผลการเงินได้จากหน้านี้`; preview loads synthetic receipt.
  - Mobile open state: PaymentReview form precedes receipt viewer; desktop keeps viewer left / review right. Latest status, scan/finance separation and auto-approval condition note are present. Existing error/empty/scan/version/already-reviewed states remain covered by `FinanceReceiptShortcut.spec.tsx`.
- **V3 (AC3):** `PaymentReview` label `เหตุผล (จำเป็นเมื่อเลือกขอให้แก้ไข)` visible before and after typing; placeholder `ระบุสิ่งที่ต้องแก้ไข เช่น ยอดเงินหรือวันที่โอนไม่ตรง`; counter updates (`51/1000 ตัวอักษร` for typed test reason); auto-approval note remains visible. CTA colors measured in browser: normal `#222021` / `#FFFFFF` **16.20:1**, hover `#3A3637` / `#FFFFFF` **11.91:1**, focus-visible ring `3px #1F58B0` offset 3px **6.82:1**, disabled `#625D5B` / `#E7E3DD` **5.08:1**, loading token `#222021` / `#FFFFFF`; CSS unit test added. Confirm flow: `ยืนยันขอให้แก้ไขใบเสร็จของใบสมัครนี้?` + reason + `ยืนยันบันทึกผลการเงิน` / `กลับไปแก้ไขผลตรวจ`; `ผ่าน` confirm path checked and cancelled; zero payment-review POST requests sent. Required/disabled/title/reason logic preserved.
- **V4 (AC4):** Finance-only `/staff/reports` has `พื้นที่ทีมงาน · รายงานการเงิน`, finance lead, no `ส่งต่อฝ่ายการเงิน`, `ดาวน์โหลดรายงานการเงิน` + `ไฟล์ CSV · ฝ่ายการเงิน`, one `ก่อนส่งออกไฟล์` warning containing permission, downloader audit and CSV check text. `<select>` shows 7 options with preserved values: `(""→ทุกสถานะ)`, `Draft→ยังไม่ส่ง`, `Submitted→ส่งแล้ว รอตรวจ`, `Changes requested→ต้องแก้ไข`, `Approved→อนุมัติแล้ว`, `Rejected→ปฏิเสธการสมัคร`, `Expired→หมดเวลา`; each option selected and checked in browser. Admissions-only reports retain admissions export.
- **V5 (AC5):** Both roles on Chromium + WebKit at 390/1440: finance role badge `ฝ่ายการเงิน`, admissions role badge `ฝ่ายรับสมัคร`, shell has finance-only 3 menus / 4 mobile tabs, search input and tab heights ≥44px, no horizontal overflow. **Shared `/staff/messages` spacing/text is owned by THYC-209 and not edited in 210:** current base still measures search→empty **0px**, tab gap **6px desktop / 4px mobile**, mobile placeholder text width 173.7px > available 140–164px, and WebKit native category select 27/32px. These 13 measurements are recorded in `manifest.json` under `pending209`; they should pass after THYC-209 merges/rebases. No duplicate messages logic or CSS was changed in this PR.
- **AC6 / tap targets:** 122/122 blocking checks pass; all 210 pages have no horizontal overflow and no visible button/summary/input/select below 44px except the documented shared messages select pending THYC-209.

## Checks

- `pnpm test`: **106 files / 893 passed** (`tests-web.log`)
- `pnpm typecheck`: passed (`typecheck-web.log`)
- `pnpm lint`: 0 errors / 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) (`lint-web.log`)
- `pnpm ds:check`: 5 passed (`ds-web.log`)
- `pnpm build`: passed (`build-web.log`)
- Browser verification: **122/122 passed**, 13 pending THYC-209 shared `/staff/messages` measurements (`verify.log`, `manifest.json`, 34 screenshots at `fffac82a` + 1 review-fix screenshot at `b5b7af2a` = 35 screenshots)
- `PaymentReview/index.spec.tsx` and new `PaymentReview/styles.spec.ts` cover label visibility, new placeholder, counter, confirm text, CTA contrast tokens; `StaffPages/index.spec.tsx` covers finance/admissions role conditionals, queue/filters/reports options and detail order; snapshot updates include THYC-208 LINE ID row.

## Limitations

- Local synthetic data and disposable local services only; no staging/Production merge or deploy.
- GitHub Actions CI remains billing-blocked; not claimed green.
- Browser runs use Playwright Chromium/WebKit emulation (not physical devices).
- `/staff/password` mixed English/Thai copy observed and intentionally not changed (out of scope).
- `/staff/messages` shared spacing/placeholder/WebKit-select items remain pending THYC-209 as noted above.

## Screenshots (real app, synthetic masked data; Web `fffac82a` / base `a10f8d45`)

All 34 PNGs are in this directory. Before images are from the clean base `a10f8d45` build; after images are from tested `fffac82a`; captions in `manifest.json` include page, state, viewport and SHA. File groups:

- `before-overview-finance-{1440x900,390x844}.png`
- `before-applicants-finance-{1440x900,390x844}.png`
- `before-detail-finance-{1440x900,390x844}.png`
- `before-reports-finance-{1440x900,390x844}.png`
- `before-messages-finance-{1440x900,390x844}.png`
- `after-overview-finance-{1440x900,390x844}.png` + `after-overview-finance-queue-390x844.png`
- `after-applicants-finance-{1440x900,390x844}.png` + `after-applicants-finance-queue-390x844.png`
- `after-overview-admission-{1440x900,390x844}.png`
- `after-applicants-admission-{1440x900,390x844}.png`
- `after-detail-finance-entry-{1440x900,390x844}.png`
- `after-detail-finance-open-{1440x900,390x844}.png`
- `after-detail-finance-typed-{1440x900,390x844}.png`
- `after-detail-finance-confirm-{1440x900,390x844}.png`
- `after-detail-admission-{1440x900,390x844}.png`
- `after-reports-finance-{1440x900,390x844}.png`
- `after-messages-finance-{1440x900,390x844}.png`
