# THYC-182 Web evidence — real app, synthetic fixtures

Tested heads (exact): Web `9d209560da8ff5f9633370f01d591a2a3a2c6e34` (PR #110 `fix/thyc-182-yl-demote-web`, second commit addressing Mise Conditional fixes), API `0c6203851a120091f80973191559e1bd1c54c33c` captured for these Web screenshots. API PR #69 later head `7637c095582ac63d55ed942436a20790efc4cb06` changes only read-only AC6 SQL + MCP metadata/errorCode mapping (HTTP endpoints unchanged); API probe/DB readback re-run 20/20 and 17/17 on `7637c095`.
Environment: Next.js production build (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`) served on `127.0.0.1:3075`; registration-api built from the tested API head on `127.0.0.1:55484`; isolated PostgreSQL 17.6 `registration_feature_test` on `127.0.0.1:55433` with all migrations from API head.
Data: 100% synthetic (`seed-e2e.sql`), no production data/access.

## Browser run (Playwright Chromium, real app)

- `e2e.mjs` → 20/20 checks PASS, 12 screenshots (1440×900 and 390×844), `e2e-evidence.json`, log `e2e-run.log`.
- Applicant session P uses a synthetic browser refresh session seeded for `thyc182-p@example.test` and the real `/v1/auth/refresh` flow; staff session uses the real Staff login form (`thyc182-admissions`).
- State comes from the real API probe in `../api-evidence/probe-api.mjs` run first on the same fresh DB (sole leader P moved + source dissolved into group B; leader L2 moved with replacement R2 into B; L3 demoted by replacement R3 after direct-demotion block).

### Screenshots (captions for PR/Jira)

1. `shots/01-applicant-demoted-member-1440.png` — AC3 applicant step 1 for demoted member after move: role card shows “สมาชิกทั่วไป · บันทึกบทบาทแล้ว…” and NO “เข้าสู่พื้นที่ YL” link / YL label; 1440×900; tested Web 9d209560 / API 0c620385; synthetic.
2. `shots/02-applicant-demoted-member-390.png` — same state at 390×844, readable, no horizontal overflow.
3. `shots/03-yl-workspace-denied-1440.png` — AC3 `/yl` after reload for demoted member: header account detail “สมาชิกทั่วไป”, “บัญชีนี้ไม่มีสิทธิ์ใช้พื้นที่ YL”, no manage-groups action; 1440×900.
4. `shots/04-yl-workspace-denied-390.png` — same `/yl` denial at 390×844, no overflow.
5. `shots/05-applicant-active-yl-still-allowed-1440.png` — regression: target group B leader (still YL) still sees “ผู้นำกลุ่ม · บันทึกบทบาทแล้ว…” and “เข้าสู่พื้นที่ YL”.
6. `shots/06-yl-workspace-active-1440.png` — regression: unchanged active YL leader opens `/yl`, sees “สิทธิ์ YL พร้อมใช้งาน” and “จัดการกลุ่มผู้สมัคร”.
7. `shots/07-staff-group-b-after-move-1440.png` — AC4 Staff group B after moves: original leader stays YL leader, member count 5 including moved members; source C stays active with replacement leader; 1440×900.
8. `shots/08-staff-group-b-after-move-390.png` — same Staff group detail at 390×844, no overflow.
9. `shots/09-staff-direct-demote-blocked-1440.png` — Mise fix 1: Staff attempts direct role YL→member on active leader R3; API returns 409 `role_leader_conflict`; strong Thai alert (title style) explains to appoint a new leader or move/dissolve the group first; role stays YL · v2, radio resets to YL (สมาชิก not selected), reason cleared and submit disabled; 1440×900.
10. `shots/10-staff-direct-demote-blocked-390.png` — same reset/disabled state and strong alert at 390×844, no overflow.
11. `shots/11-yl-access-error-neutral-1440.png` — Mise fix 2: `/yl` role-access fetch fails (synthetic 503); header account detail shows “ตรวจสอบสิทธิ์ไม่สำเร็จ” (not “สมาชิกทั่วไป”/“ผู้นำกลุ่ม”), content shows “โหลดบทบาทไม่สำเร็จ กรุณาลองใหม่” with reload action; 1440×900.
12. `shots/12-yl-access-error-neutral-390.png` — same neutral access-error state at 390×844 (mobile header does not show member label; error copy and reload readable, no overflow).

## Web checks on tested Web head

- `logs/ds-check.log` PASS
- `logs/lint.log` PASS (0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts`, untouched)
- `logs/typecheck.log` PASS
- `logs/test.log` PASS (101 files, 769 tests)
- `logs/visual.log` PASS (37/37)
- `logs/build.log` PASS (production build; `next-env.d.ts` not committed)

## Commands

```bash
# reset isolated synthetic DB + migrations + seed, then probe API and verify DB
reset-db.sh            # local isolated helper (not committed; API head migrations + seed-e2e.sql + 3 synthetic staff)
node ../api-evidence/probe-api.mjs
../api-evidence/verify-db.sh
node e2e.mjs
```
