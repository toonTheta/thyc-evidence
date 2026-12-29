# THYC-234 API HTTP evidence — real built API + disposable PostgreSQL + synthetic Resend/Turnstile

- Tested API head: `a55f057fbf64bce75c2ef5561549f5f0a3e170c9` (branch `fix/thyc-resend-quota-api`), Linux amd64 static build of `./cmd/api`
- Environment: local Docker container (test only), `APP_ENV=test`, `http://127.0.0.1:29195`, `OTP_GLOBAL_DAILY_LIMIT=1`, workers disabled
- Database: disposable PostgreSQL 17.11 `registration_feature_test` with all migrations through `000039_approval_email_failure_kind` on `127.0.0.1:55440`
- Synthetic doubles: local fake Resend returns HTTP 429 `{"statusCode":429,"name":"daily_quota_exceeded","message":"You have reached your daily email quota"}`; local fake Turnstile endpoint returns success hostname `example.com` action `request_otp` via trusted local CA + HTTPS proxy. No real Resend, Cloudflare, or applicant data was used.
- Synthetic emails: `synthetic.quota234-a@example.test` (provider quota path), `synthetic.quota234-b@example.test` (local app global_day cap path).
- Captured at 2026-12-29T17:32Z (24:32 ICT 30 Dec 2026); Resend daily quota resets midnight UTC per official docs (https://resend.com/docs/api-reference/rate-limit: 00:00–24:00 UTC, reset at midnight UTC).

## Case 1 — Resend daily quota (fake provider 429 daily_quota_exceeded)

Request: `POST /v1/auth/otp/request` with `{"email":"synthetic.quota234-a@example.test","turnstileToken":"synthetic-token"}`

Observed: **HTTP 429**
```json
{"code":"email_quota_exhausted","message":"เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้","retryAt":"2026-12-30T00:05:00Z"}
```
Headers include `X-Error-Code: rate_limited` (bounded contract-v2 enum), `Cache-Control: no-store`. Full headers: `case1-provider-quota.headers`.
Provider call log: {"idempotency_key": "otp/dc50a6f8-079e-47ca-a370-504650a2eb00", "to": ["synthetic.quota234-a@example.test"], "subject": "\u0e23\u0e2b\u0e31\u0e2a\u0e40\u0e02\u0e49\u0e32\u0e2a\u0e39\u0e48\u0e23\u0e30\u0e1a\u0e1a YC Camp", "auth_present": true}
DB: `synthetic.quota234-a@example.test|failed|t` (challenge recorded delivery_status=failed; provider_message_id NULL).
API log event (no PII): `{"time":"2026-12-29T17:32:26.053343714Z","level":"INFO","msg":"email daily quota exhausted","event":"email_quota_exhausted"}`

## Case 2 — Local app `global_day` cap (same response contract)

Request: `POST /v1/auth/otp/request` for `synthetic.quota234-b@example.test`

Observed: **HTTP 429**
```json
{"code":"email_quota_exhausted","message":"เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้","retryAt":"2026-12-30T00:00:00Z"}
```
RetryAt = next UTC-day boundary from the persisted bucket (00:00:00Z). No provider call was made for case 2 (provider call log has only case 1). Full headers: `case2-app-global-cap.headers`.
API log event (no PII): `{"time":"2026-12-29T17:32:26.082654362Z","level":"INFO","msg":"authentication rate limited","event":"global_cap_exhausted","scope":"global_day"}`

## Notes

- Non-quota errors remain unchanged: unit tests in `internal/httpserver/server_test.go` assert `email_unavailable` (503) and per-email/IP `rate_limited` (429) keep their existing messages; `internal/email/resend_test.go` asserts per-second rate-limit/monthly-quota/5xx are not classified as daily quota.
- The request body / recipient address are synthetic; no secrets or production PII are present in captured responses/logs. The local CA private key and binary build artifacts are not included in this pack.
- `fake-providers.py`, `tcp-forwarder.py`, `Dockerfile`, `start.sh` and `fake-provider-requests.jsonl` are retained for reproduction on an isolated local environment.
