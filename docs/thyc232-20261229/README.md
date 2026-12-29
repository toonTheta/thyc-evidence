# THYC-232 — QR check-in (email + /status + staff camera + API)

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repos / branch heads (final, includes orange H badge follow-up; web rebased onto main after #158 merged):**
  - `registration-api` · branch `feat/thyc-232-qr-checkin-api` · head `4d05da4c4c4e6b5d8034842a744a2de42cd4f9dc` · base main `ac27e87305d39cabddf79a20d51aef2db919db64` · PR https://github.com/Thai-YC/registration-api/pull/84
  - `registration-web` · branch `feat/thyc-232-qr-checkin-web` · head `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · base main `56d5ac8293fd75235348cd5daf7dc6d3b4ea3f46` (merged #158 dark staff nav) · PR https://github.com/Thai-YC/registration-web/pull/157 · rebased cleanly; only CSS conflict resolved by keeping main #158 block + staff-brand-mark sizing
- **Jira:** THYC-232 (owner decisions comment `13144`)

## Implemented

### API (`registration-api`)
- `internal/checkinqr`: QR version 3 (29×29), ECC **H**, payload = exact 10-digit `referenceCode` only, 4-module white quiet zone, `#222021` on white. Centre badge is the **orange "H" figure** from HERE I AM on a **white rounded tile** (no dark stamp), height = 21.7% of QR modules, tile = 29.6% of QR modules (~8.8% of QR area), aspect 461:777. SVG embeds the badge as an inline `data:image/png;base64` asset (self-contained, no network) and PNG draws the same bitmap bilinearly into the white rounded tile.
- `GET /v1/registration/status`: adds `referenceCode` + `checkInQrSvg` **only when `Approved`**; other statuses keep the old shape.
- `POST /v1/staff/check-in/resolve` (admissions only): body `{"referenceCode":"##########"}`; returns the existing eligible check-in item shape (with `version`, `workshops`, nullable `checkIn`). Unknown/malformed → 404 `not_found`; known but ineligible → 409 `registration_not_eligible`. Read-only; check-in remains idempotent `POST /v1/staff/applicants/{userID}/check-in`. No schema change, no signed token.
- Approval-confirmation email only (`internal/email`): QR block after approval sentence with `นำ QR นี้มาโชว์ตอนเช็คอินเข้าค่าย`, staff-verification copy, and plain-text/status-page fallback. HTML fallback sentence links `หน้าสถานะการสมัคร` and adds a CTA button `เปิดดู QR ในหน้าสถานะการสมัคร`; both point to `https://register.thaiyc.com/status`. Plain text includes the same `/status` URL. **SVG decision:** `<picture>` uses inline CID SVG (`yc27-checkin-qr.svg`) + CID PNG fallback (`yc27-checkin-qr.png`); both sent as base64 inline Resend attachments. OTP/scan-failure emails untouched.
- Docs updated (`staff-operations.md`, `approval-confirmation-email.md`, `applicant-status-and-staff-detail.md`). Dependency added: `github.com/skip2/go-qrcode`.

### Web (`registration-web`)
- `/status` Approved: top-of-main-column QR panel per design flow (dark panel, white QR plate + yellow shadow, 224px desktop / 220px mobile, copy, event meta, hint, caption). Not shown for non-Approved or missing QR data. Stale “ขณะนี้ยังไม่มีการแจ้งผลทางอีเมล” copy replaced.
- `/status` email notice is status-aware: Approved uses the approved-email notice; Rejected and Expired use neutral final-status copy `สถานะนี้ไม่มีการแจ้งผลทางอีเมล กรุณาตรวจสอบรายละเอียดการสมัครในหน้านี้`; Draft/Submitted/Changes requested keep the conditional approval-email notice.
- Staff nav badge (shared StaffWorkspace used by `/staff/*` and `/staff/check-in`): replaced the full YC27/HERE I AM wordmark with the **orange H figure only** on the existing white rounded tile; desktop 34px high / mobile 28px high with `alt=""` and existing accessible link label `Youth Challenge 2027 · พื้นที่ทีมงาน`.
- `/staff/check-in`: camera QR scanner as primary path with permission primer before `getUserMedia`, 7 states per design flow: 01 permission, 02 scanning (rear lens first, switch camera), 03 found applicant confirm card (checkbox + confirm; no auto-check-in), 04 QR not found, 05 camera unavailable fallback, 06 already checked in / duplicate scan (no extra write), 07 legacy name/email search always available. Added `jsqr@1.4.0`; streams/timers cleaned up. Manual `identityConfirmed` + `expectedVersion` flow unchanged.

## Owner feedback follow-up — orange "H" badge (2026-12-29)
Owner sent `IMG_7239.jpg` (HERE I AM artwork, SHA-256 `daaa35e9e15802323bcc2337311f9ef20069b94be605a7ea7a886c7819a73cea`) and asked to replace every new YC27-wordmark icon with the orange H figure. Mise updated the design reference in parallel; **we matched her crop exactly**:
- Reference crop: `Shared/THYC-232-qr-design/src/yc27-figure.png` · 461×777 RGBA · SHA-256 `bdaa6d16ac2a1c9a33a26e4f502f0cff3bfd9c1f699506cc53b7a3f4f88f72ac` (same figure in `THYC-232-framer-20261228/src/logo.png`; source IMG crop bbox around x142..469, y623..1173 with clean colour threshold on `#FD6C01` orange).
- Web staff nav badge uses that exact 461×777 crop (`public/yc27/h-mark.png`, same SHA-256 `bdaa6d16…`), styled on the white rounded tile.
- API `internal/checkinqr/h-mark.png` is derived from Mise's crop as a 96×162 flattened-white palette PNG (SHA-256 `086f6fbc24e4c2d3d3aa6f5e3e2edd892e75538b57f8b732541a017a63aa31d2`), embedded in Go and inline in SVG; same bitmap is drawn into the PNG fallback. Evidence copies: `assets/yc27-figure-mise.png`, `assets/h-mark-96.png` (web asset is in the web PR).
- Applied to: QR centre badge in `/status` 1440/390, QR SVG + PNG fallback in approval email, and staff nav badge on `/staff` + `/staff/check-in` (desktop + mobile, both PR #157 and PR #158). No other new UI spot used the YC27 wordmark as an icon; existing applicant/email header brand logo assets were not changed.
- **White rounded background + white quiet zone kept:** tile is `#FFFFFF` rounded (rx = 22% of tile); 4-module quiet zone unchanged and no element touches it; overlap ~8.8% of QR area (<10%), ECC H.
- **QR decode re-verified:** macOS Vision and jsQR 1.4.0 both decode `2320000001` from PNG, SVG and status SVG; macOS Vision also decodes the actual `/status` 1440 & 390 screenshots and the approval email preview screenshot. See `api/qr-decode.txt`.
- **Contrast re-verified:** orange `#FD6C01` figure on white `#FFFFFF` tile = **2.87:1** (decorative brand graphic, not a state/control indicator; `alt=""`, link has accessible name; pre-existing YC27 orange token on white); orange on dark `#222021` = 5.65:1; white tile on dark `#222021` = 16.20:1. Nav text/link contrast unchanged: cream `#E9E1D6` 12.50:1, inactive 10.70:1, active 8.29:1, muted 7.84:1, focus 8.29:1. QR module contrast unchanged: `#222021` on `#FFFFFF` = 16.20:1.

## P2 follow-up from Mara review (retained)
1. Approval email includes the `/status` link in HTML (fallback sentence + CTA button) and plain text; covered by tests.
2. Rejected/Expired status-page email notice copy corrected; unit test added; `shots/thyc232-after-status-rejected-1440x900.png`.
3. `measurements.json` included in both evidence folders and each `SHA256SUMS` manifest.
4. THYC-233 focus screenshot recaptured with real keyboard Tab focus; PNG hash differs from overview.
5. Real inbox delivery and real phone camera documented as explicit deploy-checks for Theo/owner (not claimed tested).

## Rebase after #158 merged (THYC-232 Web)
- `registration-web` main advanced to `56d5ac82` (merge of #158 dark staff nav) while PR #157 was open. PR #157 was rebased onto that main: only `AppShell/shell.module.css` conflicted; resolution keeps main's THYC-233 dark navigation block and appends the staff `staff-brand-mark` sizing rules. All 232 staff check-in captures were regenerated at rebased head `7f1beeb8`, so they now show the merged dark staff nav plus orange H badge; `/status` QR panel is unchanged.
- THYC-233 orange H badge follow-up is on a separate branch/PR because #158 merged at `e7c62b3e`; see THYC-233 comment `#13146`/`#13148` and PR #160.

## Verification (local only; GitHub Actions billing-blocked — not claimed green)

| Check | Result | Evidence |
|---|---|---|
| API `go test ./...` | PASS (all packages) | `logs/api-go-test.log` |
| API `go vet ./...` | PASS | `logs/api-go-vet.log` |
| API real curl on disposable PostgreSQL 17 + built API from head `4d05da4` | PASS: Approved status returns referenceCode + QR; Submitted omits both; resolve 200; finance 403; anonymous 401; unknown 404; ineligible 409; first check-in `alreadyCheckedIn=false`; repeat true same actor/time; duplicate resolve shows existing checkIn; attendance rows = 1 | `api/curl-transcript.md` |
| QR decode (macOS Vision + jsQR) | PASS on PNG, SVG, status SVG; Vision also passes `/status` 1440/390 screenshots and email preview → `2320000001` | `api/qr-decode.txt` |
| Email HTML/text/attachments | Unit tests PASS; HTML has 2 `/status` links + CID SVG/PNG references; plain text has `/status` URLs; local preview rendered | `api/approval-email.html`, `api/approval-email.txt`, `api/approval-email-preview.html`, `shots/thyc232-after-approval-email-preview-600.png` |
| Web `pnpm test` | PASS — 120 files / 1067 tests + tooling 8 + 11 | `logs/web-232-test.log` |
| Web `pnpm typecheck` | PASS | `logs/web-232-typecheck.log` |
| Web `pnpm lint` | PASS — 0 errors (2 warnings: existing default-export warning + Next `<img>` suggestion) | `logs/web-232-lint.log` |
| Web `pnpm build` After / Before | PASS / PASS | `logs/web-after-build.log`, `logs/web-before-build.log` |
| Real-app capture | PASS — 33 total captures (THYC-232 21, THYC-233 12) + 1 email preview render · 0 failures · 0 page errors · overflowX 0/33 · 2 expected 404 console resource errors in state 04 | `captions.md`, `measurements.json`, `shots/` |

### API curl summary
- Approved status `referenceCode=2320000001`, `checkInQrSvg` present, viewBox `0 0 37 37`, orange H badge on white rounded tile; Submitted has neither field.
- Resolve admissions: HTTP 200 synthetic พลอย สุขใจ, version 2, checkIn none.
- Finance 403, anonymous 401, unknown code 404, ineligible 409.
- First mark HTTP 200 `alreadyCheckedIn=false`; repeat HTTP 200 `alreadyCheckedIn=true` same actor/time; resolve again returns same checkIn; DB attendance rows = 1.

## Real-app screenshots (synthetic API stub, Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce)

Before = production build of main `11687ae0` (:4491). After = production build of rebased `7f1beeb8` (:4492) on main `56d5ac82` (includes merged #158 dark staff nav). Camera states use a synthetic canvas `captureStream()` feed drawing the generated QR PNG; **physical device camera / real inbox not tested**.

| State | 1440×900 | 390×844 |
|---|---|---|
| Before /status (no QR) | `shots/thyc232-before-status-approved-1440x900.png` | `shots/thyc232-before-status-approved-390x844.png` |
| After /status Approved QR (orange H badge) | `shots/thyc232-after-status-approved-qr-1440x900.png` | `shots/thyc232-after-status-approved-qr-390x844.png` |
| After /status Rejected neutral email notice | `shots/thyc232-after-status-rejected-1440x900.png` | — |
| 01 permission primer | `shots/thyc232-after-checkin-01-permission-1440x900.png` | `shots/thyc232-after-checkin-01-permission-390x844.png` |
| 02 scanning | `shots/thyc232-after-checkin-02-scanning-1440x900.png` | `shots/thyc232-after-checkin-02-scanning-390x844.png` |
| 03 found confirm | `shots/thyc232-after-checkin-03-found-confirm-1440x900.png` | `shots/thyc232-after-checkin-03-found-confirm-390x844.png` |
| 04 not found | `shots/thyc232-after-checkin-04-not-found-1440x900.png` | `shots/thyc232-after-checkin-04-not-found-390x844.png` |
| 05 camera error | `shots/thyc232-after-checkin-05-camera-error-1440x900.png` | `shots/thyc232-after-checkin-05-camera-error-390x844.png` |
| 06 already checked in | `shots/thyc232-after-checkin-06-already-1440x900.png` | `shots/thyc232-after-checkin-06-already-390x844.png` |
| 07 search fallback | `shots/thyc232-after-checkin-07-search-fallback-1440x900.png` | `shots/thyc232-after-checkin-07-search-fallback-390x844.png` |
| Before check-in | `shots/thyc232-before-checkin-1440x900.png` | `shots/thyc232-before-checkin-390x844.png` |
| Approval email preview (orange H QR badge) | `shots/thyc232-after-approval-email-preview-600.png` (600px) | — |

All capture captions (including exact measured values) are in `captions.md`; raw measurements in `measurements.json`.

## Limitations / open risks
- No merge/deploy; production untouched.
- GitHub Actions billing-blocked; local test/build evidence only.
- Clients blocking both CID SVG and PNG fallback still get plain-text fallback pointing to `/status`; Resend attachment fields follow the provider schema and unit tests, not a real inbox.
- Orange H badge on white tile is 2.87:1 (<3:1 for standalone graphics) because it uses the existing brand orange `#FD6C01` on white per owner/Mise design; it is decorative (`alt=""`) with text label beside it in staff nav and not a control/state indicator. Flagged for owner/Vera if a stricter non-text contrast target is required.

## Deploy / QA checks required before production go-live (Theo / owner)
These are **not tested locally**; complete and attach evidence before enabling in production:
1. **Real inbox delivery:** send the approval email through production Resend to controlled test inboxes (Gmail web/app, Outlook, Apple Mail). Verify copy, inline SVG QR with orange H badge renders, PNG fallback covers SVG-stripping clients, both `/status` links open `https://register.thaiyc.com/status`, QR scans from the received email, and no raw reference code appears in body. Record provider message ID and inbox screenshots.
2. **Real phone camera:** on physical iOS Safari, Android Chrome, and LINE in-app open `https://register.thaiyc.com/staff/check-in` as admissions staff. Allow camera permission (primer before prompt), scan QR from received email and `/status`, confirm identity checkbox + check-in, rescan duplicate (shows “เช็คอินแล้ว”, no second row), deny camera / unsupported browser fallback to name/email search. Record device, OS, browser and result.
3. **THYC-233 device pass:** dark staff nav, orange H badge on white tile, physical iOS/Android safe areas, keyboard/switch focus and screen reader labels.
