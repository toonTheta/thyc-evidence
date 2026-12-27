# THYC-220 — เปลี่ยนหน่วยขนาดไฟล์จาก MiB เป็น MB ทั้งโปรเจกต์ (PR #148)

- **PR:** https://github.com/Thai-YC/registration-web/pull/148
- **Branch:** `fix/thyc-220-replace-mib-with-mb`
- **Tested head:** `fe3d0c001661daa24dfda043d48936a42a005618`
- **Before baseline:** `e41ae3c0b797064aaad2002a7bc559669d5df5a7` (`origin/main`)
- **Date:** 2026-12-27
- **Page / state:** / → ขั้น 1/3 ข้อมูลทั่วไป → ขั้น 3/3 “ใบเสร็จสมัครค่าย” · ผู้สมัครยังไม่มีหลักฐานการชำระเงิน (receipt uploader)
- **Scope:** แทน exact token `MiB` → `MB` ทุกไฟล์ tracked ใน registration-web: ข้อความ UI, เอกสาร และเทสต์ รวม 11 ไฟล์

## Changed files (11 files, +13/−13)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/DocumentUpload/receiptLocales.ts` | 1 | 1 | meta ของ receipt uploader: “PDF, JPEG, PNG · ไม่เกิน 10 MB ต่อไฟล์” |
| `src/modules/registration/components/DocumentUpload/LegacyUpload.tsx` | 1 | 1 | ข้อความใต้ uploader: 10 MB |
| `src/modules/registration/hooks/useDocumentUpload/index.ts` | 1 | 1 | ข้อความ validation: 10 MB |
| `src/modules/endorsements/locales.ts` | 3 | 3 | fileHint / fileInvalid / fileRejected: 10 MB |
| `src/modules/registration/components/ApplicantGuide/locales.ts` | 1 | 1 | FAQ “อัปโหลดไฟล์อะไรได้บ้าง?”: 10 MB |
| `src/modules/registration/components/ApplicantGuide/index.spec.tsx` | 1 | 1 | อัปเดตเทสต์ข้อความ MB |
| `src/modules/registration/components/DocumentUpload/index.spec.tsx` | 1 | 1 | อัปเดตเทสต์ข้อความ MB |
| `docs/applicant-guidance.md` | 1 | 1 | เอกสาร: MB |
| `docs/document-upload.md` | 1 | 1 | เอกสาร: MB |
| `docs/registration-flow.md` | 1 | 1 | เอกสาร: MB |
| `docs/yc27-user-ui.md` | 1 | 1 | เอกสาร: MB |

## Real-app Before/After measurements

Before = production build of `e41ae3c0b797064aaad2002a7bc559669d5df5a7`; After = production build of `fe3d0c001661daa24dfda043d48936a42a005618`; both served locally on `127.0.0.1` against a synthetic local API stub (`127.0.0.1:18780`, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`) with synthetic applicant data only. Captures are real rendered app screens, not mocks. 4 screenshots in `shots/`.

| Viewport | Metric | Before `e41ae3c0` | After `fe3d0c00` |
|---|---|---|---|
| 1440 | ข้อความ uploader (meta) | “PDF, JPEG, PNG · ไม่เกิน 10 MiB ต่อไฟล์” | **“PDF, JPEG, PNG · ไม่เกิน 10 MB ต่อไฟล์”** |
| 1440 | จำนวนคำว่า MiB / MB ในหน้า | 1 / 0 | **0 / 1** |
| 1440 | dropzone size | 1012×111.47px | **1012×111.47px (เท่าเดิม)** |
| 1440 | ขั้นที่แสดง | ใบเสร็จสมัครค่าย | **ใบเสร็จสมัครค่าย** |
| 390 | ข้อความ uploader (meta) | “PDF, JPEG, PNG · ไม่เกิน 10 MiB ต่อไฟล์” | **“PDF, JPEG, PNG · ไม่เกิน 10 MB ต่อไฟล์”** |
| 390 | จำนวนคำว่า MiB / MB ในหน้า | 1 / 0 | **0 / 1** |
| 390 | dropzone size | 310×220.03px | **310×220.03px (เท่าเดิม)** |
| 390 | ขั้นที่แสดง | ใบเสร็จสมัครค่าย | **ใบเสร็จสมัครค่าย** |

- `git grep -I -F MiB` ใน tracked files ของ `fe3d0c00`: **0 matches**; ไม่มีคำว่า MiB เหลือใน src/docs (ไม่รวม node_modules/.next)

## Checks on clean archive of `fe3d0c001661daa24dfda043d48936a42a005618`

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
