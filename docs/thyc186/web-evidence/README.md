# THYC-186 — YL Editorial shell (`tone="leader"`) evidence

Synthetic local evidence only. No production data or external services were touched.

## Environment

- Web after: PR #115 branch `fix/thyc-186-yl-shell-web`, head `334c0fc8` (fresh from Web main `14a64fe3`).
- Web before: base `14a64fe3`.
- API fixture: local binary `e2dc6c3a` (unchanged harness fixture; not under test) on `127.0.0.1:55484`, isolated PostgreSQL 17.6 `registration_feature_test` on `127.0.0.1:55433`.
- Browser: Playwright Chromium, `th-TH`, `Asia/Bangkok`, `reducedMotion: reduce`, viewports 1440×900 and 390×844.
- Synthetic fixture: base THYC-183 seed (YL user `1841` token `"1841"*16`, applicant `1840` token `"1840"*16`, group `…2841`) + THYC-185 manage fixture (applicant `1860` for B3/documents) + synthetic staff `thyc184-combined`); support ticket timestamps pinned to `2026-12-22T06:00:00Z` for stable before/after captures; DB dump/restore keeps identical state across both modes.

## Capture

```bash
# reset isolated DB + fixtures, pin ticket timestamps, dump public schema
bash reset-185.sh
psql ... "UPDATE support_tickets ...; UPDATE support_ticket_messages ...;"
pg_dump -Fc -n public ... -f thyc186-base-public.dump
node capture.mjs before   # base 14a64fe3 :3074
# restore exact dump before after mode
pg_restore -n public thyc186-base-public.dump
node capture.mjs after    # head 334c0fc8 :3075
```

`capture.mjs` writes viewport PNGs (exact 1440×900 / 390×844; no full-page images), `before/evidence.json`, `after/evidence.json`, `after/metrics.json` and external pixel comparison `regression.json`. Every caption includes page/state/viewport/web SHA/API fixture SHA.

## Results (head 334c0fc8)

- Before: 26 PNG, 34/34 checks (legacy paper shell: solid orange pill active tab, no editorial topbar).
- After: 30 PNG, 70/70 checks:
  - All 5 YL routes `/yl`, `/yl/groups`, `/yl/groups/:id`, `/yl/groups/:id/endorsement`, `/yl/groups/:id/members/:memberId/workshops` at 1440/390; 0 horizontal overflow; active states: `/yl` → ภาพรวมการเป็นผู้นำ, nested group routes → กลุ่มของฉัน (exactly one `aria-current`).
  - Desktop 1440: sidebar 252px `#FAF9F6`, border `1px #E6D9C6`, 5 YL links visible (no More row), active white card + `1px #E6D9C6` + navMark 28×28 `#EC752E` with dark icon + left indicator 4×24 `#EC752E`, account card white radius 14 + avatar 34px `#222021`, signout ≥44px, no JaoLatte.
  - Mobile 390: topbar `#FAF9F6` 58px, border `1px #E6D9C6`, logo 44px, brandCopy `Youth Challenge 2027`, orange dot 7px, `พื้นที่ YL`, transparent 44×44 signout; bottom tabbar `.97` white + border + 5 equal slots ≥61px (4 tabs + More); active transparent tab, label `rgb(168, 68, 0)` 600, navMark `#FFE6BE` 30×26 icon `#A84400`, indicator 28×3 `#EC752E`; inactive `rgb(98, 93, 91)`, navMark transparent; More has navMark.
  - More sheet 390: title `เพิ่มเติม`, description `เมนูผู้นำกลุ่ม`, link `คู่มือการสมัคร` with navMark/44px target, no staff footer/signout, Escape closes and restores focus to More.
  - Focus: computed `3px solid rgb(31, 88, 176)` offset `3px` on desktop nav link, desktop signout, mobile More, More dialog link; screenshots `focus-desktop-nav-1440.png`, `focus-desktop-signout-1440.png`, `focus-mobile-more-390.png`.
  - Regression: 16 applicant/staff captures — `/`, `/status`, `/messages`, `/help`, `/staff`, `/staff/applicants`, B3 `/staff/applicants/1860`, `/staff/applicants/1860/documents` at 1440/390 — before/after pixel diff **0 pixels** (`regression.json`); all 10 YL route captures changed as intended.
- Gates on `334c0fc8`: ds:check 5/5 PASS; lint 0 errors (1 pre-existing warning); typecheck PASS; test 101 files / 784 tests PASS; test:visual 37/37 PASS; production build PASS.
