## THYC-217 — Addendum ตาม Vera CONDITIONAL (SHA เดิม 9944f5a7, ไม่แก้ production code)

**Status:** ครบ 4 จุดบน SHA 9944f5a7f347db7eaee911d564e451b62abce1e0 เดิม; PR #143 อัปเดต body แล้ว ยัง open ไม่ merge/deploy; addendum checks 16/16 ผ่าน.

1) **AC3 — sync จริง**: CDP frames + DOM ทุก rAF (101 samples), domMismatchCount = 0. ครั้งแรกที่เห็น /help คือ epoch 1798299807350.4 ms: path=/help, aria-current=/help, heading เปลี่ยนพร้อมกันใน sample เดียว. Frame ที่ 1798299807364 ms (+13.6 ms) เนื้อหาคู่มือขึ้นแล้ว สีแท็บเก่ายัง fade เพราะ CSS transition เดิม 150 ms (--yc-motion-duration-fast); DOM ก่อน/หลัง frame เป็น aria-current=/help ทั้งคู่. สรุปไม่ใช่บั๊ก ไม่แก้โค้ด. ดูภาพ/ข้อมูลเวลา: https://github.com/toonTheta/thyc-evidence/blob/main/docs/thyc217/evidence/dev-result.md#1-ac3--heading-and-aria-current-at-the-same-timestamp-390844-normal-motion

2) **AC4**:
- /status: fixture error (503) → เห็น alert + ปุ่ม "ลองใหม่" → reset fixture เป็น normal → คลิกปุ่มจริง → request ที่ 2 ได้ 200 → alert หาย, แสดง "ยังไม่ส่งใบสมัคร", nav/main DOM เดิม, refresh 1.
- YL: ภาพเดิม error เพราะ fixture server ไม่ implement candidate-search/endorsements (501); รอบนี้ส่ง synthetic success JSON ผ่าน browser route interception (label ชัดว่า synthetic ไม่ใช่ real API): group แสดง candidate "สมชาย สังเคราะห์" + ปุ่มเพิ่ม + ลิงก์ endorsement โดย 0 alert; endorsement แสดงฟอร์ม, "ต้องกรอกชื่อในแบบฟอร์ม 1 คน", "ยังไม่มีไฟล์ที่อัปโหลดผ่าน YL" โดย 0 alert; shell DOM เดิม refresh 1.
- สิทธิ์ (synthetic non-leader group): non-leader เห็น read-only notice, ไม่มี candidate search/ลิงก์ endorsement; เปิด endorsement URL เห็น denied alert ไม่มีฟอร์ม; shell ยังอยู่.

3) **AC5 — จากแท็บจริง + reload** (390×844 + 1440×900): /status → แท็บจัดการกลุ่ม → /yl/groups (same shell, refresh 1) → การ์ด endorsement → /yl/groups/[id]/endorsement (same shell, refresh 1) → กลับไปดูกลุ่ม → /yl/groups/[id] (same shell, refresh 1) → reload group (refresh 2) → endorsement → reload (refresh 3). active tab /yl/groups ถูกต้องทุกจุด, 0 alert, ไม่มี overflow.

4) **Known behavior (ไม่ใช่ AC fail)**: first cold switch ไป /status มี content ว่าง ~300 ms ระหว่างโหลด code-split chunk; top bar/tab bar ค้าง visible+clickable ตลอด, skeleton ขึ้นใน content หลังโหลด; เป็นพฤติกรรมเดิมของ core/loadable นอก scope — บันทึกใน Dev Result แล้ว.

**ไฟล์แนบรอบนี้:**
- **ac3-frame-guide-visible-aria-current-help-390x844.png** — AC3 frame +13.6 ms หลัง DOM commit; เนื้อหาคู่มือขึ้น สีแท็บเก่ากำลัง fade; DOM sample เดียวกัน aria-current=/help
- **ac4-status-after-retry-success-390x844.png** — AFTER · /status หลังคลิกปุ่มลองใหม่จริง (503→200) · same shell, refresh 1
- **ac4-yl-group-tab-390x844.png** — AFTER · /yl/groups จากแท็บจริง · synthetic candidate success
- **ac4-yl-endorsement-from-group-390x844.png** — AFTER · endorsement จากการ์ดในกลุ่ม · 390×844
- **ac5-yl-group-id-after-reload-390x844.png** — AFTER · /yl/groups/[id] หลัง reload (refresh 2)
- **ac5-yl-endorsement-after-reload-390x844.png** — AFTER · endorsement หลัง reload (refresh 3)
- **ac4-yl-group-readonly-nonleader-390x844.png** — AFTER · non-leader read-only
- **ac4-yl-endorsement-denied-nonleader-390x844.png** — AFTER · non-leader denied

**หลักฐานเต็ม + scripts/report:** https://github.com/toonTheta/thyc-evidence/blob/main/docs/thyc217/evidence/dev-result.md · PR https://github.com/Thai-YC/registration-web/pull/143
**ข้อจำกัด:** local production build + synthetic fixture/route interception; Chromium headless; ไม่ได้ทดสอบ real API/DB/prod/Cloudflare/มือถือจริง; ไม่มี production code change บน SHA นี้.
