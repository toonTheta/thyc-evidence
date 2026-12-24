## THYC-191 · Dev Result
[การ์ด](https://siradanaisutin.atlassian.net/browse/THYC-191) · [Web PR #119](https://github.com/Thai-YC/registration-web/pull/119) · Web only · 2026-12-24

**Result** dropdown ของผู้สมัคร (สถานภาพสมรส เพศ และ select ที่ใช้ `YCSelect`) วาด chevron 16px เอง ห่างจากขอบขวาของช่อง 16px พร้อม `padding-right: 44px` ไม่ชิดขอบช่องเหมือนก่อนแก้ และ chevron ยังอยู่ตอนโฟกัส

**Scope** ปรับสไตล์ select ใน `YCSelect` และ override ในฟอร์มข้อมูลส่วนตัวของผู้สมัคร · Staff filter ที่ใช้ `appearance: auto` ยังใช้ลูกศรเดิม · ไม่แตะ API ฐานข้อมูล หรือตรรกะ

**Branch** `fix/thyc-191-applicant-select-chevron`
**Head** `8e81fee673a7b304bebb67ffab832862dbefe65a`
**Base** `681cd3e64cb74e0e922a879928422a18b4facd4d`

**Verification (exact head 8e81fee6)**
- Playwright บน local production build + synthetic fixture: **36/36 checks PASS** ที่ 1440×900 และ 390×844
- Computed style `#maritalStatus` / `#gender`: `appearance: none` · `padding-right: 44px` · chevron background position `calc(100% - 16px) 50%` · ขนาด 16px
- chevron ยังอยู่ตอนโฟกัส · ไม่มี horizontal overflow · ไม่มี page error
- `vitest`: 101 files / 785 tests PASS · `typecheck` PASS · `lint` 0 errors (1 existing warning) · `ds:check` 5/5 · tooling tests 11/11 PASS
- หลักฐานใน repo: `thyc-evidence/docs/thyc191/DEV-RESULT.md` · `thyc-evidence/docs/thyc191/web-evidence/` (มี `SHA256SUMS`)

**Unblock** Independent review และ owner approve ก่อน merge/deploy

**หน้าข้อมูลส่วนตัวของผู้สมัคร · ก่อนแก้ chevron ชิดขอบช่องในช่องสถานภาพสมรสและเพศ · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 1954×488**

![หน้าข้อมูลส่วนตัวของผู้สมัคร · ก่อนแก้ chevron ชิดขอบช่องในช่องสถานภาพสมรสและเพศ · ภาพจากเจ้าของ · base 681cd3e6 · ครอป 1954×488](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc191/web-evidence/before-owner-chevron.png)

**หน้าข้อมูลส่วนตัวของผู้สมัคร · หลังแก้ 8e81fee6 chevron ห่างขอบขวา 16px และ padding-right 44px (โฟกัสที่ช่องเพศ) · จอ 1440×900 · ครอปการ์ด 1092×690**

![หน้าข้อมูลส่วนตัวของผู้สมัคร · หลังแก้ 8e81fee6 chevron ห่างขอบขวา 16px และ padding-right 44px (โฟกัสที่ช่องเพศ) · จอ 1440×900 · ครอปการ์ด 1092×690](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc191/web-evidence/after-1440-chevron.png)

**หน้าข้อมูลส่วนตัวของผู้สมัคร (มือถือ) · หลังแก้ 8e81fee6 chevron ห่างขอบขวา 16px (โฟกัสที่ช่องเพศ) · จอ 390×844 · ครอปการ์ด 358×844**

![หน้าข้อมูลส่วนตัวของผู้สมัคร (มือถือ) · หลังแก้ 8e81fee6 chevron ห่างขอบขวา 16px (โฟกัสที่ช่องเพศ) · จอ 390×844 · ครอปการ์ด 358×844](https://raw.githubusercontent.com/toonTheta/thyc-evidence/0c3b851adee7aa25a5681e606fe2426f68ba4d38/docs/thyc191/web-evidence/after-390-chevron.png)
