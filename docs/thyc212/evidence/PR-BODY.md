## THYC-212 — YL→member of active group leader with explicit dissolve / replace_leader + signup role YL + endorsement binding tests

**Tested SHA:** `f45e9840bdd8aaa4637fc756d6a1c2519d0d0ae1` (branch `fix/thyc-212-role-group-disposition`, base `bc49d82`; includes P1 test-isolation fix after independent review at `13b6fc5`).
No new migration; uses existing `000033` columns/tables and reuses shared policy lock / group audit / version snapshot conventions.

### P1 review fix (`f45e984`)
- `TestRoleGroupDispositionDatabase` cleanup now removes its synthetic `workshop_seats`, `workshops` (`thyc212-work`), `workshop_rounds` (`thyc212-round`), and `churchs` fixtures (99660/99661) on exit, so no published/open round leaks into later tests and `WorkshopComplete` readiness is unaffected.
- V5 assertion now checks persisted `registration_groups`/`registration_group_members` directly instead of the previous weak `group.create` audit-target lookup (review P2-3).
- `registration_group_versions`, `workshop_seat_history`, and `audit_events` are append-only by schema triggers (`audit_events_immutable`) and cannot be deleted; their rows use unique per-run UUIDs and do not affect workshop readiness. No product logic changed.

### Implemented
- `PUT /v1/staff/applicants/{userID}/role` now accepts optional `groupDisposition` (`dissolve` | `replace_leader`), `expectedGroupVersion`, `replacementLeaderId` under strict JSON rules. Group fields are rejected with `400 invalid_request` on any other role change or missing/null/wrong-type/unknown field.
- Active leader `YL -> member` with no disposition returns `409 role_leader_conflict` and changes nothing (never silently dissolves).
- `dissolve`: only non-Approved outgoing YL; removes all membership rows (Approved members keep application/review/seats, not auto-moved), dissolves group in place with `dissolved_at/by/reason`, version+1, `group_versions` snapshot, `group.staff.dissolve` audit, role `member` bump + `applicant_role.set` Staff reason audit in one transaction. Approved outgoing YL returns `409 role_dissolve_forbidden`. No new group created; history retained.
- `replace_leader`: Approved or non-Approved outgoing YL; replacement must be another member of same group with complete profile + canonical church. Promotes replacement to YL only if not already YL (no bump/audit if already YL), keeps outgoing as member in same group, group version+1, `group.leader` + `applicant_role.set` audits. No eligible candidate returns `409 group_policy` (message tells Staff to add an eligible member first).
- `GET /v1/staff/applicants/{userID}/role` (Admissions only) now returns `activeGroup: null | {id, version, churchName, leaderApproved, members[]}` with member `{id, displayName, applicationStatus, profileComplete, canonicalChurch, eligibleReplacement}`. `/v1/registration/yl-access` unchanged and exposes no member data.
- Signup `POST /v1/registration/role`: one-time selection stored immediately; every later call (including exact replay with `expectedVersion:0`) returns `409 role_conflict`. Selecting `YL` with canonical church gives `active=true, manageGroups=true`; absent/`อื่นๆ` gives inactive; never creates a group. Approved YL without group still cannot self-create; Staff can create.
- MCP `set_applicant_role` accepts the same group disposition fields; no silent dissolve; maps new codes (`role_dissolve_forbidden`, `group_conflict`, `group_policy`, `role_conflict`, `invalid_input`, etc.); tool description + `docs/mcp-operator.md` updated.
- `httplog` allowlist adds `role_dissolve_forbidden`; README, `docs/groups.md`, `docs/mcp-operator.md` reflect the new flow.
- Endorsement rules unchanged; tests confirm bindings survive `replace_leader` and dissolve + recreate in same canonical church; new YL uploads only uncovered member; stale-binding duplicate rejected.

### Contract for Pixel (THYC-213)
`GET /v1/staff/applicants/{userID}/role` (Staff Admissions Bearer, Origin not needed for GET):
```json
{
  "role": "YL",
  "version": 3,
  "selected": true,
  "staffOverride": true,
  "churchId": 12,
  "active": true,
  "capabilities": {"manageGroups": true},
  "activeGroup": {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "version": 7,
    "churchName": "Example Church",
    "leaderApproved": false,
    "members": [
      {
        "id": "22222222-2222-4222-8222-222222222222",
        "displayName": "Member One",
        "applicationStatus": "Approved",
        "profileComplete": true,
        "canonicalChurch": true,
        "eligibleReplacement": true
      }
    ]
  }
}
```
`activeGroup` is `null` when the applicant does not lead an active group. `members[]` includes the leader with `eligibleReplacement:false`. No email/full profile is returned.
`PUT /v1/staff/applicants/{userID}/role` body:
```json
{"role":"member","expectedVersion":3,"reason":"Staff reason 1-500 chars","groupDisposition":"dissolve","expectedGroupVersion":7}
```
or
```json
{"role":"member","expectedVersion":3,"reason":"Staff reason 1-500 chars","groupDisposition":"replace_leader","expectedGroupVersion":7,"replacementLeaderId":"22222222-2222-4222-8222-222222222222"}
```
New/updated errors:
- `400 invalid_request` — missing/null/wrong-type/unknown field, group fields on non-applicable role change, reason not 1–500 trimmed chars.
- `409 role_leader_conflict` — active leader YL→member without `groupDisposition`.
- `409 role_dissolve_forbidden` — `dissolve` by an Approved outgoing YL.
- `409 group_conflict` — stale `expectedGroupVersion`.
- `409 group_policy` — replacement not another member/incomplete profile/non-canonical church, or no eligible replacement (including Approved YL with no eligible member; message instructs adding eligible member first).
- `409 role_conflict` — stale role version or replay of completed command.
- `403 forbidden` — Finance on Staff role read/write.

### Verification (date 2026-12-26, local isolated PostgreSQL 17.6, DB `registration_feature_test`, 38 migrations applied; tested SHA `f45e9840bdd8aaa4637fc756d6a1c2519d0d0ae1`)
- `go vet ./...` — Pass.
- `go test ./...` (unit, no DB) — Pass.
- Targeted DB sequence on one fresh isolated DB (`RUN_DATABASE_TESTS=1`, `-count=1 -race -p 1`): `go test ./internal/applicantrole ./internal/endorsement ./internal/groups ./internal/mcpserver ./internal/httpserver ./internal/httplog` — all six packages Pass.
- Immediately after the targeted run, on the same DB with no manual cleanup: `go test -count=1 -race -p 1 -run TestApplicantSubmitWithoutGroupOrEndorsement ./internal/submission` — Pass (all 6 subtests, including `complete_edit_after_submit_without_endorsement_keeps_Submitted`).
- Post-run leftover check: `workshop_rounds` `thyc212-round` = 0, `workshops` `thyc212-work` = 0, `thyc212` synthetic users/staff = 0, church fixtures 99660/99661 = 0.
- **Correction to earlier evidence:** the two failures previously observed at `13b6fc5` (`httpserver/TestStaffApproveEndpointQueuesApprovalEmailDatabase` → 422 `application_incomplete` and `submission/...complete_edit_after_submit_without_endorsement_keeps_Submitted`) were **not pre-existing**; they were caused by this PR's new test leaving published/open `thyc212-round` behind. Fixed at `f45e984`; both tests pass in the sequence above.
- Full `go test -count=1 -race -p 1 ./...` on the shared disposable DB passes all other packages including `applicantrole`, `httpserver`, and `submission`, but is not fully green due to unrelated suite/environment prerequisites: `applicantview` requires a separate schema, `operations` requires isolated DB `operations_api_test`, `scanfailureemail` fails its fixture precheck (same failure reproduced on base `bc49d82`), and `staffprofile` hits reference-fixture collisions only when run after other packages in the full shared-DB suite (passes standalone on head and base). GitHub Actions is billing-blocked; no CI-green claim.
- Historical redacted logs: local `evidence/thyc212/p1-vet.log`, `p1-unit.log`, `p1-db-isolation-sequence.log`, `p1-db-full-fresh.log`, `base-bc49d82-env-failures.log` (not committed; no secrets).

| Check | Result | Evidence |
| --- | --- | --- |
| V1 / A1 | Pass | HTTP boundary matrix in `TestApplicantRoleHTTPGroupContract`; DB structural invalid + unchanged state in `TestRoleGroupDispositionDatabase`. |
| V2 / A2 | Pass | `StaffAccess` flags/null/non-leader/yl-access no member data in core DB test; response shape + Finance 403 in HTTP tests. |
| V3 / A3 | Pass | Missing disposition `ErrLeadsGroup` and unchanged role/group/members/audit in core DB test; maps to 409 `role_leader_conflict`. |
| V4 / A4 | Pass | Approved dissolve `ErrDissolveForbidden` unchanged state (DB core test); maps 409 `role_dissolve_forbidden` (HTTP test). |
| V5 / A4 | Pass | Dissolve non-Approved with Approved member: group dissolved fields/version/snapshot/audits/role fields, member app+review+seat unchanged, no new group (persisted groups/members assertion), Staff move M1 succeeds (core DB test; preservation snapshot + synthetic seat fixture). |
| V6 / A4 | Pass | Group row remains, snapshot count=1, dissolved update rejected by 000033 guard (core DB test). |
| V7 / A5 | Pass | Approved & non-Approved replace, candidate already YL no bump/audit, outgoing stays member, app/review/seats/bindings unchanged, audits/snapshot verified (core DB + endorsement tests). |
| V8 / A5 | Pass | Self/outsider/incomplete/no-eligible candidates `group_policy` errors, Approved solo dissolve forbidden, unchanged state (core DB; HTTP error mapping). |
| V9 / A6 | Pass | Non-leader YL→member success + audit 1; group fields rejected 400/no change (core DB). |
| V10 / A7 | Pass | Stale role→`ErrConflict`, stale group→`ErrGroupConflict`, injected audit trigger rollback 100%; concurrent dissolve barrier 1 success/1 conflict audit 1 (core DB + signup barrier). |
| V11 / A8 | Pass | Finance `ErrForbidden`, empty/501 reason invalid, 1/500 reason pass validation to group-conflict check; HTTP Finance GET/PUT 403 and invalid 400 (core DB + HTTP unit). |
| V12 / A9 | Pass | Replay old expectedVersion after dissolve and replace → `ErrConflict`, no version/audit/member changes (core DB). |
| V13 / B1 | Pass | Canonical/`อื่นๆ`/absent YL signup flags, replay 409, member lock, zero groups created (signup DB test). |
| V14 / B2,B3 | Pass | All 6 subtests of `TestApplicantSubmitWithoutGroupOrEndorsement` pass on the same DB immediately after the THYC-212 DB tests (no group blocker added; approval gates untouched); B3 Approved YL self-create forbidden and Staff create succeeds (signup DB test). |
| V15 / B4 | Pass | `TestEndorsementBindingSurvivesLeaderReplaceAndDissolveRecreateDatabase`: A/C bindings unchanged, new YL covers only B/D, stale A re-upload rejected; existing replacement rules unchanged. |
| V16 / C1 | Pass | `TestSetApplicantRoleGroupDispositionMCP` (no disposition `role_leader_conflict`, Approved dissolve `role_dissolve_forbidden`, dissolve/replace success, operator audit reason) + `TestErrorCodeLeaderConflict`; tool description asserted. |
| V17 / C2 | Pass | `go test ./internal/httplog ./internal/mcpserver` pass; allowlist adds `role_dissolve_forbidden`; README/docs/groups.md/docs/mcp-operator.md updated; grep no stale THYC-182 single-path wording. |
| V18 / C3 | Pass | `git diff --stat` has no `migrations/` changes; reuses 000033 schema. |

Limitations: local isolated DB only; no production deploy/merge. V5 review values are synthetic snapshot fixtures (not a full review pipeline). Existing endorsement rule allowing deliberate replacement of a covered member with current bindingVersion was not changed; duplicate stale-binding upload is rejected as tested. Unrelated full-suite prerequisites noted above (separate schema/DB and fixture collisions) are outside THYC-212 scope/files; targeted THYC-212 packages and the previously failing httpserver/submission tests pass on the fixed SHA.
