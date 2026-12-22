# THYC-183 Web evidence

Card: THYC-183 — applicant top bar / bottom tabbar use Staff editorial design via applicant-only `tone="applicant"`; shared `paper` (YL/default) and `staff` unchanged.

Tested head (exact): Web `ec7ed1aed9683d04edaee6b02a4ab6f505745cf5` — PR #113, branch `feat/thyc-183-applicant-chrome-web`, fresh from Web main `2a97b15a` (4 commits: feature + 390 topbar width tune + desktop focus/hover fix + mobile account strip radius fix).

Web-only card; no API/database/migration/deploy changes. Synthetic local API fixture backend (`e2dc6c3a`, unchanged) + isolated PostgreSQL 17.6 `registration_feature_test` with `seed-e2e.sql` (applicant A returning, applicant new 1850, YL leader B + draft group, synthetic admissions staff account, synthetic support ticket for `/messages/[id]`). No production access/writes.

## Before / after capture

Command: `node capture.mjs before` on base worktree `2a97b15a` and `node capture.mjs after` on tested head `ec7ed1ae` (each: fresh build, DB reset/seed, API 55484, Web 3075).

- **Before (`before/`)** — 14 PNG on base main `2a97b15a`: applicant `/`, `/status`, `/messages`, `/messages/[id]`, `/help` × 390×844 + 1440×900 (old paper tone with solid orange active tab), plus YL `/yl` and Staff `/staff/applicants` regression × 2 viewports.
- **After (`after/`)** — 14 matching PNG on `ec7ed1ae` + 10 zoom crops (`zoom-topbar-*`, `zoom-tabbar-*` at 390 for all 5 applicant pages) + 2 desktop focus screenshots (focus-desktop-nav-1440.png, focus-desktop-signout-1440.png) = 26 PNG. All exact 1440×900 / 390×844 (topbar crop 390×64, tabbar element 390×68).

### Real-app checks on `ec7ed1ae`: 53/53 PASS (see `after/evidence.json`, `after/metrics.json`)

- **AC1 mobile tabbar 390 (all 5 applicant routes):** 4 equal links, height 61px each (≥44), surface `rgba(255,255,255,0.97)`, border-top `1px rgb(230,217,198)`, shadow `0 -4px 16px rgba(34,32,33,0.06)`; active tab background transparent, label `rgb(168,68,0)` weight 600; active navMark 30×26 radius 9 bg `rgb(255,230,190)` icon `rgb(168,68,0)`; top indicator 28×3 `rgb(236,117,46)` at top 0; inactive label `rgb(98,93,91)` weight 500, mark transparent/muted; no solid orange block; exactly one `aria-current="page"` matching route; no More sheet.
- **AC2 mobile topbar 390:** single paper-light strip `rgb(250,249,246)`, border-bottom `1px rgb(230,217,198)`, logo 44px at 390 (46/50 at larger widths), divider + `Youth Challenge 2027`; right `topbarDot` 7×7 `rgb(236,117,46)` + existing status text `ผู้สมัคร YC Camp 2027` (11.5px/600 `rgb(98,93,91)`, no ellipsis, ≥4px gap from title), transparent 44×44 sign-out icon at right (x334..378) for `/`, `/status`, `/messages`, `/messages/[id]`; `/help` has no account/sign-out and status right-aligned with no reserved gap; zero horizontal overflow on every route/viewport.
- **AC3 desktop sidebar 1440:** sidebar 252px, bg `rgb(250,249,246)`, border-right `1px rgb(230,217,198)`; brand copy two lines `Youth Challenge 2027 / ผู้สมัคร YC Camp 2027` with 52px logo; orange eyebrow rule `ผู้สมัคร YC Camp 2027`; `เมนูหลัก` visible; active item white card `rgb(255,255,255)` ink text weight 600, height 48px, navMark 28×28 bg `rgb(236,117,46)` icon `rgb(34,32,33)`, left indicator 4×24 orange; inactive navMark `rgb(248,243,234)` / muted `rgb(98,93,91)`; white account card with 34px ink avatar and ghost sign-out (absent on `/help`); mobile topbar strip hidden; no overflow.
- **AC4 navigation/behavior:** 4 links and hrefs unchanged; `/`→ใบสมัคร, `/status`→สถานะ, `/messages` & `/messages/[id]`→ข้อความ, `/help`→คู่มือ each current; no More; sign-out present/absent as before; YL `/yl` paper tone unchanged and Staff `/staff/applicants` staff tone unchanged at 390/1440.
- **AC5 a11y/motion:** all mobile tabs ≥61px and desktop nav rows ≥48px (≥44 targets); Tab reaches applicant tabbar with 3px `rgb(31,88,176)` (#1F58B0) focus ring offset 3px; exactly one `aria-current="page"` per route; reduced-motion disables tabbar animation/transition; zero pageerrors; zero overflow.
- **Staff/YL pixel regression (PIL ImageChops):** `yl-390` and `yl-1440` identical pixels; `staff-applicants-390` identical pixels; `staff-applicants-1440` differs only 285 px in bbox x1059–1072 y562–734 (live “อัปเดตล่าสุด” timestamp minute changed between runs), shell/chrome identical.

## Mara P2 fixes on `ec7ed1ae` (same PR #113 branch, new head; Staff/YL untouched)

Mara QA on `90a757fb`: functional AC1–AC6 pass, one P2 must-fix F-MARA-183-1 (desktop applicant focus ring computed legacy #387EE7 from `.scope :is(...):focus-visible` instead of guidance #1F58B0). Fixed on `ec7ed1ae`:
- Scoped applicant-shell focus ring rule `.shell[data-tone="applicant"] :is(a, button, input, select, textarea):focus-visible { outline: 3px solid var(--yc-color-border-focus); outline-offset: 3px; }` (specificity beats legacy `.scope` only inside applicant shell; Staff/YL untouched). Desktop skip link, all 4 sidebar nav links and sign-out now compute `3px solid rgb(31,88,176)` offset 3px; mobile was already correct.
- Optional Mara P3 hover fix: mobile inactive tab hover keeps navMark icon/label `rgb(98,93,91)` and transparent background (no orange icon flash).
- Optional Vera P3 seam fix: applicant mobile account strip `border-radius: 0` (removes inherited 14px card radius curve; desktop account card remains 14px).
- Added computed-style checks + desktop focus screenshots `after/focus-desktop-nav-1440.png` / `focus-desktop-signout-1440.png`; after checks **53/53**, after screenshots 26 (14 page + 10 zoom + 2 focus), total 40 PNG.
- Re-ran on `ec7ed1ae`: ds:check PASS, lint 0 errors (1 pre-existing warning), typecheck PASS, test 101 files/780 tests PASS, test:visual 37/37 PASS, build PASS; zero overflow/pageerrors.

## Gates on tested Web head `ec7ed1ae` (logs in `logs/`)

- `npm run ds:check` PASS
- `npm run lint` PASS (0 errors; 1 pre-existing warning `import/no-anonymous-default-export` in `src/modules/staff/services/operations/index.ts`)
- `npm run typecheck` PASS
- `npm test` PASS — 101 test files / 780 tests (plus tooling specs; includes new AppShell applicant tone tests + snapshot)
- `npm run test:visual` PASS — 37/37 (Staff shell snapshots unchanged)
- production build PASS (`NEXT_PUBLIC_API_URL=http://127.0.0.1:55484`)

## Implementation notes

- `AppShell` tone union adds `"applicant"`; `usesEditorialChrome = isStaff || isApplicant` drives brand copy, topbar area, `เมนูหลัก`, `navMark` and account card; More sheet/staffSheet/legacyLinks remain Staff-only. Shared `paper`/`ink` markup snapshots unchanged.
- Tone passed only from `RegistrationEditor`, `StatusApp`, `SupportApp`, `ApplicantGuide` with `workspaceLabel="ผู้สมัคร YC Camp 2027"`; `App` (YL), `DelegatedWorkshopsApp`, `EndorsementsApp`, `StaffWorkspace` untouched.
- `shell.module.css`: Staff reference rules shared via `:is(.shell[data-tone="staff"], .shell[data-tone="applicant"])`; applicant-specific overrides above for mobile topbar/account strip and ≤400px width budget (logo 44, padding 12, gap 6, account slot 64, no ellipsis).

## Notes / limits

- No merge/deploy/prod writes; synthetic data only.
- Paired local backend API `e2dc6c3a` is fixture infrastructure only; THYC-183 is Web-only.
- `capture.mjs`, `seed-e2e.sql`, `before/`, `after/`, `before-run.log`, `after-run.log`, `logs/` covered by `SHA256SUMS`.
