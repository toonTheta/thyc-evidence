# THYC-197 browser evidence

- Card: [THYC-197](https://siradanai.atlassian.net/browse/THYC-197) — Staff Finance receipt preview squeezed/not visible while review form is enabled in embedded manage aside.
- Tested commit: `d62ad991efee5989de7119c8c33cd7f86bc6c025` (`fix/thyc-197-finance-receipt-preview`, based on `76a702db2784cebd610c02f765b662084b792b40`).
- Baseline commit: `76a702db2784cebd610c02f765b662084b792b40` (`origin/main` before fix).
- Build: Next.js 16.3.0 production build (`NEXT_PUBLIC_API_URL=http://127.0.0.1:8467 pnpm build`), served by `next start`.
- Browser: Playwright Chromium headless, viewports 1440×900 and 390×844, locale `th-TH`, timezone `Asia/Bangkok`, reduced motion.
- Data/API: **synthetic mocked HTTP API** at `127.0.0.1:8467` (no real API, DB, storage, or production data). Synthetic receipt image shows payer `พร้อมใจ แสงใหม่`, amount `1,200.00 บาท`, date `25 ธ.ค. 2569 · 10:30 น.`, reference `THYC197-SYNTH-0001`, and is marked `SYNTHETIC TEST RECEIPT`. The baseline and fixed production builds ran against the same mock data.

## Verification results

| ID | Result | Evidence |
| --- | --- | --- |
| V1 | PASS on tested build | Desktop 1440×900 `/staff/applicants/[id]/manage` embedded receipt: before grid `0px 320px`, viewer 28px wide, image `0×0`, review overlaps viewer (`overlap: true`), fieldset/submit enabled. After grid `308px` one column, viewer 308px, image 280×498, review top 926px below viewer bottom 906px (`overlap: false`), form enabled after visible load. |
| V2 | PASS | Mobile 390×844 manage: preview 278×494px, review begins 36px below viewer, no overlap. Standalone `/staff/applicants/[id]/documents` desktop 1440×900: preview full width 1076px, no overlap. Base `.with-review` grid at this container: `574px 442px` two columns (browser measurement toggled class only in DOM for the check, not persisted). |
| V3 | PASS | Unit tests cover loading/hidden/error gating in `PaymentReview` and zero-size/error in embedded `StaffDocuments`. Browser simulated image failure: alert `แสดงภาพไม่สำเร็จ...`, preview removed, Finance region count 0, submit count 0. Simulated zero-size preview: image 0×0, status `ไม่พบพื้นที่แสดงหลักฐาน...`, fieldset disabled true, submit disabled true. Prepare/save guards also check readiness. |
| V4 | PASS (mocked API) | Reload link issued a second `POST /documents/{id}/read` and recovered ready state. Zoom 100% → 150% → 100%: image 280×498 → 420×747 inside 308px viewer (internal scroll) → 280×498; review card stays below viewer with `overlap: false` at all three steps. Changes requested flow: selected `ขอให้แก้ไข`, reason entered, confirmation shown, one `POST payment-review` sent with `expectedVersion: 7, receiptId: 59000000-...-0010, receiptVersion: 3, decision: "Changes requested", reason: "ยอดเงินโอนไม่ตรงกับหลักฐานการชำระเงิน (ข้อมูลสังเคราะห์)"`; mock state advanced to version 8 and success result shown. |
| V5 | PASS | `pnpm test`: 102 test files, 844 tests passed; tooling tests 8+11 passed (inside `pnpm test`). `pnpm typecheck` passed. `pnpm lint`: 0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts`. `pnpm ds:check`: 5 passed. Fixed and baseline `pnpm build` passed. Diff only 8 Web UI/test files; no API/DB/migration/permission changes. |
| V6 | Pending independent review | Dev Result, screenshots and SHA supplied; independent reviewer to confirm before Done. |

## Screenshots

### Before (baseline `76a702db`)

![Before desktop 1440](before-desktop-1440-manage.png)
`before-desktop-1440-manage.png` — `/staff/applicants/[id]/manage`, Submitted / Finance Pending, 1440×900, synthetic receipt. Baseline: receipt squeezed to 0px image width, review card overlaps preview, form enabled.

![Before mobile 390](before-mobile-390-manage.png)
`before-mobile-390-manage.png` — `/staff/applicants/[id]/manage`, Submitted / Finance Pending, 390×844, synthetic receipt. Baseline mobile was already stacked.

### After (tested `d62ad991`)

![After desktop 1440](after-desktop-1440-manage.png)
`after-desktop-1440-manage.png` — `/staff/applicants/[id]/manage`, Submitted / Finance Pending, 1440×900. Receipt visible full-width inside 392px aside (viewer 308px, image 280×498); payer name `พร้อมใจ แสงใหม่` and amount `1,200.00 บาท` readable.

![After desktop review](after-desktop-1440-manage-review.png)
`after-desktop-1440-manage-review.png` — `/staff/applicants/[id]/manage`, 1440×900. Finance review card stacked below preview with no overlap; controls enabled after receipt is visibly loaded.

![After mobile 390](after-mobile-390-manage.png)
`after-mobile-390-manage.png` — `/staff/applicants/[id]/manage`, 390×844. Receipt full-width, review card below, no overlap.

![Standalone documents desktop](after-desktop-1440-standalone-documents.png)
`after-desktop-1440-standalone-documents.png` — `/staff/applicants/[id]/documents`, 1440×900. Standalone read-only preview remains full-width without overlap; base two-column `.with-review` CSS verified separately at 574px + 442px.

![Error state](after-desktop-1440-error-state.png)
`after-desktop-1440-error-state.png` — `/staff/applicants/[id]/manage`, 1440×900. Simulated receipt image load failure: safe error alert, no preview, no review form or submit.

![Zero-size gating](after-desktop-1440-zero-size-gating.png)
`after-desktop-1440-zero-size-gating.png` — `/staff/applicants/[id]/manage`, 1440×900. Simulated squeezed/zero-size preview: status explains hidden preview, fieldset and submit disabled.

![Zoom 150](after-desktop-1440-zoom150.png)
`after-desktop-1440-zoom150.png` — `/staff/applicants/[id]/manage`, 1440×900. Zoom 150%: receipt scales inside its viewer with internal scroll; review card does not overlap.

![Confirm Changes requested](after-desktop-1440-confirm.png)
`after-desktop-1440-confirm.png` — `/staff/applicants/[id]/manage`, 1440×900. Confirmation step for `ขอให้แก้ไข` with synthetic reason.

![Saved Changes requested](after-desktop-1440-saved.png)
`after-desktop-1440-saved.png` — `/staff/applicants/[id]/manage`, 1440×900. Result after mock API save: `บันทึกผลการเงินส่งกลับแก้ไขแล้ว`, reviewer/reason displayed; mock state version 8.

## Limitations

- Browser evidence uses a synthetic mocked HTTP API, not the real registration API/database. `PaymentReview` request payload/UI behavior and no-API-change diff are covered; real API persistence is not claimed.
- Error and zero-size states are deliberately simulated in the browser (route abort and injected CSS width 0).
- The standalone documents route is read-only and does not render the Finance review form by existing product behavior; its desktop two-column `.with-review` base rule was verified by a temporary DOM class toggle during measurement, not shown as a persisted route state.
- Baseline/fixed screenshots were produced at the final tested tree content; commit `d62ad991` has the same 8 changed files and no additional changes.
