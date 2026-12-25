# THYC-201 browser evidence

- Card: [THYC-201](https://siradanai.atlassian.net/browse/THYC-201) — Finance shortcut on staff applicant detail: view latest receipt and approve/request changes without entering Manage first.
- Tested commit: `bdc74884914c4bc5b4bd4f450640e064d81cf164` (`fix/thyc-201-staff-report-finance-review`, base `76a702db2784cebd610c02f765b662084b792b40`).
- Baseline commit: `76a702db2784cebd610c02f765b662084b792b40` (`origin/main` before fix).
- Build: Next.js 16.3.0 production build (`NEXT_PUBLIC_API_URL=http://127.0.0.1:8469 pnpm build`), served by `next start`.
- Browser: Playwright Chromium headless, 1440×900 and 390×844, locale `th-TH`, timezone `Asia/Bangkok`, reduced motion.
- API/data: **local synthetic mocked HTTP API** at `127.0.0.1:8469` (no real API/DB/storage/production data). Synthetic staff account and synthetic receipt marked `SYNTHETIC TEST RECEIPT` (`พร้อมใจ แสงใหม่`, 1,200.00 บาท, 25 ธ.ค. 2569).

## Verification results

| ID | Result | Evidence |
| --- | --- | --- |
| V1 | PASS | Baseline detail: no finance shortcut (only status badge + bottom กลับไปหน้าผู้สมัคร/จัดการใบสมัคร). Fixed Finance detail: card `ตรวจการเงิน` + `ดูใบเสร็จและตรวจการเงิน`; clicking opens inline preview in same page (`/staff/applicants/[id]`, no Manage navigation). Desktop preview 536×953px (natural 900×1600), viewer 564×700, review 442px right column, overlap false, form enabled after visible load. Mobile 390: preview 304×540 inside 320px viewer, review below (top 775), no horizontal overflow. |
| V2 | PASS (mock API) | Clicked `ผ่าน` → `ตรวจสอบก่อนบันทึก` → `ยืนยันบันทึกผลการเงิน`; one `POST payment-review` body `{expectedVersion:7, receiptId:"59000000-...-0010", receiptVersion:3, decision:"Passed", reason:""}`; mock state advanced to version 8 / Finance Passed; inline success `บันทึกผลการเงินผ่านแล้ว · ผู้ตรวจ: ทีมงาน...` shown. Parent detail refreshed: subtitle `ผลการเงินล่าสุด: ผ่านแล้ว`. Reopen shows `ผลการเงิน: ผ่านแล้ว` notice and 0 `ตรวจสอบก่อนบันทึก` buttons (no duplicate approve). |
| V3 | PASS (mock API + unit) | `ขอให้แก้ไข` submit disabled until reason entered (`disabledBeforeReason:true`); after filling synthetic reason, confirmation sends one POST `{expectedVersion:7, receiptId:"...", receiptVersion:3, decision:"Changes requested", reason:"ยอดเงินไม่ตรงกับหลักฐาน (ข้อมูลสังเคราะห์)"}`; mock state version 8 / Finance Changes requested; success result `บันทึกผลการเงินส่งกลับแก้ไขแล้ว`. Unit tests cover version conflict/application locked/receipt_not_ready/forbidden/unauthenticated/network uncertain/duplicate click/preview zero-size/error/no receipt/pending scan/version mismatch. |
| V4 | PASS | Admissions-only mode (`/__roles ["admissions"]`): `permissions.finance=false`, shortcut absent (`shortcutExists:false`, `bodyHasFinanceButton:false`), no preview/form. Dual-role and finance-only see shortcut based on `permissions.finance`. Existing API/server permission unchanged; no API contract/diff. |
| V5 | PASS | Preview-ready gating requires loaded image plus visible rect ≥120×80 inside viewer (ResizeObserver/resize, same principle as THYC-197/PR #123); submit button disabled until ready; zero-size/error show status and block form; signed grant expiry timer clears preview; confirmation required; `PaymentReview` retains duplicate-click/operation guards and immutable version/receipt payload. Unit tests cover hidden/error/expired/duplicate/no duplicate reviewed. |
| V6 | Pending independent review | `pnpm test`: 103 files / 848 tests passed; tooling 8+11 passed; `pnpm typecheck` passed; `pnpm lint` 0 errors (1 pre-existing warning in operations service); `pnpm ds:check` 5 passed; production build fixed+baseline passed. Manage route/component untouched; existing PaymentReview embedded/manage flow regression tests pass. Independent review requested from Mara. |

## Screenshots

### Before — baseline `76a702db`

![Before desktop detail](before-desktop-1440-detail.png)
BEFORE desktop 1440×900 · `/staff/applicants/[id]` · baseline `76a702db` · Finance staff detail has no receipt/review shortcut.

![Before desktop actions](before-desktop-1440-actions.png)
BEFORE desktop 1440×900 · `/staff/applicants/[id]` · baseline `76a702db` · bottom actions only กลับไปหน้าผู้สมัคร and จัดการใบสมัคร.

![Before mobile detail](before-mobile-390-detail.png)
BEFORE mobile 390×844 · `/staff/applicants/[id]` · baseline `76a702db`.

### After — tested `bdc74884`

![After desktop shortcut card](after-desktop-1440-shortcut-card.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · finance-only `ตรวจการเงิน` card + `ดูใบเสร็จและตรวจการเงิน` button; existing data/actions preserved.

![After desktop preview ready](after-desktop-1440-preview-ready.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · inline receipt preview + Finance review form enabled after preview visibly rendered; no overlap.

![After desktop confirm](after-desktop-1440-confirm.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · explicit confirmation before saving Passed.

![After desktop approved](after-desktop-1440-approved.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · saved Passed result inline + detail refreshed to `ผลการเงินล่าสุด: ผ่านแล้ว` (mock version 8), no duplicate form.

![After desktop already reviewed](after-desktop-1440-already-reviewed.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · reopening after save shows `ผลการเงิน: ผ่านแล้ว` notice and no approve form.

![After desktop changes requested](after-desktop-1440-changes-requested.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · `ขอให้แก้ไข` requires reason, exact version/receipt payload, saved Changes requested result.

![After desktop admissions only](after-desktop-1440-admissions-only.png)
AFTER desktop 1440×900 · `/staff/applicants/[id]` · tested `bdc74884` · Admissions-only account sees no finance shortcut.

![After mobile shortcut card](after-mobile-390-shortcut-card.png)
AFTER mobile 390×844 · `/staff/applicants/[id]` · tested `bdc74884` · finance shortcut card fits without overflow.

![After mobile preview ready](after-mobile-390-preview-ready.png)
AFTER mobile 390×844 · `/staff/applicants/[id]` · tested `bdc74884` · inline receipt preview and review form stacked below, no horizontal overflow.

## Limitations

- Browser run uses a local synthetic mocked HTTP API, not real registration API/PostgreSQL storage; Web payload, UI flow and permission visibility are verified, and existing API permission/version/scan enforcement is unchanged and covered by existing API tests.
- Admissions-only and finance visibility are simulated through mock roles/permissions; error/conflict/expired/zero-size paths are unit-tested and labelled.
- The shortcut is self-contained on the current `origin/main` base and applies the same readiness principle as THYC-197/PR #123 without modifying that separate PR or Manage route.
