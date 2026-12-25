# THYC-199 browser evidence

- Card: [THYC-199](https://siradanai.atlassian.net/browse/THYC-199) — YL group endorsement page: remove member checkboxes, show read-only required names/count, accept dropped files immediately, replace old "สถานะไฟล์ที่ส่ง" list with plain Passed/Failed/Pending status + latest-file preview.
- Tested commit: `0243f2c34348707d859013371ec6bc3bd144fd45` (`fix/thyc-199-endorsement-upload-summary`, base `76a702db2784cebd610c02f765b662084b792b40`).
- Baseline commit: `76a702db2784cebd610c02f765b662084b792b40` (`origin/main` before fix).
- Build: Next.js 16.3.0 production build (`NEXT_PUBLIC_API_URL=http://127.0.0.1:8468 pnpm build`), served by `next start`.
- Browser: Playwright Chromium headless, 1440×900 and 390×844, locale `th-TH`, timezone `Asia/Bangkok`, reduced motion.
- API/data: **local synthetic mocked HTTP API** at `127.0.0.1:8468` (not the real Go API/DB/storage; no production data). Synthetic YL/group/members/endorsement PDF and PNG files; PDF/PNG are clearly marked `SYNTHETIC CHURCH ENDORSEMENT FORM · NOT REAL` / `SYNTHETIC SIGNED FORM`.

## Verification results

| ID | Result | Evidence |
| --- | --- | --- |
| V1 | PASS | Desktop 1440×900 before: 3 member checkboxes under "สมาชิกที่แบบฟอร์มนี้รับรอง". After: 0 checkboxes; heading "ต้องกรอกชื่อในแบบฟอร์ม 3 คน", read-only names อารยา/บดินทร์ (with `มีจดหมายใช้งานได้แล้ว` tag) /จันทร์; dropzone present. Mobile 390×844: same 0 checkboxes, count/names/dropzone visible, no horizontal overflow. Default decision applied: keep all existing eligible members, including covered B, and display it clearly. |
| V2 | PASS (browser + unit) | Browser dropped `signed-upload.png` via DataTransfer onto `#endorsement-signed-file` dropzone without selecting members: file appeared immediately and review enabled; invalid `payload.html` and oversized 10 MiB+1 file showed existing `เลือก PDF/JPEG/PNG ที่ไม่ว่าง ขนาดไม่เกิน 10 MiB` error locally without authorize call. Unit tests also cover drop, click/remove/choose, invalid type/oversize. |
| V3 | PASS (mock API) | Confirmation rendered `จะผูกไฟล์นี้กับสมาชิก 3 คน` + 3 names; authorize POST body had `recipientIds:["A","B","C"]`, `expectedGroupVersion:3`, exact `expectedRecipients` with A v3/b1, B v4/b1, C v5/b1 + replacement `req-c` v1, `name:"signed-upload.png"`, `contentType:"image/png"`, `size:50418`. Confirm performed PUT upload + finalize; mock state stored upload with `fileId:file-u-upload-1`, `recipients:["A","B","C"]`; existing `invalid_file`/`upload_expired`/recipient conflict paths kept and unit-tested. |
| V4 | PASS (mock API) | Latest passed PDF (seeded) showed badge `ผ่าน · ไฟล์พร้อมใช้งาน` + inline PDF canvas preview (preview frame 1509px desktop, 545px mobile) via `POST /signed-endorsements/{fileId}/read` `{"download":false}` and short-lived URL token; only latest upload rendered (1 latest section). After drop-upload finalize showed `กำลังตรวจไฟล์` + pending placeholder; polling moved to `ผ่าน · ไฟล์พร้อมใช้งาน` + inline PNG preview (image preview). Rejected mode showed `ไม่ผ่าน · ใช้งานไม่ได้ กรุณาส่งไฟล์ใหม่` + resend guidance, placeholder, and 0 read-grant requests. |
| V5 | PASS | After state: `#endorsement-scans` absent, text `สถานะไฟล์ที่ส่ง` absent, link `ดูสถานะไฟล์ที่ส่ง` absent, only one `ไฟล์ล่าสุดที่อัปโหลด` section; unit tests assert old anchor/list/link removed. |
| V6 | PASS | Preview/read logic still calls existing group-scoped `signed-endorsements/{fileId}/read` with bearer session; 120s short-lived URL grant is fetched into an in-memory blob URL and revoked on cleanup/expiry; no signed URL placed in DOM. Unit tests verify expired grant is not fetched and forbidden read clears protected group view/names. Browser simulated forbidden read: alert `สิทธิ์หรือเซสชันเปลี่ยนแปลง ไม่สามารถแสดงข้อมูลกลุ่มนี้ได้`, all names/preview gone (0 checkboxes, no latest section). |
| V7 | PASS | Empty mode: no eligible members shows `ไม่มีสมาชิกในกลุ่มที่ส่งจดหมายได้ในสถานะปัจจุบัน` + locked explanation, no file input/dropzone, no uploads empty text. Unit tests cover focus-refresh conflict preserving draft, logout clearing state, retry/reload, polling retryable errors and skeleton timing. Browser preview fetch error showed `โหลดตัวอย่างไฟล์ไม่สำเร็จ...`; clicking existing `โหลดข้อมูลล่าสุด` recovered PDF preview. Mobile 390 no horizontal overflow. Full `pnpm test`: 102 files / 843 tests passed; tooling 8+11 passed. `pnpm typecheck` passed; `pnpm lint` 0 errors (1 pre-existing warning in `src/modules/staff/services/operations/index.ts`); `pnpm ds:check` 5 passed; production builds passed for fixed and baseline. |
| Review | Pending independent review | Dev Result + inline screenshots + SHA supplied for reviewer. |

## Screenshots

All screenshots use the synthetic local mock API and synthetic data. Each caption includes route/state/viewport/tested SHA.

### Before — baseline `76a702db`

![Before desktop form](before-desktop-1440-form.png)
BEFORE desktop 1440×900 · `/yl/groups/[id]/endorsement` · baseline `76a702db` · checkboxes beside dropzone; review button disabled until members ticked.

![Before desktop scans](before-desktop-1440-scans.png)
BEFORE desktop 1440×900 · `/yl/groups/[id]/endorsement` · baseline `76a702db` · old "สถานะไฟล์ที่ส่ง" list of upload cards without inline preview.

![Before mobile form](before-mobile-390-form.png)
BEFORE mobile 390×844 · `/yl/groups/[id]/endorsement` · baseline `76a702db` · mobile checkboxes.

![Before mobile scans](before-mobile-390-scans.png)
BEFORE mobile 390×844 · `/yl/groups/[id]/endorsement` · baseline `76a702db` · old status list.

### After — tested `0243f2c3`

![After desktop form](after-desktop-1440-form.png)
AFTER desktop 1440×900 · `/yl/groups/[id]/endorsement` · tested `0243f2c3` · no checkboxes; read-only "ต้องกรอกชื่อในแบบฟอร์ม 3 คน" + 3 names (covered tag on บดินทร์) and always-usable dropzone.

![After desktop latest PDF](after-desktop-1440-latest-pdf.png)
AFTER desktop 1440×900 · `/yl/groups/[id]/endorsement` · tested `0243f2c3` · latest upload `ผ่าน · ไฟล์พร้อมใช้งาน` + inline PDF preview.

![After mobile form](after-mobile-390-form.png)
AFTER mobile 390×844 · `/yl/groups/[id]/endorsement` · tested `0243f2c3` · count/names + dropzone, no horizontal overflow.

![After mobile latest PDF](after-mobile-390-latest-pdf.png)
AFTER mobile 390×844 · `/yl/groups/[id]/endorsement` · tested `0243f2c3` · passed badge + PDF preview on mobile.

![After desktop dropped file](after-desktop-1440-dropped-file.png)
AFTER desktop 1440×900 · drag/drop valid PNG accepted immediately without selecting members.

![After desktop confirm upload](after-desktop-1440-confirm-upload.png)
AFTER desktop 1440×900 · confirmation shows `จะผูกไฟล์นี้กับสมาชิก 3 คน` + 3 derived names before upload.

![After desktop pending upload](after-desktop-1440-pending-upload.png)
AFTER desktop 1440×900 · after finalize latest upload shows `กำลังตรวจไฟล์` + pending preview placeholder while polling.

![After desktop uploaded passed image](after-desktop-1440-uploaded-passed-image.png)
AFTER desktop 1440×900 · after polling passes, latest uploaded PNG shows `ผ่าน · ไฟล์พร้อมใช้งาน` + inline image preview via short-lived signed read.

![After desktop rejected](after-desktop-1440-rejected.png)
AFTER desktop 1440×900 · Rejected latest upload: `ไม่ผ่าน · ใช้งานไม่ได้ กรุณาส่งไฟล์ใหม่`, resend guidance, no preview/read request.

![After desktop empty](after-desktop-1440-empty.png)
AFTER desktop 1440×900 · no eligible members: explicit empty state + locked explanation (no form/dropzone) and empty latest section.

![After desktop forbidden preview](after-desktop-1440-forbidden-preview.png)
AFTER desktop 1440×900 · simulated forbidden preview read grant clears protected group view and names.

![After desktop retry recovered](after-desktop-1440-retry-recovered.png)
AFTER desktop 1440×900 · simulated preview fetch failure placeholder followed by existing `โหลดข้อมูลล่าสุด` recovering PDF preview.

## Limitations

- Browser run uses a local synthetic mocked HTTP API, not the real registration API/PostgreSQL storage; real server permission/scan/version behavior is unchanged and covered by existing API tests, while Web payload and client-side guards are verified here.
- Error/forbidden/retry/empty states are simulated through mock modes/route abort; they are labelled in captions.
- Covered members remain included in the required recipient list per the default decision in the card; no owner change requested during implementation.
- Screenshots were captured from the production build of the final tree; commit `0243f2c3` contains the exact 8 changed files and no additional changes.
