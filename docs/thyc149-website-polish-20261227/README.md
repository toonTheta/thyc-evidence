# THYC-149 — Before/After local production-build evidence

- **Card:** THYC-149 · **Before:** `origin/main` `09d768c3207303a113e0b87e9ed0c812400b30ee` · **After tested commit:** `7b65a7087a2d2569feee031a7635670ba136c785`
- **Scope:** homepage `/` default Astro production build (`PUBLIC_ROOT_PAGE` default), local static servers only; no production API/DB or deploy. State captures use Playwright fixed clocks (synthetic time only) to exercise real browser-side status code.
- **Handoff:** Mise v3 final `Shared/THYC-website-polish-20261227/` (`DESIGN-DELTA.md` sha256 `f197419a…`, `after.css` sha256 `74de7c80…`); confirmed poster facts applied (fee 1,500 บาท, window 4 Jan–4 Apr 2027, venue Avana Bangkok Hotel + Thai alias, 3 speakers / 10 workshops, eligibility รอยืนยัน, URL null).
- **Screenshots:** 20 PNGs in `screenshots/` (DPR 1, 1440×900 and 390×844), captions in [captions.md](captions.md).
- **Raw data:** `before-metrics.json`, `after-metrics.json`, `measurements.json`, `logs/`; reproducible script `scripts/capture-evidence.mjs`.

## Checks (119/119 evidence assertions PASS)

- **Before capture:** baseline shows old `Youth Challenge 2027 กำลังจะเปิดรับสมัคร` and `วันเปิดรับสมัครจะแจ้งให้ทราบอีกครั้ง`; no `#before-applying` section; no horizontal overflow at 1440/390; fonts loaded.
- **After states:** 3 fixed-clock states × 2 viewports; all pass status, exact badge/action copy, disabled pending button, content, fonts, spacing, alignment, contrast, touch targets, above-fold, zero overflow, zero JS errors and zero bad responses.
- **Confirmed facts:** 1–4 May 2027; `โรงแรม Avana Bangkok Hotel กรุงเทพฯ` + `ชื่อเดิม: โรงแรมเอวาน่า บางนา`; application window `4 มกราคม – 4 เมษายน 2027`; fee `1,500 บาท`; eligibility `รอยืนยัน` + existing note; `3 วิทยากรหลัก · 10 Workshop`; no time or old “will announce” copy; no registration/apply URL in hero/pre-apply; URL remains null.
- **Status boundaries (production After build):**
  - `2027-01-03T23:59:59+07:00` → `upcoming`; badge `เปิดรับสมัคร 4 มกราคม 2027`; action `เปิดรับสมัคร 4 มกราคม 2027`; button `ลิงก์สมัครรอยยืนยัน` (disabled).
  - `2027-01-04T00:00:00+07:00` → `open`; badge `เปิดรับสมัครถึง 4 เมษายน 2027`; action `เปิดรับสมัครถึง 4 เมษายน 2027`; button `ลิงก์สมัครรอยยืนยัน` (disabled).
  - `2027-04-04T23:59:58+07:00` → `open`; badge `เปิดรับสมัครถึง 4 เมษายน 2027`; action `เปิดรับสมัครถึง 4 เมษายน 2027`; button `ลิงก์สมัครรอยยืนยัน` (disabled).
  - `2027-04-04T23:59:59+07:00` → `closed`; badge `ปิดรับสมัครแล้ว`; action `ปิดรับสมัครแล้ว`; button `ปิดรับสมัครแล้ว` (disabled).
- **Visitor timezone:** `America/New_York` at `2027-01-04T00:00:00+07:00` → `open` (`เปิดรับสมัครถึง 4 เมษายน 2027`); at `2027-04-04T23:59:59+07:00` → `closed` (`ปิดรับสมัครแล้ว`).
- **Keyboard/focus (390×844):** Tab → `.launch-cta` with `3px solid rgb(56, 126, 231)` outline; Enter opens `#before-applying`; reload + Tab Tab → `.launch-secondary` with same focus ring; Enter opens `#history`. H1 count 1 (`ขอทรงใช้ข้า`), H2s include the four section headings.
- **Contrast:** After min **5.39:1** across measured text selectors at both viewports (`launch-opening strong` and `preapply-tag`, orange-ink on cream); Before min 5.45:1. All key text ≥ WCAG AA 4.5:1.
- **No horizontal overflow:** After `scrollWidth - innerWidth = 0` in all 6 state/viewport captures; Before 0 at both viewports.

## Padding & alignment (computed CSS px)

| Section | Before 1440 | After 1440 | Before 390 | After 390 |
|---|---|---|---|---|
| Hero | 142px / 48px (inline 24px/24px) | 88px / 64px (inline 24px/24px) | 100px / 30px (inline 20px/20px) | 56px / 48px (inline 20px/20px) |
| Pre-apply (new) | n/a (no section) | 88px / 88px (inline 0px/0px) | n/a (no section) | 64px / 64px (inline 0px/0px) |
| Speakers hero | 62px / 60px (inline 0px/0px) | 72px / 64px (inline 0px/0px) | 40px / 32px (inline 0px/0px) | 48px / 40px (inline 0px/0px) |
| Speakers workshops | 56px / 75px (inline 24px/24px) | 64px / 88px (inline 24px/24px) | 32px / 52px (inline 20px/20px) | 44px / 56px (inline 20px/20px) |
| History | 56px / 88px (inline 0px/0px) | 88px / 88px (inline 0px/0px) | 40px / 58px (inline 0px/0px) | 64px / 64px (inline 0px/0px) |
| Contact | 64px / 80px (inline 0px/0px) | 80px / 88px (inline 0px/0px) | 42px / 64px (inline 0px/0px) | 56px / 64px (inline 0px/0px) |
| Footer | 34px / 28px (inline 0px/0px) | 40px / 32px (inline 0px/0px) | 34px / 28px (inline 0px/0px) | 36px / 28px (inline 0px/0px) |

- **Alignment:** After content left edge is `x=120` at 1440 and `x=20` at 390 for pre-apply board/container, speakers, history, contact and footer; Before varied (hero 142px top, contact left 96px, etc.).
- **Touch targets After:** CTA 54px/52px; secondary 44px; pending button 49px at both viewports.

## Repo verification logs (tested commit `7b65a70`)

- `logs/unit.log`: `npm run test:unit` — 3 test files, 19 tests passed.
- `logs/e2e.log`: `npm run test:e2e` — 17 Playwright tests passed (includes fixed-clock boundaries at 3 Jan 23:59:59, 4 Jan 00:00:00, 4 Apr 23:59:58, 4 Apr 23:59:59 +07:00, America/New_York timezone, keyboard/focus, spacing/contrast/overflow).
- `logs/check.log`: `npm run check` — 37 files, 0 errors, 0 warnings, 0 hints.
- `logs/lint.log`: `npm run lint` — PASS.
- `logs/build.log`: `npm run build` — 3 static pages built (`/`, `/register/`, `/404.html`, `/robots.txt`).
- `logs/capture-evidence.log`: evidence script — 119/119 checks passed, 20 screenshots.

## Note on copy

Per Gordon’s clarification, confirmed poster facts and the exact status copy were applied over stale v2/v3 mockup wording: before open `เปิดรับสมัคร 4 มกราคม 2027`, during `เปิดรับสมัครถึง 4 เมษายน 2027`, closed `ปิดรับสมัครแล้ว`. Hero/quick-facts/board structure follows Mise v3.

**Open facts (unchanged):** eligibility/age, schedule, sponsor, registration URL, YouTube ID remain pending; no QR URL invented; no deploy/merge/Jira edits.
