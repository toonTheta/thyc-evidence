# THYC-185 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: `/staff/applicants/:id/manage` now renders Editorial Paper v2.2 B6 instead of legacy `.staff-detail`, with Staff permissions/actions/dialogs preserved, actor UUIDs removed from history/review UI, and 390×844 single-column behavior.

## Head / PR

- **Web PR #114** https://github.com/Thai-YC/registration-web/pull/114 — branch `feat/thyc-185-manage-v22-web` — head `5a3f6267a71cd61d34fc0a3860f70cf2d03a58a2` (fresh from Web main `2a97b15a`; 1 squashed commit, 21 files changed)
- Web-only card: no API/database/permission/migration/deploy changes; synthetic isolated data only.

## What changed

- `modules/staff/components/ApplicantDetail/index.tsx` + `styles.css`: rebuilt to B6 using shared `YCCard/YCButton/YCBadge/YCAlert` and Editorial v2.2 tokens: Staff header/eyebrow (ref code YC-XXXX, no raw UUID)/JaoLatte title/lead/status pill/reload/meta + status reason; 4 completeness chips + deadline + THYC-184 blockers; left profile/contact 2-col + allergy box, Workshop/seats card with edit link (admissions + Approved), history timeline with review pills; 392px right review/documents/decision card, edit/role card, red danger delete zone; bottom back link; 390 single column, no overflow, 44px+ targets, JaoLatte 31px mobile, cards 18px/16–18px.
- `ApplicationDecision`: v2.2 button-style decision choices (approve orange primary, reject white secondary), YCTextarea reason, confirm group, YCAlert feedback; preserved version/confirmation/no-replay gating. Approval readiness now checks the six documented requirement flags instead of `Object.values(requirements)` so API `pendingScan` booleans do not incorrectly block an otherwise ready approval.
- `ApplicantRole`: B6 role pill + `เปลี่ยนบทบาท` disclosure with `aria-expanded/controls`, existing change/reason/confirmation/conflict/leader guards unchanged; `ApplicantProfileEditor`: v2.2 field/button/alert skin; same 16-field payload, validation, conflict/grouped guards; editor opens with scroll/focus to heading.
- `StaffDocuments`: embedded B6 summary (`เอกสารประกอบ`, endorsement/receipt scan pills + `เปิดตรวจเอกสาร N ฉบับ` disclosure) while default standalone route keeps full list contract; preview/review panels use YCAlert/YCButton; review actor UUIDs display `ทีมงาน`.
- `ApplicantDeletion`: danger zone card + YCButton danger dialog, YCTextarea/YCInput, focus trap/Escape/owner-approval flow unchanged.
- `AdmissionsReview` / `PaymentReview`: YCAlert/YCButton + v2.2 styles; UUID actor values display `ทีมงาน` (non-UUID fixture reviewer names retained).
- Actor UUID cleanup: history no longer renders `actorId` (shows actor kind: ผู้สมัคร/Staff/ระบบ/ผู้ดูแลระบบ); review/document review actor UUIDs map to `ทีมงาน`; no raw UUID in visible text/accessible labels.
- `ApplicantDetailPage`: removed legacy top back link for B6; B3 route `/staff/applicants/:id` untouched; `StaffWorkspace/styles.css` untouched.
- Tests: updated role disclosure assertions; added B6 section/actor-UUID/legacy-DOM test and embedded documents summary test.

## Verification Matrix (all rows on tested head `5a3f6267`)

- **V1 / AC1 (1440 B6):** all B6 sections present (header/status/reload/meta, 4 chips, profile/contact + allergy, Workshop/seats, history timeline, review/documents/decision column, edit/role card, danger zone, back); 0 `.staff-detail` DOM; 6 cards radius 22/padding 24/warm border; JaoLatte h1 44px; approve orange `rgb(236,117,46)`, reject white, delete `#FF2415`; no overflow. Evidence: `after/manage-admissions-finance-1440-*.png`, 41/41 checks, metrics.
- **V2 / AC2 (390 responsive/a11y):** single column, no horizontal overflow, JaoLatte 31px, cards radius 18/padding 16–18, all main buttons/links ≥44px, inputs ≥44px, 4 chips stack, danger zone last before back; focus rings 3px `rgb(31,88,176)` solid offset 3px on reload/docs/reject choice/textarea/change role/delete/back/saved notice. Evidence: 390 shots + metrics.
- **V3 / AC3 (permissions/actions):** finance-only sees no edit/role/decision/delete buttons/headings and sees documents summary; admissions-only guards for edit/role/workshop link preserved; `deleteApplicant` gate hides danger zone; decision/document review permission flags preserved; role guards tests pass. Evidence: `manage-finance-only-{1440,390}-*.png`, unit tests.
- **V4 / AC4 (states/dialogs):** loading shows v2.2 card + 4 skeleton bars + `กำลังโหลดรายละเอียดผู้สมัคร…`; error shows alert + secondary `ลองโหลดข้อมูลใหม่`; saved shows focused success notice with 3px `#1F58B0` ring, edited value + v4 history; delete `alertdialog` modal + Escape focus restore; role disclosure and editor heading focus verified; docs disclosure reveals list. Evidence: loading/error/saved/role/docs/editor/delete screenshots + metrics.
- **V5 / AC5 (regression):** B3 `/staff/applicants/:id` before vs after pixel diff none at 1440×900 and 390×844; `ds:check` 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 tests PASS; test:visual 37/37 PASS; production build PASS. Logs in `web-evidence/logs/`.
- **V6 / AC6 (screenshots/evidence):** 19 before + 26 after = 45 PNG, exact 1440×900/390×844, captioned with page/state/viewport/tested SHA/API fixture; before checks 15/15, after checks 41/41; actor UUID scan after = 0 (before baseline = 72); hosted copy `toonTheta/thyc-evidence` `docs/thyc185/`; PR #114 inline comment.

## Notes / limits

- Paired synthetic local backend binary is unchanged `e2dc6c3a` (fixture infrastructure only; not under test).
- Visual harness flake: one `test:visual` run dropped its own server after 28 tests (connection refused); rerun on the same head passed 37/37 (log in `logs/test-visual.log`).
- No merge/deploy/prod writes; synthetic data only.
