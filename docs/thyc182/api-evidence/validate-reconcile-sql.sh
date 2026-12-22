#!/bin/bash
# Validate Shared/THYC-182/reconcile-readonly.sql against an isolated synthetic PostgreSQL.
# Never point this at production. Uses local PG 127.0.0.1:55433 registration_feature_test.
set -u
export LC_ALL=C LANG=C
PGBIN=/opt/homebrew/opt/postgresql@17/bin
API=/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc182-api
DIR=/Users/siradanaisutin/OpenBot/Shared/THYC-182
DB=registration_feature_test
PSQL() { "$PGBIN/psql" -h 127.0.0.1 -p 55433 -U postgres -d "$DB" -v ON_ERROR_STOP=1 -X "$@"; }
PSQL -q -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" >/dev/null 2>&1 || exit 1
for f in $(ls "$API"/migrations/*.up.sql | sort); do PSQL -q -f "$f" >/dev/null || { echo "FAIL migration $f"; exit 1; }; done
PSQL -q -f "$DIR/web-evidence/seed-e2e.sql" >/dev/null || { echo "FAIL seed"; exit 1; }
# Simulate legacy production inconsistencies in disposable synthetic data:
# M1 is a YL member with no active group led (THYC-182 stale YL),
# T is leading active group B but role was switched to member (THYC-114 stale leader).
PSQL -q -c "UPDATE users SET applicant_role='YL',role_version=role_version+1,role_selected=true,role_staff_override=true WHERE id='00000000-0000-4000-8000-000000001822'; UPDATE users SET applicant_role='member',role_version=role_version+1,role_selected=true,role_staff_override=true WHERE id='00000000-0000-4000-8000-000000001821';" || exit 1
OUT=$(PSQL -v group_name='คริสตจักรทดสอบปลายทาง' -f "$DIR/reconcile-readonly.sql" 2>&1); rc=$?
echo "$OUT"
if [ $rc -ne 0 ]; then echo "RECONCILE_SQL_VALIDATION_FAIL rc=$rc"; exit 1; fi
fail=0
echo "$OUT" | grep -q "คริสตจักรทดสอบปลายทาง" || { echo "FAIL Q2/Q4 missing joined group church name"; fail=1; }
echo "$OUT" | grep -q "00000000-0000-4000-8000-000000001822" || { echo "FAIL Q2 missing stale YL member M1"; fail=1; }
echo "$OUT" | grep -q "00000000-0000-4000-8000-000000001821" || { echo "FAIL Q3/Q4 missing active group with non-YL leader T"; fail=1; }
echo "$OUT" | grep -q "9822" || { echo "FAIL Q4 missing g.church_id 9822"; fail=1; }
if [ $fail -ne 0 ]; then echo "RECONCILE_SQL_VALIDATION_FAIL"; exit 1; fi
echo "RECONCILE_SQL_VALIDATION_PASS (Q1–Q5 executed with ON_ERROR_STOP=1; Q2 joined church name, Q4 group church id present)"
