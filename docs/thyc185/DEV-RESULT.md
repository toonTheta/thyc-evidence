# THYC-185 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: `/staff/applicants/:id/manage` renders Editorial Paper v2.2 B6 with Staff permissions/actions/dialogs preserved, actor UUIDs removed from history/review UI, mobile 390 single-column behavior, manage-scoped secondary button hard shadow, and every other tested route pixel-identical to base `2a97b15a`.

## Head / PR

- **Web PR #114** https://github.com/Thai-YC/registration-web/pull/114 — branch `feat/thyc-185-manage-v22-web` — final head `97d9b1dd` (branched from merge-base `2a97b15a`; PR base main at review `02945ca6`; 8 commits; 24 files changed; Web-only)
- No API/database/permission/migration/deploy changes; synthetic isolated data only.

## What changed

- `ApplicantDetail/index.tsx` + `styles.css`: rebuilt to B6 using shared `YCCard/YCButton/YCBadge/YCAlert` and Editorial v2.2 tokens: Staff header/eyebrow ref code (no raw UUID)/JaoLatte title/lead/status pill/reload/meta + status reason; 4 completeness chips + blockers; left profile/contact + allergy card, Workshop/seats with admissions+Approved edit link, history timeline + review pills; 392px right review/documents/decision card, edit/role card, danger delete zone; bottom back link; 390 single column, no overflow, 44px+ targets, JaoLatte 31px mobile, cards 18px/16–18px. Manage-scoped rule supplies the Editorial secondary shadow token without touching shared component CSS.
- `ApplicationDecision`: v2.2 decision choices (approve orange primary / reject white secondary with valid hard shadow `3px 3px 0 #E3D4BD`), YCTextarea reason, confirm group, YCAlert feedback; preserved version/confirmation/no-replay gating; approval readiness checks the six documented requirement flags so API `pendingScan` booleans do not block ready approval.
- `ApplicantRole`: role pill + `เปลี่ยนบทบาท` disclosure (`aria-expanded/controls`), unique `เลือกบทบาทใหม่` legend, existing change/reason/confirmation/conflict/leader guards unchanged. `ApplicantProfileEditor`: v2.2 field/button/alert skin; same 16-field payload/validation/conflict/grouped guards; editor sits above B6 grid and opens heading at titleTop 20.2px desktop / 87.6px mobile with first field visible.
- `StaffDocuments`: default standalone `/documents` restored exactly to base `2a97b15a` JSX + base CSS (`DefaultStaffDocuments`); B6 summary (`เอกสารประกอบ`, scan pills + `เปิดตรวจเอกสาร N ฉบับ` disclosure) and embedded preview live in `Embedded.tsx`, scoped to `/manage` via `variant="embedded"` + `.staff-documents--embedded`; review actor UUIDs display `ทีมงาน` in embedded variant.
- `ApplicantDeletion`: danger zone + YCButton danger dialog, YCTextarea/YCInput, focus trap/Escape/owner-approval flow unchanged; seat statuses and audit wording localized to Thai.
- `AdmissionsReview` / `PaymentReview`: base CSS restored for default standalone route; v2.2 overrides scoped under `.staff-documents--embedded`; embedded actor UUIDs -> `ทีมงาน`.
- Actor UUID cleanup: history shows actor-kind labels only (ผู้สมัคร/Staff/ระบบ/ผู้ดูแลระบบ); review/document actor UUIDs map to `ทีมงาน`; 0 visible/aria UUID matches after vs 72 baseline.
- Shared scope preservation (Mara F-MARA-185-4/5): `components.module.css` and `CiPreview/preview.module.css` restored identical to base; LoginPage `.formCard` padding uses EditorialCard tokens (24px desktop / 16px mobile) so public `/`, `/status`, `/messages` keep base computed padding regardless of CSS chunk order.
- Tests/evidence: updated role disclosure assertions; added B6 sections/actor UUID/legacy DOM, embedded docs summary, standalone docs regression and 5 computed-shadow checks.

## Verification Matrix (all rows on final head `97d9b1dd`)

- **V1 / AC1 (1440 B6):** all B6 sections present; 0 `.staff-detail` DOM; cards 22px/24px warm border; JaoLatte h1 44px; approve orange, reject white, delete `#FF2415`; decision default/reject/confirm fully visible; no overflow. Evidence: `after/manage-*-1440-*.png`, `after/manage-decision-*-1440.png`, 72/72 checks.
- **V2 / AC2 (390 responsive/a11y):** single column, no overflow, JaoLatte 31px, cards 18px/16–18px, main targets ≥44px, inputs ≥44px, danger zone last; focus rings 3px `rgb(31,88,176)` offset 3px; secondary buttons/default reject computed resting shadow `rgb(227,212,189) 3px 3px 0px 0px`, hover `rgb(247,211,166) 4px 4px 0px 0px`, active `rgb(230,217,198) 1px 1px 0px 0px` (reload + editor-cancel asserted); editor heading 87.6px below sticky topbar with first field visible; decision states fully visible.
- **V3 / AC3 (permissions/actions):** finance-only has no edit/role/decision/delete and keeps documents; admissions/editProfile/deleteApplicant guards and decision/document review permissions preserved; all behavior tests pass.
- **V4 / AC4 (states/dialogs):** loading v2.2 card + 4 skeleton bars; error alert + secondary retry; saved focused success notice with 3px `#1F58B0` ring, edited value + v4 history; delete alertdialog + Escape focus restore; role disclosure/editor focus/docs disclosure verified.
- **V5 / AC5 (regression):** B3 `/staff/applicants/:id`, standalone `/staff/applicants/:id/documents`, `/staff/completed`, `/staff/expired`, and public `/`, `/status`, `/messages` before/after pixel diff = **0 pixels** at 1440×900 and 390×844 (`documents-regression.json`); computed LoginPage card padding 24px desktop / 16px mobile identical base; shared CSS restored to base.
- **V6 / AC6 (gates/evidence):** ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 PASS; test:visual 37/37 PASS; production build PASS; CI Lint/typecheck/test SUCCESS. Evidence 31 before + 44 after + 6 shadow crops = 81 PNG, exact viewport sizes/captions; before checks 33/33, after checks 72/72; hosted tree `6f0686c0`; SHA256SUMS covers all evidence files.

## Review rounds closed

- **Mise on 5a3f6267:** editor top visibility + decision states screenshots/checks fixed; non-blocking Thai copy/role legend polished; FINAL PASS on 395d2bfc.
- **Mara on 395d2bfc:** P2 F-MARA-185-1 standalone `/documents` scope restored; Tare functional QA PASS on d1f399c8 (93/93 checks; 33 PNG).
- **Vera on d1f399c8:** P2 secondary/reject hard shadow token fixed; PASS/GO on 6f6e43cd (28/28 delta).
- **Mara on 6f6e43cd:** F-MARA-185-4/5 out-of-scope shared CSS regressions fixed on e3a74c8e by restoring shared CSS base and scoping manage shadow; LoginPage deterministic base padding; extra preserved-route screenshots + 0px diffs added; Mara PASS/GO on e3a74c8e.
- **Tare on e3a74c8e:** F-E3A-1 manage scoped shadow specificity overrode hover/active fixed on 97d9b1dd via `:where(...)` lowering specificity; resting/hover/active computed shadows asserted for reload + editor cancel; preserved routes remain 0px.

## Notes / limits

- API fixture binary unchanged `e2dc6c3a` (test harness only).
- No merge/deploy/prod writes; synthetic isolated data only.
