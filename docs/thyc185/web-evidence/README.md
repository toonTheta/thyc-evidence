# THYC-185 — `/staff/applicants/:id/manage` Editorial Paper v2.2 B6 evidence

Synthetic local evidence only. No production data or external services were touched.

## Environment

- Web after: PR #114 branch `feat/thyc-185-manage-v22-web`, final head `97d9b1dd` (merge-base `2a97b15a`; PR base main at review `02945ca6`; 8 commits).
- Web before: base `2a97b15a`.
- API fixture: local binary `e2dc6c3a` (unchanged; fixture infrastructure only; not under test) on `127.0.0.1:55484`, isolated PostgreSQL 17.6 `registration_feature_test` on `127.0.0.1:55433`.
- Browser: Playwright Chromium, `th-TH`, `Asia/Bangkok`, `reducedMotion: reduce`, viewports 1440×900 and 390×844.
- Builds: `NEXT_PUBLIC_API_URL=http://127.0.0.1:55484 npm run build` + `npm run start -- -p 3075` (after) / `-p 3074` (before).

## Fixture

`seed-manage.sql` is applied after the isolated THYC-183 base seed + synthetic staff accounts (`thyc184-admissions`, `thyc184-combined`, `thyc184-finance`). It creates synthetic applicant `00000000-0000-4000-8000-000000001860` with complete profile, food allergies, two workshop seats, endorsement/receipt documents (fixed synthetic timestamps), three history versions (including a staff actor UUID in the DB), confirmed group + passed endorsement binding, and passed reviews so ready-to-approve state is visible.

## Capture

```bash
# reset isolated DB + base seed + staff accounts + manage seed
bash reset-185.sh   # temp harness wrapper around reset-db183.sh + psql seed-manage.sql
node capture.mjs before   # base 2a97b15a on :3074
node capture.mjs after    # head 97d9b1dd on :3075
```

`capture.mjs` writes viewport PNGs (exact 1440×900 / 390×844; no full-page images), `before/evidence.json`, `after/evidence.json`, `after/metrics.json`. Every caption includes page/state/viewport/web SHA/API fixture SHA.

## Results (final head 97d9b1dd)

- Before: 31 PNG, 33/33 checks (legacy `.staff-detail`, old gray/Arc styling, 72 visible actor UUID matches, no docs summary/role disclosure; saved notice legacy green focus).
- After: 44 PNG, 72/72 checks: 0 overflow both viewports; 0 actor UUIDs visible/aria; no `.staff-detail` DOM; JaoLatte 44/31px; cards 22px/24px desktop · 18px/16–18px mobile; targets ≥44px; 3px `#1F58B0` offset 3px focus rings; manage secondary buttons/reject choice computed shadow `rgb(227, 212, 189) 3px 3px 0px 0px`; approve orange, reject white, delete `#FF2415`; loading skeleton, error retry, focused saved notice; delete dialog alertdialog modal + Escape focus restore; editor heading top 20.2px desktop / 87.6px mobile with first field visible; decision default/reject/confirm 1440/390 fully visible; finance-only has no edit/role/decision/delete and keeps docs.
- Standalone `/staff/applicants/:id/documents`: before/after pixel diff = 0 pixels at 1440×900 and 390×844.
- **Preserved-route regressions (Mara F-MARA-185-4/5):** `/staff/completed`, `/staff/expired`, `/`, `/status`, `/messages` before/after pixel diff = 0 pixels at 1440×900 and 390×844 (`documents-regression.json`). Shared `components.module.css` + `CiPreview` restored identical to base; manage shadow fix scoped under `.staff-manage`; LoginPage card padding deterministic 24px desktop / 16px mobile via EditorialCard tokens.
- B3 `/staff/applicants/:id`: before/after pixel diff = 0 pixels at both viewports.
- Shadow regression: `shadow-regression/` contains before (`d1f399c8`, hosted commit `f9986b32`) vs after (`97d9b1dd`) zoom crops for default reject choice 1440/390 and reload secondary button 1440, computed shadow `none` → `rgb(227, 212, 189) 3px 3px 0px 0px`; metadata in `shadow-regression.json`.
- PNG total: 31 before + 44 after + 6 shadow crops = 81.
- Tare F-E3A-1 hover/active fixed on `97d9b1dd`: manage shadow rule uses `:where(...)` specificity so resting remains `rgb(227, 212, 189) 3px 3px 0px 0px`, hover is `rgb(247, 211, 166) 4px 4px 0px 0px`, active is `rgb(230, 217, 198) 1px 1px 0px 0px` (asserted for reload + editor cancel; metrics in `after/metrics.json`).
- Gate logs in `logs/` on final head `97d9b1dd`: ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/779 PASS; test:visual 37/37 PASS; build PASS.
