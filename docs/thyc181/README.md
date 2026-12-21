# THYC-181 evidence — Staff last-member cross-church dissolve (synthetic only)

Environment: Next.js production build (web `d77989df`) + API `fix/thyc-181-staff-dissolve-api` (`13875dae`) + isolated PostgreSQL 17.6 `registration_feature_test` on port 55433, synthetic seed only (`seed-e2e.sql` + `seed-extra.sql`). No production data or production API/DB touched.

Files: `e2e-evidence.json` (75 checks), `api-probe-evidence.json` (24 checks), `db-verify.log` (23 checks), `e2e.mjs`, `probe-api.mjs`, `verify-db.sh`, `seed-e2e.sql`, `seed-extra.sql`, `shots/` (27 PNG) + `logs/`.

Note: the E2E harness clears the synthetic `staff_login_limits` table between the browser run and `probe-api.mjs` because the API allows 10 staff logins per username per 15 minutes and both scripts sign in the same synthetic staff user.

## Screenshots (inline)

### 01-groups-entry-members-1440.png
V1 /staff/groups — member rows including YL leader with ย้ายกลุ่ม link · 1440×900 · web d77989df / API 13875dae

![01-groups-entry-members-1440.png](shots/01-groups-entry-members-1440.png)

### 02-flow-preselected-person-1440.png
V1 /staff/groups/[id]?move=person — flow opens with P and source A preselected · 1440×900

![02-flow-preselected-person-1440.png](shots/02-flow-preselected-person-1440.png)

### 03-search-no-result-1440.png
V1/V6 destination search no result — search field + ยังไม่พบกลุ่มปลายทาง ลองค้นหาชื่ออื่น · 1440×900

![03-search-no-result-1440.png](shots/03-search-no-result-1440.png)

### 04-search-two-groups-same-church-1440.png
V1 destination search — both same-church groups visible; 22px radio left of text in compact horizontal choice cards with leader/count/status · 1440×900

![04-search-two-groups-same-church-1440.png](shots/04-search-two-groups-same-church-1440.png)

### 05-dissolve-summary-1440.png
V1 dissolve summary before confirm — applicant/source/destination, 1→0 / 3→4, new church, dissolve warning · 1440×900

![05-dissolve-summary-1440.png](shots/05-dissolve-summary-1440.png)

### 05b-dissolve-confirm-danger-1440.png
V1 dissolve summary confirm controls — danger red button ยืนยันย้ายและยุบกลุ่มเดิม with clear caption · 1440×900

![05b-dissolve-confirm-danger-1440.png](shots/05b-dissolve-confirm-danger-1440.png)

### 06-mobile-groups-members-390.png
V1 /staff/groups 390×844 — member rows with move links include YL leader, no overflow

![06-mobile-groups-members-390.png](shots/06-mobile-groups-members-390.png)

### 04-search-two-groups-same-church-390.png
V1 390×844 destination search — 22px radios left of text, compact horizontal choice cards, both same-church groups with leader/count/status, no horizontal overflow

![04-search-two-groups-same-church-390.png](shots/04-search-two-groups-same-church-390.png)

### 07-mobile-dissolve-summary-390.png
V1 390×844 dissolve summary — warning and danger confirm fit without horizontal overflow, targets ≥44px

![07-mobile-dissolve-summary-390.png](shots/07-mobile-dissolve-summary-390.png)

### 07b-mobile-dissolve-confirm-390.png
V1 390×844 dissolve summary confirm controls — danger confirm + cancel fit without overflow

![07b-mobile-dissolve-confirm-390.png](shots/07b-mobile-dissolve-confirm-390.png)

### 08-dissolve-success-target-1440.png
V2 after confirm — target group shows relocated P once with leader Q unchanged and success banner; A dissolved · 1440×900

![08-dissolve-success-target-1440.png](shots/08-dissolve-success-target-1440.png)

### 09-mobile-dissolve-success-target-390.png
V2/V6 390×844 after mobile confirm with 500-char reason — target B shows relocated P and dissolve banner, no overflow

![09-mobile-dissolve-success-target-390.png](shots/09-mobile-dissolve-success-target-390.png)

### 10-applicant-grouped-link-1440.png
V3 /staff/applicants/[id] grouped action button เปิดขั้นตอนย้ายกลุ่มและแก้คริสตจักร (href to current group + person) · 1440×900

![10-applicant-grouped-link-1440.png](shots/10-applicant-grouped-link-1440.png)

### 10b-applicant-opened-flow-1440.png
V3 applicant grouped action opened the Staff flow with P and source A2 preselected (same flow as /staff/groups) · 1440×900

![10b-applicant-opened-flow-1440.png](shots/10b-applicant-opened-flow-1440.png)

### 11-combined-approved-success-1440.png
V3 Admissions+Finance Approved confirmed sole leader moved + source dissolved; target shows relocated P and letter notice · 1440×900

![11-combined-approved-success-1440.png](shots/11-combined-approved-success-1440.png)

### 12-finance-denied-1440.png
V4 Finance-only /staff/groups settled after auth — permission denied, no group/move controls (legacy page renders without workspace shell for non-admissions role; pre-existing, out of PR scope) · 1440×900

![12-finance-denied-1440.png](shots/12-finance-denied-1440.png)

### 14-f1-same-church-blocked-shortcut-1440.png
F1 same-church sole leader blocked — specific copy + shortcut เพิ่มสมาชิกเข้ากลุ่มนี้ก่อน enabled, preview disabled · 1440×900

![14-f1-same-church-blocked-shortcut-1440.png](shots/14-f1-same-church-blocked-shortcut-1440.png)

### 15-f1-shortcut-selects-ungrouped-1440.png
F1 after shortcut — action switches to เพิ่มสมาชิกเข้ากลุ่มนี้ and auto-selects only the ungrouped candidate; no มีกลุ่มแล้ว option · 1440×900

![15-f1-shortcut-selects-ungrouped-1440.png](shots/15-f1-shortcut-selects-ungrouped-1440.png)

### 16-f1-add-preview-1440.png
F1 preview — เพิ่มสมาชิกเข้ากลุ่มนี้ for the ungrouped candidate into A4 · 1440×900

![16-f1-add-preview-1440.png](shots/16-f1-add-preview-1440.png)

### 17-f1-add-success-1440.png
F1 success — A4 detail shows 2 members (P4 leader + shortcut-added ungrouped candidate), success notice visible, add draft reset, no error · 1440×900

![17-f1-add-success-1440.png](shots/17-f1-add-success-1440.png)

### 18-f1-shortcut-selects-ungrouped-390.png
F1 390×844 after shortcut — add action auto-selects only the ungrouped candidate; no มีกลุ่มแล้ว option, no overflow · 390×844

![18-f1-shortcut-selects-ungrouped-390.png](shots/18-f1-shortcut-selects-ungrouped-390.png)

### 19-f1-add-success-390.png
F1 390×844 success — A7 shows 2 members (P7 leader + shortcut-added ungrouped candidate), success notice visible, add draft reset, no error, no overflow · 390×844

![19-f1-add-success-390.png](shots/19-f1-add-success-390.png)

### 08-normal-move-ack-warning-1440.png
V1 1440×900 normal move cross-church warning — 22px YCCheckbox acknowledgement restored, warning copy + action labels intact

![08-normal-move-ack-warning-1440.png](shots/08-normal-move-ack-warning-1440.png)

### 08-normal-move-ack-warning-390.png
V1 390×844 normal move cross-church warning — 22px YCCheckbox acknowledgement restored, warning copy + action labels intact

![08-normal-move-ack-warning-390.png](shots/08-normal-move-ack-warning-390.png)

### 13-stale-conflict-reload-1440.png
V7 stale preview after second-session member add — 409 conflict state with โหลดข้อมูลล่าสุด, A not dissolved · 1440×900

![13-stale-conflict-reload-1440.png](shots/13-stale-conflict-reload-1440.png)

### 13b-conflict-reload-keeps-reason-1440.png
V7 1440×900 after conflict → reload latest — refreshed group has 3 members; filled reason, action and person preserved, stale destination discarded

![13b-conflict-reload-keeps-reason-1440.png](shots/13b-conflict-reload-keeps-reason-1440.png)

### 13c-conflict-reload-keeps-reason-390.png
V7 390×844 after conflict → reload latest — typed reason preserved in filled field, refreshed member data, stale destination discarded, no overflow

![13c-conflict-reload-keeps-reason-390.png](shots/13c-conflict-reload-keeps-reason-390.png)
