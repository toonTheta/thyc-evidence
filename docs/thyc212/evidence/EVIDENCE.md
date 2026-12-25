# THYC-212 — P1 test-isolation fix evidence

- **Card:** https://siradanai.atlassian.net/browse/THYC-212
- **PR:** https://github.com/Thai-YC/registration-api/pull/79
- **Branch:** `fix/thyc-212-role-group-disposition`
- **Base:** `bc49d820fc6d48ab0ea8503c4d5d1d231d03c6a3` (`main`)
- **Previously reviewed SHA:** `13b6fc5c559ade6dcd238dd1d6882b6e1b312d66` (Mara: CHANGES REQUESTED — P1 test isolation)
- **Fixed / tested SHA:** `f45e9840bdd8aaa4637fc756d6a1c2519d0d0ae1`
- **Scope:** test-only cleanup + V5 direct assertion; no product logic or migration changes.
- **Date / env:** 2026-12-26 · isolated PostgreSQL 17.6 · DB `registration_feature_test` · 38 migrations applied from empty schema · `RUN_DATABASE_TESTS=1` · `-count=1 -race -p 1`.

## Cause and correction

`TestRoleGroupDispositionDatabase` inserted a published/open `workshop_rounds` row `thyc212-round` and published `workshops` row `thyc212-work` but did not remove them in cleanup. `reservation.WorkshopComplete` requires seats in every published/open round, so subsequent tests using the same database failed:

- `internal/httpserver` — `TestStaffApproveEndpointQueuesApprovalEmailDatabase` → 422 `application_incomplete`
- `internal/submission` — `TestApplicantSubmitWithoutGroupOrEndorsement/complete_edit_after_submit_without_endorsement_keeps_Submitted`

These were **not pre-existing/unrelated failures**; they were caused by this PR's test fixture. Earlier wording in PR/Jira was corrected.

## Before / After

| Before (`13b6fc5`) | After (`f45e984`) |
| --- | --- |
| Cleanup left `thyc212-work` / `thyc212-round` (published/open) | Cleanup deletes `workshop_seats`, `workshops` (`thyc212-work`), `workshop_rounds` (`thyc212-round`), and `churchs` fixtures 99660/99661 |
| V5 used `auditCountFor("group.create", approvedMember)` (always 0; audit target is group ID) | V5 queries `registration_groups` / `registration_group_members` directly (P2-3) |
| Targeted 6 packages → httpserver approval test FAIL 422 `application_incomplete`; submission complete-edit FAIL | Targeted 6 packages PASS; immediately followed by submission test on same DB → PASS (6/6 subtests) |
| Leftover `thyc212-round`=1, `thyc212-work`=1 | Leftover `thyc212-round`=0, `thyc212-work`=0, synthetic users/staff=0, church fixtures=0 |

Append-only `registration_group_versions`, `workshop_seat_history`, and `audit_events` cannot be deleted because of schema triggers (`audit_events_immutable`); they use unique synthetic UUIDs per run and do not affect workshop readiness.

## Commands and results

From `worktrees/thyc212-api` at `f45e9840bdd8aaa4637fc756d6a1c2519d0d0ae1`, unless noted:

- `go vet ./...` → exit 0 (`p1-vet.log`)
- `env -u RUN_DATABASE_TESTS -u DATABASE_URL go test -count=1 ./...` → exit 0 (`p1-unit.log`)
- Fresh DB:
  - `DATABASE_URL='postgres://postgres@127.0.0.1:55712/registration_feature_test?sslmode=disable' RUN_DATABASE_TESTS=1 go test -count=1 -race -p 1 ./internal/applicantrole ./internal/endorsement ./internal/groups ./internal/mcpserver ./internal/httpserver ./internal/httplog` → all 6 packages PASS
  - same DB, no manual cleanup: `... go test -count=1 -race -p 1 -run 'TestApplicantSubmitWithoutGroupOrEndorsement' ./internal/submission` → PASS (6/6 subtests incl. complete-edit)
  - leftover query → `thyc212-round`=0, `thyc212-work`=0, `thyc212` synthetic users/staff=0, church fixtures=0 (`p1-db-isolation-sequence.log`)
- Full shared-DB suite `... go test -count=1 -race -p 1 ./...` on fresh DB (`p1-db-full-fresh.log`): `applicantrole`, `httpserver`, `submission` and all other packages pass except unrelated suite/environment prerequisites:
  - `applicantview` — requires separate schema
  - `operations` — requires isolated DB `operations_api_test`
  - `scanfailureemail` — fixture precheck failure, reproduced identically on base `bc49d82` (`base-bc49d82-env-failures.log`)
  - `staffprofile` — reference-fixture collision only in full-suite order; passes standalone on head and base
- GitHub Actions is billing-blocked; no CI-green claim.

## Jira

- Description and comments 12983/12984 updated to tested SHA `f45e984` and corrected wording.
- Comment 12985 corrected (preliminary PASS superseded by Mara's revised CHANGES REQUESTED).
- Comment 12986 posted with P1 fix Dev Result and Before/After table.
