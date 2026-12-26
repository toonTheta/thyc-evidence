# THYC-213 hotfix — Card 05 role options → helper/error note gap

## Defect and fix

- Page: `/` (applicant step 1), Card 05 "สมัครในฐานะ" (`RoleChoiceCard`).
- Defect on main `a0b3c1381b057cb9f31e702699dc0ebce474324a`: the role option list (`.card .options`) was set to `display: block; margin: 0`, overriding the base `YCChoiceCard` grid gap, and the note `<p>` had `margin: 0`. Measured gap options → note box was **0px** at both viewports for helper states D1–D3 and error state D4.
- Fix in `fix/thyc-213-role-choice-gap` head `ad741fbdc31b1a1a02a2b5542b23456035277f17` (clean 2-file diff, +25/−1; no other CSS rules touched) (`src/modules/registration/components/RoleChoiceCard/styles.module.css`): `.card .options { display: grid; gap: 14px; }` and mobile `@media (max-width: 760px) { .card .options { gap: 12px; } }`. No markup, copy, colors, sizes or behavior changed. Added `styles.spec.ts` regression assertion.

## Measured result (DOM rect `note.top - grid.bottom` and computed styles)

| Viewport | State | Before `a0b3c138` | After `ad741fbd` | Target |
|---|---|---|---|---|
| 1440×900 | D1 unselected | gap 0px (computed options `display:block`, gap `10px` not applied; note margin-top `0px`) | gap **14px** (options `display:grid`, gap `14px`; note margin-top `0px`) | 14px |
| 1440×900 | D2 YL selected, unsaved | 0px | **14px** | 14px |
| 1440×900 | D3 saving | 0px | **14px** | 14px |
| 1440×900 | D4 POST error alert | 0px | **14px** | 14px |
| 390×844 | D1 unselected | 0px | **12px** | 12px |
| 390×844 | D2 YL selected, unsaved | 0px | **12px** | 12px |
| 390×844 | D3 saving | 0px | **12px** | 12px |
| 390×844 | D4 POST error alert | 0px | **12px** | 12px |

Unchanged layout checks (Before → After):

- Card 05 width 1092px desktop / 358px mobile; labels 96px high desktop (two columns) and 84px mobile (stacked); option label gap 12px desktop / 10px mobile; button 48px high (161.56px desktop D1, 328px mobile); no horizontal overflow.
- Card 05 height grows only by the added space: desktop 328.72px → 342.72px (+14px); mobile 412.7px → 424.7px (+12px).
- Other cards on step 1 (personal, address, church, identity) keep identical width, height, document top and padding radius before/after; only the page height below Card 05 grows by 14px desktop / 12px mobile.

## Environment and scope

- Before: production build (`pnpm build && pnpm start`) of `a0b3c1381b057cb9f31e702699dc0ebce474324a` served on `127.0.0.1:4470`.
- After: production build of `ad741fbdc31b1a1a02a2b5542b23456035277f17` served on `127.0.0.1:4471`.
- Synthetic local API stub (`api-server.mjs`, `127.0.0.1:18772`): mocked `POST /v1/auth/refresh`, `GET /v1/registration/profile` (empty draft), `GET /v1/registration/status` (Draft), `GET /v1/registration/yl-access` (unselected `member`, version 0), `POST /v1/registration/role` (delayed hang for D3; HTTP 500 `internal_error` for D4), reference/document/workshop/reservation empty fixtures. No real database, applicant data, or shared service touched.
- Browser: Playwright Chromium headless, `reducedMotion: reduce`, viewport 1440×900 and 390×844, full app page at `/`. Screenshots are viewport captures scrolled to Card 05; email shown is synthetic `synthetic.applicant@example.test`.
- D2 was reached by clicking the whole YL option label; D3 by clicking `บันทึกตัวเลือกบทบาท` while the stub held POST pending; D4 by triggering the stub HTTP 500 and waiting for the inline alert. Expected console message from the deliberate 500 is the only console error.
- The After build was rebuilt from the exact pushed head commit `ad741fbd` after the commit was created; screenshots and `measure.json` were captured against that build.

## Files

- `shots/before-*.png` and `shots/after-*.png` — 16 real-app screenshots (8 states × 2 viewports × Before/After).
- `measure.json` — per-shot DOM measurements: gap, computed styles, option/button sizes, other-card rects, console errors.
- `capture.mjs`, `api-server.mjs` — replay scripts.
- `logs/` — typecheck, lint (0 errors; 1 pre-existing warning `src/modules/staff/services/operations/index.ts`), ds:check, sitemap:check, full vitest (`test-clean-full.log`: 109 files / 953 tests passed), production build at the clean head `ad741fbd` (`build-after-ad741fbd.log`).
