-- THYC-181 real-environment fixtures. Synthetic only. Isolated registration_feature_test DB.
BEGIN;
INSERT INTO provinces(id,name,geography_id) VALUES (9701,'จังหวัดทดสอบ',1);
INSERT INTO amphures(id,name,province_id) VALUES (9702,'เขตทดสอบ',9701);
INSERT INTO districts(id,name,zip_code,amphure_id) VALUES (9703,'แขวงทดสอบ','10100',9702);
INSERT INTO work_dept(id,name) VALUES (9701,'นักศึกษา'),(9702,'อื่นๆ');
INSERT INTO churchs(id,name) VALUES
 (9821,'คริสตจักรทดสอบต้นทาง'),
 (9822,'คริสตจักรทดสอบปลายทาง'),
 (9823,'คริสตจักรทดสอบอื่น');
INSERT INTO churchs(name) SELECT 'อื่นๆ' WHERE NOT EXISTS (SELECT 1 FROM churchs WHERE name='อื่นๆ');

INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001701','thyc181-p1@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001702','thyc181-p2@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001704','thyc181-p4@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001705','thyc181-p5@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001706','thyc181-p6@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001707','thyc181-p7@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001708','thyc181-p8@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001710','thyc181-q@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001711','thyc181-b1@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001712','thyc181-b2@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001720','thyc181-s@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001740','thyc181-r@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001741','thyc181-r2@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001715','thyc181-m5@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001718','thyc181-r8@example.test',now(),'member',1,false,false);

INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at) VALUES
 ('00000000-0000-4000-8000-000000001701','สมชาย','ผู้นำทดสอบ','การ์ตูนทดสอบ','1995-05-05','single','male','0800000011',9701,NULL,'10 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001702','สมหมาย','อนุมัติทดสอบ','หมายทดสอบ','1995-05-05','single','male','0800000022',9701,NULL,'11 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001704','สมปอง','ปฏิเสธทดสอบ','ปองทดสอบ','1995-05-05','single','male','0800000044',9701,NULL,'12 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001705','สมศักดิ์','ข้อมูลเก่าทดสอบ','ศักดิ์ทดสอบ','1995-05-05','single','male','0800000055',9701,NULL,'13 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001706','สมเกียรติ','พร้อมกันทดสอบ','เกียรติทดสอบ','1995-05-05','single','male','0800000066',9701,NULL,'14 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001707','สมหวัง','เหตุผลทดสอบ','หวังทดสอบ','1995-05-05','single','male','0800000077',9701,NULL,'15 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001708','สมชาย','หลายคนทดสอบ','หลายทดสอบ','1995-05-05','single','male','0800000088',9701,NULL,'16 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001710','สมหญิง','ปลายทางทดสอบ','นัมพรทดสอบ','1996-06-06','married','female','0800000012',9701,NULL,'20 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001711','สมาชิก','หนึ่งทดสอบ','หนึ่งทดสอบ','1994-04-04','single','male','0800000013',9701,NULL,'30 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001712','สมาชิก','สองทดสอบ','สองทดสอบ','1993-03-03','single','female','0800000014',9701,NULL,'40 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001720','สมศรี','อีกกลุ่มทดสอบ','ศรีทดสอบ','1992-02-02','single','female','0800000015',9701,NULL,'50 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001740','สมปอง','ไม่มีกลุ่มทดสอบ','ปองทดสอบ','1993-03-03','single','female','0800000016',9701,NULL,'41 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001741','สมชาย','ไม่มีกลุ่มทดสอบ','ใหม่ทดสอบ','1993-03-03','single','male','0800000019',9701,NULL,'42 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001715','สมาชิก','ห้าทดสอบ','ห้าทดสอบ','1994-04-04','single','male','0800000017',9701,NULL,'31 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001718','สมาชิก','แปดทดสอบ','แปดทดสอบ','1994-04-04','single','male','0800000018',9701,NULL,'32 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now());

INSERT INTO registration_applications(user_id,version,status,snapshot,updated_at,deadline_at)
SELECT u.id, CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 3 ELSE 1 END,
 CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 'Approved' ELSE 'Draft' END,
 jsonb_build_object(
  'userId', u.id, 'version', CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 3 ELSE 1 END, 'contentVersion', 1,
  'status', CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 'Approved' ELSE 'Draft' END,
  'facts', jsonb_build_object('profile', to_jsonb(p) - 'user_id' - 'completed_at' - 'updated_at' - 'churchOther', 'profileComplete', true, 'letterVersion', 'letter-v1', 'receiptVersion', 'receipt-v1', 'workshopVersion', 'workshop-v1', 'workshopsComplete', true),
  'admissions', jsonb_build_object('status', CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 'Passed' ELSE 'Pending' END, 'version', 1),
  'finance', jsonb_build_object('status', CASE WHEN u.id='00000000-0000-4000-8000-000000001702' THEN 'Passed' ELSE 'Pending' END, 'version', 1),
  'deadline', '2026-12-25T02:00:00Z', 'seatsHeld', true, 'updatedAt', '2026-12-18T02:10:00Z'
 ), '2026-12-18T02:10:00Z'::timestamptz, '2026-12-25T02:00:00Z'::timestamptz
FROM users u JOIN registration_profiles p ON p.user_id=u.id WHERE u.email LIKE 'thyc181-%@example.test';

-- target B (Y) leader Q + 2 members = 3
INSERT INTO registration_groups(id,leader_id,church_id,status,size_exception,created_by,request_id,created_at,updated_at)
VALUES ('00000000-0000-4000-8000-000000002682','00000000-0000-4000-8000-000000001710',9822,'draft',false,'00000000-0000-4000-8000-000000001710',gen_random_uuid(),'2026-12-17T02:00:00Z','2026-12-17T02:00:00Z'),
       ('00000000-0000-4000-8000-000000002683','00000000-0000-4000-8000-000000001720',9822,'draft',false,'00000000-0000-4000-8000-000000001720',gen_random_uuid(),'2026-12-17T03:00:00Z','2026-12-17T03:00:00Z'),
       ('00000000-0000-4000-8000-000000002681','00000000-0000-4000-8000-000000001701',9821,'draft',false,'00000000-0000-4000-8000-000000001701',gen_random_uuid(),'2026-12-18T02:00:00Z','2026-12-18T02:00:00Z'),
       ('00000000-0000-4000-8000-000000002684','00000000-0000-4000-8000-000000001702',9821,'confirmed',true,'00000000-0000-4000-8000-000000001702',gen_random_uuid(),'2026-12-18T02:10:00Z','2026-12-18T02:10:00Z'),
       ('00000000-0000-4000-8000-000000002685','00000000-0000-4000-8000-000000001704',9821,'draft',false,'00000000-0000-4000-8000-000000001704',gen_random_uuid(),'2026-12-18T02:20:00Z','2026-12-18T02:20:00Z'),
       ('00000000-0000-4000-8000-000000002686','00000000-0000-4000-8000-000000001705',9821,'draft',false,'00000000-0000-4000-8000-000000001705',gen_random_uuid(),'2026-12-18T02:30:00Z','2026-12-18T02:30:00Z'),
       ('00000000-0000-4000-8000-000000002687','00000000-0000-4000-8000-000000001706',9821,'draft',false,'00000000-0000-4000-8000-000000001706',gen_random_uuid(),'2026-12-18T02:40:00Z','2026-12-18T02:40:00Z'),
       ('00000000-0000-4000-8000-000000002688','00000000-0000-4000-8000-000000001707',9821,'draft',false,'00000000-0000-4000-8000-000000001707',gen_random_uuid(),'2026-12-18T02:50:00Z','2026-12-18T02:50:00Z'),
       ('00000000-0000-4000-8000-000000002689','00000000-0000-4000-8000-000000001708',9821,'draft',false,'00000000-0000-4000-8000-000000001708',gen_random_uuid(),'2026-12-18T03:00:00Z','2026-12-18T03:00:00Z');
INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('00000000-0000-4000-8000-000000001710','00000000-0000-4000-8000-000000002682'),
 ('00000000-0000-4000-8000-000000001711','00000000-0000-4000-8000-000000002682'),
 ('00000000-0000-4000-8000-000000001712','00000000-0000-4000-8000-000000002682'),
 ('00000000-0000-4000-8000-000000001720','00000000-0000-4000-8000-000000002683'),
 ('00000000-0000-4000-8000-000000001701','00000000-0000-4000-8000-000000002681'),
 ('00000000-0000-4000-8000-000000001702','00000000-0000-4000-8000-000000002684'),
 ('00000000-0000-4000-8000-000000001704','00000000-0000-4000-8000-000000002685'),
 ('00000000-0000-4000-8000-000000001705','00000000-0000-4000-8000-000000002686'),
 ('00000000-0000-4000-8000-000000001715','00000000-0000-4000-8000-000000002686'),
 ('00000000-0000-4000-8000-000000001706','00000000-0000-4000-8000-000000002687'),
 ('00000000-0000-4000-8000-000000001707','00000000-0000-4000-8000-000000002688'),
 ('00000000-0000-4000-8000-000000001708','00000000-0000-4000-8000-000000002689'),
 ('00000000-0000-4000-8000-000000001718','00000000-0000-4000-8000-000000002689');

-- Approved P2 keeps two synthetic files, a workshop seat, and an endorsement binding.
INSERT INTO registration_file_uploads(id,user_id,request_id,kind,name,content_type,size,state,actor_id)
VALUES ('00000000-0000-4000-8000-000000003001','00000000-0000-4000-8000-000000001702',gen_random_uuid(),'endorsement','synthetic-endorsement.png','image/png',1,'finalized','00000000-0000-4000-8000-000000001702'),
       ('00000000-0000-4000-8000-000000003002','00000000-0000-4000-8000-000000001702',gen_random_uuid(),'receipt','synthetic-receipt.png','image/png',1,'finalized','00000000-0000-4000-8000-000000001702');
INSERT INTO registration_files(id,user_id,kind,version,name,content_type,size,sha256,scan_status,activated,current,source_key)
VALUES ('00000000-0000-4000-8000-000000003001','00000000-0000-4000-8000-000000001702','endorsement',1,'synthetic-endorsement.png','image/png',1,'fixture','Passed',true,true,'documents/synthetic-endorsement'),
       ('00000000-0000-4000-8000-000000003002','00000000-0000-4000-8000-000000001702','receipt',1,'synthetic-receipt.png','image/png',1,'fixture','Passed',true,true,'documents/synthetic-receipt');
INSERT INTO registration_endorsement_bindings(user_id,file_id,version,church_id,current,usable,uploader_id)
VALUES ('00000000-0000-4000-8000-000000001702','00000000-0000-4000-8000-000000003001',1,9821,true,true,'00000000-0000-4000-8000-000000001702');
INSERT INTO workshop_rounds(id,name,starts_at,ends_at,published,open) VALUES ('round-181','รอบทดสอบ 181','2026-12-01T02:00:00Z','2026-12-31T10:00:00Z',true,true);
INSERT INTO workshops(id,round_id,name,description,capacity,published) VALUES ('ws-181','round-181','Workshop ทดสอบ 181','synthetic',10,true);
INSERT INTO workshop_seats(user_id,round_id,workshop_id,status) VALUES ('00000000-0000-4000-8000-000000001702','round-181','ws-181','Confirmed');
COMMIT;
