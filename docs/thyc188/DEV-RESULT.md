## THYC-188 · Dev Result
[การ์ด](https://siradanaisutin.atlassian.net/browse/THYC-188) · [Web PR #116](https://github.com/Thai-YC/registration-web/pull/116) · Web only · 2026-12-24

**Result** หลังส่งแบบฟอร์มสำเร็จทั้ง finalize และ reconcile ซ่อนฟอร์มเดิม แสดงชื่อไฟล์ รายชื่อ และสถานะด้วย role=status พร้อมลิงก์ไปยังสถานะไฟล์ที่ส่ง กด “อัปโหลดไฟล์ใหม่” จึงเริ่มฟอร์มว่าง ถ้าไม่มีสมาชิกที่ส่งได้จะแสดงเหตุผลแทน พร้อม accordion สมาชิกที่อนุมัติแล้วเพียงครั้งเดียว

**Scope** เก็บเฉพาะชื่อไฟล์ รายชื่อ และรหัสอัปโหลดในหน้าปัจจุบัน คงการติดตามผลสแกน ข้อความตรวจลายเซ็น และเงื่อนไขสิทธิ์เดิม ไม่มีการเปลี่ยน API ฐานข้อมูล หรือปุ่มยืนยันกลุ่ม

**Branch** fix/thyc-188-yl-upload-receipt
**Head** ee43aaaa410105a5ea02410cbc7184e466c09d4d
**Base** 0d78d8a92f17a20b1451dc39394eabc237748e48

**Vera P2 fixes (ee43aaaa)**
- F-188-3 มือถือ: `.scans` มี `scroll-margin-top: 74px` ที่ ≤959px (เดสก์ท็อป 24px) กดลิงก์ด้วย keyboard Enter ตอนมี 4 upload cards: 390 `sectionTop=73.69`, `h2Top=94.69`, topbar bottom 58, `overlap=0` และยังเลื่อนต่อได้ (`scrollY=1360 < maxScroll=1640`); 1440 `h2Top=49.38`
- F-188-4: `.title:focus-visible` ใช้ role focus token; H2 หลังส่ง/กู้ผลด้วย keyboard Enter มี `:focus-visible=true`, computed `outline: 3px solid rgb(31, 88, 176)` offset 3px ทั้ง 390 และ 1440, top 88px, overflow 0

**Mise P2 fixes (c8521a45)
- ไม่มีสมาชิกที่ส่งได้: แสดง accordion “อนุมัติแล้ว…” ครั้งเดียว (ลบ lockedMembers ที่ซ้ำ) และเพิ่ม unit assertion ให้เหลือ 1 รายการ
- หลังส่งสำเร็จบนมือถือ 390: โฟกัสอยู่ที่ H2 “ส่งแบบฟอร์มที่เซ็นแล้ว” และเลื่อนหัวเรื่องพ้นแถบบน 58px (`scroll-margin-top: 88px`; h2 top = 88px, ก่อนแก้ 35.6px)
- Reset แล้วโฟกัสกลับ H2 ที่ top = 88px ฟอร์มว่าง checkbox ไม่ติ๊ก และ receipt/status หายไป

**Evidence** Clean git archive · pnpm ds:check 5/5 · lint 0 errors (1 existing warning) · typecheck PASS · test 101 files / 786 passed · test:visual 37/37 · production build PASS · CI SUCCESS on exact head ee43aaaa

Local Next production build with synthetic members, mock API and dummy PDF. Both viewports captured from head c8521a45 (and P2 delta at ee43aaaa) with reduced motion. One authorize, upload and finalize per build. Focus ring `3px solid rgb(31, 88, 176)` offset 3px on link and button; target heights link/button 44/54px mobile and 50/50px desktop; overflow 0px; no page errors. No-eligible state captured with synthetic Approved-only members. Polling to Passed removed preparing notice; status link reaches `#endorsement-scans`; explicit restart clears both selections and file. Reconcile after aborted finalize also verified in real browser at both viewports: aborted POST /finalize, GET status recovered the upload, receipt shown, H2 focused at top 88px/185px, then reset to blank form. No-eligible cases covered by unit tests and captures. No live upload, screen reader audio test, or production verification.

**Unblock** Independent review and owner approval via Gordon before merge or deployment.

**YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 390×844**

![YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/before-390.png)

**YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 1440×900**

![YL /yl/groups/demo/endorsement · ก่อนแก้ รับไฟล์แล้วแต่ฟอร์มว่างและปุ่มตรวจสอบถูกล็อก · 0d78d8a9 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/before-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ receipt Pending ฟอร์มซ่อน หัวเรื่องโฟกัสพ้นแถบบน · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ receipt Pending ฟอร์มซ่อน หัวเรื่องโฟกัสพ้นแถบบน · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/receipt-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ receipt Pending ฟอร์มซ่อน · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ receipt Pending ฟอร์มซ่อน · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/receipt-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ ไม่มีสมาชิกที่ส่งได้ แสดง accordion เดียว · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ ไม่มีสมาชิกที่ส่งได้ แสดง accordion เดียว · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/noeligible-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ ไม่มีสมาชิกที่ส่งได้ แสดง accordion เดียว · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ ไม่มีสมาชิกที่ส่งได้ แสดง accordion เดียว · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/noeligible-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ กดอัปโหลดไฟล์ใหม่แล้วฟอร์มว่างและโฟกัส H2 · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ กดอัปโหลดไฟล์ใหม่แล้วฟอร์มว่างและโฟกัส H2 · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/reset-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ กดอัปโหลดไฟล์ใหม่แล้วฟอร์มว่าง · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ กดอัปโหลดไฟล์ใหม่แล้วฟอร์มว่าง · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/reset-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ focus ring ลิงก์ดูสถานะไฟล์ที่ส่ง 3px #1F58B0 · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ focus ring ลิงก์ดูสถานะไฟล์ที่ส่ง 3px #1F58B0 · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/focus-link-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ focus ring ลิงก์ดูสถานะไฟล์ที่ส่ง 3px #1F58B0 · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ focus ring ลิงก์ดูสถานะไฟล์ที่ส่ง 3px #1F58B0 · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/focus-link-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ focus ring ปุ่มอัปโหลดไฟล์ใหม่ 3px #1F58B0 · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ focus ring ปุ่มอัปโหลดไฟล์ใหม่ 3px #1F58B0 · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/focus-button-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ focus ring ปุ่มอัปโหลดไฟล์ใหม่ 3px #1F58B0 · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ focus ring ปุ่มอัปโหลดไฟล์ใหม่ 3px #1F58B0 · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/6a53132cff7496925e1ca1a655e94b9c04b3d79c/docs/thyc188/web-evidence/focus-button-1440.png)


**YL /yl/groups/demo/endorsement · หลังแก้ finalize ถูกตัดกลางทางแล้วกู้สถานะจาก GET สำเร็จ แสดง receipt Pending · c8521a45 · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ finalize ถูกตัดกลางทางแล้วกู้สถานะจาก GET สำเร็จ แสดง receipt Pending · c8521a45 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/c4518307087fa1ead8979a86679519d81c234aaa/docs/thyc188/web-evidence/reconcile-receipt-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ finalize ถูกตัดกลางทางแล้วกู้สถานะจาก GET สำเร็จ แสดง receipt Pending · c8521a45 · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ finalize ถูกตัดกลางทางแล้วกู้สถานะจาก GET สำเร็จ แสดง receipt Pending · c8521a45 · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/c4518307087fa1ead8979a86679519d81c234aaa/docs/thyc188/web-evidence/reconcile-receipt-1440.png)


**YL /yl/groups/demo/endorsement · หลังแก้ F-188-4 H2 รับโฟกัสด้วย keyboard Enter ring 3px rgb(31,88,176) · ee43aaaa · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ F-188-4 H2 รับโฟกัสด้วย keyboard Enter ring 3px rgb(31,88,176) · ee43aaaa · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/362566552e92f1b6bf1fc60371d30d5cccebcf05/docs/thyc188/web-evidence/heading-focus-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ F-188-4 H2 รับโฟกัสด้วย keyboard Enter ring 3px rgb(31,88,176) · ee43aaaa · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ F-188-4 H2 รับโฟกัสด้วย keyboard Enter ring 3px rgb(31,88,176) · ee43aaaa · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/362566552e92f1b6bf1fc60371d30d5cccebcf05/docs/thyc188/web-evidence/heading-focus-1440.png)

**YL /yl/groups/demo/endorsement · หลังแก้ F-188-3 ลิงก์สถานะกับ 4 upload cards หัวข้อสถานะไฟล์ที่ส่งพ้น topbar · ee43aaaa · 390×844**

![YL /yl/groups/demo/endorsement · หลังแก้ F-188-3 ลิงก์สถานะกับ 4 upload cards หัวข้อสถานะไฟล์ที่ส่งพ้น topbar · ee43aaaa · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/362566552e92f1b6bf1fc60371d30d5cccebcf05/docs/thyc188/web-evidence/anchor-tall-390.png)

**YL /yl/groups/demo/endorsement · หลังแก้ F-188-3 ลิงก์สถานะกับ 4 upload cards · ee43aaaa · 1440×900**

![YL /yl/groups/demo/endorsement · หลังแก้ F-188-3 ลิงก์สถานะกับ 4 upload cards · ee43aaaa · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/362566552e92f1b6bf1fc60371d30d5cccebcf05/docs/thyc188/web-evidence/anchor-tall-1440.png)
