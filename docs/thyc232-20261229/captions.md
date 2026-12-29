# THYC-232 — screenshot captions

- Date: 2026-12-29 (Asia/Bangkok) · synthetic fixtures only · local disposable stack, no production
- Environment: before = clean production build of main `11687ae030ad54331adbdf8eb13f378243c8ec3f` on 127.0.0.1:4491; THYC-232 after = `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` on 127.0.0.1:4492 (rebased on main `56d5ac82` incl merged #158 dark staff nav)
- Browser: Chromium via Playwright 1.65.1 · locale th-TH · reducedMotion=reduce · fonts loaded · synthetic API stub `api-stub.mjs` on 127.0.0.1:18782
- Camera simulation for check-in states: synthetic canvas `captureStream()` video feed drawing the generated QR PNG (no physical camera claimed).
- Total 21 PNG (THYC-232) · 0 capture failures · 0 page errors · overflowX 0/21. The 2 expected 404 console resource errors are intentional not-found QR API responses for state 04. QR centre badge is the orange H figure (Mise crop) on a white rounded tile.

## `shots/thyc232-before-status-approved-1440x900.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/status` · state: Approved status (no QR panel) · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected) · h1 `สถานะใบสมัคร`

## `shots/thyc232-before-checkin-1440x900.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/staff/check-in` · state: legacy check-in search page · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected) · h1 `เช็คอินผู้เข้าค่าย`

## `shots/thyc232-before-status-approved-390x844.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/status` · state: Approved status (no QR panel) · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected) · h1 `สถานะใบสมัคร`

## `shots/thyc232-before-checkin-390x844.png`
- Phase: **before** · tested SHA `11687ae030ad54331adbdf8eb13f378243c8ec3f` · page `/staff/check-in` · state: legacy check-in search page · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Before baseline: QR panel present=False · approved status shown without QR panel (expected) · h1 `เช็คอินผู้เข้าค่าย`

## `shots/thyc232-after-status-approved-qr-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/status` · state: Approved with QR panel · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- QR panel present=True · heading `QR เช็คอินเข้าค่าย` · QR image 224×224 alt `QR เช็คอินเข้าค่ายประจำใบสมัคร` · src prefix `data:image/svg+xml;charset=utf-8,%3Csvg%` · above overview confirmed in DOM · QR centre badge is the orange H figure (Mise crop) on white rounded tile with 4-module quiet zone

## `shots/thyc232-after-checkin-01-permission-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: permission primer · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-02-scanning-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: camera scanning · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=False · scannerCard=True · video={'readyState': 4, 'videoWidth': 640, 'videoHeight': 480, 'paused': False} · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-03-found-confirm-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: found applicant confirmation · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=True · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-04-not-found-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: QR not found · viewport **1440x900**
- OverflowX=False · consoleErrors=1 · pageErrors=0
- State card `ไม่พบ QR นี้` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-05-camera-error-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: camera unavailable fallback · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เปิดกล้องไม่ได้` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-06-already-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: already checked in (duplicate scan) · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เช็คอินแล้ว` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-07-search-fallback-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: legacy name/email search fallback · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-status-approved-qr-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/status` · state: Approved with QR panel · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- QR panel present=True · heading `QR เช็คอินเข้าค่าย` · QR image 220×220 alt `QR เช็คอินเข้าค่ายประจำใบสมัคร` · src prefix `data:image/svg+xml;charset=utf-8,%3Csvg%` · above overview confirmed in DOM · QR centre badge is the orange H figure (Mise crop) on white rounded tile with 4-module quiet zone

## `shots/thyc232-after-checkin-01-permission-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: permission primer · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-02-scanning-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: camera scanning · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=False · scannerCard=True · video={'readyState': 4, 'videoWidth': 640, 'videoHeight': 480, 'paused': False} · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-03-found-confirm-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: found applicant confirmation · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `` · confirmPanel=True · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-04-not-found-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: QR not found · viewport **390x844**
- OverflowX=False · consoleErrors=1 · pageErrors=0
- State card `ไม่พบ QR นี้` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-05-camera-error-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: camera unavailable fallback · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เปิดกล้องไม่ได้` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-06-already-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: already checked in (duplicate scan) · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `เช็คอินแล้ว` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-checkin-07-search-fallback-390x844.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/staff/check-in` · state: legacy name/email search fallback · viewport **390x844**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- State card `ขออนุญาตใช้กล้อง` · confirmPanel=False · scannerCard=False · video=None · dark staff nav + orange H badge (main merged #158)

## `shots/thyc232-after-status-rejected-1440x900.png`
- Phase: **after** · tested SHA `7f1beeb882b87a8a0d795a4e5c6fe1f5533affe7` · page `/status` · state: Rejected final status with neutral email notice (no approval/QR wording) · viewport **1440x900**
- OverflowX=False · consoleErrors=0 · pageErrors=0
- Rejected status · email notice `สถานะนี้ไม่มีการแจ้งผลทางอีเมล กรุณาตรวจสอบรายละเอียดการสมัครในหน้านี้` · QR panel present=False · no approval/QR email wording
