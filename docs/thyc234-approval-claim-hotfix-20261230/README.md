# THYC-234 hotfix — approvalemail claim() missing user_id in candidate CTE

Urgent API hotfix after PR #84 merge (`main` `6a6d1bb`) caused deploy postcheck failure and auto-rollback to `ac27e873`.

## Root cause
`internal/approvalemail/store.go` `Worker.claim()` joined `users u ON u.id = c.user_id`, but the `candidate` CTE selected only `id`, producing runtime Postgres error `column c.user_id does not exist (SQLSTATE 42703)` at SQL plan time on every worker pass.

## Fix (minimal, 1 line)
- Candidate CTE now selects `id, user_id` so the existing `JOIN users u ON u.id = c.user_id` and `RETURNING ... coalesce(u.reference_code,'')` plan and execute.
- Added real-PostgreSQL integration test `TestClaimReturnsDueRowWithUserReferenceCodeDatabase` that calls `claim()` directly and verifies: row ID, user ID, recipient email, joined user reference code, application version, attempt increment to 1, persisted `status='sending'` + `locked_at`, and second claim returns no row.

## Branches / SHAs
- Branch: `fix/thyc-approval-claim-hotfix` from `origin/main` `6a6d1bb359be33375341c9162554ba4b8d1bcd8b`
- Head SHA recorded after commit in PR.

## Verification (local; GitHub Actions billing-blocked)
- Fresh disposable PostgreSQL 17.6 database `registration_feature_test` (54 public tables, main migrations through 000038).
- **Before fix:** existing integration test failed exactly as production: `ERROR: column c.user_id does not exist (SQLSTATE 42703)` — `logs/before-fix-repro.log`.
- **After fix:** `RUN_DATABASE_TESTS=1 DATABASE_URL=... go test -race -count=1 -v ./internal/approvalemail` → all 8 tests PASS including new direct `claim()` test and all 5 existing worker integration tests (`logs/approvalemail-db-race.log`).
- `go test ./...` → PASS, 35 packages with tests (22 no-test tool packages), 0 fail (`logs/api-go-test-all.log`).
- `go vet ./...` and `go build ./...` → PASS (`logs/api-go-vet.log`, `logs/api-go-build.log`).
- gofmt clean for changed files.

## Boundaries
- Minimal hotfix only; no quota feature, no migrations, no web changes, no deploy/merge, no Jira status change.
- Do not deploy hotfix alone ahead of required migration? Migration for PR #85 is separate and not part of this branch; this branch contains zero migrations.
