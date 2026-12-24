[Web PR #116](https://github.com/Thai-YC/registration-web/pull/116)
## THYC-188 · Dev Result
[การ์ด](https://siradanai.atlassian.net/browse/THYC-188) · Web only · 2026-12-24

**Result** หลังส่งแบบฟอร์มสำเร็จทั้ง finalize และ reconcile ซ่อนฟอร์มเดิม แสดงชื่อไฟล์ รายชื่อ และสถานะด้วย role=status พร้อมลิงก์ไปยังสถานะไฟล์ที่ส่ง กด “อัปโหลดไฟล์ใหม่” จึงเริ่มฟอร์มว่าง ถ้าไม่มีสมาชิกที่ส่งได้จะแสดงเหตุผลแทน

**Scope** เก็บเฉพาะชื่อไฟล์ รายชื่อ และรหัสอัปโหลดในหน้าปัจจุบัน คงการติดตามผลสแกน ข้อความตรวจลายเซ็น และเงื่อนไขสิทธิ์เดิม ไม่มีการเปลี่ยน API ฐานข้อมูล หรือปุ่มยืนยันกลุ่ม

**Branch** fix/thyc-188-yl-upload-receipt  
**Head** bad54015a5d2d9a00514f88ef464def1197622de  
**Base** 0d78d8a92f17a20b1451dc39394eabc237748e48

**Evidence** Clean git archive · pnpm ds:check 5/5 · lint 0 errors (1 existing warning) · typecheck PASS · test 101 files / 786 passed · test:visual 37/37 · build PASS

Local Next production builds with synthetic members, mock API and dummy PDF. Both viewports captured in the same pending state with reduced motion. One authorize, upload and finalize per build. Keyboard focus 3px #1F58B0, overflow 0px, link/button heights 44/54px mobile and 50/50px desktop. Polling to Passed removed the preparing notice. The status link reached #endorsement-scans and explicit restart cleared both selections and file. Reconciliation and no-eligible cases covered by unit tests. No live upload, screen reader audio test, or production verification.

**Unblock** Independent review and owner approval via Gordon before merge or deployment.

**YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 390×844**

![YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/126ddc315fd661a90161c21dfde9576d080b808e/docs/thyc188/web-evidence/before-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ แสดงไฟล์ รายชื่อ และปุ่มเริ่มใหม่ · bad54015 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ แสดงไฟล์ รายชื่อ และปุ่มเริ่มใหม่ · bad54015 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/126ddc315fd661a90161c21dfde9576d080b808e/docs/thyc188/web-evidence/after-390.png)

**YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 1440×900**

![YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/126ddc315fd661a90161c21dfde9576d080b808e/docs/thyc188/web-evidence/before-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ แสดงไฟล์ รายชื่อ และปุ่มเริ่มใหม่ · bad54015 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ แสดงไฟล์ รายชื่อ และปุ่มเริ่มใหม่ · bad54015 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/126ddc315fd661a90161c21dfde9576d080b808e/docs/thyc188/web-evidence/after-1440.png)

