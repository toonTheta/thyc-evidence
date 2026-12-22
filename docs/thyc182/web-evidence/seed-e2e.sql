-- THYC-182 real-environment fixtures. Synthetic only. Isolated registration_feature_test DB.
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

-- 18201 moved sole leader (will become member in group B)
-- 18202 target group B leader (stays YL)
-- 18203/18204 target group B members
-- 18205 leader moved with replacement into B (will become member)
-- 18206 replacement leader of C (will become YL)
-- 18207 direct-demote target leader (blocked, then replaced by 18208)
-- 18208 replacement leader of D
INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001820','thyc182-p@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001821','thyc182-target@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001822','thyc182-m1@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001823','thyc182-m2@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001824','thyc182-l2@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001825','thyc182-r2@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001826','thyc182-l3@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001827','thyc182-r3@example.test',now(),'member',1,false,false);

INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at) VALUES
 ('00000000-0000-4000-8000-000000001820','ศิรดนัย','ทดสอบย้าย','ดนัยทดสอบ','1995-05-05','single','male','0800001820',9701,NULL,'10 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001821','เนิฟพร','หัวหน้าปลายทาง','นินพรทดสอบ','1995-05-05','single','female','0800001821',9701,NULL,'11 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001822','สมาชิก','หนึ่งปลายทาง','หนึ่งทดสอบ','1994-04-04','single','male','0800001822',9701,NULL,'12 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001823','สมาชิก','สองปลายทาง','สองทดสอบ','1993-03-03','single','female','0800001823',9701,NULL,'13 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9822,now()),
 ('00000000-0000-4000-8000-000000001824','สมชาย','มีผู้แทน','ชายทดสอบ','1992-02-02','single','male','0800001824',9701,NULL,'14 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001825','สมหญิง','ผู้แทนคนใหม่','หญิงทดสอบ','1993-03-03','single','female','0800001825',9701,NULL,'15 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001826','สมหมาย','ป้องกันลดบทบาท','หมายทดสอบ','1992-02-02','single','female','0800001826',9701,NULL,'16 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001827','สมปอง','ผู้แทนกลุ่มป้องกัน','ปองทดสอบ','1993-03-03','single','male','0800001827',9701,NULL,'17 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now());

INSERT INTO registration_applications(user_id,version,status,snapshot,updated_at,deadline_at)
SELECT u.id, 1, 'Draft',
 jsonb_build_object(
  'userId', u.id, 'version', 1, 'contentVersion', 1, 'status', 'Draft',
  'facts', jsonb_build_object('profile', to_jsonb(p) - 'user_id' - 'completed_at' - 'updated_at' - 'churchOther', 'profileComplete', true, 'letterVersion', 'letter-v1', 'receiptVersion', 'receipt-v1', 'workshopVersion', 'workshop-v1', 'workshopsComplete', false),
  'admissions', jsonb_build_object('status', 'Pending', 'version', 1),
  'finance', jsonb_build_object('status', 'Pending', 'version', 1),
  'deadline', '2027-01-05T02:00:00Z', 'seatsHeld', false, 'updatedAt', '2026-12-18T02:10:00Z'
 ), '2026-12-18T02:10:00Z'::timestamptz, '2027-01-05T02:00:00Z'::timestamptz
FROM users u JOIN registration_profiles p ON p.user_id=u.id WHERE u.email LIKE 'thyc182-%@example.test';

INSERT INTO registration_groups(id,leader_id,church_id,status,size_exception,created_by,request_id,created_at,updated_at) VALUES
 ('00000000-0000-4000-8000-000000002820','00000000-0000-4000-8000-000000001820',9821,'draft',false,'00000000-0000-4000-8000-000000001820',gen_random_uuid(),'2026-12-17T02:00:00Z','2026-12-17T02:00:00Z'),
 ('00000000-0000-4000-8000-000000002821','00000000-0000-4000-8000-000000001821',9822,'draft',false,'00000000-0000-4000-8000-000000001821',gen_random_uuid(),'2026-12-17T03:00:00Z','2026-12-17T03:00:00Z'),
 ('00000000-0000-4000-8000-000000002824','00000000-0000-4000-8000-000000001824',9821,'draft',false,'00000000-0000-4000-8000-000000001824',gen_random_uuid(),'2026-12-17T04:00:00Z','2026-12-17T04:00:00Z'),
 ('00000000-0000-4000-8000-000000002826','00000000-0000-4000-8000-000000001826',9821,'draft',false,'00000000-0000-4000-8000-000000001826',gen_random_uuid(),'2026-12-17T05:00:00Z','2026-12-17T05:00:00Z');

INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('00000000-0000-4000-8000-000000001820','00000000-0000-4000-8000-000000002820'),
 ('00000000-0000-4000-8000-000000001821','00000000-0000-4000-8000-000000002821'),
 ('00000000-0000-4000-8000-000000001822','00000000-0000-4000-8000-000000002821'),
 ('00000000-0000-4000-8000-000000001823','00000000-0000-4000-8000-000000002821'),
 ('00000000-0000-4000-8000-000000001824','00000000-0000-4000-8000-000000002824'),
 ('00000000-0000-4000-8000-000000001825','00000000-0000-4000-8000-000000002824'),
 ('00000000-0000-4000-8000-000000001826','00000000-0000-4000-8000-000000002826'),
 ('00000000-0000-4000-8000-000000001827','00000000-0000-4000-8000-000000002826');

-- Synthetic browser refresh sessions (64-hex opaque tokens, sha256 digest stored as bytea).
-- token P (u 1820) = 1820182018201820182018201820182018201820182018201820182018201820
-- token T (u 1821) = 1821182118211821182118211821182118211821182118211821182118211821
INSERT INTO auth_refresh_sessions(id,user_id,user_agent,expires_at) VALUES
 ('00000000-0000-4000-8000-000000003820','00000000-0000-4000-8000-000000001820','thyc182-evidence',now()+interval '7 days'),
 ('00000000-0000-4000-8000-000000003821','00000000-0000-4000-8000-000000001821','thyc182-evidence',now()+interval '7 days');
INSERT INTO auth_refresh_tokens(session_id,token_digest) VALUES
 ('00000000-0000-4000-8000-000000003820',decode('be941f6704cca4d4538fff5184d708467682775e749187f6c5a53b63a91a88df','hex')),
 ('00000000-0000-4000-8000-000000003821',decode('f43503a22abed2f0ef71e87a465a5902b62306c172d7451b72c564b8d51da95e','hex'));
COMMIT;
