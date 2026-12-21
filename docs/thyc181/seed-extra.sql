BEGIN;
INSERT INTO users(id,email,email_verified_at,applicant_role,role_version,role_selected,role_staff_override) VALUES
 ('00000000-0000-4000-8000-000000001759','thyc181-p9@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001760','thyc181-p10@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001761','thyc181-p11@example.test',now(),'YL',1,true,true),
 ('00000000-0000-4000-8000-000000001762','thyc181-m11@example.test',now(),'member',1,false,false),
 ('00000000-0000-4000-8000-000000001763','thyc181-r11@example.test',now(),'member',1,false,false);
INSERT INTO registration_profiles(user_id,first_name,last_name,nickname,birth_date,marital_status,gender,phone,work_dept_id,occupation_other,address_line,province_id,amphure_id,district_id,postal_code,country,church_id,completed_at) VALUES
 ('00000000-0000-4000-8000-000000001759','สมชาย','มือถือทดสอบ','มือถือทดสอบ','1995-05-05','single','male','0800000059',9701,NULL,'19 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001760','สมหญิง','เหตุผลหนึ่งทดสอบ','เหตุผลหนึ่ง','1995-05-05','single','female','0800000060',9701,NULL,'60 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001761','สมชาย','ข้อมูลล้าสมัยทดสอบ','ล้าสมัย','1995-05-05','single','male','0800000061',9701,NULL,'61 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001762','สมาชิก','เก้าทดสอบ','เก้า','1995-05-05','single','male','0800000062',9701,NULL,'62 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now()),
 ('00000000-0000-4000-8000-000000001763','สมหมาย','เพิ่มภายหลังทดสอบ','เพิ่มภายหลัง','1995-05-05','single','male','0800000063',9701,NULL,'63 ถนนทดสอบ',9701,9702,9703,'10100',NULL,9821,now());
INSERT INTO registration_applications(user_id,version,status,snapshot,updated_at,deadline_at)
SELECT u.id,1,'Draft',jsonb_build_object('userId',u.id,'version',1,'contentVersion',1,'status','Draft','facts',jsonb_build_object('profile',to_jsonb(p)-'user_id'-'completed_at'-'updated_at'-'churchOther','profileComplete',true,'letterVersion','letter-v1','receiptVersion','receipt-v1','workshopVersion','workshop-v1','workshopsComplete',true),'admissions',jsonb_build_object('status','Pending','version',1),'finance',jsonb_build_object('status','Pending','version',1),'deadline','2026-12-25T02:00:00Z','seatsHeld',true,'updatedAt','2026-12-18T02:10:00Z'),'2026-12-18T02:10:00Z'::timestamptz,'2026-12-25T02:00:00Z'::timestamptz
FROM users u JOIN registration_profiles p ON p.user_id=u.id WHERE u.id IN ('00000000-0000-4000-8000-000000001759','00000000-0000-4000-8000-000000001760','00000000-0000-4000-8000-000000001761','00000000-0000-4000-8000-000000001762','00000000-0000-4000-8000-000000001763');
INSERT INTO registration_groups(id,leader_id,church_id,status,size_exception,created_by,request_id,created_at,updated_at) VALUES
 ('00000000-0000-4000-8000-000000002690','00000000-0000-4000-8000-000000001759',9821,'draft',false,'00000000-0000-4000-8000-000000001759',gen_random_uuid(),'2026-12-18T03:10:00Z','2026-12-18T03:10:00Z'),
 ('00000000-0000-4000-8000-000000002691','00000000-0000-4000-8000-000000001760',9821,'draft',false,'00000000-0000-4000-8000-000000001760',gen_random_uuid(),'2026-12-18T03:20:00Z','2026-12-18T03:20:00Z'),
 ('00000000-0000-4000-8000-000000002692','00000000-0000-4000-8000-000000001761',9821,'draft',false,'00000000-0000-4000-8000-000000001761',gen_random_uuid(),'2026-12-18T03:30:00Z','2026-12-18T03:30:00Z');
INSERT INTO registration_group_members(user_id,group_id) VALUES
 ('00000000-0000-4000-8000-000000001759','00000000-0000-4000-8000-000000002690'),
 ('00000000-0000-4000-8000-000000001760','00000000-0000-4000-8000-000000002691'),
 ('00000000-0000-4000-8000-000000001761','00000000-0000-4000-8000-000000002692'),
 ('00000000-0000-4000-8000-000000001762','00000000-0000-4000-8000-000000002692');
COMMIT;
