# THYC-221 — เอาแบนเนอร์และข้อความช่วยเหลือในหน้าเปิดคำถามใหม่ออก (PR #149)

- **PR:** https://github.com/Thai-YC/registration-web/pull/149
- **Branch:** `fix/thyc-221-support-modal-remove-copy`
- **Tested head:** `6db23eb30ebe0c57960f225b255b09b6c5eed5e4`
- **Before baseline:** `e41ae3c0b797064aaad2002a7bc559669d5df5a7` (`origin/main`)
- **Date:** 2026-12-27
- **Page / state:** /messages?new=1 → modal “เปิดคำถามใหม่” · เปิด modal คำถามใหม่ (inbox ว่าง)
- **Scope:** เอาข้อความที่เจ้าของสั่งออก 3 จุด: hint ใต้ “เรื่องที่ถาม” (“ช่วยให้ทีมงานส่งต่อได้ถูกฝ่าย”), info banner “ทีมงานทั้งสองฝ่ายเห็นข้อความนี้” (พร้อม body/warning) และ helper ใต้ปุ่มส่ง (“ส่งแล้วจะได้รับคำตอบในหน้า ‘ข้อความถึงทีมงาน’”)

## Changed files (5 files, +5/−31)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/support/components/NewQuestionModal/index.tsx` | 1 | 7 | เอา category hint, info banner และ helper ใต้ปุ่มส่งออก |
| `src/modules/support/components/NewQuestionModal/style.module.css` | 0 | 18 | ลบ CSS ของ notice/helper ที่ไม่ใช้ |
| `src/modules/support/locales.ts` | 0 | 5 | ลบ key categoryHint/noticeTitle/noticeBody/noticeWarning/newHelper |
| `src/modules/support/components/NewQuestionModal/index.spec.tsx` | 3 | 0 | เพิ่ม negative assertions ว่าข้อความที่ลบไม่อยู่ใน DOM |
| `src/modules/support/styles/styles.spec.ts` | 1 | 1 | อัปเดต snapshot/expectation ของ CSS ที่เกี่ยวข้อง |

## Real-app Before/After measurements

Before = production build of `e41ae3c0b797064aaad2002a7bc559669d5df5a7`; After = production build of `6db23eb30ebe0c57960f225b255b09b6c5eed5e4`; both served locally on `127.0.0.1` against a synthetic local API stub (`127.0.0.1:18780`, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`) with synthetic applicant data only. Captures are real rendered app screens, not mocks. 8 screenshots in `shots/`.

| Viewport | Metric | Before `e41ae3c0` | After `6db23eb3` |
|---|---|---|---|
| 1440 | ข้อความที่สั่งลบใน dialog / ในหน้า (จาก 5) | 5 / 5 | **0 / 0** |
| 1440 | หมวด “เรื่องที่ถาม” (4 ตัวเลือก) | 4 | **4** |
| 1440 | dialog size | 760×760px | **760×760px (เท่าเดิม)** |
| 1440 | ปุ่ม ปิด / ยกเลิก / ส่งคำถาม | มีครบ enabled | **มีครบ enabled** |
| 390 | ข้อความที่สั่งลบใน dialog / ในหน้า (จาก 5) | 5 / 5 | **0 / 0** |
| 390 | หมวด “เรื่องที่ถาม” (4 ตัวเลือก) | 4 | **4** |
| 390 | dialog size | 390×776.47px | **390×776.47px (เท่าเดิม)** |
| 390 | ปุ่ม ปิด / ยกเลิก / ส่งคำถาม | มีครบ enabled | **มีครบ enabled** |

- ข้อความที่สั่งลบ 5 รายการ: category hint, notice title, notice body, notice warning, helper ใต้ปุ่มส่ง — Before พบทั้ง 5 ใน dialog และในหน้า; After พบ 0
- ภาพชุด `*-bottom-*` เลื่อน dialog ลงล่างสุดเพื่อให้เห็น info banner + helper ใต้ปุ่มส่งใน Before (ทั้ง 5 ข้อความอยู่ใน viewport) และเห็นว่าไม่มีใน After

## Checks on clean archive of `6db23eb30ebe0c57960f225b255b09b6c5eed5e4`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) |
| `pnpm test` (rerun solo per branch) | **PASS** — Vitest **112 files / 997 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | **PASS** (exit 0) |
| `pnpm lint` | **PASS** — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | **PASS** — 31 routes, 89 local links |
| `pnpm build` | **PASS** (exit 0) |

- หมายเหตุการรันเทสต์: รอบแรกที่รัน 4 branch พร้อมกันมี timing test ล้มเหลวชั่วคราวจาก CPU contention (App/flow.spec.tsx, ApplicantInboxPage skeleton 300ms, ApplicantShell THYC-217); รันใหม่ทีละ branch ผ่านครบ 112 ไฟล์ / 997 เทสต์ทุกใบ — เก็บ log รอบแรกไว้ใน `logs/test-parallel-contention.log` อย่างโปร่งใส
- Logs: `logs/install.log`, `logs/test.log`, `logs/typecheck.log`, `logs/lint.log`, `logs/sitemap.log`, `logs/build.log`, `logs/capture-build.log`, `logs/capture.log`, `logs/capture-221-bottom.log`

## Files

- `shots/` — 8 PNGs (Before/After × 1440×900, 390×844; modal top + bottom-scrolled)
- `measure.json` — measured values, per-capture SHA, console errors, network reads
- `api-server.mjs`, `capture.mjs`, `capture-221-bottom.mjs` — synthetic local API stub and Playwright capture script
- `logs/` — clean-archive checks + capture logs

## Limitations

- Verification uses a **synthetic local API stub** with synthetic applicant data only; no real API/Postgres/deploy and no production applicant data read or written.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed; owner/Gordon approval required before merge/deploy.
