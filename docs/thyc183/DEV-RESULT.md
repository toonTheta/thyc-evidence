# THYC-183 Dev Result

Status: done (PR ready for independent review; no merge/deploy/prod writes)

Result: Applicant top bar/tabbar now use Staff editorial design via applicant-only `tone="applicant"` on `/`, `/status`, `/messages`, `/messages/[id]`, `/help`; shared paper (YL/default) and Staff surfaces unchanged; mobile 4-tab bar paper-light + peach active navMark/no solid orange block, mobile topbar paper-light strip with status + transparent 44px sign-out, desktop sidebar Staff pattern.

## Head / PR

- **Web PR #113** https://github.com/Thai-YC/registration-web/pull/113 — branch `feat/thyc-183-applicant-chrome-web` — head `90a757fbbf4577e35a031a34ea540ad01b541494` (fresh from Web main `2a97b15a`; 2 commits: feature + mobile 390 topbar width tune)
- Web-only card: no API/database/permission/migration/deploy changes; synthetic isolated data only.

## What changed

- `src/common/design-system/editorial/AppShell/index.tsx` + `types.ts`: new `tone="applicant"`; `usesEditorialChrome = isStaff || isApplicant` controls brandCopy/topbarArea/navSection/navMark/account card; More sheet/staffSheet/legacyLinks stay `isStaff` only; paper/ink branches/markup unchanged.
- `shell.module.css`: Staff reference rules shared with applicant via `:is(.shell[data-tone="staff"], .shell[data-tone="applicant"])`; applicant-only mobile overrides: tabbar 4 equal tabs (61px+, paper-light `rgba(255,255,255,.97)`, border #E6D9C6, shadow, active transparent tab + #A84400 600 label + #FFE6BE 30×26 navMark/#A84400 icon + 28×3 #EC752E indicator, inactive #625D5B), single paper-light topbar strip (#FAF9F6, logo 44/46/50, divider+title, 7px orange dot+existing applicant status, transparent 44×44 sign-out; no sign-out/right gap on `/help`), ≤400px width budget (44px logo, 12px padding, 6px gap, 64px account slot, no ellipsis/overflow); 3px #1F58B0 focus ring offset 3px; reduced-motion preserved.
- Applicant-only callers pass `tone="applicant"` + `workspaceLabel="ผู้สมัคร YC Camp 2027"`: `RegistrationEditor` (`/`), `StatusApp` (`/status`), `SupportApp` (`/messages`, `/messages/[id]`), `ApplicantGuide` (`/help`). YL `App`, `DelegatedWorkshopsApp`, `EndorsementsApp`, `StaffWorkspace` untouched.
- Tests: AppShell index tests for applicant tone (4 tabs, navMark×4, เมนูหลัก, topbar dot, account card/avatar/sign-out, no More sheet, paper/staff untouched) + applicant snapshot; StatusApp text assertion updated for duplicated brand/status copy; tests 101 files/780 tests; Staff visual 37/37 unchanged.

## Verification Matrix (all rows on tested head `90a757fb`)

- **V1 / AC1 (390 tabbar):** all 5 applicant routes show Staff-style 4-tab bar: paper-light surface, border, shadow, transparent active tab, peach navMark, orange label/indicator, muted inactive, 61px+ targets, no solid orange block; active route correct. Evidence: before/after 390 screenshots + zoom tabbar/mobile; `after/evidence.json` 51/51; computed values in `after/metrics.json`.
- **V2 / AC2 (390 topbar):** single paper-light strip, logo 44px, divider+Youth Challenge 2027, 7px orange dot + existing `ผู้สมัคร YC Camp 2027` status, transparent 44×44 sign-out; `/help` no account/sign-out; no overlap/ellipsis/overflow; gap ≥4px from title. Evidence: after 390 screenshots + zoom-topbar-*; metrics.
- **V3 / AC3 (1440 desktop):** sidebar Staff pattern (252px canvas/border, two-line brand copy, orange eyebrow, เมนูหลัก, white active card, orange 28×28 navMark, 4×24 indicator, white account card + 34px ink avatar, ghost sign-out); topbar mobile hidden; no overflow. Evidence: before/after 1440 screenshots; metrics.
- **V4 / AC4 (native/regression):** menu labels/hrefs/order unchanged; active state verified per route (/, /status, /messages, /messages/[id], /help); sign-out behavior present; YL `/yl` and Staff `/staff/applicants` before/after pixel regression (YL 390/1440 identical, Staff 390 identical, Staff 1440 differs only 285px timestamp bbox; tone paper/staff unchanged); no More sheet for applicant.
- **V5 / AC5 (a11y/responsive):** overflow 0 on all routes/viewports; targets ≥44px (tabs 61, desktop 48); keyboard Tab reaches tabbar with 3px #1F58B0 focus ring offset 3px; exactly one aria-current=page per route; reduced-motion disables animation/transition; 0 pageerrors.
- **V6 / AC6 (gates/evidence):** Web gates on same head: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test 101 files/780 tests PASS, test:visual 37/37 PASS, production build PASS; real-app before/after screenshots 14 before + 24 after (5 applicant pages ×2 viewports after + 10 zoom) with captions page/state/viewport/tested SHA; inline in PR #113 comment + sent to Rhea for Jira. Logs in `web-evidence/logs/`.

## Evidence

- `web-evidence/README.md`, `capture.mjs`, `seed-e2e.sql`, `before/` (14 PNG + evidence.json), `after/` (24 PNG + evidence.json + metrics.json), `before-run.log`, `after-run.log`, `logs/`, `SHA256SUMS`.
- Hosted copy in `toonTheta/thyc-evidence` under `docs/thyc183/`.
- PR #113 inline captioned screenshot comment + Rhea Jira update.

## Notes / limits

- Paired synthetic local backend binary is unchanged `e2dc6c3a` (fixture infrastructure only; not under test). Screenshot dynamic timestamp text differs naturally between before/after runs; shell regression checked by pixel diff.
- No merge/deploy/prod writes; synthetic data only.
