## THYC-189 · Dev Result
[การ์ด](https://siradanaisutin.atlassian.net/browse/THYC-189) · [Web PR #118](https://github.com/Thai-YC/registration-web/pull/118) · Web only · 2026-12-24

**Result** หน้า Admin ดูผู้สมัครไม่แสดงส่วน “ประวัติใบสมัครและการตรวจ” อีกแล้ว และเห็นเฉพาะจดหมายรับรองฉบับล่าสุดกับใบเสร็จฉบับล่าสุด ไม่มีไฟล์เก่าหรือปุ่ม “ดูเวอร์ชันเก่า” ในหน้า Admin

**Scope** ซ่อนเฉพาะ UI ฝั่ง Admin ทั้งแผงรายละเอียดผู้สมัครและหน้า `/staff/applicants/:id/documents` · ข้อมูลประวัติและไฟล์เก่าใน API/DB ยังอยู่ครบ · ไม่แก้ API ฐานข้อมูล สิทธิ์ หรือกฎสแกนไฟล์

**Branch** `fix/thyc-189-admin-latest-files`
**Head** `31805ee1a50e504d6503fda98b4060bf888856aa`
**Base** `681cd3e64cb74e0e922a879928422a18b4facd4d`

**Verification (exact head 31805ee1)**
- Playwright บน local production build + synthetic fixture: **50/50 checks PASS** ที่ 1440×900 และ 390×844
- ไม่พบหัวข้อหรือไทม์ไลน์ประวัติในหน้า · ไม่มีไฟล์เก่าใน DOM (จดหมายรับรอง v1, ใบเสร็จ v2/v1) · ไม่มีปุ่ม “ดูเวอร์ชันเก่า”
- เปิดรายการเอกสารเห็นเฉพาะจดหมายรับรอง v2 และใบเสร็จ v3 · document card = 2 · ไม่มี horizontal overflow · ไม่มี page error
- `vitest`: 101 files / 786 tests PASS · `typecheck` PASS · `lint` 0 errors (1 existing warning) · `ds:check` 5/5 · tooling tests 11/11 PASS
- หลักฐานใน repo: `thyc-evidence/docs/thyc189/DEV-RESULT.md` · `thyc-evidence/docs/thyc189/web-evidence/` (มี `SHA256SUMS`)

**Unblock** Independent review และ owner approve ก่อน merge/deploy

**หน้า Admin ดูผู้สมัคร · ก่อนแก้ แสดงเอกสารหลายเวอร์ชัน v1/v2/v3 · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 932×1530**

![หน้า Admin ดูผู้สมัคร · ก่อนแก้ แสดงเอกสารหลายเวอร์ชัน v1/v2/v3 · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 932×1530](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/before-owner-docs-versions.png)

**หน้า Admin ดูผู้สมัคร · ก่อนแก้ แสดงประวัติใบสมัครยาว v19 ถึง v14 · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 1416×1528**

![หน้า Admin ดูผู้สมัคร · ก่อนแก้ แสดงประวัติใบสมัครยาว v19 ถึง v14 · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 1416×1528](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/before-owner-history.png)

**หน้า Admin ดูผู้สมัคร · หลังแก้ 31805ee1 ไม่มีส่วนประวัติ เหลือปุ่มเปิดเอกสาร 2 ฉบับล่าสุด · 1440×900**

![หน้า Admin ดูผู้สมัคร · หลังแก้ 31805ee1 ไม่มีส่วนประวัติ เหลือปุ่มเปิดเอกสาร 2 ฉบับล่าสุด · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/after-1440-default.png)

**หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร · หลังแก้ 31805ee1 เห็นเฉพาะจดหมายรับรอง v2 และใบเสร็จ v3 ไม่มีไฟล์เก่าหรือปุ่มดูเวอร์ชันเก่า · 1440×900**

![หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร · หลังแก้ 31805ee1 เห็นเฉพาะจดหมายรับรอง v2 และใบเสร็จ v3 ไม่มีไฟล์เก่าหรือปุ่มดูเวอร์ชันเก่า · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/after-1440-docs-open.png)

**หน้า Admin ดูผู้สมัคร (มือถือ) · หลังแก้ 31805ee1 ไม่มีส่วนประวัติ · 390×844**

![หน้า Admin ดูผู้สมัคร (มือถือ) · หลังแก้ 31805ee1 ไม่มีส่วนประวัติ · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/after-390-default.png)

**หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร (มือถือ) · หลังแก้ 31805ee1 เห็นเฉพาะจดหมายรับรอง v2 และใบเสร็จ v3 · 390×844**

![หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร (มือถือ) · หลังแก้ 31805ee1 เห็นเฉพาะจดหมายรับรอง v2 และใบเสร็จ v3 · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc189/web-evidence/after-390-docs-open.png)
