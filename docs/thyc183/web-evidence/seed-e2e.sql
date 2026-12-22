-- THYC-184 real-environment fixtures. Synthetic only. Isolated registration_feature_test DB.
BEGIN;
INSERT INTO provinces(id,name,geography_id) VALUES (9841,'จังหวัดทดสอบ THYC-184',1);
INSERT INTO amphures(id,name,province_id) VALUES (9842,'เขตทดสอบ THYC-184',9841);
INSERT INTO districts(id,name,zip_code,amphure_id) VALUES (9843,'แขวงทดสอบ THYC-184','10100',9842);
INSERT INTO work_dept(id,name) VALUES (9841,'นักศึกษา'),(9842,'อื่นๆ');
INSERT INTO churchs(id,name) VALUES
 (9841,'คริสตจักรทดสอบ THYC-184'),
 (9842,'คริสตจักรทดสอบ THYC-184 ปลายทาง');
INSERT INTO churchs(name) SELECT 'อื่นๆ' WHERE NOT EXISTS (SELECT 1 FROM churchs WHERE name='อื่นๆ');

-- A (1840): applicant with complete profile/Workshop/passed receipt, no group, no endorsement.
-- B (1841): YL leader of draft group with 3 members, no endorsement; same applicant-owned readiness.
-- C (1842), D (1843): draft group members.
INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001840','thyc184-a@example.test',now(),'member',1,true,true),
 ('00000000-0000-4000-8000-000000001841','thyc184-b@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001842','thyc184-c@example.test',now(),'member',1,true,true),
 ('00000000-0000-4000-8000-000000001843','thyc184-d@example.test',now(),'member',1,true,true),
 ('00000000-0000-4000-8000-000000001850','thyc184-n@example.test',now(),'member',1,true,true);

INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at) VALUES
 ('00000000-0000-4000-8000-000000001840','ศิรดนัย','ทดสอบส่งได้','ดนัยทดสอบ','1995-05-05','single','male','0800001840',9841,NULL,'10 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,now()),
 ('00000000-0000-4000-8000-000000001841','เนิฟพร','หัวหน้ากลุ่มฉบับร่าง','นินพรทดสอบ','1995-05-05','single','female','0800001841',9841,NULL,'11 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,now()),
 ('00000000-0000-4000-8000-000000001842','สมาชิก','หนึ่งกลุ่มฉบับร่าง','หนึ่งทดสอบ','1994-04-04','single','male','0800001842',9841,NULL,'12 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,now()),
 ('00000000-0000-4000-8000-000000001843','สมาชิก','สองกลุ่มฉบับร่าง','สองทดสอบ','1993-03-03','single','female','0800001843',9841,NULL,'13 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,now());

INSERT INTO workshop_rounds(id,name,starts_at,ends_at,published,open) VALUES
 ('thyc184-round','รอบที่ 1 · THYC-184',now(),now()+interval '30 days',true,true);
INSERT INTO workshops(id,round_id,name,description,capacity,published) VALUES
 ('thyc184-work','thyc184-round','Workshop ทดสอบ THYC-184','Workshop สังเคราะห์สำหรับหลักฐาน THYC-184',20,true);

INSERT INTO workshop_seats(user_id,round_id,workshop_id,status) VALUES
 ('00000000-0000-4000-8000-000000001840','thyc184-round','thyc184-work','Pending verification'),
 ('00000000-0000-4000-8000-000000001841','thyc184-round','thyc184-work','Pending verification');

-- Passed receipt files (synthetic fixture rows; no external storage/scan invoked here).
INSERT INTO registration_file_uploads(id,user_id,request_id,kind,name,content_type,size,state,sha256) VALUES
 ('00000000-0000-4000-8000-000000001940','00000000-0000-4000-8000-000000001840',gen_random_uuid(),'receipt','thyc184-receipt-a.png','image/png',68,'finalized','synthetic-thyc184-receipt-a'),
 ('00000000-0000-4000-8000-000000001941','00000000-0000-4000-8000-000000001841',gen_random_uuid(),'receipt','thyc184-receipt-b.png','image/png',68,'finalized','synthetic-thyc184-receipt-b');
INSERT INTO registration_files(id,user_id,kind,version,name,content_type,size,sha256,current,scan_status,activated) VALUES
 ('00000000-0000-4000-8000-000000001940','00000000-0000-4000-8000-000000001840','receipt',1,'thyc184-receipt-a.png','image/png',68,'synthetic-thyc184-receipt-a',true,'Passed',true),
 ('00000000-0000-4000-8000-000000001941','00000000-0000-4000-8000-000000001841','receipt',1,'thyc184-receipt-b.png','image/png',68,'synthetic-thyc184-receipt-b',true,'Passed',true);

-- Application snapshot matches applicant-owned readiness: profile+receipt+Workshop true, no letter/group.
-- workshopVersion = sha256('[{"roundId":"thyc184-round","workshopId":"thyc184-work"}]').
INSERT INTO registration_applications(user_id,version,status,snapshot,updated_at,deadline_at,original_deadline) VALUES
 ('00000000-0000-4000-8000-000000001840',4,'Draft',
  jsonb_build_object(
   'userId','00000000-0000-4000-8000-000000001840','version',4,'contentVersion',2,'status','Draft',
   'facts',jsonb_build_object('profile',(SELECT to_jsonb(p)-'user_id'-'completed_at'-'updated_at' FROM registration_profiles p WHERE p.user_id='00000000-0000-4000-8000-000000001840'),'profileComplete',true,'letterVersion','','receiptVersion','00000000-0000-4000-8000-000000001940','workshopVersion','b7911eb19f8e0a02f0c061e48625872837061b213831291390756fcbd03ca8c2','workshopsComplete',true),
   'admissions',jsonb_build_object('status','Pending','version',1),'finance',jsonb_build_object('status','Pending','version',1),
   'deadline','2027-01-05T02:00:00Z','originalDeadline','2027-01-05T02:00:00Z','seatsHeld',true,'updatedAt','2026-12-22T02:10:00Z'
  ),'2026-12-22T02:10:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz),
 ('00000000-0000-4000-8000-000000001841',4,'Draft',
  jsonb_build_object(
   'userId','00000000-0000-4000-8000-000000001841','version',4,'contentVersion',2,'status','Draft',
   'facts',jsonb_build_object('profile',(SELECT to_jsonb(p)-'user_id'-'completed_at'-'updated_at' FROM registration_profiles p WHERE p.user_id='00000000-0000-4000-8000-000000001841'),'profileComplete',true,'letterVersion','','receiptVersion','00000000-0000-4000-8000-000000001941','workshopVersion','b7911eb19f8e0a02f0c061e48625872837061b213831291390756fcbd03ca8c2','workshopsComplete',true),
   'admissions',jsonb_build_object('status','Pending','version',1),'finance',jsonb_build_object('status','Pending','version',1),
   'deadline','2027-01-05T02:00:00Z','originalDeadline','2027-01-05T02:00:00Z','seatsHeld',true,'updatedAt','2026-12-22T02:10:00Z'
  ),'2026-12-22T02:10:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz);

-- Draft group with 3 members and no endorsement; belongs to YL B.
INSERT INTO registration_groups(id,leader_id,church_id,status,size_exception,created_by,request_id,created_at,updated_at) VALUES
 ('00000000-0000-4000-8000-000000002841','00000000-0000-4000-8000-000000001841',9841,'draft',false,'00000000-0000-4000-8000-000000001841',gen_random_uuid(),'2026-12-21T02:00:00Z','2026-12-21T02:00:00Z');
INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('00000000-0000-4000-8000-000000001841','00000000-0000-4000-8000-000000002841'),
 ('00000000-0000-4000-8000-000000001842','00000000-0000-4000-8000-000000002841'),
 ('00000000-0000-4000-8000-000000001843','00000000-0000-4000-8000-000000002841');

-- Synthetic browser refresh sessions (64-hex opaque tokens, sha256 digest stored as bytea).
-- token A (u 1840) = "1840"*16, token B (u 1841) = "1841"*16.
INSERT INTO auth_refresh_sessions(id,user_id,user_agent,expires_at) VALUES
 ('00000000-0000-4000-8000-000000003840','00000000-0000-4000-8000-000000001840','thyc184-evidence',now()+interval '7 days'),
 ('00000000-0000-4000-8000-000000003841','00000000-0000-4000-8000-000000001841','thyc184-evidence',now()+interval '7 days'),
 ('00000000-0000-4000-8000-000000003850','00000000-0000-4000-8000-000000001850','thyc184-evidence-fresh',now()+interval '7 days');
INSERT INTO auth_refresh_tokens(session_id,token_digest) VALUES
 ('00000000-0000-4000-8000-000000003840',decode('e50d63fd08845e37a4492b0d9cde8ad76299e44b0fef36601e1b24b645a5ebb2','hex')),
 ('00000000-0000-4000-8000-000000003841',decode('7f066d3b347a727aa8fc32aad99203fb4ef8876f676849a3cfad1dd4301422d8','hex')),
 ('00000000-0000-4000-8000-000000003850',decode('05896b09ca77ddee72c1927a4be2d467122df66703ada8ca175256ce10f8f4b7','hex'));

-- THYC-183 synthetic support ticket for /messages/[id] shell evidence.
INSERT INTO support_tickets(id,applicant_user_id,subject,category,status,version,last_message_at,last_message_author_kind,idempotency_key,created_at,updated_at) VALUES
 ('00000000-0000-4000-8000-000000004183','00000000-0000-4000-8000-000000001840','สอบถามเอกสารการสมัคร THYC-183','general','waiting_staff',1,now(),'applicant',gen_random_uuid(),now(),now());
INSERT INTO support_ticket_messages(ticket_id,author_kind,author_user_id,body,idempotency_key,created_at) VALUES
 ('00000000-0000-4000-8000-000000004183','applicant','00000000-0000-4000-8000-000000001840','ทดสอบข้อความสังเคราะห์สำหรับหลักฐานแถบนำทางผู้สมัคร',gen_random_uuid(),now());
COMMIT;
