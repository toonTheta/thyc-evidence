# THYC-234 P1-1 fix — daily quota always defers to next 00:05 UTC

Follow-up on API PR #85 after Mara P1-1: `DailyQuotaRetryAt` must not honor `Retry-After` or an undocumented daily reset header.

## Final head / base
- Branch `fix/thyc-resend-quota-api` rebased onto main `f967d4a53d3e1598bd154b96038fdd9f413c0d50` (includes merged hotfix #86)
- Final head `ab7c14e37a8116e9747c5c0daa7cbb962f9dad6f`
- Previous head `a55f057fbf64bce75c2ef5561549f5f0a3e170c9` superseded

## P1-1 change
- Removed `RetryAfter`/`ResetAt` from `ProviderError` and deleted `parseProviderReset` header parsing.
- `DailyQuotaRetryAt(now)` now always returns the next **00:05 UTC (07:05 Asia/Bangkok)** after `now`, ignoring provider headers. Rationale: Resend documents `Retry-After` for short rate limits, not daily quota; no daily reset header is documented; numeric relative seconds were previously misinterpreted as epoch.
- Updated all callers (`auth/service.go`, `approvalemail/store.go`, `httpserver/server.go`).
- Updated `internal/email/resend_test.go`: fixed table now tests +07 input conversion; added `TestDailyQuotaRetryIgnoresProviderRateLimitHeaders` sending both headers and asserting retry stays next 00:05 UTC.
- Updated `docs/approval-confirmation-email.md` to state daily quota never uses Retry-After/reset headers and always waits for 00:05 UTC.

## Verification on final rebased head (local only; GitHub Actions billing-blocked)
| Check | Result | Log |
|---|---|---|
| `go test ./...` | PASS — 35 ok, 0 fail | `logs/api-go-test-all.log` |
| `go vet ./...` / `go build ./...` | PASS | `logs/api-go-vet.log`, `logs/api-go-build.log` |
| gofmt changed files | clean | `logs/gofmt.txt` |
| Targeted email quota tests | PASS — classification + next 00:05 UTC table (incl. +07 input) + headers-ignored test | `logs/email-quota-unit.log` |
| Fresh PostgreSQL 17.6 `registration_feature_test`, all migrations through 000039, `-race` (`auth`, `approvalemail`, `httpserver`) | PASS — 3 packages, 94 tests including worker quota deferral/still-quota and OTP quota integration | `logs/api-db-race.log` |

## Notes / boundaries
- Rebased cleanly after hotfix #86 merged; PR #85 now sits on main `f967d4a`.
- Old evidence pack `THYC-234-email-quota-20261230` was captured at old head `a55f057f`; its HTTP transcript still matches endpoint status/code/retryAt for responses without provider reset headers, but its README header-honoring wording is superseded by this addendum.
- Not merged, not deployed; Jira status untouched.
