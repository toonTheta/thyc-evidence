# THYC-232 — QR check-in (email + /status + staff camera + API)

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repos / branch heads:**
  - `registration-api` · branch `feat/thyc-232-qr-checkin-api` · head `5b885131e17762e5224a9248a4622bd309cb74f9` · base main `ac27e87305d39cabddf79a20d51aef2db919db64`
  - `registration-web` · branch `feat/thyc-232-qr-checkin-web` · head `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · base main `11687ae030ad54331adbdf8eb13f378243c8ec3f`
- **Jira:** THYC-232 (owner decisions comment `13144`)

## Implemented

### API (`registration-api`)
- `internal/checkinqr`: QR version 3 (29×29), ECC **H**, payload = exact 10-digit `referenceCode` only, 4-module white quiet zone, `#222021` on white, centre YC27 mark on white rounded tile (~8.8% overlay; viewBox 37×37 matching design flow).
- `GET /v1/registration/status`: adds `referenceCode` + `checkInQrSvg` **only when `Approved`**; other statuses keep the old shape.
- `POST /v1/staff/check-in/resolve` (admissions only): body `{"referenceCode":"##########"}`; returns the existing eligible check-in item shape (with `version`, `workshops`, nullable `checkIn`). Unknown/malformed → 404 `not_found`; known but ineligible → 409 `registration_not_eligible`. Read-only; check-in remains idempotent `POST /v1/staff/applicants/{userID}/check-in`. No schema change, no signed token.
- Approval-confirmation email only (`internal/email`): QR block after approval sentence with `นำ QR นี้มาโชว์ตอนเช็คอินเข้าค่าย`, staff-verification copy, and plain-text/status-page fallback. **SVG decision:** `<picture>` uses inline CID SVG (`yc27-checkin-qr.svg`) + CID PNG fallback (`yc27-checkin-qr.png`); both sent as base64 inline Resend attachments. Open risk: real inbox rendering not tested here; PNG fallback protects clients that strip SVG. OTP/scan-failure emails untouched.
- Docs updated (`staff-operations.md`, `approval-confirmation-email.md`, `applicant-status-and-staff-detail.md`). Dependency added: `github.com/skip2/go-qrcode`.

### Web (`registration-web`)
- `/status` Approved: top-of-main-column QR panel per design flow (dark panel, white QR plate + yellow shadow, 224px desktop / 220px mobile, copy, event meta, hint, caption). Not shown for non-Approved or missing QR data. Stale “ขณะนี้ยังไม่มีการแจ้งผลทางอีเมล” copy replaced.
- `/staff/check-in`: camera QR scanner as primary path with permission primer before `getUserMedia`, 7 states per design flow: 01 permission, 02 scanning (rear lens first, switch camera), 03 found applicant confirm card (checkbox + confirm; no auto-check-in), 04 QR not found, 05 camera unavailable fallback, 06 already checked in / duplicate scan (no extra write), 07 legacy name/email search always available. Added `jsqr@1.4.0`; streams/timers cleaned up. Manual `identityConfirmed` + `expectedVersion` flow unchanged.

## Verification (local only; GitHub Actions billing-blocked — not claimed green)

| Check | Result | Evidence |
|---|---|---|
| API `go test ./...` | PASS (all packages) | `logs/api-go-test.log` |
| API `go vet ./...` | PASS | `logs/api-go-vet.log` |
| API real curl on disposable PostgreSQL 17 + built API | PASS: Approved status returns referenceCode + QR; Submitted omits both; resolve 200; finance 403; anonymous 401; unknown 404; ineligible 409; first check-in `alreadyCheckedIn=false`; repeat true same actor/time; duplicate resolve shows existing checkIn; attendance rows = 1 | `api/curl-transcript.md` |
| QR decode (macOS Vision + jsQR) | PASS on PNG, SVG, status SVG → `2320000001` | `api/qr-decode.txt` |
| Email HTML/text/attachments | Unit tests PASS; local preview rendered; 2 inline attachments | `api/approval-email.html`, `api/approval-email.txt`, `shots/thyc232-after-approval-email-preview-600.png` |
| Web `pnpm test` | PASS — 119 files / 1061 tests + tooling 8 + 11 | `logs/web-232-test.log` |
| Web `pnpm typecheck` | PASS | `logs/web-232-typecheck.log` |
| Web `pnpm lint` | PASS — 0 errors (2 warnings: existing default-export warning + Next `<img>` suggestion) | `logs/web-232-lint.log` |
| Web `pnpm build` After / Before | PASS / PASS | `logs/web-after-build.log`, `logs/web-before-build.log` |
| Real-app capture | PASS — 32 total captures across 232/233 · 0 failures · 0 page errors · overflowX 0/32 · 2 expected 404 console resource errors in state 04 | `captions.md`, `measurements.json`, `shots/` |

### API curl summary
- Approved status `referenceCode=2320000001`, `checkInQrSvg` 12,380 bytes, viewBox `0 0 37 37`; Submitted has neither field.
- Resolve admissions: HTTP 200 synthetic พลอย สุขใจ, version 2, checkIn none.
- Finance 403, anonymous 401, unknown code 404, ineligible 409.
- First mark HTTP 200 `alreadyCheckedIn=false`; repeat HTTP 200 `alreadyCheckedIn=true` same actor/time; resolve again returns same checkIn; DB attendance rows = 1.

## Real-app screenshots (synthetic API stub, Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce)

Before = production build of main `11687ae0` (:4491). After = production build of `88a19927` (:4492). Camera states use a synthetic canvas `captureStream()` feed drawing the generated QR PNG; **physical device camera / real inbox not tested**.

| State | 1440×900 | 390×844 |
|---|---|---|
| Before /status (no QR) | `shots/thyc232-before-status-approved-1440x900.png` | `shots/thyc232-before-status-approved-390x844.png` |
| After /status Approved QR | `shots/thyc232-after-status-approved-qr-1440x900.png` | `shots/thyc232-after-status-approved-qr-390x844.png` |
| 01 permission primer | `shots/thyc232-after-checkin-01-permission-1440x900.png` | `shots/thyc232-after-checkin-01-permission-390x844.png` |
| 02 scanning | `shots/thyc232-after-checkin-02-scanning-1440x900.png` | `shots/thyc232-after-checkin-02-scanning-390x844.png` |
| 03 found confirm | `shots/thyc232-after-checkin-03-found-confirm-1440x900.png` | `shots/thyc232-after-checkin-03-found-confirm-390x844.png` |
| 04 not found | `shots/thyc232-after-checkin-04-not-found-1440x900.png` | `shots/thyc232-after-checkin-04-not-found-390x844.png` |
| 05 camera error | `shots/thyc232-after-checkin-05-camera-error-1440x900.png` | `shots/thyc232-after-checkin-05-camera-error-390x844.png` |
| 06 already checked in | `shots/thyc232-after-checkin-06-already-1440x900.png` | `shots/thyc232-after-checkin-06-already-390x844.png` |
| 07 search fallback | `shots/thyc232-after-checkin-07-search-fallback-1440x900.png` | `shots/thyc232-after-checkin-07-search-fallback-390x844.png` |
| Before check-in | `shots/thyc232-before-checkin-1440x900.png` | `shots/thyc232-before-checkin-390x844.png` |

All 32 captions (including exact measured values) are in `captions.md`; raw measurements in `measurements.json`.

## Limitations / open risks
- No merge/deploy; production untouched.
- Physical phone camera (iOS Safari / Android Chrome / LINE in-app) and real Gmail/Outlook/Apple Mail delivery not verified locally.
- Clients blocking both CID SVG and PNG fallback still get plain-text fallback pointing to `/status`; Resend attachment fields follow the provider schema and unit tests, not a real inbox.
- GitHub Actions billing-blocked; local test/build evidence only.
