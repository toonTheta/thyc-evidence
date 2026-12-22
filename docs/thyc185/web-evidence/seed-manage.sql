-- THYC-185 synthetic manage-page fixture. Isolated registration_feature_test DB only.
BEGIN;
INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001860','thyc185-manage@example.test',now(),'member',1,true,true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at,food_allergies)
VALUES ('00000000-0000-4000-8000-000000001860','ศิรดนัย','ทดสอบจัดการ','ดนัย-management','1995-05-05','single','male','0800001860',9841,NULL,'10 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,'2026-12-22T02:10:00Z','แพ้ถั่ว แพ้นม · อาหารทะเล')
ON CONFLICT (user_id) DO NOTHING;


INSERT INTO workshop_rounds(id,name,starts_at,ends_at,published,open) VALUES
 ('thyc185-round2','รอบ 2 · ดนตรีบำบัด',now(),now()+interval '30 days',true,true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO workshops(id,round_id,name,description,capacity,published) VALUES
 ('thyc185-work2','thyc185-round2','ดนตรีบำบัด','เรียนรู้จังหวะและเสียงร่วมกัน',20,true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO workshop_seats(user_id,round_id,workshop_id,status) VALUES
 ('00000000-0000-4000-8000-000000001860','thyc184-round','thyc184-work','Pending verification'),
 ('00000000-0000-4000-8000-000000001860','thyc185-round2','thyc185-work2','Confirmed')
ON CONFLICT DO NOTHING;

INSERT INTO registration_file_uploads(id,user_id,request_id,kind,name,content_type,size,state,sha256,created_at) VALUES
 ('00000000-0000-4000-8000-000000001960','00000000-0000-4000-8000-000000001860',gen_random_uuid(),'endorsement','thyc185-endorsement.png','image/png',68,'finalized','synthetic-thyc185-endorsement','2026-12-22T02:10:00Z'::timestamptz),
 ('00000000-0000-4000-8000-000000001961','00000000-0000-4000-8000-000000001860',gen_random_uuid(),'receipt','thyc185-receipt.png','image/png',68,'finalized','synthetic-thyc185-receipt','2026-12-22T02:10:00Z'::timestamptz)
ON CONFLICT (id) DO NOTHING;
INSERT INTO registration_files(id,user_id,kind,version,name,content_type,size,sha256,current,scan_status,activated,created_at) VALUES
 ('00000000-0000-4000-8000-000000001960','00000000-0000-4000-8000-000000001860','endorsement',1,'thyc185-endorsement.png','image/png',68,'synthetic-thyc185-endorsement',true,'Pending',true,'2026-12-22T02:10:00Z'::timestamptz),
 ('00000000-0000-4000-8000-000000001961','00000000-0000-4000-8000-000000001860','receipt',1,'thyc185-receipt.png','image/png',68,'synthetic-thyc185-receipt',true,'Passed',true,'2026-12-22T02:10:00Z'::timestamptz)
ON CONFLICT (user_id,kind,version) DO NOTHING;

-- workshopVersion = sha256('[{"roundId":"thyc184-round","workshopId":"thyc184-work"},{"roundId":"thyc185-round2","workshopId":"thyc185-work2"}]')
INSERT INTO registration_applications(user_id,version,status,snapshot,updated_at,deadline_at,original_deadline) VALUES
 ('00000000-0000-4000-8000-000000001860',3,'Submitted',
  jsonb_build_object(
   'userId','00000000-0000-4000-8000-000000001860','version',3,'contentVersion',3,'status','Submitted',
   'facts',jsonb_build_object(
     'profile',(SELECT to_jsonb(p)-'user_id'-'completed_at'-'updated_at' FROM registration_profiles p WHERE p.user_id='00000000-0000-4000-8000-000000001860'),
     'profileComplete',true,'letterVersion','00000000-0000-4000-8000-000000001960','receiptVersion','00000000-0000-4000-8000-000000001961',
     'workshopVersion','909f612915364502010f28675ec00807da964393a5e77f1c97820ffc9aecb860','workshopsComplete',true),
   'admissions',jsonb_build_object('status','Pending','version',1),'finance',jsonb_build_object('status','Pending','version',1),
   'deadline','2027-01-05T02:00:00Z','originalDeadline','2027-01-05T02:00:00Z','seatsHeld',true,'updatedAt','2026-12-22T07:35:00Z'
  ),'2026-12-22T07:35:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz,'2027-01-05T02:00:00Z'::timestamptz)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO registration_application_versions(user_id,version,content_version,action,actor_kind,actor_id,reason,snapshot,created_at)
SELECT '00000000-0000-4000-8000-000000001860',1,1,'reserve','applicant','00000000-0000-4000-8000-000000001860','',
  a.snapshot || jsonb_build_object('version',1,'contentVersion',1,'status','Draft'),'2026-12-21T07:00:00Z'::timestamptz
FROM registration_applications a WHERE a.user_id='00000000-0000-4000-8000-000000001860'
ON CONFLICT DO NOTHING;
INSERT INTO registration_application_versions(user_id,version,content_version,action,actor_kind,actor_id,reason,snapshot,created_at)
SELECT '00000000-0000-4000-8000-000000001860',2,2,'submit','applicant','00000000-0000-4000-8000-000000001860','',
  a.snapshot || jsonb_build_object('version',2,'contentVersion',2,'status','Submitted'),'2026-12-21T08:00:00Z'::timestamptz
FROM registration_applications a WHERE a.user_id='00000000-0000-4000-8000-000000001860'
ON CONFLICT DO NOTHING;
INSERT INTO registration_application_versions(user_id,version,content_version,action,actor_kind,actor_id,reason,snapshot,created_at)
SELECT '00000000-0000-4000-8000-000000001860',3,3,'edit','staff',(SELECT id::text FROM staff_accounts WHERE username='thyc184-combined'),'แก้ไขชื่อเล่นตามที่ผู้สมัครแจ้ง',
  a.snapshot,'2026-12-22T07:35:00Z'::timestamptz
FROM registration_applications a WHERE a.user_id='00000000-0000-4000-8000-000000001860'
ON CONFLICT DO NOTHING;
COMMIT;

-- Ready-to-approve overlay (synthetic): confirmed group, passed endorsement binding, passed reviews.
BEGIN;
INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001861','thyc185-leader@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001862','thyc185-member@example.test',now(),'member',1,true,true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at,food_allergies) VALUES
 ('00000000-0000-4000-8000-000000001861','หัวหน้า','กลุ่มพร้อมอนุมัติ','หัวหน้า-ready','1995-05-05','single','female','0800001861',9841,NULL,'11 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,'2026-12-22T02:10:00Z',''),
 ('00000000-0000-4000-8000-000000001862','สมาชิก','กลุ่มพร้อมอนุมัติ','สมาชิก-ready','1995-05-05','single','male','0800001862',9841,NULL,'12 ถนนทดสอบ',9841,9842,9843,'10100',NULL,9841,'2026-12-22T02:10:00Z','')
ON CONFLICT (user_id) DO NOTHING;
INSERT INTO registration_groups(id,leader_id,church_id,status,size_exception,created_by,request_id,created_at,updated_at) VALUES
 ('00000000-0000-4000-8000-000000002861','00000000-0000-4000-8000-000000001861',9841,'confirmed',false,'00000000-0000-4000-8000-000000001861',gen_random_uuid(),'2026-12-21T02:00:00Z','2026-12-21T02:00:00Z')
ON CONFLICT (id) DO NOTHING;
INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('00000000-0000-4000-8000-000000001861','00000000-0000-4000-8000-000000002861'),
 ('00000000-0000-4000-8000-000000001860','00000000-0000-4000-8000-000000002861'),
 ('00000000-0000-4000-8000-000000001862','00000000-0000-4000-8000-000000002861')
ON CONFLICT DO NOTHING;
UPDATE registration_files SET scan_status='Passed', activated=true WHERE id='00000000-0000-4000-8000-000000001960';
INSERT INTO registration_endorsement_bindings(id,user_id,file_id,version,church_id,group_id,current,usable,uploader_id,review_status,review_version)
VALUES ('00000000-0000-4000-8000-000000002960','00000000-0000-4000-8000-000000001860','00000000-0000-4000-8000-000000001960',1,9841,'00000000-0000-4000-8000-000000002861',true,true,'00000000-0000-4000-8000-000000001860','Passed',1)
ON CONFLICT (id) DO NOTHING;
UPDATE registration_applications
SET snapshot = jsonb_set(
  jsonb_set(snapshot, '{admissions}', jsonb_build_object('status','Passed','version',1,'fileVersion',1,'actor',(SELECT id::text FROM staff_accounts WHERE username='thyc184-combined'),'reason','ตรวจเอกสารรับรองครบถ้วน','at','2026-12-22T06:30:00Z'), true),
  '{finance}', jsonb_build_object('status','Passed','version',1,'fileVersion',1,'actor',(SELECT id::text FROM staff_accounts WHERE username='thyc184-combined'),'reason','ตรวจหลักฐานการชำระเงินเรียบร้อย','at','2026-12-22T06:45:00Z'), true)
WHERE user_id='00000000-0000-4000-8000-000000001860';
UPDATE registration_application_versions
SET snapshot = jsonb_set(
  jsonb_set(snapshot, '{admissions}', jsonb_build_object('status','Passed','version',1,'fileVersion',1,'actor',(SELECT id::text FROM staff_accounts WHERE username='thyc184-combined'),'reason','ตรวจเอกสารรับรองครบถ้วน','at','2026-12-22T06:30:00Z'), true),
  '{finance}', jsonb_build_object('status','Passed','version',1,'fileVersion',1,'actor',(SELECT id::text FROM staff_accounts WHERE username='thyc184-combined'),'reason','ตรวจหลักฐานการชำระเงินเรียบร้อย','at','2026-12-22T06:45:00Z'), true)
WHERE user_id='00000000-0000-4000-8000-000000001860' AND version=3;
COMMIT;
