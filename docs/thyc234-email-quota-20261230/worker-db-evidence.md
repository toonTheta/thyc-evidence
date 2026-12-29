# THYC-234 approval email quota deferral — isolated PostgreSQL worker evidence

Tested API head: `a55f057fbf64bce75c2ef5561549f5f0a3e170c9`. Command:
```sh
RUN_DATABASE_TESTS=1 DATABASE_URL='postgres://postgres@127.0.0.1:55440/registration_feature_test?sslmode=disable' \
  go test -v -race -count=1 -run 'TestWorkerQuotaExhaustedDefersToNextUTCMidnightDatabase|TestWorkerStillQuotaExhaustedAtRetryMovesToNextDayDatabase|TestWorkerRetriesAfterProviderFailureWithoutDuplicateDatabase' ./internal/approvalemail
```
Full output: `logs/api-worker-quota-db.log`; full race integration run: `logs/api-db-integration.log` (auth + approvalemail + httpserver PASS).

Key assertions (disposable PostgreSQL 17.11, migrations through 000039, fake sender returns HTTP 429 `daily_quota_exceeded`, injected clock):
- After quota rejection at 2026-12-30 10:00 UTC: queue row stays `status=failed`, `failure_kind=quota_exhausted`, `attempts=1`, `last_error="Resend returned status 429: daily_quota_exceeded"`, `next_attempt_at=2026-12-31 00:05 UTC` (07:05 ICT); not sent, row count 1, application is not touched by the worker.
- Restarted worker before the reset (23:59 UTC): zero provider calls, row unchanged.
- At 2026-12-31 00:05 UTC with provider returning 200: same row sent once, `status=sent`, `provider_message_id=re_msg_1`, `failure_kind=nil`, `last_error=nil`, same idempotency key `approval/<row-id>` on both calls, unique accepted emails = 1; re-running makes no further call.
- If quota is still rejected at the retry window: row remains `failed` + `failure_kind=quota_exhausted`, `attempts=2`, `next_attempt_at=2027-01-01 00:05 UTC`; same-instant rerun makes no call (no tight loop).
- Non-quota provider failure (503) still uses existing exponential backoff (30s → 2m → 10m → 30m → 2h → 6h) and clears `failure_kind`; existing test `TestWorkerRetriesAfterProviderFailureWithoutDuplicateDatabase` PASS.

Implementation notes:
- Additive migration `000039_approval_email_failure_kind` adds nullable `failure_kind` with check `quota_exhausted`; down drops only that column/constraint.
- Worker claim query fix: the current main query referenced `c.user_id` from a CTE that selected only `id`; the task's worker integration tests failed until the CTE selected `id, user_id`, so this minimal fix is included.
- Approval email template/QR/copy was not modified (AC7); scan-failure and support notification workers untouched/out of scope.
