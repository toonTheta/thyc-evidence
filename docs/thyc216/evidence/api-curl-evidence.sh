#!/bin/bash
set -euo pipefail
BASE=http://127.0.0.1:18218
ORIGIN=http://127.0.0.1:4239
PSQL=/opt/homebrew/opt/postgresql@17/bin/psql
TICKET=21600000-0000-4000-8000-000000000101
PW_FILE=/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc215-admissions.pw
export LC_ALL=C LANG=C
LOG=/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc216/api-curl-evidence.log
REV=$(git -C /Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-api rev-parse HEAD)
: > "$LOG"
{
  echo "# THYC-216 real curl evidence"
  echo "# Date: $(date -u +%Y-%m-%dT%H:%M:%SZ) UTC"
  echo "# API rev: $REV (local build, 127.0.0.1:18218)"
  echo "# Environment: local isolated PostgreSQL registration_thyc215 (127.0.0.1:55692), synthetic staff/applicant/ticket only"
  echo "# Synthetic ticket: $TICKET (applicant email verified)"
  echo
  echo "## 1. Staff login (password passed via stdin; access token redacted)"
  echo 'curl -sS -X POST http://127.0.0.1:18218/v1/staff/auth/login -H "Origin: http://127.0.0.1:4239" -H "Content-Type: application/json" --data-binary @-   # password from protected file'
} >> "$LOG"
LOGIN=$(curl -sS -X POST "$BASE/v1/staff/auth/login" -H "Origin: $ORIGIN" -H "Content-Type: application/json" --data-binary "$(python3 -c 'import json,sys;print(json.dumps({"username":"pixel215.admissions","password":sys.stdin.read().strip()}))' < "$PW_FILE")")
LOGIN_STATUS=$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE/v1/staff/auth/login" -H "Origin: $ORIGIN" -H "Content-Type: application/json" --data-binary "$(python3 -c 'import json,sys;print(json.dumps({"username":"pixel215.admissions","password":sys.stdin.read().strip()}))' < "$PW_FILE")")
TOKEN=$(python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])' <<< "$LOGIN")
echo "HTTP $LOGIN_STATUS; response body: {\"accessToken\":\"<REDACTED>\", ...} (redacted; login succeeded: $([ "$LOGIN_STATUS" = 200 ] && echo yes || echo no))" >> "$LOG"
echo >> "$LOG"
echo "## 2. Staff replies to the applicant ticket (real endpoint)" >> "$LOG"
echo 'curl -sS -X POST http://127.0.0.1:18218/v1/staff/tickets/21600000-0000-4000-8000-000000000101/messages -H "Origin: http://127.0.0.1:4239" -H "Authorization: Bearer <REDACTED>" -H "Content-Type: application/json" -H "Idempotency-Key: 21600000-0000-4000-8000-000000000902" --data-binary '\''{"body":"ตรวจยอดให้แล้วครับ ดูรายละเอียดได้ในกล่องข้อความนี้"}'"'"'' >> "$LOG"
BEFORE=$($PSQL -h 127.0.0.1 -p 55692 -U postgres -d registration_thyc215 -Atc "select count(*) from support_notifications where ticket_id='$TICKET';")
TMPOUT=$(mktemp)
STATUS=$(curl -sS -o "$TMPOUT" -w '%{http_code}' -X POST "$BASE/v1/staff/tickets/$TICKET/messages" -H "Origin: $ORIGIN" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -H "Idempotency-Key: 21600000-0000-4000-8000-000000000902" --data-binary '{"body":"ตรวจยอดให้แล้วครับ ดูรายละเอียดได้ในกล่องข้อความนี้"}')
AFTER=$($PSQL -h 127.0.0.1 -p 55692 -U postgres -d registration_thyc215 -Atc "select count(*) from support_notifications where ticket_id='$TICKET';")
python3 - "$STATUS" "$BEFORE" "$AFTER" "$TMPOUT" >> "$LOG" <<'PY'
import json,sys
status,before,after,path=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
body=json.load(open(path))
t=body.get("ticket",{})
msgs=body.get("messages",[])
last=msgs[-1] if msgs else {}
print(f"HTTP {status}")
print("Observed response (trimmed):", json.dumps({
  "ticket": {"id": t.get("id"), "status": t.get("status"), "version": t.get("version")},
  "messages": [{"id": m.get("id"), "authorKind": m.get("authorKind"), "authorRole": m.get("authorRole"), "body": m.get("body"), "mine": m.get("mine")} for m in msgs]
}, ensure_ascii=False))
print(f"support_notifications rows for ticket BEFORE={before} AFTER={after}")
expected = status=="200" and t.get("status")=="waiting_applicant" and last.get("authorKind")=="staff" and last.get("body")=="ตรวจยอดให้แล้วครับ ดูรายละเอียดได้ในกล่องข้อความนี้" and before==0 and after==0
print("EXPECTED: HTTP 200, staff message committed in thread, 0 new support_notifications rows")
print("RESULT:", "PASS" if expected else "FAIL")
sys.exit(0 if expected else 1)
PY
rm -f "$TMPOUT"
echo >> "$LOG"
echo "## 3. Legacy pending/failed/sending rows" >> "$LOG"
echo "Covered by Go integration test TestRetiredWorkerIgnoresLegacyPendingFailedAndSendingRows (evidence/thyc216/api-support-tests.log): worker.DeliverDue/Run never calls SendSupportReply and leaves legacy rows untouched. Production main does not start the worker." >> "$LOG"
echo >> "$LOG"
echo "Cleanup: local API/Postgres/web processes are isolated synthetic test instances; no production access." >> "$LOG"
cat "$LOG"
