## THYC-189 · Dev Result
[การ์ด](https://siradanaisutin.atlassian.net/browse/THYC-189) · [Web PR #118](https://github.com/Thai-YC/registration-web/pull/118) · Web only · 2026-12-24

**Result** หน้า Admin ดูผู้สมัครไม่แสดงส่วน “ประวัติใบสมัครและการตรวจ” และแสดงเฉพาะจดหมายรับรองฉบับล่าสุดกับใบเสร็จฉบับล่าสุด ไม่มีไฟล์เก่าหรือปุ่มดูเวอร์ชันเก่า และหน้า Admin ไม่แสดงเลขเวอร์ชันในหัวข้อ เอกสาร ปุ่ม หรือผลตรวจอีกแล้ว

**Scope** ซ่อนเฉพาะ UI ฝั่ง Admin ทั้งแผงรายละเอียดผู้สมัครและหน้า `/staff/applicants/:id/documents` · ข้อมูลประวัติและไฟล์เก่าใน API/DB ยังอยู่ครบ · ไม่แก้ API ฐานข้อมูล สิทธิ์ หรือกฎสแกนไฟล์ · ปรับข้อความยืนยัน/ผลตรวจของ AdmissionsReview, PaymentReview, ApplicationDecision และ label บทบาท/โปรไฟล์ให้ไม่มีเลขเวอร์ชัน

**Branch** `fix/thyc-189-admin-latest-files`
**Head** `5a91d87b5bfc3acac758195bf092cdaf9983b442`
**Base** `681cd3e64cb74e0e922a879928422a18b4facd4d`

**อัปเดตตามคอมเมนต์เจ้าของ “ไม่ต้องเขียนว่า v1, v2, v3, ... v8” (commit 5a91d87b)**
- หัวใบสมัครเหลือเพียง “อัปเดตล่าสุด …” ไม่มีเลขใบสมัครหรือเลขข้อมูล
- กล่องผลตรวจฝ่ายรับสมัคร/ฝ่ายการเงินเหลือสถานะผลตรวจ ไม่มีเลขผลตรวจหรือเลขเอกสาร
- การ์ดเอกสาร: หัวข้อ “จดหมายรับรอง” / “ใบเสร็จ” · ปุ่ม “ดูไฟล์” / “ดาวน์โหลด” · หัวตัวอย่างเป็นชื่อไฟล์เท่านั้น · ไม่มีข้อความ “เวอร์ชันปัจจุบัน”
- ข้อความยืนยันและผลตรวจใน AdmissionsReview, PaymentReview, ApplicationDecision ไม่มีเลขเวอร์ชัน
- บทบาทปัจจุบันและหน้าแก้ไขโปรไฟล์ไม่แสดงเลขเวอร์ชัน

**Verification (exact head 5a91d87b)**
- Playwright บน local production build + synthetic fixture: **76/76 checks PASS** ที่ 1440×900 และ 390×844
- ไม่พบข้อความเลขเวอร์ชันในหัวหน้า กล่องผลตรวจ การ์ดเอกสาร ปุ่ม และหัวตัวอย่าง · เอกสารยังเหลือ 2 ฉบับล่าสุด · ไม่มีไฟล์เก่าใน DOM · ไม่มี horizontal overflow · ไม่มี page error
- `vitest`: 101 files / 786 tests PASS · `typecheck` PASS · `lint` 0 errors (1 existing warning) · `ds:check` 5/5 · tooling tests 8/8 และ 11/11 PASS
- หลักฐาน: `Shared/THYC-189/owner-no-version-labels-20261224/` · `thyc-evidence/docs/thyc189/DEV-RESULT.md`

**Unblock** Independent review และ owner approve ก่อน merge/deploy

**หน้า Admin ดูผู้สมัคร · หลังแก้ 5a91d87b ไม่มีส่วนประวัติและไม่มีเลขเวอร์ชัน เหลือปุ่มเปิดเอกสาร 2 ฉบับ · 1440×900**

![หน้า Admin ดูผู้สมัคร · หลังแก้ 5a91d87b ไม่มีส่วนประวัติและไม่มีเลขเวอร์ชัน เหลือปุ่มเปิดเอกสาร 2 ฉบับ · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/138260f718ad67811bb58dd98de86f59a0d2c76d/docs/thyc189/web-evidence-v2/after-1440-default.png)

**หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร · หลังแก้ 5a91d87b เห็นเฉพาะจดหมายรับรองและใบเสร็จฉบับล่าสุด หัวข้อและปุ่มไม่มีเลขเวอร์ชัน · 1440×900**

![หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร · หลังแก้ 5a91d87b เห็นเฉพาะจดหมายรับรองและใบเสร็จฉบับล่าสุด หัวข้อและปุ่มไม่มีเลขเวอร์ชัน · 1440×900](https://raw.githubusercontent.com/toonTheta/thyc-evidence/138260f718ad67811bb58dd98de86f59a0d2c76d/docs/thyc189/web-evidence-v2/after-1440-docs-open.png)

**หน้า Admin ดูผู้สมัคร (มือถือ) · หลังแก้ 5a91d87b ไม่มีส่วนประวัติและไม่มีเลขเวอร์ชัน · 390×844**

![หน้า Admin ดูผู้สมัคร (มือถือ) · หลังแก้ 5a91d87b ไม่มีส่วนประวัติและไม่มีเลขเวอร์ชัน · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/138260f718ad67811bb58dd98de86f59a0d2c76d/docs/thyc189/web-evidence-v2/after-390-default.png)

**หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร (มือถือ) · หลังแก้ 5a91d87b เห็นเฉพาะจดหมายรับรองและใบเสร็จฉบับล่าสุด ไม่มีเลขเวอร์ชัน · 390×844**

![หน้า Admin ดูผู้สมัคร เปิดรายการเอกสาร (มือถือ) · หลังแก้ 5a91d87b เห็นเฉพาะจดหมายรับรองและใบเสร็จฉบับล่าสุด ไม่มีเลขเวอร์ชัน · 390×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/138260f718ad67811bb58dd98de86f59a0d2c76d/docs/thyc189/web-evidence-v2/after-390-docs-open.png)
