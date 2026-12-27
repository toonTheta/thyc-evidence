# THYC-219 — ลดข้อความในหน้าสร้างกลุ่ม YL และให้ปุ่ม “สร้างกลุ่ม” enabled เมื่อพร้อม (PR #147)

- **PR:** https://github.com/Thai-YC/registration-web/pull/147
- **Branch:** `fix/thyc-219-yl-groups-create-copy`
- **Tested head:** `53f47528ae8a6b8aa3460db5c2c63c0089cd5e8d`
- **Before baseline:** `e41ae3c0b797064aaad2002a7bc559669d5df5a7` (`origin/main`)
- **Date:** 2026-12-27
- **Page / state:** /yl/groups · YL พร้อมสร้างกลุ่ม (data-group-state="ready")
- **Scope:** เอาข้อความที่เจ้าของสั่งออกครบ 5 จุดในสถานะพร้อมสร้างกลุ่ม: paragraph ใต้ “สร้างกลุ่มของคุณ”, ready bar “พร้อมสร้างกลุ่ม / ข้อมูลทั่วไปครบ · มีคริสตจักรอ้างอิงแล้ว”, helper ใต้ปุ่ม “กลุ่มฉบับร่างยังไม่ยืนยันจนกว่าจะครบเงื่อนไข” และ hint ใต้ข้อ 1–3 ใน “หลังกดสร้างกลุ่ม ต้องทำต่อให้ครบ”

## Changed files (4 files, +16/−58)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/groups/components/Workspace/index.tsx` | 4 | 7 | เอา paragraph/ready bar/helper/hint ออกจาก ready card; ปุ่มเหลือ disabled={creating} |
| `src/modules/groups/components/Workspace/workspace.module.css` | 0 | 41 | ลบ CSS ของ readyBar และ nextList span ที่ไม่ใช้ |
| `src/modules/groups/locales.ts` | 0 | 6 | ลบ key createBody/createReady/createReadyDetail/createHelper/next1Hint–next3Hint |
| `src/modules/groups/components/Workspace/index.spec.tsx` | 12 | 4 | อัปเดตเทสต์ ready state: ข้อความที่ลบไม่ render, หัวข้อยังอยู่, ปุ่ม enabled |

## Real-app Before/After measurements

Before = production build of `e41ae3c0b797064aaad2002a7bc559669d5df5a7`; After = production build of `53f47528ae8a6b8aa3460db5c2c63c0089cd5e8d`; both served locally on `127.0.0.1` against a synthetic local API stub (`127.0.0.1:18780`, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`) with synthetic applicant data only. Captures are real rendered app screens, not mocks. 4 screenshots in `shots/`.

| Viewport | Metric | Before `e41ae3c0` | After `53f47528` |
|---|---|---|---|
| 1440 | ข้อความที่สั่งลบยังพบในหน้า (count) | 7 | **0** |
| 1440 | create card height | 282.61px | **156px (−126.61px)** |
| 1440 | aside height | 295.5px | **175.5px (−120px)** |
| 1440 | state / ปุ่ม “สร้างกลุ่ม” | ready · enabled (disabled=false) | **ready · enabled (disabled=false)** |
| 1440 | หัวข้อ aside + รายการ 1–3 | คงเดิม | **คงเดิม (3 ข้อ)** |
| 390 | ข้อความที่สั่งลบยังพบในหน้า (count) | 7 | **0** |
| 390 | create card height | 289.7px | **140px (−149.7px)** |
| 390 | aside height | 267.5px | **167.5px (−100px)** |
| 390 | state / ปุ่ม “สร้างกลุ่ม” | ready · enabled (disabled=false) | **ready · enabled (disabled=false)** |
| 390 | หัวข้อ aside + รายการ 1–3 | คงเดิม | **คงเดิม (3 ข้อ)** |

## Checks on clean archive of `53f47528ae8a6b8aa3460db5c2c63c0089cd5e8d`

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

- `shots/` — 4 PNGs (Before/After × 1440×900, 390×844)
- `measure.json` — measured values, per-capture SHA, console errors, network reads
- `api-server.mjs`, `capture.mjs` — synthetic local API stub and Playwright capture script
- `logs/` — clean-archive checks + capture logs

## Limitations

- Verification uses a **synthetic local API stub** with synthetic applicant data only; no real API/Postgres/deploy and no production applicant data read or written.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed; owner/Gordon approval required before merge/deploy.
