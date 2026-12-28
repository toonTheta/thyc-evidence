# THYC-227 — /help Before / After evidence captions

- **Before:** `3c84d28de18571d1cde92daf30d0c5585ae5659e` — clean archive production build served at `http://127.0.0.1:4581/help`
- **After:** `59e97a5a8fbbad8d14dfa037446a4ce580a0d44f` — clean archive production build served at `http://127.0.0.1:4582/help` (branch `feat/thyc-227-help-content`, base `3c84d28d`)
- **Browser:** Chromium via Playwright 1.65.1 headless · viewports 1440×900 and 390×844 · locale th-TH · timezone Asia/Bangkok · reducedMotion reduce · deterministic fonts (`document.fonts.ready`, status loaded)
- **State (same Before/After):** `/help` loaded, all 8 FAQ `<details>` opened via their summaries; top screenshot at `scrollY=0` (`fullPage=false`), full-page screenshot fullPage=true from same state. Top shot shows hero + 3 step cards; full-page covers 3 step cards, afterSubmit block, and all 8 FAQ answers (including changed copy).
- **API:** local synthetic stub only (`http://127.0.0.1:18780`); no production calls, no mock HTML.

| File | Page / section | State | Viewport | Tested SHA | Measured values |
|---|---|---|---|---|---|
| `shots/before-1440-top.png` | `/help` · top viewport (hero + 3 step cards; all FAQ open in DOM below fold) | Before · top at scrollY=0 | 1440×900 | `3c84d28de18571d1cde92daf30d0c5585ae5659e` | HTTP 200 · scrollWidth 1440 / clientWidth 1440 (overflowX 0) · scrollHeight 2493 · FAQ open 8/8 · console errors 0 · 0/7 new lines present · 4/4 old lines present |
| `shots/before-1440-full.png` | `/help` · full page (3 steps + afterSubmit + all 8 FAQs opened) | Before · full-page (FAQs open) | 1440×900 | `3c84d28de18571d1cde92daf30d0c5585ae5659e` | HTTP 200 · scrollWidth 1440 / clientWidth 1440 (overflowX 0) · scrollHeight 2493 · FAQ open 8/8 · console errors 0 · 0/7 new lines present · 4/4 old lines present |
| `shots/before-390-top.png` | `/help` · top viewport (hero + 3 step cards; all FAQ open in DOM below fold) | Before · top at scrollY=0 | 390×844 | `3c84d28de18571d1cde92daf30d0c5585ae5659e` | HTTP 200 · scrollWidth 390 / clientWidth 390 (overflowX 0) · scrollHeight 3819 · FAQ open 8/8 · console errors 0 · 0/7 new lines present · 4/4 old lines present |
| `shots/before-390-full.png` | `/help` · full page (3 steps + afterSubmit + all 8 FAQs opened) | Before · full-page (FAQs open) | 390×844 | `3c84d28de18571d1cde92daf30d0c5585ae5659e` | HTTP 200 · scrollWidth 390 / clientWidth 390 (overflowX 0) · scrollHeight 3819 · FAQ open 8/8 · console errors 0 · 0/7 new lines present · 4/4 old lines present |
| `shots/after-1440-top.png` | `/help` · top viewport (hero + 3 step cards; all FAQ open in DOM below fold) | After · top at scrollY=0 | 1440×900 | `59e97a5a8fbbad8d14dfa037446a4ce580a0d44f` | HTTP 200 · scrollWidth 1440 / clientWidth 1440 (overflowX 0) · scrollHeight 2652 · FAQ open 8/8 · console errors 0 · 7/7 new lines present · 0/4 old lines present |
| `shots/after-1440-full.png` | `/help` · full page (3 steps + afterSubmit + all 8 FAQs opened) | After · full-page (FAQs open) | 1440×900 | `59e97a5a8fbbad8d14dfa037446a4ce580a0d44f` | HTTP 200 · scrollWidth 1440 / clientWidth 1440 (overflowX 0) · scrollHeight 2652 · FAQ open 8/8 · console errors 0 · 7/7 new lines present · 0/4 old lines present |
| `shots/after-390-top.png` | `/help` · top viewport (hero + 3 step cards; all FAQ open in DOM below fold) | After · top at scrollY=0 | 390×844 | `59e97a5a8fbbad8d14dfa037446a4ce580a0d44f` | HTTP 200 · scrollWidth 390 / clientWidth 390 (overflowX 0) · scrollHeight 4297 · FAQ open 8/8 · console errors 0 · 7/7 new lines present · 0/4 old lines present |
| `shots/after-390-full.png` | `/help` · full page (3 steps + afterSubmit + all 8 FAQs opened) | After · full-page (FAQs open) | 390×844 | `59e97a5a8fbbad8d14dfa037446a4ce580a0d44f` | HTTP 200 · scrollWidth 390 / clientWidth 390 (overflowX 0) · scrollHeight 4297 · FAQ open 8/8 · console errors 0 · 7/7 new lines present · 0/4 old lines present |

## Changed-copy evidence notes

- **Before `3c84d28d`:** stale `/help` lines are present in the full-page capture: “ระหว่างรอเจ้าหน้าที่ตรวจ เวลายังคงนับต่อ”, “ให้รอจนไฟล์ขึ้นสถานะ «พร้อมใช้งาน» ก่อนส่งใบสมัคร”, “ใบสมัครผ่านการอนุมัติและยืนยันที่นั่งเรียบร้อยแล้ว”, and “ขณะนี้ยังไม่มีการแจ้งผลทางอีเมล”. New owner-aligned phrases are absent (0/7).
- **After `59e97a5a`:** all 7 new phrases are present: Finance Passed confirms seat + stops countdown; receipt change triggers re-check but no clock restart; submit while awaiting scan + Finance review only after scan passes; approval email + web review reasons/messages. Stale “ไม่มีการแจ้งผลทางอีเมล” and other old lines are absent (0/4).
- **Coverage:** all 3 step cards, afterSubmit block, and FAQs 1, 2, 4, 7, 8 (plus unchanged FAQs 3, 5, 6) are in the full-page shots; screenshots are not clipped (image dimensions 1440×2493/2652 at 1440, 390×3819/4297 at 390).
- **Overflow:** 0 at both viewports for Before and After (document scrollWidth == clientWidth: 1440/1440, 390/390).
- **Console errors:** 0 in all 8 captures.
- **Note:** `ApplicationStatusPage` stale “no email” notice is outside THYC-227 `/help` scope and remains a separate follow-up; it is not part of this `/help` capture.
