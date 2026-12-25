# THYC-206 Web evidence

- Card: [THYC-206](https://siradanai.atlassian.net/browse/THYC-206) — reduce repeated copy and fix spacing across the five applicant YC27 pages.
- Tested commit: `5663fc4e8fe5072afc69e53bcedbb966e446dcc2` (`fix/thyc-206-applicant-copy-spacing`).
- SHA note: `21fd764a` set the mobile `/messages` filter gap to 8px for Vera's V5 finding; final tested commit `5663fc4e` keeps that exact CSS and only fixes the new test matcher for the project's TypeScript target.
- Base: `35e999b7` (`origin/main`, includes THYC-205 copy toast; THYC-204 consent rules preserved).
- Baseline screenshots: `020a8efe` local production build.
- Design reference: Vera round-2 pass using Framer A `tzrKgL1_Q` and `Shared/THYC-206/after/` 18:04 images. The 17:48 spec document was treated as outdated. Real app shell, menu, tabs, role permissions and logout are kept; the mock ERY/avatar shell and sample code are not copied.
- Scope note (THYC-179): the old 4-filter bar of 464px inside a 351px slot is tracked as a separate bug. THYC-206 only changes the mobile filter layout to a 2×2 grid inside the content width and does not touch filter logic or permissions.
- Build/runtime: Next.js 16.3.0 local production builds (`next start`), Chromium + WebKit, 1440×900 and 390×844, `th-TH`, `Asia/Bangkok`.
- Data: **local seeded Postgres (127.0.0.1:55692) + local synthetic APIs (127.0.0.1:18193/18206)**. Synthetic `@example.test` accounts only; email/date are blurred in screenshots. No Production/real applicant data/API/DB/storage/permission changes.

## Verification summary — 138/138 browser checks PASS

| AC | Result | Measured evidence (tested `5663fc4e`) |
| --- | --- | --- |
| V1 `/` | PASS | Kicker `Youth Challenge 2027`, H1 `มารู้จักกันอีกนิดนะ`, no duplicate step-summary line and no old intro/helper `ระบบสร้างให้อัตโนมัติ อ่านได้อย่างเดียว`. Reference card keeps real 10-digit code `0000000099` (synthetic account), copy button 320×54 desktop/mobile Enter copies exact code and shows one success toast. Mobile first-name input y=642, bottom=692 (≤844); desktop bottom=650 (≤900). Field wrapper gaps 16px vertical / 20px horizontal desktop, 16px both mobile; card groups 20px. Mobile footer shortcut links 44px high, gaps 8px. Allergy hint, 13-digit ID legal text, consent and disabled next-button rules remain. No tap target <44px, no horizontal overflow. |
| V2 `/status` | PASS | Draft shows `ยังไม่ส่งใบสมัคร` once, heading `ขั้นต่อไป: กรอกข้อมูลทั่วไป`, message starts `เริ่มจากกรอกข้อมูลทั่วไปให้ครบ` and has no `กดส่ง` / old `ขั้นต่อไป: ส่งใบสมัคร`; primary link `ไปกรอกข้อมูลทั่วไป` → `/`; wait-YL banner once + 14-day condition; 0 `รอตรวจ` labels; 3 `ยังไม่พร้อม` items; separate `หลังส่งใบสมัคร` card. Submitted regression keeps real `ส่งแล้ว รอ Staff ตรวจ`, review cards and `รอตรวจ` labels unchanged. Status page only issued GET requests; no tap target <44px; no horizontal overflow. |
| V3 `/messages` | PASS | Empty state has exactly one `＋ เปิดคำถามใหม่` button (162×52 desktop, 162×54 mobile). Removed body sentence; privacy note `ข้อความของคุณเป็นส่วนตัว` + `ดูคำถามที่พบบ่อย →` kept. Four filters (`ทั้งหมด 0`, `รอทีมงานตอบ 0`, `รอคุณตอบกลับ 0`, `ปิดแล้ว 0`) are visible in 2×2 mobile grid with no internal overflow (`clientWidth 352 = scrollWidth 352`) and Chromium + WebKit; desktop single bar `1090=1090`; page `scrollWidth 390/1440` with no overflow. Mobile filter buttons are 168×44 and measured **8px horizontal and 8px vertical gaps** (computed row/column gap 8px) in both Chromium and WebKit. All filters selectable/hit-testable, one button, 0 POST while browsing; Enter opens modal, Escape closes, no POST. |
| V4 `/help` + `/yl/groups` | PASS | Help has 3 applicant steps in order (`ข้อมูลทั่วไป`, `เลือก Workshop 2 อันที่สนใจ`, `ใบเสร็จสมัครค่าย`), separate `หลังส่งแล้ว: รอการยืนยัน` band (no step number, 14-day approval from first seat reservation), all 8 FAQs including endorsement, duplicate kickers/aside/route card removed, 20px grid/FAQ/after-band gaps, footer buttons `กลับไปสมัคร YC Camp →` and `ข้อความถึงทีมงาน` 52px high. Groups member: eyebrow `พื้นที่ผู้สมัคร`, H1 `กลุ่มของฉัน`, empty `ยังไม่ได้เข้ากลุ่ม` + YL hint, no `พื้นที่ YL`, no create/management controls; YL keeps management controls; member-with-group read-only with no management; shell menu/5 tabs/role permissions/logout kept. |
| V5 a11y / spacing | PASS | Tab audit on `/`, `/status`, `/messages`, `/help`, `/yl/groups` at both viewports: 0 missing focus rings, 0 controls obscured by fixed/sticky chrome (including date input internal focus segments). Enter toggles FAQ `<summary>` open/closed; Enter opens new-question dialog and Escape closes. `/messages` mobile 2×2 filter gaps measured 8px horizontal and 8px vertical in Chromium + WebKit, targets 44px high and ≥168×44, no internal/page overflow. 0 interactive targets <44px; no horizontal page overflow. |

## Automated checks

- `pnpm test`: **105 test files, 879 tests passed** (includes tooling 8 + 11 tests).
- `pnpm typecheck`: passed. `pnpm lint`: 0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts`. `pnpm ds:check`: 5 passed. Production build fixed + baseline passed.
- Browser verification script: **138/138 checks passed**; full measurements in `evidence.json` and `manifest.json` in this folder (new V5 check: 390×844 filter button gaps ≥8px both axes in Chromium + WebKit).

## Screenshots

All files are real app renders from local synthetic APIs. Viewport shots are exact 1440×900 or 390×844; `-full` files are full-page captures (fixed mobile nav repeats as a capture artifact).

### Before — baseline `020a8efe`

- `before-root-1440x900.png`, `before-root-390x844.png` — `/` empty applicant; old long intro/reference/church copy; mobile first name below first fold.
- `before-status-draft-1440x900.png`, `before-status-draft-390x844.png` — `/status` Draft; repeated `ยังไม่ส่งใบสมัคร` + `รอตรวจ` review cards.
- `before-messages-empty-1440x900.png`, `before-messages-empty-390x844.png` — `/messages` empty; duplicate new-question buttons and mobile filter bar overflow.
- `before-help-1440x900.png`, `before-help-390x844.png` — `/help`; 4-step route mixing waiting and duplicate headings.
- `before-groups-member-1440x900.png`, `before-groups-member-390x844.png` — `/yl/groups`; member page labelled `พื้นที่ YL`.

### After — tested `5663fc4e`

- `after-root-1440x900.png`, `after-root-390x844.png` — `/` concise header/reference/church copy; real shell, 10-digit code + copy, first name visible on mobile.
- `after-root-footer-1440x900.png`, `after-root-footer-390x844.png` — `/` footer shortcuts: 44px targets, 8px gaps, bottom nav intact.
- `after-status-draft-1440x900.png`, `after-status-draft-390x844.png` — `/status` Draft next step `กรอกข้อมูลทั่วไป`, no submit invitation, single wait-YL + 14-day banner.
- `after-status-after-submit-1440x900.png`, `after-status-after-submit-390x844.png` — `/status` Draft `หลังส่งใบสมัคร` + next-steps/workshop sections.
- `after-status-submitted-1440x900.png`, `after-status-submitted-390x844.png` — `/status` Submitted regression; real review cards kept.
- `after-messages-empty-1440x900.png`, `after-messages-empty-390x844.png` — `/messages` single empty-state button, 2×2 mobile filters with 8px gaps both axes, privacy notice retained.
- `after-messages-webkit-1440x900.png`, `after-messages-webkit-390x844.png`, `after-messages-webkit-modal-390x844.png` — Safari/WebKit filters and modal (not submitted).
- `after-help-1440x900.png`, `after-help-390x844.png` — `/help` top: 3 steps, FAQ chips, after-submit band visible in full captures.
- `after-help-faq-1440x900.png`, `after-help-faq-390x844.png`, `after-help-bottom-1440x900.png`, `after-help-bottom-390x844.png` — `/help` FAQ 8 items + two footer buttons (52px).
- `after-groups-member-1440x900.png`, `after-groups-member-390x844.png` — `/yl/groups` member empty view, no YL label, no create button.
- `after-groups-yl-1440x900.png`, `after-groups-yl-390x844.png`, `after-groups-member-with-group-1440x900.png`, `after-groups-member-with-group-390x844.png` — YL management controls kept; member-with-group read-only.

## Limitations

- Browser runs use local synthetic APIs/seed data, not Production; role/permission/error states are simulated.
- GitHub CI is subject to the account billing/spending-limit issue seen on earlier PRs; local clean checks are the executed evidence unless Actions actually runs.
- No merge, deploy or Jira closure performed. Awaiting Vera verification of V3/V5 on final SHA `5663fc4e` and independent review.
