# THYC-230 evidence — LINE receipt JPEG (API) + real upload rejection copy (Web)

Date: 2026-12-28 (Asia/Bangkok) · local verification only · **not merged / not deployed / production not changed**

## Deliverables

| Repo | PR | Head SHA | Branch |
|---|---|---|---|
| registration-api | [#83](https://github.com/Thai-YC/registration-api/pull/83) | `4c8909e322e7b9cbfbd6e7d83c70f2eb8e26510d` | `fix/thyc-230-line-jpeg-api` |
| registration-web | [#155](https://github.com/Thai-YC/registration-web/pull/155) | `28b58f5dd347873bbf7b210f0b7f306e2a7e0c64` | `fix/thyc-230-upload-error-web` |

Production web baseline used for Before screenshots: `2c6137cbc1cf2a8c925a076608a09b087c734805`.

## Root cause

### API: LINE JPEG rejected as `jpeg_boundary`, iPhone MPO as `mpo_invalid`
- `jpegImages` required a plain JPEG to end exactly at its first EOI; any trailing byte returned `jpeg_boundary`. LINE attachments can carry trailing bytes after the primary EOI.
- `jpegMPOImages` required EOF immediately after the last image's EOI; real iPhone `DSC*.JPG` MPO files pad the file with zero bytes (and can have alignment zeroes between images), so they returned `mpo_invalid`.
- The store previously kept the complete original upload bytes.

### Web: “ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง” shown for a server 422
- `createApiClient.uploadFile` already parses non-2xx JSON into `ApiError(code, message)` (for 422 `invalid_file`, the server's Thai message is `ใช้ PDF/JPEG/PNG ที่สมบูรณ์ ไม่เกิน 10 MiB และชนิด/ขนาดตรงกับที่ขออัปโหลด`).
- `useDocumentUpload` stores that message in `flow.error`.
- However `ReceiptUpload.tsx` rendered a fixed `receiptLocales.uploadError.sub` (`ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง`) for every failed upload and ignored `flow.error`. So the client showed connection copy even when the server's real reason was received.

## What changed

### API (`registration-api#83`)
Files:
- `internal/files/validate.go`
  - Plain JPEG: validate a complete, decodable primary JPEG through EOI; trailing bytes after EOI are accepted.
  - MPO (first image has APP2 `MPF\0`): keep CIPA structure, count, offset, gap, constituent decode and pixel-limit checks; allow bytes after the last image's EOI (iPhone zero padding / LINE metadata); last entry size must still equal its JPEG through EOI.
  - `Canonical(data, contentType)`: trims JPEG to primary image through EOI; other formats unchanged.
- `internal/files/store.go`
  - `Upload` validates original upload against declared size/MIME, then hashes and stages only canonical bytes.
  - `Finalize` verifies canonical staged bytes/hash, validates against stored length and records the canonical document size.
  - Extra bytes / additional MPO frames never enter quarantine, ClamAV scan, promotion or signed reads.
- `internal/files/mpo_test.go`, `internal/files/mpo_integration_test.go` — trailing bytes, MPO variants (zero/line tail, gap, last-entry size), canonicalization, broken-file reason codes.
- `docs/file-scanning.md` — updated contract.

### Web (`registration-web#155`)
Files:
- `src/modules/registration/components/DocumentUpload/ReceiptUpload.tsx` — upload failure callout renders `{flow.error}`.
- `src/modules/registration/components/DocumentUpload/receiptLocales.ts` — removed hard-coded `uploadError.sub`.
- `src/modules/registration/hooks/useDocumentUpload/index.ts` — keep `ApiError.message` and Thai user-facing transport errors; unexpected English technical errors fall back to `ดำเนินการไม่สำเร็จ กรุณาลองใหม่`.
- `src/modules/registration/components/DocumentUpload/index.spec.tsx` — regression test: 422 `invalid_file` shows the server Thai message and no generic connection copy.

## API HTTP evidence (real built API + disposable PostgreSQL + MinIO)

Full transcript with observed status codes, headers, bodies, staging object hashes, DB rows and safe rejection log facts: **`api-curl/transcript.md`** (raw observed files under `api-curl/observed/`).

Environment:
- Built API head `4c8909e3` from a clean `git archive`, served at `127.0.0.1:18090` (`APP_ENV=development`, `DEV_AUTH_BYPASS=true`).
- Disposable PostgreSQL 17.11 database `registration_feature_test` (38 migrations) on `127.0.0.1:55439`.
- Disposable local MinIO buckets `thyc230-quarantine` / `thyc230-approved`.
- Synthetic user `synthetic.applicant230@example.test` and synthetic fixtures from `fixtures/make_fixtures.py`; no real applicant data or photos.

| Case (synthetic fixture) | Authorize | PUT upload | Result | Quarantine staging | Finalize | Notes |
|---|---:|---:|---|---|---|---|
| `line-trailing.jpeg` (JPEG + trailing LINE metadata) | 201 | **204** | accepted | canonical 677 B = primary JPEG, sha256 match yes | **202** `Pending`, size 677 B | upload row keeps declared 720 B for idempotent Authorize retry; staged/doc bytes are 677 B |
| `line-mpo-trailing.mpo` (MPO + trailing metadata) | 201 | **204** | accepted | canonical 767 B = primary JPEG with MPF, sha256 match yes | **202** `Pending`, size 767 B | extra frame + trailing metadata dropped |
| `camera-padded.mpo` (MPO + 512 zero pad tail) | 201 | **204** | accepted | canonical 767 B = primary JPEG with MPF, sha256 match yes | **202** `Pending`, size 767 B | real iPhone style zero tail accepted |
| `truncated.jpeg` | 201 | **422** | `invalid_file` + Thai message | no object | n/a | server reason `jpeg_boundary`; upload row stays `authorized` |
| `leading-garbage.jpeg` | 201 | **422** | `invalid_file` + Thai message | no object | n/a | server reason `jpeg_boundary` |
| `not-jpeg.jpeg` (text bytes declared JPEG) | 201 | **422** | `invalid_file` + Thai message | no object | n/a | server reason `jpeg_boundary` |
| `wrong-type.png` (JPEG bytes declared/uploaded `image/png`) | 201 | **422** | `invalid_file` + Thai message | no object | n/a | server reason `png_structure` |

Additional API checks:
- `go test -count=1 ./...` → PASS (`logs/api-test.log`).
- `go vet ./...`, `go build ./...` → PASS (`logs/api-vet.log`, `logs/api-build.log`).
- Disposable DB race run: `RUN_DATABASE_TESTS=1 go test -count=1 -race -v ./internal/files` → PASS (`logs/api-db-files-race.log`), including `TestMPOFileTransactions`: staged bytes canonical, scanner receives canonical bytes, promoted/read bytes canonical, LINE trailing accepted, malformed MPO rejected before staging.
- Local probe of 20 real camera `DSC*.JPG` files (not copied into pack): 20/20 accepted, all trimmed to primary EOI (`logs/camera-mpo-probe.log`, sanitized sample numbers only; temporary probe file was deleted).

## Web Before/After screenshots (real Chromium)

Pack captures: `shots/` (4 PNG) + `measurements.json` + `captions.md` + `capture.mjs` + `api-stub.mjs`.

- Before = production web baseline `2c6137cbc1cf2a8c925a076608a09b087c734805` (clean archive build, served `127.0.0.1:4481`; build info `logs/web-before-build-info.log`).
- After = web PR #155 head `28b58f5dd347873bbf7b210f0b7f306e2a7e0c64` (clean archive production build with `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`, served `127.0.0.1:4482`; `logs/web-after-clean-build.log`).
- Synthetic API stub returns HTTP 422 `invalid_file` with the exact Thai server message on the upload PUT. This isolates the receipt UI error-copy fix; it is not a real API/ClamAV run for the screenshots.
- Browser: Chromium via Playwright 1.65.1, `reducedMotion: reduce`, locale `th-TH`; viewports 1440×900 and 390×844.
- Flow: open registration editor, go to step 3 `ใบเสร็จสมัครค่าย`, select synthetic `line-trailing.jpeg`, click `อัปโหลดไฟล์`, receive 422, capture failure callout.

| Viewport | Before (`2c6137cb`) | After (`28b58f5d`) |
|---|---|---|
| 1440×900 | ![before 1440](shots/thyc230-before-receipt-upload-error-1440x900.png) — subtitle **“ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง”** (generic copy, ignores server message) | ![after 1440](shots/thyc230-after-receipt-upload-error-1440x900.png) — subtitle **“ใช้ PDF/JPEG/PNG ที่สมบูรณ์ ไม่เกิน 10 MiB และชนิด/ขนาดตรงกับที่ขออัปโหลด”** (real server message) |
| 390×844 | ![before 390](shots/thyc230-before-receipt-upload-error-390x844.png) — generic connection copy | ![after 390](shots/thyc230-after-receipt-upload-error-390x844.png) — real server message, wraps cleanly |

Measured across all 4 runs:
- Before: `serverMessagePresent=false`, `genericConnectionCopyPresent=true` (2/2).
- After: `serverMessagePresent=true`, `genericConnectionCopyPresent=false` (2/2).
- Upload PUT returned 422 in all runs (`api-stub` responses recorded); retry/choose-new buttons present; `overflowX=false`; `pageErrors=0`.
- Each run logs 1 expected Chromium console resource error `Failed to load resource: ... 422` for the intentional 422 response; 0 JS exceptions.

## Web checks (local)

| Check | Result |
|---|---|
| `pnpm test` (Vitest + tooling) | **PASS on rerun** — 119 files / 1053 tests + tooling eslint-tooling 8 + ux 11 (`logs/web-test-rerun.log`) |
| First full run disclosure | 1 unrelated unchanged Groups Workspace test failed (`Unable to find ... ยืนยันเพิ่มเข้ากลุ่ม`); isolated rerun PASS 53/53 (`logs/web-groups-isolated.log`); full rerun PASS (`logs/web-test-rerun.log`) |
| Targeted affected tests | PASS 3 files / 58 tests (DocumentUpload, useDocumentUpload, API client) — included in full rerun |
| `pnpm typecheck` | PASS (`logs/web-typecheck.log`) |
| `pnpm lint` | PASS 0 errors, 1 pre-existing warning `src/modules/staff/services/operations/index.ts` (`logs/web-lint.log`) |
| `pnpm build` | PASS (clean archive, `logs/web-after-clean-build.log`) |

## Acceptance criteria mapping

| AC | Status | Evidence |
|---|---|---|
| 1. LINE JPEG trailing bytes and/or iPhone MPO accepted | PASS locally | unit tests `TestAcceptJPEGTrailingBytesAndCanonicalize`, `TestAcceptMPOTrailingBytesAndCanonicalize`, `TestAcceptValidMPO`; real API curl 204 for 3 fixtures; 20 real camera MPO files local probe |
| 2. Broken files still rejected with existing reasons | PASS | `TestRejectMalformedJPEG` (`jpeg_boundary`), `TestRejectInvalidMPO` (`mpo_invalid`), `TestValidateRejectionReasons`; API curl 422 + safe log reasons for truncated/leading garbage/not-JPEG/wrong-type |
| 3. Extra bytes not stored or served | PASS | `Canonical` trim; real API curl shows quarantine object equals primary JPEG only for all accepted fixtures; DB integration verifies scanner/promotion/read canonical bytes |
| 4. Quarantine + ClamAV path unchanged | PASS by code path + tests; limitation noted | staging → scan job → ClamAV/Validate → promotion unchanged; canonical bytes are what worker scans (`TestMPOFileTransactions` with synthetic scanner; ClamAV protocol/unit tests pass). Real ClamAV daemon not run in this local evidence run. |
| 5. Web shows real server reason | PASS local UI | ReceiptUpload `{flow.error}` + regression test; 4 Chromium screenshots Before generic vs After real server message |
| 6. Unit tests cover trailing bytes, MPO variants, old reason codes | PASS | see files above + `logs/api-test.log` / `logs/api-db-files-race.log` |
| 7. Confirm production with real LINE receipt after deploy | **Pending deploy** | Cannot be verified pre-deploy; owner/Gordon deploy approval required. After deploy, retry a real LINE `att.*.jpeg` receipt and confirm upload no longer fails `jpeg_boundary` and stored file is JPEG canonical bytes. |

## Limitations / boundaries

- No merge, no deploy, no production DB/S3 changes, no production real LINE file tested yet.
- API evidence uses synthetic fixtures and a disposable local stack; no production data or real applicant receipt bytes.
- Real camera `DSC*.JPG` files were used only as a local 20-file probe; no photo bytes or filenames are included in this pack.
- Web screenshots use a synthetic API stub returning the exact server 422 message, not the real Go API, because the UI change is the receipt error copy. Real Go API behavior is evidenced separately via curl and PostgreSQL/MinIO tests.
- GitHub Actions CI is billing-blocked in this environment; only local checks are claimed.

## Files in this pack

- `README.md` — this report
- `captions.md`, `measure.json`, `measurements.json` — web screenshot measurements
- `api-curl/transcript.md`, `api-curl/run_api_curl.sh`, `api-curl/observed/` — real API HTTP evidence (headers, bodies, object hashes, DB checks, safe log facts)
- `fixtures/make_fixtures.py` + synthetic fixture files — reproducible LINE/MPO/broken test inputs (no real data)
- `api-stub.mjs`, `capture.mjs` — synthetic API stub and Chromium capture script for Web Before/After
- `shots/` — 4 real Chromium screenshots (Before/After × 1440×900, 390×844)
- `logs/` — Go tests/vet/build/DB race, clean archive web build, web tests/typecheck/lint, server logs, capture log, camera probe log
- `SHA256SUMS` — checksums for every file except itself

## Reproduce

```sh
# API unit/vet/build (clean head 4c8909e3)
go test -count=1 ./...
go vet ./...
go build ./...

# API disposable DB tests (registration_feature_test on disposable Postgres 17.11, 38 migrations)
RUN_DATABASE_TESTS=1 DATABASE_URL='postgres://postgres:<local>@127.0.0.1:55439/registration_feature_test?sslmode=disable' \
  go test -count=1 -race -v ./internal/files

# API HTTP evidence (requires local disposable stack; see README environment in transcript header)
python3 fixtures/make_fixtures.py
./api-curl/run_api_curl.sh

# Web checks
pnpm test && pnpm typecheck && pnpm lint
NEXT_PUBLIC_API_URL=http://127.0.0.1:18780 pnpm build

# Web Before/After capture (serves Before on 4481, After on 4482, stub on 18780)
node capture.mjs
```
