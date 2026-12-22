# THYC-182 (absorbs THYC-114) — Production reconciliation plan (READ-ONLY, not executed)

Status: prepared only. **No production connection, query, write, backup or deploy was run by Ivy.**
Gordon/owner may ask Theo to run the read-only queries in `reconcile-readonly.sql`; any data correction requires separate owner approval.

## 1. What the code fix covers going forward (API + Web)

- Any leader moved as a member into another group, replaced as leader, or dissolved as a sole leader is demoted `YL -> member` in the same transaction with `role_version + 1` and audit `applicant_role.set` (`ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม`) when no active group still points to them as leader.
- Staff direct `YL -> member` on an active leader is rejected with 409 `role_leader_conflict`; Staff must appoint a replacement leader (which automatically demotes the former leader) or move/dissolve the group through the audited group flow.
- `member -> YL` never appoints a leader automatically.
- Web `/v1/registration/yl-access` and `/yl` gating follow the database role; a demoted member sees no YL entry and gets 403 on YL APIs.
- Both legacy inconsistencies already present in production (YL without active leadership, and active group pointing at a non-YL) are reconciled only by this separate plan; code changes do not rewrite historical rows.

## 2. Read-only assessment (Theo, owner approval)

1. Run `reconcile-readonly.sql` Q1–Q5 on a read-only connection or restored copy of the production database. Do not run it against a writer role. (`:group_name` in Q4 is a psql variable; pass e.g. `-v group_name='…'` or replace with a bound parameter.) The prepared SQL is validated on isolated synthetic PostgreSQL with `ON_ERROR_STOP=1` via `api-evidence/validate-reconcile-sql.sh`: Q2 resolves current group church via `churchs cc ON cc.id = cg.church_id`, Q4 selects `g.church_id AS group_church_id`; Q1–Q5 execute with zero errors and return the synthetic stale rows (`api-evidence/reconcile-sql-validation.log`).
2. Share only counts and synthetic IDs (redact emails/names before pasting into PR/Jira); capture query timestamp, DB snapshot/backup reference, and result checksum.
3. Expected interpretation:
   - **Q2** = accounts to demote via the normal audited Staff role endpoint (`PUT /v1/staff/applicants/{userID}/role` with `role: member`, `expectedVersion`, reason `ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม`).
   - **Q3** = legacy THYC-114 rows needing a leader decision:
     - if `eligible_replacement_candidates > 0`: Staff appoints one eligible member as leader via `PUT /v1/staff/groups/{groupID}/leader` (this promotes the replacement to YL and auto-demotes the old leader if not already demoted); confirm church/size rules first;
     - if `eligible_replacement_candidates = 0`: the group has no eligible member to lead. Current schema (`registration_groups_active_owner` CHECK) requires every active group to keep a `leader_id`; clearing the leader to a "waiting for leader" state would need a separate approved migration. Do not improvise a direct SQL update; escalate the list to Gordon/owner for a decision.
   - **Q4** = verify the owner-reported case (member who was moved into `ไมตรีจิตหลังสวน`, target leader remains YL). If Q2/Q3 show the stale YL membership, apply the matching approved correction step.
   - **Q5** = dissolved history rows still holding historical `leader_id`; only the user's role is actionable (Q2), never rewrite the dissolved row.

## 3. Reconcile execution (separate owner approval required)

Preconditions:
- Owner approves the exact list (user IDs / group IDs / target roles) and the backup/snapshot reference.
- Freeze Staff group/role edits during the batch (or process one item at a time and re-read version immediately before each call).
- Use the audited API endpoints, not raw `UPDATE users`/`registration_groups`:
  - demote stale YL non-leader: `PUT /v1/staff/applicants/{userID}/role` with `{role:"member", expectedVersion:<current role_version>, reason:"ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม"}`;
  - legacy group leader replacement: `PUT /v1/staff/groups/{groupID}/leader` with `{applicantId:<replacement>, expectedGroupVersion:<current>, reason:"<approved reason>"}`.
- A 409/version mismatch means re-read and re-approve; never blind-retry.

Per-item record to capture: timestamp, actor Staff ID, target user/group ID, endpoint, request body hash, HTTP status, before/after `applicant_role`, `role_version`, `registration_groups.version`, audit event IDs/actions.

## 4. Verification after reconcile

- Re-run Q1–Q5 read-only: `yl_without_active_group` and `active_groups_with_non_yl_leader` should drop to 0 for approved cases; every changed user has exactly one new `applicant_role.set` audit event with reason and matching `role_version`.
- Spot-check affected members: target group leader unchanged, member count/application/documents/workshop seats unchanged.
- Rollback: only with explicit owner approval; use the audited role/leader API in reverse with current versions, keeping all audit history. Backup restore is a last resort per Theo's procedure.

## 5. Not performed by this delivery

- No production readback, no reconciliation writes, no migration (none required for the code fix), no merge/deploy/tag.
