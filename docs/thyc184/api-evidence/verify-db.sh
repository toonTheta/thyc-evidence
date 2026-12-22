#!/bin/bash
# DB readback for THYC-184 synthetic probe scenario. Isolated local PostgreSQL only.
PGBIN=/opt/homebrew/opt/postgresql@17/bin
Q() { "$PGBIN/psql" -tAq -h 127.0.0.1 -p 55433 -U postgres -d registration_feature_test -c "$1"; }
A=00000000-0000-4000-8000-000000001840
B=00000000-0000-4000-8000-000000001841
C=00000000-0000-4000-8000-000000001842
G=00000000-0000-4000-8000-000000002841
total=0; pass=0; fail=0
chk() { total=$((total+1)); if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 expected=[$3] got=[$2]"; fi; }
chk "A status Submitted version 5" "$(Q "SELECT status||':'||version FROM registration_applications WHERE user_id='$A'")" "Submitted:5"
chk "A snapshot status Submitted" "$(Q "SELECT snapshot->>'status' FROM registration_applications WHERE user_id='$A'")" "Submitted"
chk "A submit history exactly 1" "$(Q "SELECT count(*) FROM registration_application_versions WHERE user_id='$A' AND action='submit'")" "1"
chk "A submit history version 5" "$(Q "SELECT version||':'||(snapshot->>'status') FROM registration_application_versions WHERE user_id='$A' AND action='submit'")" "5:Submitted"
chk "C draft has no submit history" "$(Q "SELECT count(*) FROM registration_application_versions WHERE user_id='$C' AND action='submit'")" "0"
chk "A audit application.submit exactly 1 at v5 Submitted" "$(Q "SELECT count(*)||':'||max(version)||':'||max(after_state->>'status') FROM audit_events WHERE applicant_id='$A' AND action='application.submit'")" "1:5:Submitted"
chk "B has no submit audit" "$(Q "SELECT count(*) FROM audit_events WHERE applicant_id='$B' AND action='application.submit'")" "0"
chk "A has no group membership" "$(Q "SELECT count(*) FROM registration_group_members WHERE user_id='$A'")" "0"
chk "only original draft group exists" "$(Q "SELECT count(*) FROM registration_groups")" "1"
chk "B group unchanged draft v1 leader B 3 members" "$(Q "SELECT g.status||':'||g.version||':'||g.leader_id||':'||(SELECT count(*) FROM registration_group_members m WHERE m.group_id=g.id) FROM registration_groups g WHERE g.id='$G'")" "draft:1:$B:3"
chk "A receipt file unchanged current/Passed/activated" "$(Q "SELECT count(*)||':'||bool_and(current)||':'||bool_and(scan_status='Passed')||':'||bool_and(activated) FROM registration_files WHERE user_id='$A' AND kind='receipt'")" "1:true:true:true"
chk "A has no endorsement file" "$(Q "SELECT count(*) FROM registration_files WHERE user_id='$A' AND kind='endorsement'")" "0"
chk "A workshop seat unchanged" "$(Q "SELECT round_id||':'||workshop_id||':'||status FROM workshop_seats WHERE user_id='$A'")" "thyc184-round:thyc184-work:Pending verification"
chk "B workshop seat unchanged" "$(Q "SELECT round_id||':'||workshop_id||':'||status FROM workshop_seats WHERE user_id='$B'")" "thyc184-round:thyc184-work:Pending verification"
chk "A deadline unchanged = original deadline" "$(Q "SELECT (deadline_at=original_deadline AND deadline_at='2027-01-05T02:00:00Z'::timestamptz) FROM registration_applications WHERE user_id='$A'")" "t"
chk "A role member and church_letter_required false" "$(Q "SELECT applicant_role||':'||church_letter_required FROM users WHERE id='$A'")" "member:false"
chk "B role YL unchanged" "$(Q "SELECT applicant_role FROM users WHERE id='$B'")" "YL"
chk "A submission request recorded once (replay reused)" "$(Q "SELECT count(*) FROM registration_submission_requests WHERE user_id='$A'")" "1"
echo "DB_VERIFY total=$total pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
