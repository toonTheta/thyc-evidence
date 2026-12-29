# THYC-232 — QR check-in (email + /status + staff camera + API)

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repos / branch heads (P2 review fixes applied):**
  - `registration-api` · branch `feat/thyc-232-qr-checkin-api` · head `3f4faefd63f18548ffedbdb8538c97bcfcbb567d` · base main `ac27e87305d39cabddf79a20d51aef2db919db64` · PR https://github.com/Thai-YC/registration-api/pull/84
  - `registration-web` · branch `feat/thyc-232-qr-checkin-web` · head `002cdab0496cb94b80604ce90e74d2bfa027c7f9` · base main `11687ae030ad54331adbdf8eb13f378243c8ec3f` · PR https://github.com/Thai-YC/registration-web/pull/157
- **Jira:** THYC-232 (owner decisions comment `13144`)

## Implemented

### API (`registration-api`)
- `internal/checkinqr`: QR version 3 (29×29), ECC **H**, payload = exact 10-digit `referenceCode` only, 4-module white quiet zone, `#222021` on white, centre YC27 mark on white rounded tile (~8.8% overlay; viewBox 37×37 matching design flow).
- `GET /v1/registration/status`: adds `referenceCode` + `checkInQrSvg` **only when `Approved`**; other statuses keep the old shape.
- `POST /v1/staff/check-in/resolve` (admissions only): body `{"referenceCode":"##########"}`; returns the existing eligible check-in item shape (with `version`, `workshops`, nullable `checkIn`). Unknown/malformed → 404 `not_found`; known but ineligible → 409 `registration_not_eligible`. Read-only; check-in remains idempotent `POST /v1/staff/applicants/{userID}/check-in`. No schema change, no signed token.
- Approval-confirmation email only (`internal/email`): QR block after approval sentence with `นำ QR นี้มาโชว์ตอนเช็คอินเข้าค่าย`, staff-verification copy, and plain-text/status-page fallback. **P2 fix:** HTML fallback sentence links `หน้าสถานะการสมัคร` and adds a CTA button `เปิดดู QR ในหน้าสถานะการสมัคร`; both point to `https://register.thaiyc.com/status`. Plain text includes the same `/status` URL. **SVG decision:** `<picture>` uses inline CID SVG (`yc27-checkin-qr.svg`) + CID PNG fallback (`yc27-checkin-qr.png`); both sent as base64 inline Resend attachments. OTP/scan-failure emails untouched.
- Docs updated (`staff-operations.md`, `approval-confirmation-email.md`, `applicant-status-and-staff-detail.md`). Dependency added: `github.com/skip2/go-qrcode`.

### Web (`registration-web`)
- `/status` Approved: top-of-main-column QR panel per design flow (dark panel, white QR plate + yellow shadow, 224px desktop / 220px mobile, copy, event meta, hint, caption). Not shown for non-Approved or missing QR data. Stale “ขณะนี้ยังไม่มีการแจ้งผลทางอีเมล” copy replaced.
- **P2 fix:** `/status` email notice is status-aware: Approved uses the approved-email notice; Rejected and Expired use neutral final-status copy `สถานะนี้ไม่มีการแจ้งผลทางอีเมล กรุณาตรวจสอบรายละเอียดการสมัครในหน้านี้` so they do not imply an approval/QR email. Draft/Submitted/Changes requested keep the conditional approval-email notice.
- `/staff/check-in`: camera QR scanner as primary path with permission primer before `getUserMedia`, 7 states per design flow: 01 permission, 02 scanning (rear lens first, switch camera), 03 found applicant confirm card (checkbox + confirm; no auto-check-in), 04 QR not found, 05 camera unavailable fallback, 06 already checked in / duplicate scan (no extra write), 07 legacy name/email search always available. Added `jsqr@1.4.0`; streams/timers cleaned up. Manual `identityConfirmed` + `expectedVersion` flow unchanged.

## P2 follow-up from Mara review
1. Approval email now includes the `/status` link in HTML (fallback sentence + CTA button) and plain text; covered by `TestApprovalTemplateThaiBrandingAndNoSecrets` and Resend payload test. Evidence regenerated: `api/approval-email.html`, `api/approval-email.txt`, `api/approval-email-preview.html`, `shots/thyc232-after-approval-email-preview-600.png` (links verified: 2 anchors to `https://register.thaiyc.com/status`).
2. Rejected/Expired status-page email notice copy corrected (see Web above); unit test added for both statuses; real-app screenshot added `shots/thyc232-after-status-rejected-1440x900.png`.
3. `measurements.json` is now included in both evidence folders and listed in each folder's `SHA256SUMS` manifest.
4. THYC-233 focus screenshot issue fixed on the evidence side (code unchanged): capture no longer calls `.focus()`/`.blur()` during metrics; `thyc233-after-focus-nav-1440x900.png` uses real keyboard Tab focus (`focusedElement` `ผู้สมัคร`, `focusVisible=True`, outline `rgb(252, 168, 5) 3px solid`) and has a different PNG hash from `thyc233-after-staff-overview-1440x900.png`.
5. Real inbox delivery and real phone camera scanning are documented below as explicit deploy/QA gates for Theo/owner; they are **not** claimed as tested locally.

## Verification (local only; GitHub Actions billing-blocked — not claimed green)

| Check | Result | Evidence |
|---|---|---|
| API `go test ./...` | PASS (all packages) | `logs/api-go-test.log` |
| API `go vet ./...` | PASS | `logs/api-go-vet.log` |
| API real curl on disposable PostgreSQL 17 + built API from head `3f4faef` | PASS: Approved status returns referenceCode + QR; Submitted omits both; resolve 200; finance 403; anonymous 401; unknown 404; ineligible 409; first check-in `alreadyCheckedIn=false`; repeat true same actor/time; duplicate resolve shows existing checkIn; attendance rows = 1 | `api/curl-transcript.md` |
| QR decode (macOS Vision + jsQR) | PASS on PNG, SVG, status SVG → `2320000001` | `api/qr-decode.txt` |
| Email HTML/text/attachments | Unit tests PASS; HTML has 2 `/status` links + CID SVG/PNG references; plain text has `/status` URLs; local preview rendered | `api/approval-email.html`, `api/approval-email.txt`, `api/approval-email-preview.html`, `shots/thyc232-after-approval-email-preview-600.png` |
| Web `pnpm test` | PASS — 119 files / 1063 tests + tooling 8 + 11 | `logs/web-232-test.log` |
| Web `pnpm typecheck` | PASS | `logs/web-232-typecheck.log` |
| Web `pnpm lint` | PASS — 0 errors (2 warnings: existing default-export warning + Next `<img>` suggestion) | `logs/web-232-lint.log` |
| Web `pnpm build` After / Before | PASS / PASS | `logs/web-after-build.log`, `logs/web-before-build.log` |
| Real-app capture | PASS — 33 total captures (THYC-232 21, THYC-233 12) + 1 email preview render · 0 failures · 0 page errors · overflowX 0/33 · 2 expected 404 console resource errors in state 04 | `captions.md`, `measurements.json`, `shots/` |

### API curl summary
- Approved status `referenceCode=2320000001`, `checkInQrSvg` 12,380 bytes, viewBox `0 0 37 37`; Submitted has neither field.
- Resolve admissions: HTTP 200 synthetic พลอย สุขใจ, version 2, checkIn none.
- Finance 403, anonymous 401, unknown code 404, ineligible 409.
- First mark HTTP 200 `alreadyCheckedIn=false`; repeat HTTP 200 `alreadyCheckedIn=true` same actor/time; resolve again returns same checkIn; DB attendance rows = 1.

## Real-app screenshots (synthetic API stub, Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce)

Before = production build of main `11687ae0` (:4491). After = production build of `002cdab0` (:4492). Camera states use a synthetic canvas `captureStream()` feed drawing the generated QR PNG; **physical device camera / real inbox not tested**.

| State | 1440×900 | 390×844 |
|---|---|---|
| Before /status (no QR) | `shots/thyc232-before-status-approved-1440x900.png` | `shots/thyc232-before-status-approved-390x844.png` |
| After /status Approved QR | `shots/thyc232-after-status-approved-qr-1440x900.png` | `shots/thyc232-after-status-approved-qr-390x844.png` |
| After /status Rejected neutral email notice | `shots/thyc232-after-status-rejected-1440x900.png` | — |
| 01 permission primer | `shots/thyc232-after-checkin-01-permission-1440x900.png` | `shots/thyc232-after-checkin-01-permission-390x844.png` |
| 02 scanning | `shots/thyc232-after-checkin-02-scanning-1440x900.png` | `shots/thyc232-after-checkin-02-scanning-390x844.png` |
| 03 found confirm | `shots/thyc232-after-checkin-03-found-confirm-1440x900.png` | `shots/thyc232-after-checkin-03-found-confirm-390x844.png` |
| 04 not found | `shots/thyc232-after-checkin-04-not-found-1440x900.png` | `shots/thyc232-after-checkin-04-not-found-390x844.png` |
| 05 camera error | `shots/thyc232-after-checkin-05-camera-error-1440x900.png` | `shots/thyc232-after-checkin-05-camera-error-390x844.png` |
| 06 already checked in | `shots/thyc232-after-checkin-06-already-1440x900.png` | `shots/thyc232-after-checkin-06-already-390x844.png` |
| 07 search fallback | `shots/thyc232-after-checkin-07-search-fallback-1440x900.png` | `shots/thyc232-after-checkin-07-search-fallback-390x844.png` |
| Before check-in | `shots/thyc232-before-checkin-1440x900.png` | `shots/thyc232-before-checkin-390x844.png` |
| Approval email preview | `shots/thyc232-after-approval-email-preview-600.png` (600px) | — |

All capture captions (including exact measured values) are in `captions.md`; raw measurements in `measurements.json`.

## Limitations / open risks
- No merge/deploy; production untouched.
- GitHub Actions billing-blocked; local test/build evidence only.
- Clients blocking both CID SVG and PNG fallback still get plain-text fallback pointing to `/status`; Resend attachment fields follow the provider schema and unit tests, not a real inbox.

## Deploy / QA checks required before production go-live (Theo / owner)
These are **not tested locally**; complete and attach evidence before enabling in production:
1. **Real inbox delivery:** send the approval email through the production Resend channel to controlled test inboxes (e.g. Gmail web/app, Outlook, Apple Mail). Verify subject/body copy, inline SVG QR renders, PNG fallback covers SVG-stripping clients, both `/status` links are clickable and open `https://register.thaiyc.com/status`, QR scans from the received email, and no raw reference code appears in email body. Record provider message ID and inbox screenshots.
2. **Real phone camera:** on physical iOS Safari, Android Chrome, and LINE in-app browser open `https://register.thaiyc.com/staff/check-in` as an admissions staff account. Allow camera permission (check primer before prompt), scan QR from both the received approval email and `/status`, confirm identity checkbox + confirm check-in, rescan duplicate (must show “เช็คอินแล้ว” with no second row), deny camera / unsupported browser fallback to name/email search. Record device, OS, browser and result.
3. **THYC-233 device pass (optional with same test):** verify dark staff navigation on physical iOS/Android safe areas, keyboard/switch focus and screen reader labels.
