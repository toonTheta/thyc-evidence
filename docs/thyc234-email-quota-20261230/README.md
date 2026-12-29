# THYC-234 — Email quota exhausted UX + approval email quota deferral

[THYC-234](https://siradanai.atlassian.net/browse/THYC-234) · tested 2026-12-29/30 (ICT) · local verification only · **not merged / not deployed**

## Delivered SHAs and branches
- **API:** `Thai-YC/registration-api` branch `fix/thyc-resend-quota-api` · head `a55f057fbf64bce75c2ef5561549f5f0a3e170c9` (base main `6a6d1bb`)
- **Web:** `Thai-YC/registration-web` branch `fix/thyc-resend-quota-web` · head `4eba910e1c5e63c4706d707fa884585e5f6a3dd3` (base main `e49e37d8`)
- **Evidence:** this pack (`logs/`, `shots/`, `api-curl/`, `measurements.json`, `captions.md`, `worker-db-evidence.md`)

## What changed
### API (`registration-api`)
- `internal/email/resend.go` — parse bounded Resend error body (`name`/`message`, never credentials/recipient/body); typed `ProviderError`; classify HTTP 429 `daily_quota_exceeded` only; `DailyQuotaRetryAt` uses provider `Retry-After`/reset header when future, otherwise next **00:05 UTC (07:05 Asia/Bangkok)** after Resend's midnight-UTC reset (confirmed in Resend docs).
- `internal/auth/service.go` + `types.go` + `internal/httpserver/server.go` — provider daily quota returns `QuotaExhaustedError`; API returns HTTP **429** `email_quota_exhausted` with exact Thai message `เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้` and `retryAt`. The local `OTP_GLOBAL_DAILY_LIMIT` `global_day` cap returns the same code/message while keeping its `retryAt`. Other rate limits keep `429 rate_limited` and old message; non-quota provider errors keep `503 email_unavailable`.
- `internal/approvalemail/store.go` + migration `000039_approval_email_failure_kind` — when Resend rejects approval confirmation with daily quota, keep the same queue row (`status='failed'`), set durable `failure_kind='quota_exhausted'`, record quota reason in `last_error`, and set `next_attempt_at` to next 00:05 UTC (or provider reset header). Retry uses same row/`approval/<id>` idempotency key; success clears fields. Still quota at retry moves to next UTC-day window; non-quota failures keep existing exponential backoff.
- Claim query fix: current main's `claim` CTE referenced `c.user_id` without selecting it; added `user_id` to the CTE so integration tests can actually deliver approval mail.
- `internal/httplog/allowlist.go` — map `email_quota_exhausted` to contract-v2 bounded enum (`rate_limited`/`rate_limit`), no raw text/PII.
- Docs: `docs/approval-confirmation-email.md`, `README.md`. No email template/QR/scan-failure/support changes.

### Web (`registration-web`)
- `src/modules/auth/utils/messageFor/locales.ts` — add `email_quota_exhausted: "เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้"`.
- Tests in `src/modules/auth/utils/messageFor/index.spec.ts` and `src/client/App/index.spec.tsx`: exact copy on login alert, keeps email, retry without refresh, non-quota `email_unavailable`/`rate_limited` unchanged.

## Tests / checks (local only; GitHub Actions billing-blocked)
| Check | Result | Log |
|---|---|---|
| API `go test ./...` | PASS | `logs/api-go-test.log` |
| API `go vet ./...` / `go build ./...` | PASS | `logs/api-go-vet.log`, `logs/api-go-build.log` |
| API disposable PostgreSQL 17.11 + race (`auth`, `approvalemail`, `httpserver`) | PASS (all migrations through 000039) | `logs/api-db-integration.log` |
| Approval worker quota deferral / restart / next-day exactly-once / still-quota (race, verbose) | PASS | `logs/api-worker-quota-db.log`, `worker-db-evidence.md` |
| API real HTTP evidence (built Linux API + disposable DB + synthetic Resend/Turnstile) | 2 cases: 429 + retryAt; no PII logs | `api-curl/transcript.md` |
| Web targeted Vitest (`messageFor`, `client/App`) | PASS — 2 files / 35 tests | `logs/web-targeted-test.log` |
| Web `pnpm test` | PASS — 120 files / 1071 tests + tooling 8 + 11 | `logs/web-test.log` |
| Web `pnpm typecheck` | PASS | `logs/web-typecheck.log` |
| Web `pnpm lint` | PASS (1 pre-existing warning in untouched file) | `logs/web-lint.log` |
| Web `pnpm build` (Before main `e49e37d8` and After `4eba910e`) | PASS both | `logs/web-before-build.log`, `logs/web-after-build.log` |

## Before/After real-app screenshot evidence
- Before = clean production build of Web main `e49e37d8` served `127.0.0.1:4481`; After = production build of Web head `4eba910e` served `127.0.0.1:4482`.
- Synthetic API stub (`api-stub.mjs`, port 18780) with synthetic email `synthetic.applicant234@example.test`; Turnstile script stubbed; Chromium Playwright 1.65.1, `reducedMotion=reduce`, `th-TH`; viewports 1440×900 and 390×844.
- 8 PNG in `shots/` (Before email_unavailable and rate_limited ×2 viewports; After quota ×2 viewports; After retry-to-OTP ×2 viewports).
- Measured: all main runs alert text matches expected; after quota exact owner copy; `overflowX=false` everywhere; alert contrast **7.15:1**; email retained; retry reaches OTP without refresh; 0 page errors (browser console only expected failed-resource entries for synthetic 401/429/503). See `measurements.json` and `captions.md`.
- Screenshot review: inspected After 1440 and 390, Before 390; alert fully visible and readable.

## Boundaries / limitations
- No merge, deploy, Jira status change, production data/email, or real Resend/Turnstile calls.
- Synthetic doubles used for API HTTP and browser capture; DB/worker behavior verified against disposable PostgreSQL with fake sender and injected clock.
- Scan-failure and support notification workers intentionally untouched (future note). `OTP_GLOBAL_DAILY_LIMIT` unchanged at 100 (disposable API test used limit=1 to exercise the cap).
- Migration `000039_approval_email_failure_kind` is additive and must be applied before deploying the new API worker.
- Original card-prep note preserved as `PREP-README.md`.
