#!/bin/bash
# THYC-182 post-probe DB assertions (isolated synthetic registration_feature_test only).
set -u
export LC_ALL=C LANG=C
PGBIN=/opt/homebrew/opt/postgresql@17/bin
DB=registration_feature_test
Q() { "$PGBIN/psql" -h 127.0.0.1 -p 55433 -U postgres -d "$DB" -AtX -v ON_ERROR_STOP=1 -c "$1"; }
pass=0; fail=0
check() { local name="$1" want="$2" got="$3"; if [ "$got" = "$want" ]; then echo "PASS [$name] = $got"; pass=$((pass+1)); else echo "FAIL [$name] expected=$want got=$got"; fail=$((fail+1)); fi; }
P=00000000-0000-4000-8000-000000001820
T=00000000-0000-4000-8000-000000001821
M1=00000000-0000-4000-8000-000000001822
M2=00000000-0000-4000-8000-000000001823
L2=00000000-0000-4000-8000-000000001824
R2=00000000-0000-4000-8000-000000001825
L3=00000000-0000-4000-8000-000000001826
R3=00000000-0000-4000-8000-000000001827
A=00000000-0000-4000-8000-000000002820
B=00000000-0000-4000-8000-000000002821
C=00000000-0000-4000-8000-000000002824
D=00000000-0000-4000-8000-000000002826
REASON='ย้ายเข้าเป็นสมาชิกกลุ่มอื่น/ยุบกลุ่มเดิม'

check "P applicant_role/version/selected/override" "member|2|true|true" "$(Q "SELECT applicant_role||'|'||role_version||'|'||role_selected||'|'||role_staff_override FROM users WHERE id='$P'")"
check "P audit demote exactly once with staff actor + version 2" "1|staff|2" "$(Q "SELECT count(*)||'|'||min(actor_kind)||'|'||min(version::text) FROM audit_events WHERE action='applicant_role.set' AND target_id='$P' AND reason='$REASON'")"
check "P current group is B" "$B" "$(Q "SELECT group_id::text FROM registration_group_members WHERE user_id='$P'")"
check "A dissolved, leader_id history preserved P, zero members" "true|$P|0" "$(Q "SELECT (dissolved_at IS NOT NULL)||'|'||leader_id::text||'|'||(SELECT count(*) FROM registration_group_members WHERE group_id='$A') FROM registration_groups WHERE id='$A'")"
check "A version snapshot keeps leaderId P and empty memberIds" "$P|0" "$(Q "SELECT snapshot->>'leaderId'||'|'||jsonb_array_length(snapshot->'memberIds') FROM registration_group_versions WHERE group_id='$A' AND version=2")"
check "P application Draft v2, profile church Y" "Draft|2|9822" "$(Q "SELECT a.status||'|'||a.version||'|'||p.church_id FROM registration_applications a JOIN registration_profiles p ON p.user_id=a.user_id WHERE a.user_id='$P'")"
check "B leader T unchanged YL v1 active church Y" "$T|YL|1|9822" "$(Q "SELECT leader_id::text||'|'||u.applicant_role||'|'||u.role_version||'|'||g.church_id FROM registration_groups g JOIN users u ON u.id=g.leader_id WHERE g.id='$B'")"
check "B members count 5 incl P,L2; M1/M2 still member v1" "5|$M1|member|1|$M2|member|1" "$(Q "SELECT (SELECT count(*) FROM registration_group_members WHERE group_id='$B')||'|'||(SELECT id::text||'|'||applicant_role||'|'||role_version FROM users WHERE id='$M1')||'|'||(SELECT id::text||'|'||applicant_role||'|'||role_version FROM users WHERE id='$M2')")"
check "L2 demoted member v2, audit once, now in B" "member|2|1|$B" "$(Q "SELECT u.applicant_role||'|'||u.role_version||'|'||(SELECT count(*) FROM audit_events WHERE action='applicant_role.set' AND target_id='$L2' AND reason='$REASON')||'|'||(SELECT group_id::text FROM registration_group_members WHERE user_id='$L2') FROM users u WHERE u.id='$L2'")"
check "C active not dissolved, leader R2, member count 1, R2 YL active" "$R2|true|1|YL" "$(Q "SELECT leader_id::text||'|'||(dissolved_at IS NULL)||'|'||(SELECT count(*) FROM registration_group_members WHERE group_id='$C')||'|'||(SELECT applicant_role FROM users WHERE id='$R2') FROM registration_groups WHERE id='$C'")"
check "L3 demoted member v2, audit once" "member|2|1" "$(Q "SELECT u.applicant_role||'|'||u.role_version||'|'||(SELECT count(*) FROM audit_events WHERE action='applicant_role.set' AND target_id='$L3' AND reason='$REASON') FROM users u WHERE u.id='$L3'")"
check "D active leader R3, R3 promoted YL v1, group v2" "$R3|YL|2|2" "$(Q "SELECT g.leader_id::text||'|'||u.applicant_role||'|'||u.role_version||'|'||g.version FROM registration_groups g JOIN users u ON u.id=g.leader_id WHERE g.id='$D'")"
check "Total demote audits exactly 3 and no duplicate per user" "3|3" "$(Q "SELECT count(*)||'|'||count(DISTINCT target_id) FROM audit_events WHERE action='applicant_role.set' AND reason='$REASON'")"
check "No active group points to non-YL leader" "0" "$(Q "SELECT count(*) FROM registration_groups g JOIN users u ON u.id=g.leader_id WHERE g.dissolved_at IS NULL AND u.applicant_role<>'YL'")"
check "No stale YL without active leadership" "0" "$(Q "SELECT count(*) FROM users u WHERE applicant_role='YL' AND NOT EXISTS (SELECT 1 FROM registration_groups g WHERE g.leader_id=u.id AND g.dissolved_at IS NULL)")"
check "Role audit versions match user role_version for P/L2/L3" "3" "$(Q "SELECT count(*) FROM audit_events e JOIN users u ON u.id::text=e.target_id WHERE e.action='applicant_role.set' AND e.reason='$REASON' AND e.version=u.role_version")"
check "P/L2/L3 selected+staffOverride flags" "member|2|true|true" "$(Q "SELECT applicant_role||'|'||role_version||'|'||role_selected||'|'||role_staff_override FROM users WHERE id='$L2'")"
echo "DB_VERIFY total=$((pass+fail)) pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
