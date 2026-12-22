# THYC-185 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: `/staff/applicants/:id/manage` now renders Editorial Paper v2.2 B6 instead of legacy `.staff-detail`, with Staff permissions/actions/dialogs preserved, actor UUIDs removed from history/review UI, and 390×844 single-column behavior.

## Head / PR

- **Web PR #114** https://github.com/Thai-YC/registration-web/pull/114 — branch `feat/thyc-185-manage-v22-web` — head `6f6e43cd` (fresh from Web main `2a97b15a`; 5 commits on top of base, 25 files changed incl. `StaffDocuments/Embedded.tsx` and `CiPreview/preview.module.css`)
- Web-only card: no API/database/permission/migration/deploy changes; synthetic isolated data only.

## What changed

- `modules/staff/components/ApplicantDetail/index.tsx` + `styles.css`: rebuilt to B6 using shared `YCCard/YCButton/YCBadge/YCAlert` and Editorial v2.2 tokens: Staff header/eyebrow (ref code YC-XXXX, no raw UUID)/JaoLatte title/lead/status pill/reload/meta + status reason; 4 completeness chips + deadline + THYC-184 blockers; left profile/contact 2-col + allergy box, Workshop/seats card with edit link (admissions + Approved), history timeline with review pills; 392px right review/documents/decision card, edit/role card, red danger delete zone; bottom back link; 390 single column, no overflow, 44px+ targets, JaoLatte 31px mobile, cards 18px/16–18px.
- `ApplicationDecision`: v2.2 button-style decision choices (approve orange primary, reject white secondary), YCTextarea reason, confirm group, YCAlert feedback; preserved version/confirmation/no-replay gating. Approval readiness now checks the six documented requirement flags instead of `Object.values(requirements)` so API `pendingScan` booleans do not incorrectly block an otherwise ready approval.
- `ApplicantRole`: B6 role pill + `เปลี่ยนบทบาท` disclosure with `aria-expanded/controls`, existing change/reason/confirmation/conflict/leader guards unchanged; unique `เลือกบทบาทใหม่` legend inside disclosure. `ApplicantProfileEditor`: v2.2 field/button/alert skin; same 16-field payload, validation, conflict/grouped guards; inline editor now sits above the B6 grid and opens with heading scroll/focus near top (desktop titleTop ~20px, mobile ~88px below sticky topbar) so first fields are visible immediately at 1440 and 390.
- `StaffDocuments`: default standalone route restored to base `2a97b15a` markup + base CSS (`DefaultStaffDocuments`); B6 summary (`เอกสารประกอบ`, scan pills + `เปิดตรวจเอกสาร N ฉบับ` disclosure) moved to `Embedded.tsx` and used only by `/manage` (`variant="embedded"`); preview/review panels in embedded variant use YCAlert/YCButton, review actor UUIDs display `ทีมงาน`; v2.2 document/review CSS scoped under `.staff-documents--embedded`.
- `ApplicantDeletion`: danger zone card + YCButton danger dialog, YCTextarea/YCInput, focus trap/Escape/owner-approval flow unchanged; seat status labels and audit wording localized to Thai.
- `AdmissionsReview` / `PaymentReview`: base CSS restored for default standalone documents route; v2.2 overrides scoped under `.staff-documents--embedded`; UUID actor values display `ทีมงาน` in embedded variant (non-UUID fixture reviewer names retained).
- Actor UUID cleanup: history no longer renders `actorId` (shows actor kind: ผู้สมัคร/Staff/ระบบ/ผู้ดูแลระบบ); review/document review actor UUIDs map to `ทีมงาน`; no raw UUID in visible text/accessible labels.
- `ApplicantDetailPage`: removed legacy top back link for B6; B3 route `/staff/applicants/:id` untouched; `StaffWorkspace/styles.css` untouched.
- Tests: updated role disclosure assertions; added B6 section/actor-UUID/legacy-DOM test and embedded documents summary test.

## Verification Matrix (all rows on tested head `6f6e43cd`)

- **V1 / AC1 (1440 B6):** all B6 sections present (header/status/reload/meta, 4 chips, profile/contact + allergy, Workshop/seats, history timeline, review/documents/decision column, edit/role card, danger zone, back); 0 `.staff-detail` DOM; 6 cards radius 22/padding 24/warm border; JaoLatte h1 44px; approve orange `rgb(236,117,46)`, reject white, delete `#FF2415`; decision default approve/reject/review button fully visible; reject+reason warning + enabled button; confirm box exact v3 + confirm/cancel visible; no overflow. Evidence: `after/manage-admissions-finance-1440-*.png`, `manage-decision-{default,reject,confirm}-1440.png`, 47/47 checks, metrics.
- **V2 / AC2 (390 responsive/a11y):** single column, no horizontal overflow, JaoLatte 31px, cards radius 18/padding 16–18, all main buttons/links ≥44px, inputs ≥44px, 4 chips stack, danger zone last before back; focus rings 3px `rgb(31,88,176)` solid offset 3px on reload/docs/reject choice/textarea/change role/delete/back/saved notice; secondary buttons and default reject choice computed `box-shadow: rgb(227, 212, 189) 3px 3px 0px 0px` (default/docs/dialog/editor/error states verified); decision default/reject/confirm fully visible; editor heading visible below sticky topbar (~88px) with first fields visible. Evidence: 390 shots + metrics.
- **V3 / AC3 (permissions/actions):** finance-only sees no edit/role/decision/delete buttons/headings and sees documents summary; admissions-only guards for edit/role/workshop link preserved; `deleteApplicant` gate hides danger zone; decision/document review permission flags preserved; role guards tests pass. Evidence: `manage-finance-only-{1440,390}-*.png`, unit tests.
- **V4 / AC4 (states/dialogs):** loading shows v2.2 card + 4 skeleton bars + `กำลังโหลดรายละเอียดผู้สมัคร…`; error shows alert + secondary `ลองโหลดข้อมูลใหม่`; saved shows focused success notice with 3px `#1F58B0` ring, edited value + v4 history; delete `alertdialog` modal + Escape focus restore; role disclosure and editor heading focus verified (1440 titleTop 20.2/firstField 304.6; 390 titleTop 87.6/firstField 380.8); docs disclosure reveals list; decision states screenshot-verified. Evidence: loading/error/saved/role/docs/editor/delete/decision screenshots + metrics.
- **V5 / AC5 (regression):** B3 `/staff/applicants/:id` before vs after pixel diff none at 1440×900 and 390×844; standalone `/staff/applicants/:id/documents` before vs after pixel diff none at 1440×900 and 390×844 (`documents-regression.json`); `ds:check` 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 tests PASS; test:visual 37/37 PASS; production build PASS. Logs in `web-evidence/logs/`.
- **V6 / AC6 (screenshots/evidence):** 21 before + 34 after = 55 PNG, exact 1440×900/390×844, captioned with page/state/viewport/tested SHA/API fixture; before checks 18/18, after checks 55/55; actor UUID scan after = 0 (before baseline = 72); B3 + standalone documents before/after pixel diff none both viewports; hosted copy `toonTheta/thyc-evidence` `docs/thyc185/`; PR #114 inline comment.

## Design QA round (Mise on 5a3f6267, fixed on 395d2bfc)

- Required 1 fixed: editor relocated above B6 grid and scroll/focus offset accounts for sticky mobile topbar; screenshots `manage-editor-open-1440.png` / `manage-editor-open-390.png` show heading near top + first fields.
- Required 2 fixed: added 1440/390 screenshots for decision default (approve primary orange / reject white), reject selected + reason + enabled review button, and confirmation box; automated viewport-visibility checks pass.
- Non-blocking polish: delete dialog seat status labels + audit wording localized; role form legend changed to `เลือกบทบาทใหม่` to remove duplicate heading.
- Re-ran full gates on 395d2bfc: ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 PASS; test:visual 37/37 PASS; build PASS.

## Functional QA round (Mara on 395d2bfc, fixed on d1f399c8)

- P2 F-MARA-185-1 fixed: standalone `/staff/applicants/:id/documents` no longer picks up B6 markup/CSS. Default `StaffDocuments` is restored to base `2a97b15a` JSX + base CSS; B6 summary/docs/preview moved to `Embedded.tsx` and used only for `/manage`; new document/review CSS scoped under `.staff-documents--embedded`. Standalone `/documents` before/after pixel diff = 0 pixels at 1440×900 and 390×844; B3 also 0 pixels both viewports. Deterministic fixture file timestamps make the documents screenshots stable.
- Added `documents-standalone-1440.png` / `documents-standalone-390.png` before+after + 6 automated checks; evidence now 21 before + 34 after = 55 PNG; before checks 18/18, after checks 50/50; `documents-regression.json` records 0-pixel diffs.
- Re-ran full gates on d1f399c8: ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 PASS; test:visual 37/37 PASS; build PASS.

## Design QA round 2 (Vera on d1f399c8, fixed on 6f6e43cd)

- P2-1 fixed: `components.module.css` secondary button now uses `box-shadow: var(--yc-component-button-secondary-shadow)` and `ApplicationDecision/styles.css` reject choice uses `box-shadow: var(--yc-shadow-button-secondary, 3px 3px 0 #E3D4BD)`; the remaining double-prepend in `CiPreview/preview.module.css` was also fixed (grep confirms no other `3px 3px 0 var(--yc-shadow-button-secondary...)` occurrences). Token already includes offsets so computed shadow is valid `rgb(227, 212, 189) 3px 3px 0px 0px` on reload/docs/file/edit/role/editor-cancel/delete-cancel/error-retry/default reject. Visual snapshots stayed 37/37; standalone `/documents` and B3 pixel diff remain 0px both viewports.
- Added 5 computed-shadow checks: default 1440, documents open, delete dialog, editor open, error retry; after checks now 55/55; evidence 21 before + 34 after = 55 PNG; `documents-regression.json` updated.
- Added explicit before/after shadow zoom crops in `shadow-regression/` (6 PNG + `shadow-regression.json`): before = previous PR head d1f399c8 0px shadow (`none`), after = 6f6e43cd restored beige hard shadow `3px 3px 0 #E3D4BD` on default reject choice 1440/390 and reload secondary button 1440; total evidence PNGs 61 (21 + 34 + 6 crops).
- Re-ran full gates on 6f6e43cd: ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 PASS; test:visual 37/37 PASS; build PASS.

## Notes / limits

- Paired synthetic local backend binary is unchanged `e2dc6c3a` (fixture infrastructure only; not under test).
- Visual harness flake note: earlier 5a3f6267 run dropped its own server once; final 6f6e43cd run passed 37/37 in one run (log in `logs/test-visual.log`).
- No merge/deploy/prod writes; synthetic data only.
