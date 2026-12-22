# THYC-185 — `/staff/applicants/:id/manage` Editorial Paper v2.2 B6 evidence

Synthetic local evidence only. No production data or external services were touched.

## Environment

- Web after: PR #114 branch `feat/thyc-185-manage-v22-web`, head `6f6e43cd` (fresh from Web main `2a97b15a`; 5 commits incl. Mise QA polish, standalone documents scope fix, Vera secondary-shadow token fix + ci-preview cleanup).
- Web before: base `2a97b15a`.
- API fixture: local binary `e2dc6c3a` (unchanged; fixture infrastructure only; not under test) on `127.0.0.1:55484`, isolated PostgreSQL 17.6 `registration_feature_test` on `127.0.0.1:55433`.
- Browser: Playwright Chromium, `th-TH`, `Asia/Bangkok`, `reducedMotion: reduce`, viewports 1440×900 and 390×844.
- Builds: `NEXT_PUBLIC_API_URL=http://127.0.0.1:55484 npm run build` + `npm run start -- -p 3075` (after) / `-p 3074` (before).

## Fixture

`seed-manage.sql` is applied after the isolated THYC-183 base seed + synthetic staff accounts (`thyc184-admissions`, `thyc184-combined`, `thyc184-finance`). It creates synthetic applicant `00000000-0000-4000-8000-000000001860` with complete profile, food allergies, two workshop seats, endorsement/receipt documents, three history versions (including a staff actor UUID in the DB), a confirmed group + passed endorsement binding, and passed reviews so the ready-to-approve state is visible. All names/emails/phones are synthetic.

## Capture

```bash
# reset isolated DB + base seed + staff accounts + manage seed
bash reset-185.sh   # temp harness wrapper around reset-db183.sh + psql seed-manage.sql
node capture.mjs before   # base 2a97b15a on :3074
node capture.mjs after    # head 6f6e43cd on :3075
```

`capture.mjs` writes viewport PNGs (exact 1440×900 / 390×844; no full-page images), `before/evidence.json`, `after/evidence.json`, `after/metrics.json`. Every caption includes page/state/viewport/web SHA/API fixture SHA.

## Results

- Before: 21 PNG, 18/18 checks, baseline shows legacy `.staff-detail`, old gray/Arc styling, 72 visible actor UUID matches, no docs summary/role disclosure; saved notice uses legacy green focus.
- After: 34 PNG (21 matching states + role open 1440/390, documents open 1440, delete dialog 1440/390, editor open 1440/390, decision default/reject/confirm 1440/390), 55/55 checks: 0 overflow at both viewports; 0 actor UUIDs in visible text/aria; no `.staff-detail` DOM; JaoLatte 44px desktop / 31px mobile; cards 22px/24px desktop and 18px/16–18px mobile; targets ≥44px; 3px `#1F58B0` offset 3px focus rings on reload, docs toggle, reject choice, textarea, change role, delete, back and saved notice; secondary buttons + default reject choice computed shadow = `rgb(227, 212, 189) 3px 3px 0px 0px`; approve primary orange, reject white secondary, delete danger `#FF2415`; loading skeleton, error alert + retry, saved notice focused; finance-only has no edit/role/decision/delete controls and shows documents; delete dialog alertdialog modal + Escape focus restore; editor heading top 20.2px desktop / 87.6px mobile with first field visible; decision default approve/reject fully visible, reject+reason warning + enabled button, confirm box buttons visible.
- B3 regression: `/staff/applicants/:id` before vs after pixel diff = none at 1440×900 and 390×844.
- Standalone documents regression: `/staff/applicants/:id/documents` before vs after pixel diff = none at 1440×900 and 390×844 (`documents-regression.json`); default StaffDocuments markup/CSS restored to base, B6 variant scoped to `.staff-documents--embedded` for `/manage` only.
- Shadow regression: `shadow-regression/` contains before (`d1f399c8`, hosted commit `f9986b32`) vs after (`6f6e43cd`) zoom crops for default reject choice 1440/390 and reload secondary button 1440, showing computed shadow restored from `none` to `rgb(227, 212, 189) 3px 3px 0px 0px`; metadata in `shadow-regression.json`.
- Gate logs in `logs/` on final head `6f6e43cd` (ds:check 5/5, lint 0 errors / 1 pre-existing warning, typecheck, test 101 files/779, visual 37/37, build PASS).
