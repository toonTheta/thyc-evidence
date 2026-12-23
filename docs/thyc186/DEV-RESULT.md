# THYC-186 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: YL routes now render Editorial chrome via AppShell `tone="leader"` (shared editorial structure without staff-only or 4-tab applicant branches), with desktop 252px editorial sidebar, mobile 58px paper-light topbar + 5-slot tabbar (4 tabs + More), peach active mark/orange underline, More sheet exposing คู่มือการสมัคร, 3px #1F58B0 focus, and 0px regression on applicant/staff/B3/documents.

## Head / PR

- **Web PR #115** https://github.com/Thai-YC/registration-web/pull/115 — branch `fix/thyc-186-yl-shell-web` — head `334c0fc8c6b349dc5adaeda9c34c3c1001772499` (fresh from Web main `14a64fe3`)
- Web-only card: 11 files changed; no API/DB/permission/migration/deploy changes; synthetic isolated data only.

## What changed

- `AppShell/types.ts`: tone union adds `"leader"` (paper / ink / staff / applicant / leader).
- `AppShell/index.tsx`: `isLeader`, `usesEditorialChrome = isStaff || isApplicant || isLeader`; staff-only branches (`legacyLinks`, `staffSheetFooter`, `staffSheet`, staff copy fallback) remain `isStaff`; More button/sheet navMark uses `usesEditorialChrome`; leader More dialog stays inside shell so shared editorial moreLink/navMark/focus styles apply; More sheet title "เพิ่มเติม", description `navLabel` "เมนูผู้นำกลุ่ม", no staff footer; topbar fallback "พื้นที่ YL".
- `AppShell/shell.module.css`: add `.shell[data-tone="leader"]` to shared editorial structural selectors; add leader-specific mobile topbar/account rules (58px paper-light, logo 44 at ≤400 / 50 above, transparent 44×44 signout, reserved right space) and ≤400 budget; leader-scoped focus ring `3px solid #1F58B0` offset 3px; applicant/staff/paper/ink selectors and rules otherwise untouched.
- Callers: `client/App/index.tsx` helper `shell()` passes `tone="leader"` + `workspaceLabel="พื้นที่ YL"` for `/yl`, `/yl/groups`, `/yl/groups/:id`; `client/EndorsementsApp/index.tsx` and `client/DelegatedWorkshopsApp/index.tsx` pass same; `ylNav` hrefs/labels/icons/order unchanged; page content untouched.
- Tests: AppShell leader tests for five YL tabs, More dialog/active state, nested group active state; App workspace leader shell assertion; source assertions in group/endorsement specs.

## Verification Matrix (head `334c0fc8`)

- **V1 / 390×844:** all 5 YL routes: topbar `#FAF9F6` 58px, border `1px #E6D9C6`, logo 44px, `Youth Challenge 2027`, orange dot 7px, `พื้นที่ YL`, transparent 44×44 signout; bottom tabbar `.97` white + border + 5 equal slots ≥61px; active transparent tab, `rgb(168,68,0)` 600, navMark `#FFE6BE` 30×26 icon `#A84400`, indicator 28×3 `#EC752E`; inactive `rgb(98,93,91)`; More sheet open screenshot `more-open-390.png` shows `คู่มือการสมัคร` with navMark; no staff footer/signout. Evidence: before/after `yl-*-390.png`, `more-open-390.png`, checks 70/70.
- **V2 / 1440×900:** sidebar 252px `#FAF9F6` + border `1px #E6D9C6`, 5 YL links, no More row; active white card + orange 28×28 navMark + left 4×24 indicator; account white radius 14 + avatar 34px; signout ≥44px; targets ≥44; no JaoLatte; overflow 0; focus `3px solid rgb(31,88,176)` offset 3px on nav and signout (plus mobile More and dialog link) with screenshots.
- **V3 navigation:** ylNav labels/hrefs/icons unchanged; desktop 5 visible links; mobile 4 tabs + More; active `/yl` overview exact, `/yl/groups*` nested routes groups active; More opens EditorialDialog with `คู่มือการสมัคร`, keyboard focus ring and Escape focus restore; exactly one aria-current per page; reduced motion global rule; no page errors.
- **V4 regression:** 16 captures across applicant `/`, `/status`, `/messages`, `/help` and Staff `/staff`, `/staff/applicants`, B3 `/staff/applicants/1860`, `/staff/applicants/1860/documents` at 1440/390 — before/after pixel diff 0 pixels (`regression.json`); all 10 YL captures changed intended.
- **V5 gates/evidence:** ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files/784 PASS; test:visual 37/37 PASS; production build PASS; before 34/34 checks / 26 PNG; after 70/70 checks / 30 PNG; captions page/state/viewport/tested SHA/API fixture; hosted evidence + PR inline comment.

## Notes / limits

- Chromium only; synthetic fixture; no production access; no merge/deploy.
- Related YL content migrations (THYC-164..167) untouched; `/status`, `/messages`, `/help` remain applicant shell by spec §7.
