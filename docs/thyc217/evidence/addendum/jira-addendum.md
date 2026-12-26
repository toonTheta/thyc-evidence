## THYC-217 — Addendum ตาม Vera CONDITIONAL (SHA เดิม 9944f5a7, ไม่แก้ production code)

**Status:** เพิ่มหลักฐานครบ 4 จุดบน SHA 9944f5a7f347db7eaee911d564e451b62abce1e0 เดิม; PR #143 อัปเดต body แล้ว ยัง open ไม่ merge/deploy. Addendum checks 16/16 ผ่าน. ไม่มี P0/P1.

1) **AC3 — heading กับ aria-current sync จริง** (390×844, normal motion): เก็บ CDP screencast frame + DOM ทุก rAF (101 samples) พบ domMismatchCount = 0. ครั้งแรกที่เห็นเนื้อหา /help คือ epoch 1798299807350.4 ms: path=/help, aria-current=/help, heading เปลี่ยนพร้อมกันใน sample เดียว. Frame ที่ 1798299807364 ms (+13.6 ms): เนื้อหาคู่มือขึ้นแล้ว สีแท็บเก่ายัง fade เพราะ CSS transition เดิม 150 ms (--yc-motion-duration-fast); DOM ก่อน/หลัง frame นี้เป็น aria-current=/help ทั้งคู่. สรุปไม่ใช่บั๊ก ไม่แก้โค้ด.
- ภาพ frame + DOM: https://raw.githubusercontent.com/toonTheta/thyc-evidence/4709ef2a668a4fb261b10668dbc83a282044720b/docs/thyc217/evidence/addendum/ac3-frame-guide-visible-aria-current-help-390x844.png
- frame settled +180.6 ms: https://raw.githubusercontent.com/toonTheta/thyc-evidence/4709ef2a668a4fb261b10668dbc83a282044720b/docs/thyc217/evidence/addendum/ac3-frame-guide-settled-390x844.png
- ข้อมูลเวลา: https://raw.githubusercontent.com/toonTheta/thyc-evidence/4709ef2a668a4fb261b10668dbc83a282044720b/docs/thyc217/evidence/addendum/ac3-timing.json

2) **AC4 — retry จริง + YL success + สิทธิ์**:
- /status: fixture error /v1/registration/status (503) → เห็น alert + ปุ่ม "ลองใหม่" → reset fixture เป็น normal → คลิกปุ่มจริง → request ที่ 2 ได้ 200 → alert หาย, แสดง "ยังไม่ส่งใบสมัคร", nav/main DOM เดิม, refresh ยัง 1.
- /yl/groups กับ /yl/groups/[id]/endorsement: ภาพเดิมมี error เพราะ fixture server ไม่ implement candidate-search/endorsements (501) → รอบนี้ส่ง synthetic success JSON ผ่าน browser route interception (ระบุชัดว่า synthetic ไม่ใช่ real API): group แสดง candidate "สมชาย สังเคราะห์" + ปุ่มเพิ่ม + ลิงก์ endorsement โดย 0 alert; endorsement แสดงฟอร์ม, "ต้องกรอกชื่อในแบบฟอร์ม 1 คน", "ยังไม่มีไฟล์ที่อัปโหลดผ่าน YL" โดย 0 alert; shell DOM เดิม refresh 1.
- ตรวจสิทธิ์ (synthetic non-leader group): สมาชิกที่ไม่ใช่ leader เห็น read-only notice, ไม่มี candidate search, ไม่มีลิงก์ endorsement; เปิด endorsement URL เห็น denied alert และไม่มีฟอร์ม; shell ยังอยู่.

3) **AC5 — /yl/groups/[id] และ endorsement จากแท็บจริง + reload** (390×844 + 1440×900): /status → คลิกแท็บจัดการกลุ่ม → /yl/groups (same shell, refresh 1) → คลิกการ์ด endorsement → /yl/groups/[id]/endorsement (same shell, refresh 1) → คลิกกลับไปดูกลุ่ม → /yl/groups/[id] (same shell, refresh 1) → reload group (refresh 2) → คลิก endorsement → reload (refresh 3). active tab /yl/groups ถูกต้องทุกจุด, 0 alert, ไม่มี overflow.

4) **Known behavior (ไม่ใช่ AC fail)**: first cold switch ไป /status มี content ว่าง ~300 ms ระหว่างโหลด code-split chunk; top bar/tab bar ค้าง visible+clickable ตลอด, skeleton ขึ้นใน content หลังโหลด; เป็นพฤติกรรมเดิมของ core/loadable นอก scope. บันทึกใน Dev Result แล้ว.

**ไฟล์แนบรอบนี้ (caption):**
- **ac3-frame-guide-visible-aria-current-help-390x844.png** — AC3 frame +13.6 ms หลัง DOM commit; เนื้อหาคู่มือขึ้น สีแท็บเก่ากำลัง fade; aria-current=/help ใน DOM sample เดียวกัน
- **ac4-status-after-retry-success-390x844.png** — AFTER 9944f5a7 · /status หลังคลิกปุ่มลองใหม่จริง (503→200) · 390×844 · same shell, refresh 1
- **ac4-yl-group-tab-390x844.png** — AFTER 9944f5a7 · /yl/groups จากแท็บจริง · synthetic candidate success · 390×844
- **ac4-yl-endorsement-from-group-390x844.png** — AFTER 9944f5a7 · /yl/groups/[id]/endorsement จากการ์ดในกลุ่ม · 390×844
- **ac5-yl-group-id-after-reload-390x844.png** — AFTER 9944f5a7 · /yl/groups/[id] หลัง reload (refresh 2) · 390×844
- **ac5-yl-endorsement-after-reload-390x844.png** — AFTER 9944f5a7 · /yl/groups/[id]/endorsement หลัง reload (refresh 3) · 390×844
- **ac4-yl-group-readonly-nonleader-390x844.png** — AFTER 9944f5a7 · non-leader read-only · 390×844
- **ac4-yl-endorsement-denied-nonleader-390x844.png** — AFTER 9944f5a7 · non-leader denied · 390×844

**หลักฐานเต็ม + scripts + report:** https://github.com/toonTheta/thyc-evidence/blob/main/docs/thyc217/evidence/dev-result.md (commit 4709ef2) · PR https://github.com/Thai-YC/registration-web/pull/143
**ข้อจำกัด:** local production build + synthetic fixture/route interception เท่านั้น; Chromium headless; ไม่ได้ทดสอบ real API/DB/prod/Cloudflare/มือถือจริง; ไม่มี production code change บน SHA นี้.
