# THYC-232 — screenshot captions

- Date: 2026-12-29 (Asia/Bangkok) · synthetic fixtures only · local disposable stack, no production
- Environment: before = clean production build of main `11687ae030ad54331adbdf8eb13f378243c8ec3f` on 127.0.0.1:4491; THYC-232 after = `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` on 127.0.0.1:4492; THYC-233 after = `e7c62b3e01e5bfcc7d38d74d66d82d7bd15bd81a` on 127.0.0.1:4493
- Browser: Chromium via Playwright 1.65.1 · locale th-TH · reducedMotion=reduce · fonts loaded · synthetic API stub `api-stub.mjs` on 127.0.0.1:18782
- Camera simulation for check-in states: synthetic canvas `captureStream()` video feed drawing the generated QR PNG (no physical camera claimed).
- Total 32 PNG · 0 capture failures · 0 page errors · overflowX 0/32. The 2 console resource 404s are the intentional not-found QR API response for state 04.

## `shots/thyc232-after-approval-email-preview-600.png`
- Phase: **after** · tested SHA `5b885131e17762e5224a9248a4622bd309cb74f9` · page approval-confirmation email preview (HTML rendered from `email.RenderApprovalConfirmation("2320000001")`; CID replaced by the same SVG/PNG attachments for local preview only)
- State: approved email with QR block + required copy + PNG fallback visible; real inbox delivery not claimed.

## `shots/thyc232-after-checkin-01-permission-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: permission primer · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-01-permission-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: permission primer · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-02-scanning-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: camera scanning · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=False · scannerCard=True · video={'readyState': 4, 'videoWidth': 640, 'videoHeight': 480, 'paused': False}

## `shots/thyc232-after-checkin-02-scanning-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: camera scanning · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=False · scannerCard=True · video={'readyState': 4, 'videoWidth': 640, 'videoHeight': 480, 'paused': False}

## `shots/thyc232-after-checkin-03-found-confirm-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: found applicant confirmation · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=True · scannerCard=False · video=None

## `shots/thyc232-after-checkin-03-found-confirm-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: found applicant confirmation · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=True · scannerCard=False · video=None

## `shots/thyc232-after-checkin-04-not-found-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: QR not found · viewport **1440x900**
- OverflowX=False · consoleErrors=1 · pageErrors=0
- State card `ไม่พบ QR นี้` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-04-not-found-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: QR not found · viewport **390x844**
- OverflowX=False · consoleErrors=1 · pageErrors=0
- State card `ไม่พบ QR นี้` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-05-camera-error-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: camera unavailable fallback · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เปิดกล้องไม่ได้` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-05-camera-error-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: camera unavailable fallback · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เปิดกล้องไม่ได้` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-06-already-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: already checked in (duplicate scan) · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เช็คอินแล้ว` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-06-already-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: already checked in (duplicate scan) · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เช็คอินแล้ว` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-07-search-fallback-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: legacy name/email search fallback · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-checkin-07-search-fallback-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/staff/check-in` · state: legacy name/email search fallback · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None

## `shots/thyc232-after-status-approved-qr-1440x900.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/status` · state: Approved with QR panel · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- QR panel present=True · heading `QR เช็คอินเข้าค่าย` · QR image 224×224 alt `QR เช็คอินเข้าค่ายประจำใบสมัคร` · src prefix `data:image/svg+xml;charset=utf-8,%3Csvg%` · above overview confirmed in DOM

## `shots/thyc232-after-status-approved-qr-390x844.png`
- Phase: **after** · tested SHA `88a19927d4e0594537eb4b0b71ad9255fb9cdaaf` · page `/status` · state: Approved with QR panel · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- QR panel present=True · heading `QR เช็คอินเข้าค่าย` · QR image 220×220 alt `QR เช็คอินเข้าค่ายประจำใบสมัคร` · src prefix `data:image/svg+xml;charset=utf-8,%3Csvg%` · above overview confirmed in DOM

## `shots/thyc232-before-checkin-1440x900.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/staff/check-in` · state: legacy check-in search page · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: legacy search-only check-in page · h1 `เช็คอินผู้เข้าค่าย`

## `shots/thyc232-before-checkin-390x844.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/staff/check-in` · state: legacy check-in search page · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: legacy search-only check-in page · h1 `เช็คอินผู้เข้าค่าย`

## `shots/thyc232-before-status-approved-1440x900.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/status` · state: Approved status (no QR panel) · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected)

## `shots/thyc232-before-status-approved-390x844.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/status` · state: Approved status (no QR panel) · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected)

