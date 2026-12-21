#!/bin/bash
# Synthetic migration probe for 000033 (isolated local PostgreSQL only).
set -u
export LC_ALL=C LANG=C
PGBIN=/opt/homebrew/opt/postgresql@17/bin
API=/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc181-api
DB=thyc181_mig_probe
PSQL() { "$PGBIN/psql" -h 127.0.0.1 -p 55433 -U postgres -d "$DB" -v ON_ERROR_STOP=1 -X "$@"; }
"$PGBIN/dropdb" -h 127.0.0.1 -p 55433 -U postgres --if-exists --force "$DB"
"$PGBIN/createdb" -h 127.0.0.1 -p 55433 -U postgres "$DB"
fail() { echo "FAIL $1"; exit 1; }
expect_fail() { local label="$1" sql="$2" pat="$3" out; out=$(PSQL -Atc "$sql" 2>&1); local rc=$?; [ $rc -eq 0 ] && fail "[$label] expected failure: $out"; echo "$out" | grep -q "$pat" || fail "[$label] expected '$pat' got: $out"; echo "PASS [$label]: $(echo "$out" | grep ERROR | head -1)"; }
for f in $(ls "$API"/migrations/*.up.sql | sort); do case "$f" in *000033*) continue;; esac; PSQL -q -f "$f" >/dev/null || fail "apply $f"; done
PSQL -q <<'SQL'
INSERT INTO churchs(id,name) VALUES(9801,'Mig X'),(9802,'Mig Y');
INSERT INTO users(id,email,email_verified_at) VALUES
 ('11111111-1111-4111-8111-111111111111','mig-p@example.test',now()),
 ('22222222-2222-4222-8222-222222222222','mig-m@example.test',now());
INSERT INTO registration_profiles(user_id,first_name,last_name,church_id,completed_at) VALUES
 ('11111111-1111-4111-8111-111111111111','Mig','P',9801,now()),
 ('22222222-2222-4222-8222-222222222222','Mig','M',9801,now());
BEGIN;
INSERT INTO registration_groups(id,leader_id,church_id,created_by,request_id,status,size_exception)
 VALUES('aaaaaaaa-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111',9801,'11111111-1111-4111-8111-111111111111','bbbbbbbb-0000-4000-8000-000000000001','draft',false);
INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-0000-4000-8000-000000000001'),
 ('22222222-2222-4222-8222-222222222222','aaaaaaaa-0000-4000-8000-000000000001');
COMMIT;
SQL
echo "pre-upgrade columns: $(PSQL -Atc "select count(*) from information_schema.columns where table_name='registration_groups' and column_name like 'dissolved%'")"
PSQL -q -f "$API/migrations/000033_group_dissolution.up.sql" >/dev/null || fail "apply 000033"
echo "upgrade applied; existing group preserved: $(PSQL -Atc "select id,leader_id,church_id,version,dissolved_at is null,(select count(*) from registration_group_members where group_id=g.id) from registration_groups g")"
echo "active owner check present: $(PSQL -Atc "select count(*) from pg_constraint where conname='registration_groups_active_owner'")"
echo "active leader index: $(PSQL -Atc "select count(*) from pg_indexes where indexname='registration_groups_active_leader'")"
expect_fail "active null leader rejected" "UPDATE registration_groups SET leader_id=NULL WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" "registration_groups_active_owner"
expect_fail "active empty commit rejected" "BEGIN; DELETE FROM registration_group_members WHERE group_id='aaaaaaaa-0000-4000-8000-000000000001'; COMMIT;" "invalid group membership"
PSQL -q -c "BEGIN; INSERT INTO registration_group_versions(group_id,version,snapshot) VALUES('aaaaaaaa-0000-4000-8000-000000000001',1,'{\"leaderId\":\"11111111-1111-4111-8111-111111111111\",\"memberIds\":[]}'::jsonb); UPDATE registration_groups SET dissolved_at=now(),dissolved_by='99999999-9999-4999-8999-999999999999',dissolved_reason='synthetic dissolve',version=2 WHERE id='aaaaaaaa-0000-4000-8000-000000000001'; DELETE FROM registration_group_members WHERE group_id='aaaaaaaa-0000-4000-8000-000000000001'; COMMIT;"
echo "dissolved row: $(PSQL -Atc "select id,version,dissolved_at is not null,dissolved_reason,(select count(*) from registration_group_members where group_id=g.id) from registration_groups g where id='aaaaaaaa-0000-4000-8000-000000000001'")"
expect_fail "member into dissolved rejected" "BEGIN; INSERT INTO registration_group_members(user_id,group_id) VALUES('22222222-2222-4222-8222-222222222222','aaaaaaaa-0000-4000-8000-000000000001'); COMMIT;" "dissolved group must have no members"
expect_fail "reactivate rejected" "UPDATE registration_groups SET dissolved_at=NULL WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" "immutable"
expect_fail "dissolved church mutate rejected" "UPDATE registration_groups SET church_id=9802 WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" "immutable"
expect_fail "dissolved leader reassignment rejected" "UPDATE registration_groups SET leader_id='22222222-2222-4222-8222-222222222222' WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" "immutable"
PSQL -q -c "UPDATE registration_groups SET leader_id=NULL, created_by=NULL WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" || fail "null redaction on dissolved row"
echo "THYC-111 redaction allowed on dissolved row: leader_null=$(PSQL -Atc "select leader_id is null from registration_groups where id='aaaaaaaa-0000-4000-8000-000000000001'") created_null=$(PSQL -Atc "select created_by is null from registration_groups where id='aaaaaaaa-0000-4000-8000-000000000001'") snapshot_leader=$(PSQL -Atc "select snapshot->>'leaderId' from registration_group_versions where group_id='aaaaaaaa-0000-4000-8000-000000000001' and version=1")"
expect_fail "dissolved leader reassignment after null rejected" "UPDATE registration_groups SET leader_id='22222222-2222-4222-8222-222222222222' WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" "immutable"
out=$(PSQL -Atc "$(cat "$API/migrations/000033_group_dissolution.down.sql")" 2>&1); rc=$?
if [ $rc -eq 0 ] || ! echo "$out" | grep -q "Dissolved groups exist"; then fail "[down refuses] rc=$rc out=$out"; fi
echo "PASS [down refused with dissolved rows]: $(echo "$out" | grep ERROR | head -1)"
PSQL -q -c "DELETE FROM registration_groups WHERE id='aaaaaaaa-0000-4000-8000-000000000001';" >/dev/null
PSQL -q -f "$API/migrations/000033_group_dissolution.down.sql" >/dev/null || fail "clean down"
echo "down columns: $(PSQL -Atc "select count(*) from information_schema.columns where table_name='registration_groups' and column_name like 'dissolved%'")"
echo "down unique restored: $(PSQL -Atc "select count(*) from pg_constraint where conname='registration_groups_leader_id_key'") active_owner_check=$(PSQL -Atc "select count(*) from pg_constraint where conname='registration_groups_active_owner'")"
expect_fail "down restored NOT NULL created_by" "INSERT INTO registration_groups(leader_id,church_id,created_by,request_id) VALUES(NULL,9801,'11111111-1111-4111-8111-111111111111',gen_random_uuid());" "null value"
PSQL -q -f "$API/migrations/000033_group_dissolution.up.sql" >/dev/null || fail "re-apply 000033"
echo "re-up columns: $(PSQL -Atc "select count(*) from information_schema.columns where table_name='registration_groups' and column_name like 'dissolved%'")"
echo "MIGRATION_PROBE_PASS"
