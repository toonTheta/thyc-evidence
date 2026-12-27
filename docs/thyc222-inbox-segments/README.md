# THYC-222 — ปรับตัวกรองสถานะหน้าข้อความถึงทีมงานเป็น segment บรรทัดเดียว (PR #150)

- **PR:** https://github.com/Thai-YC/registration-web/pull/150
- **Branch:** `fix/thyc-222-inbox-single-line-segments`
- **Tested head:** `72db5012faa353d568ded089f6e30da1a34ad3b4`
- **Before baseline:** `e41ae3c0b797064aaad2002a7bc559669d5df5a7` (`origin/main`)
- **Date:** 2026-12-27
- **Page / state:** /messages (ข้อความถึงทีมงาน) · inbox ผู้สมัคร 6 คำถาม (ทั้งหมด 6 · รอทีมงานตอบ 2 · รอคุณตอบกลับ 2 · ปิดแล้ว 2)
- **Scope:** เปลี่ยน `YCSegments` ของ `ApplicantInboxPage` จาก variant `tabs` เป็น segment style (default)

## Changed files (3 files, +20/−13)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/support/pages/ApplicantInboxPage/style.module.css` | 14 | 10 | mobile: grid 2×2 → flex nowrap แถวเดียว + overflow-x auto; tab nowrap |
| `src/modules/support/pages/ApplicantInboxPage/index.tsx` | 0 | 1 | เอา variant="tabs" ออกให้เป็น segment style default |
| `src/modules/support/styles/styles.spec.ts` | 6 | 2 | อัปเดตเทสต์ CSS mobile ของ tabBar |

## Real-app Before/After measurements

Before = production build of `e41ae3c0b797064aaad2002a7bc559669d5df5a7`; After = production build of `72db5012faa353d568ded089f6e30da1a34ad3b4`; both served locally on `127.0.0.1` against a synthetic local API stub (`127.0.0.1:18780`, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`) with synthetic applicant data only. Captures are real rendered app screens, not mocks. 6 screenshots in `shots/`.

| Viewport | Metric | Before `e41ae3c0` | After `72db5012` |
|---|---|---|---|
| 1440 | จำนวนแถวของ 4 tabs (`rows`) | 1 | **1** |
| 1440 | tabBar height | 53px | **54px** |
| 1440 | display / grid-template-columns | flex / none | **flex / none** |
| 1440 | overflow-x / scrollWidth–clientWidth | auto / 1090–1090 | **visible / 1090–1090** |
| 1440 | gap / radius | 4px / 14px | **4px / 999px** |
| 1440 | tab font / padding | 14.5px / 6px 16px | **14.5px / 6px 16px** |
| 1440 | white-space / min-width / flex | nowrap / auto / 0 1 auto | **nowrap / auto / 0 1 auto** |
| 1440 | คลิก tab “รอทีมงานตอบ” → tickets / “ทั้งหมด” → tickets | 2 / 6 | **2 / 6** |
| 390 | จำนวนแถวของ 4 tabs (`rows`) | 2 | **1** |
| 390 | tabBar height | 105px | **54px** |
| 390 | display / grid-template-columns | grid / 168px 168px | **flex / none** |
| 390 | overflow-x / scrollWidth–clientWidth | visible / 352–352 | **auto / 352–352** |
| 390 | gap / radius | 8px / 22px | **2px / 999px** |
| 390 | tab font / padding | 13.5px / 6px 8px | **12.5px / 6px 5px** |
| 390 | white-space / min-width / flex | normal / 0px / 0 1 auto | **nowrap / max-content / 1 1 auto** |
| 390 | คลิก tab “รอทีมงานตอบ” → tickets / “ทั้งหมด” → tickets | 2 / 6 | **2 / 6** |

- Extra narrow 320×700 (เกินจากที่ขอ เก็บไว้เป็นหลักฐานเพิ่ม): Before rows=2, height=105px, grid=133px 133px; After rows=1, height=54px, flex nowrap, overflow-x=auto, scrollWidth/clientWidth=326/282 → **scrollable=true**, page overflowX=false
- หมายเหตุ 320×700: แถบ brand ด้านบนซ้อนทับกันทั้ง Before และ After (มีอยู่เดิม ไม่เกี่ยวกับตัวกรอง) จึงใช้ 1440/390 เป็นหลักฐานหลัก
- label ทั้ง 4 tabs ไม่ตัดบรรทัดทั้ง Before และ After (lines=1 ทุก tab); ตัวเลข counts คงเดิม (ทั้งหมด 6 · รอทีมงานตอบ 2 · รอคุณตอบกลับ 2 · ปิดแล้ว 2); page overflowX = false ทุกกรณี

## Checks on clean archive of `72db5012faa353d568ded089f6e30da1a34ad3b4`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) |
| `pnpm test` (rerun solo per branch) | **PASS** — Vitest **112 files / 997 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | **PASS** (exit 0) |
| `pnpm lint` | **PASS** — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | **PASS** — 31 routes, 89 local links |
| `pnpm build` | **PASS** (exit 0) |

- หมายเหตุการรันเทสต์: รอบแรกที่รัน 4 branch พร้อมกันมี timing test ล้มเหลวชั่วคราวจาก CPU contention (App/flow.spec.tsx, ApplicantInboxPage skeleton 300ms); รันใหม่ทีละ branch ผ่านครบ 112 ไฟล์ / 997 เทสต์ทุกใบ — เก็บ log รอบแรกไว้ใน `logs/test-parallel-contention.log` อย่างโปร่งใส
- Logs: `logs/install.log`, `logs/test.log`, `logs/typecheck.log`, `logs/lint.log`, `logs/sitemap.log`, `logs/build.log`, `logs/capture-build.log`, `logs/capture.log`

## Files

- `shots/` — 6 PNGs (Before/After × 1440×900, 390×844; extra 320×700)
- `measure.json` — measured values, per-capture SHA, console errors, network reads
- `api-server.mjs`, `capture.mjs` — synthetic local API stub and Playwright capture script
- `logs/` — clean-archive checks + capture logs

## Limitations

- Verification uses a **synthetic local API stub** with synthetic applicant data only; no real API/Postgres/deploy and no production applicant data read or written.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed; owner/Gordon approval required before merge/deploy.
