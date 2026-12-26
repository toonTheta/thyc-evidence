# THYC-215 PR #139 — rebase + real-app evidence (tested ac9185bd)

- Ticket: THYC-215 (Web) · PR: https://github.com/Thai-YC/registration-web/pull/139
- Tested head: `ac9185bd9d3aa937633a4c018f338d7e94b9902f` (1 commit, parent `038a01f8d639f5165839120f7293b9b1152db4e8`, branch `fix/thyc-215-workshop-rosters-export`)
- Old head before rebase: `f0bf2198` (base `23ee9dd0`)
- Diff vs `origin/main` `038a01f8`: 22 files, +188/−95 (THYC-215 scope only; no THYC-213 / THYC-216 / PR #140 source changes)
- API dependency: THYC-214 `registration-api#80` at `d22d494a685dab2cac79d59753b83fefbf3910aa` (OPEN, not merged)
- Evidence repo commit: `850dd36883cc94cd53163e97d9ec9aea9448360e` (`docs/thyc215-rebase/`)

## Rebase conflict

One conflict in `docs/app-sitemap.md`: kept main's THYC-212 `activeGroup` applicant-detail row (plus all new main rows), kept THYC-215's updated `/staff/workshops` and `/staff/reports` rows, removed duplicate `/dev/design-system` row (main already had it). Commit message preserved from `f0bf2198` (original had no Co-authored-by trailer).

## Checks at `ac9185bd`

| Command | Result | Log |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | rc 0 | `logs/install.log` |
| `pnpm test` | 108 Vitest files / 947 tests passed; node tooling suites 8/8 and 11/11 passed | `logs/test.log` |
| `pnpm typecheck` | pass | `logs/typecheck.log` |
| `pnpm lint` | 0 errors / 1 pre-existing warning (`operations/index.ts` anonymous default export) | `logs/lint.log` |
| `pnpm ds:check` | pass (5/5 node tests) | `logs/ds-check.log` |
| `pnpm sitemap:check` | App sitemap OK: 31 routes, 85 local links | `logs/sitemap-check.log` |
| `pnpm build` (after, `NEXT_PUBLIC_API_URL=http://127.0.0.1:18230`) | pass | `logs/build.log` |
| `pnpm build` (before `038a01f8`, same API URL) | pass | `logs/build-before.log` |
| `verify-215-rebase.mjs` (real app) | **57/57 checks passed**, 15 screenshots, 0 failed | `logs/verify-215-rebase.log`, `evidence/verify-manifest.json` |

(Logs are stored under `docs/thyc215-rebase/logs/` in the evidence repo here; filenames use hyphens for the local `ds:check` / `sitemap:check` logs.)

## Real-app verification

- BEFORE build: production build of `origin/main` `038a01f8` on `127.0.0.1:4261` (Chromium, 1440×900 and 390×844).
- AFTER build: production build of `ac9185bd` on `127.0.0.1:4260` (Chromium, 1440×900 and 390×844).
- API: local build of THYC-214 `d22d494` on `127.0.0.1:18230` (same binary and env as `:18215`, own port + CORS for `:4260`/`:4261`).
- DB: isolated synthetic PostgreSQL `registration_thyc215_rebase` on `127.0.0.1:55741` (schema cloned from migrated `registration_feature_test` + THYC-214 `seed-workshop-rosters-214.sql`; 2 rounds, 3 workshops A/B/C, 156 users, 153 eligible Approved+Confirmed rows). Staff `ivy214-admissions` / `ivy214-finance` created in this isolated DB with the synthetic staff CLI and rotated to final passwords via the Staff API.
- Deviation: the shared `registration_feature_test` DB was emptied/terminated by an external process at 15:48 during verification (not by this task); the run continued on the isolated copy seeded from the same synthetic seed. No production or staging data touched. No DB/seed writes were performed against the shared test DB.

## Verified behaviour

- `/staff/workshops`: title/nav/breadcrumb `Workshop และยอดจอง`; h2 `ยอดจองและที่ว่าง`; zero `ห้องเรียน` / `ความจุห้อง` / `ยังไม่ระบุห้อง` / `Room` in rendered DOM; cards จองแล้ว 81 / ยืนยันแล้ว 80 / รอตรวจ 1 / วิชาเต็ม 0 จาก 2 วิชา (match DB); round 1 rows Workshop A 39/39/0/61 and Workshop B 42/41/1/58; round 2 Workshop C 76/100; `วิชาละไม่เกิน 100 คน` + `วิธีอ่านยอดจอง` kept; mobile More sheet label `Workshop และยอดจอง`; Finance denied with `หน้า Workshop และยอดจองสำหรับฝ่ายรับสมัครเท่านั้น`.
- `/staff/reports` Admissions: new `รายชื่อผู้เข้าร่วม Workshop` section + `ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop` button (480×52 desktop / 320×54 mobile, ≥44px) + description; Name Tag export preserved (`yc-name-tags.csv`, `name-tags.csv?q=`); no `Room report`; focus ring 3px `rgb(56, 126, 231)`.
- `/staff/reports` Finance-only: no roster heading/button/description; Finance report visible (480×52 / 320×54); Name Tag hidden; no overflow.
- Real click export (1440 and 390): `GET http://127.0.0.1:18230/v1/staff/reports/workshop-rosters.csv` with no query string; HTTP 200 `text/csv; charset=utf-8`; download filename `yc-workshop-rosters.csv`; 24,244 bytes; UTF-8 BOM; exact 11-column header; **153 data rows**; `+07:00` timestamps; no email; byte-identical to direct API response (SHA-256 `fbeac4e01347c2f33cc44831d28634cf7740e437e43817dedf88b93498da9f42`); success notice; button re-enabled.
- Pending (real request delayed 900ms): both export buttons disabled + `กำลังเตรียมไฟล์…`, then completes with 153 rows.
- Error (API 500): alert `โหลดข้อมูลไม่สำเร็จ` + `ดาวน์โหลดไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและสิทธิ์ แล้วลองอีกครั้ง`; button re-enabled; no false success/download; retry downloads file successfully.
- API direct: Admissions 200; Finance 403; no session 401; `?q=x`, `?status=Approved`, `?page=1`, `?foo=1` all 400; legacy `room.csv` still 404; Finance report export preserved (`finance.csv?q=` → `yc-finance.csv`).
- Layout: no horizontal overflow at 1440×900 or 390×844 on every checked page/role (1440/1440, 390/390).
- Regression guard: all 947 Vitest tests pass on the rebased head, including THYC-213 / THYC-216 / PR #140 suites; diff vs main touches only the 22 THYC-215 files.

## Limitations

- GitHub Actions is billing-blocked; no CI-green claim. All checks were run locally at `ac9185bd`.
- Real-app evidence is Chromium only on this head (WebKit was not re-run), against local production builds + local API `d22d494` + isolated synthetic PostgreSQL as described above.
- Not merged, not deployed; API PR #80 still OPEN and must merge/deploy first.

## Files

- `evidence/verify-manifest.json` — 57 checks, before/after metrics, 15 shot records, download summaries, DB facts.
- `evidence/*.png` — 15 full-page screenshots (named by scope/page/viewport/state).
- `evidence/workshop-rosters-api.csv`, `evidence/workshop-rosters-downloaded.csv` — 24,244 bytes, 153 rows, identical.
- `scripts/verify-215-rebase.mjs` — real-app verification script.
- `logs/` — check logs, API/Web logs, verification log.
- `docs/thyc215-rebase/pr-body.md`, `jira-comment.html` — published PR #139 body and Jira THYC-215 comment 13005 HTML (embedded `<img>` raw URLs at commit `850dd36`).
