# THYC-217 — Dev Result: Persistent applicant shell

**Status:** Ready for independent review (Vera / Mara). Vera CONDITIONAL follow-up addendum complete on the same SHA. PR open, not merged, not deployed. **No production code changed after Vera/Mara review started; tested SHA remains `9944f5a7f347db7eaee911d564e451b62abce1e0`.**

- **Tested Web commit (after):** `9944f5a7f347db7eaee911d564e451b62abce1e0` — branch `fix/thyc-217-persistent-applicant-shell`
- **Base:** `origin/main` `f43057de1cc689768ed4b780c82a18b33796643e` (before)
- **PR:** https://github.com/Thai-YC/registration-web/pull/143
- **API:** not changed (baseline `cd7a68b387e55e6bed80e205e07eabc26ed43330`)
- **Architecture direction:** Willment, `SHARED/THYC-217/architecture-direction.md`

## Result

Switching between the 5 applicant tabs (`/`, `/status`, `/messages`, `/help`, `/yl/groups`) and their child routes now keeps the same top bar, sidebar and mobile bottom tab bar DOM nodes. Only the content area changes. Session restore (`POST /v1/auth/refresh`) runs once per app entry; tab switches make zero refresh calls and never show "กำลังตรวจสอบเซสชัน…" or the login screen. `/help` stays public with the guest shell. Staff remains on its separate `StaffArea` and session stack. No API, DB, auth rule, permission, menu label, icon, layout or page logic was changed.

## Addendum — Vera CONDITIONAL follow-up (same SHA `9944f5a7`, no production code change)

New evidence scripts run against the same local production build of `9944f5a7` + THYC-59 synthetic fixture API on `127.0.0.1:8459`, Chromium headless (Playwright 1.65.1), no real API/DB/production. Addendum report: **16/16 checks passed** ([addendum/addendum-report.json](addendum/addendum-report.json)); AC3 timing evidence: ([addendum/ac3-timing.json](addendum/ac3-timing.json)). Scripts: [addendum/ac3-timing.mjs](addendum/ac3-timing.mjs), [addendum/verify-217-addendum.mjs](addendum/verify-217-addendum.mjs).

### 1) AC3 — heading and `aria-current` at the same timestamp (390×844, normal motion)

Script: `addendum/ac3-timing.mjs` (CDP `Page.startScreencast` frames with epoch-ms metadata + DOM sampled every `requestAnimationFrame` using `performance.timeOrigin + performance.now`). Transition: click "คู่มือ" from `/messages` → `/help`.

- **Result: no functional mismatch and no bug; no code change needed.** Across **101 rAF DOM samples**, `domMismatchCount = 0`: no sample showed `/help` guide content with `aria-current` still on `/messages`.
- First `/help` sample at epoch **`1798299807350.4` ms**: `path=/help`, `active=/help`, `heading="ขั้นตอนการสมัคร YC Camp"` all changed in the same rAF sample.
- Key frame at epoch **`1798299807364` ms (+13.6 ms after DOM commit)**: [addendum/ac3-frame-guide-visible-aria-current-help-390x844.png](addendum/ac3-frame-guide-visible-aria-current-help-390x844.png). In this frame the guide content is visible and the old "ข้อความ" tab color is still fading out. DOM samples immediately before (`…350.4`) and after (`…366.2`) this frame both report `path=/help` and **`aria-current="/help"`**.
- **Why the earlier mid-switch frame looked out of sync:** the existing `.navItem` color transition uses `--yc-motion-duration-fast` = **150 ms** (`navItemTransitionDuration: "0.15s"`). `aria-current` flips atomically with the content; the orange tab color then eases from old to new over 150 ms. The earlier frame was captured at the start of that visual color fade. Settled frame at **+180.6 ms** shows guide content + "คู่มือ" highlighted orange: [addendum/ac3-frame-guide-settled-390x844.png](addendum/ac3-frame-guide-settled-390x844.png).

### 2) AC4 — real retry click + YL success content + permissions

- **`/status` error → retry (real browser click, 390×844):** fixture forced `error` on `/v1/registration/status` (response **503**) showed alert "โหลดสถานะใบสมัครไม่สำเร็จ" and "ลองใหม่" button. Fixture reset to `normal`, then clicked the real "ลองใหม่" button: a second `GET /v1/registration/status` returned **200**, alert count became 0, Draft overview "ยังไม่ส่งใบสมัคร" rendered inside content, same `nav`/`main`/`brand` DOM nodes, `POST /v1/auth/refresh` remained 1. Screenshots: [addendum/ac4-status-error-before-retry-390x844.png](addendum/ac4-status-error-before-retry-390x844.png) → [addendum/ac4-status-after-retry-success-390x844.png](addendum/ac4-status-after-retry-success-390x844.png).
- **Why the old YL verify shots showed errors:** the THYC-59 fixture server does not implement `candidate-search` or group `endorsements` (returns 501), so the UI rendered its error state even though the shell checks passed. For this addendum those two endpoints were supplied as **synthetic success JSON via controlled browser route interception** (labelled synthetic; still not real API integration):
  - `POST /v1/yl/groups/59000000-0000-4000-8000-000000000002/candidate-search` → 1 synthetic candidate "สมชาย สังเคราะห์".
  - `GET /v1/yl/groups/59000000-0000-4000-8000-000000000002/endorsements` → 1 eligible member, 0 uploads, 0 documents.
- **YL success content inside shell (leader):** group page shows candidate row + "เพิ่ม" button + "จดหมายรับรองของกลุ่ม" link, **0 error alerts**; endorsement page shows church form, "ต้องกรอกชื่อในแบบฟอร์ม 1 คน", "ยังไม่มีไฟล์ที่อัปโหลดผ่าน YL", **0 error alerts**. Same `nav`/`main`/`brand` DOM nodes, refresh stays 1. Screenshots: [group 390](addendum/ac4-yl-group-tab-390x844.png) · [group 1440](addendum/ac4-yl-group-tab-1440x900.png) · [endorsement 390](addendum/ac4-yl-endorsement-from-group-390x844.png) · [endorsement 1440](addendum/ac4-yl-endorsement-from-group-1440x900.png).
- **Permission check (non-leader member, synthetic group response via route interception with `leaderId` = another member):** group page shows read-only notice "คุณเป็นสมาชิกในกลุ่มนี้ · ดูข้อมูลได้อย่างเดียว…", **no** candidate search section, **no** endorsement link, 0 error alerts ([addendum/ac4-yl-group-readonly-nonleader-390x844.png](addendum/ac4-yl-group-readonly-nonleader-390x844.png)); endorsement URL shows denied alert "สิทธิ์หรือเซสชันเปลี่ยนแปลง ไม่สามารถแสดงข้อมูลกลุ่มนี้ได้" with no form, shell/tab bar stays ([addendum/ac4-yl-endorsement-denied-nonleader-390x844.png](addendum/ac4-yl-endorsement-denied-nonleader-390x844.png)). Leader sees manage controls; non-leader sees read-only/denied. Existing permission logic was not modified.

### 3) AC5 — YL child routes entered from the real tab + reload (390×844 and 1440×900)

Start at `/status`, click the real "จัดการกลุ่ม" tab → `/yl/groups` (same shell nodes, refresh 1) → click "จดหมายรับรองของกลุ่ม" → `/yl/groups/[id]/endorsement` (same shell nodes, refresh 1) → click "กลับไปดูกลุ่ม" → `/yl/groups/[id]` (same shell nodes, refresh 1) → reload `/yl/groups/[id]` (refresh 2) → click endorsement link → reload `/yl/groups/[id]/endorsement` (refresh 3). On both reloads: one refresh per reload, active tab `/yl/groups`, shell visible, success content, 0 error alerts, no horizontal overflow. Checks passed on both viewports.

| Step | 390×844 screenshot | 1440×900 screenshot |
| --- | --- | --- |
| `/yl/groups/[id]` entered via back link (in-app) | [ac5-yl-group-id-from-real-link-390x844.png](addendum/ac5-yl-group-id-from-real-link-390x844.png) | [ac5-yl-group-id-from-real-link-1440x900.png](addendum/ac5-yl-group-id-from-real-link-1440x900.png) |
| `/yl/groups/[id]` after reload (refresh 2) | [ac5-yl-group-id-after-reload-390x844.png](addendum/ac5-yl-group-id-after-reload-390x844.png) | [ac5-yl-group-id-after-reload-1440x900.png](addendum/ac5-yl-group-id-after-reload-1440x900.png) |
| `/yl/groups/[id]/endorsement` after reload (refresh 3) | [ac5-yl-endorsement-after-reload-390x844.png](addendum/ac5-yl-endorsement-after-reload-390x844.png) | [ac5-yl-endorsement-after-reload-1440x900.png](addendum/ac5-yl-endorsement-after-reload-1440x900.png) |

### 4) Known behavior — `/status` content area blank ~300 ms on first cold switch (not an AC failure)

On the local production build, the first cold switch to `/status` shows about 300 ms of blank **content area** while the code-split `ApplicationStatusPage` chunk loads. The top bar, sidebar and mobile bottom tab bar remain mounted, visible and clickable during this time; the existing loading skeleton then appears inside the content area. This is pre-existing `core/loadable` chunk-fallback behavior, unchanged in THYC-217 (page internals are out of scope). Recorded here as known behavior, not as an AC failure.

### What changed

- Moved all applicant/YL route adapters into `src/app/(applicant)/` with one `layout.tsx` owning `ApplicantSessionProvider` + `ApplicantShell`. URLs are unchanged. Deleted the nested `src/app/messages/layout.tsx` and `src/client/SupportApp`.
- `src/modules/auth/contexts/ApplicantSession/index.tsx` — one `useAuthFlow()` per app entry shared through context, with sign-out routed through the mounted page's guard.
- `src/client/ApplicantShell/index.tsx` — render-in-place gate (checking / `LoginPage` / guest shell on `/help` / `AppShell` with account), owns the one `AppShell` and wraps `<SupportSessionContext.Provider value={flow.handleExpired}>`.
- `src/common/contexts/SignOutGuard/index.tsx` — keeps the registration editor's unsaved-changes confirmation when the shared shell's sign-out button is pressed.
- Content-only adapters: `client/App`, `client/StatusApp`, `client/EndorsementsApp`, `client/DelegatedWorkshopsApp`, `RegistrationEditor` (inner `YC27Scope data-step` kept, inner `<main>` became `<div>`), `ApplicantGuide` (content only). Messages pages use `modules/support/components/ApplicantPageFrame` for the existing content padding frame.
- Docs: `docs/app-sitemap.md` (new persistent shell section + updated links), `docs/applicant-status-page.md`, `docs/application-submission.md`, `docs/yc27-editorial-design-system.md`.
- Tests updated for the new composition + new `src/client/ApplicantShell/index.spec.tsx` (16 tests: mount count = 1, same DOM nodes, refresh once, immediate `aria-current`, loading inside content, child routes, back/forward, Strict Mode, expiry, sign-out guard, login gate for all protected routes, public `/help` guest shell with real guide, post-login state).

### Gates on tested SHA `9944f5a7`

| Command | Result |
| --- | --- |
| `pnpm typecheck` | PASS, no errors |
| `pnpm lint` | PASS, 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`, untouched) |
| `pnpm test` | PASS, 110 files / 981 tests + tooling eslint & ux specs |
| `pnpm sitemap:check` | PASS, 31 routes, 89 local links |
| `pnpm build` | PASS (Next 16.3.0; all applicant, YL, Staff routes present) |

Logs: [logs/typecheck.log](logs/typecheck.log), [logs/lint.log](logs/lint.log), [logs/test.log](logs/test.log), [logs/sitemap.log](logs/sitemap.log), [logs/build.log](logs/build.log), [logs/gates-summary.txt](logs/gates-summary.txt).

## Automated browser evidence (real local production builds)

- Before: production build of `origin/main f43057de` on `127.0.0.1:3059`.
- After: production build of `9944f5a7` on `127.0.0.1:3059`.
- API: deterministic THYC-59 synthetic fixture on `127.0.0.1:8459` (no real API, DB or production). Support ticket responses were provided by browser route interception because the fixture server lacks `/v1/registration/tickets`. The OTP login flow used a browser Turnstile stub so the real form could complete with the fixture OTP.
- Browser: Chromium headless (Playwright 1.65.1), locale th-TH, timezone Asia/Bangkok. Screenshots use reduced motion; videos use normal motion.

### Measured before / after (`probe-shell.mjs`, 8 tab transitions per viewport)

| Metric | Before `f43057de` | After `9944f5a7` |
| --- | --- | --- |
| `AppShell` nav/brand/main same DOM node on tab switch | false on 7/7 switches (390×844 and 1440×900) | true on 7/7 switches (both viewports) |
| "กำลังตรวจสอบเซสชัน…" seen during switch | yes on 7/7 switches | never |
| `POST /v1/auth/refresh` on cold entry | 1 | 1 |
| `POST /v1/auth/refresh` during 7 tab switches | 6 (1 per protected tab entry; `/help` 0) | 0 |
| Total refresh calls over the 8-tab pass | 7 | 1 |
| Active `aria-current="page"` latency after click (local production build) | updates only after new route shell mounts | 2.1–13.9 ms across both viewports |
| Back / forward over `/status` ↔ `/messages` | new shell each route | same nav/main node, correct active tab, refresh stays 1 |

Raw probe data: [before/probe-before.json](before/probe-before.json), [after/probe-after.json](after/probe-after.json).

### End-to-end browser verification — 39/39 checks passed

Scripts: [verify-217.mjs](scripts/verify-217.mjs), [probe-shell.mjs](scripts/probe-shell.mjs), [record-video.mjs](scripts/record-video.mjs). Full report: [verify/verify-report.json](verify/verify-report.json).

| AC | Real-app checks that passed |
| --- | --- |
| AC1 | Same nav, brand and main DOM nodes across all 5 tabs on 390×844 and 1440×900; unit test AppShell mount count = 1. |
| AC2 | Cold entry 1 refresh; zero during all tab switches; no session-check text or login form observed on any switch; after real OTP login at `/status`, tab switch made no extra refresh. |
| AC3 | Tab bar visible and clickable while `/status` data is held loading (clicked `/help` successfully); active `aria-current` updated in 2.1–13.9 ms on the existing node; no `.main pageIn` replay in after video frame (before frame shows faded re-animation). |
| AC4 | Loading, error + retry, and empty states render inside `<main>` while shell stays; `/messages` thread and YL group + endorsement routes render inside the same shell. |
| AC5 | Cold load + reload of `/`, `/status`, `/messages`, `/messages/[id]`, `/help`, `/yl/groups` each restored once per entry (first=1, after reload=2), correct active tab, no overflow; back/forward same shell; anonymous protected `/status` shows login at `/status`, real OTP login lands on `/status` ready with shell; `/help` guest shell; Staff login + dashboard works with 0 applicant refresh calls. |
| AC6 | typecheck, lint, unit tests, sitemap, build pass; before/after screenshots + clips attached; independent review pending. |

## Dev Result — Before / After (real app screenshots, synthetic data)

All screenshots below are from the real local production builds, not mockups. Left = BEFORE `f43057de`, right = AFTER `9944f5a7`.

| Route / state | Viewport | Before | After | Observed change |
| --- | --- | --- | --- | --- |
| `/status` after tapping "สถานะ" from `/`; signed-in synthetic applicant, settled state | 390×844 | ![before status 390](before/before-02-status-390x844.png)<br>**BEFORE · `/status` · 390×844 · Web f43057de** | ![after status 390](after/after-02-status-390x844.png)<br>**AFTER · `/status` · 390×844 · Web 9944f5a7** | Before: new AppShell mounted, refresh +1, session-check shown. After: same shell nodes, refresh 0, no session-check, tab active. |
| `/messages` after tapping "ข้อความ" from `/status`; synthetic inbox | 390×844 | ![before messages 390](before/before-03-messages-390x844.png)<br>**BEFORE · `/messages` · 390×844 · Web f43057de** | ![after messages 390](after/after-03-messages-390x844.png)<br>**AFTER · `/messages` · 390×844 · Web 9944f5a7** | Before: shell remount + refresh +1. After: same shell, refresh 0, inbox content inside content area. |
| `/help` after tapping "คู่มือ" from `/messages`; signed-in applicant | 1440×900 | ![before help 1440](before/before-04-guide-1440x900.png)<br>**BEFORE · `/help` · 1440×900 · Web f43057de** | ![after help 1440](after/after-04-guide-1440x900.png)<br>**AFTER · `/help` · 1440×900 · Web 9944f5a7** | Before: sidebar/nav remounted, session-check. After: same sidebar/nav DOM, guide renders immediately; account email visible. |
| `/yl/groups` after tapping "จัดการกลุ่ม" from `/help`; signed-in applicant | 1440×900 | ![before groups 1440](before/before-05-groups-1440x900.png)<br>**BEFORE · `/yl/groups` · 1440×900 · Web f43057de** | ![after groups 1440](after/after-05-groups-1440x900.png)<br>**AFTER · `/yl/groups` · 1440×900 · Web 9944f5a7** | Before: shell remount + refresh +1. After: same shell, refresh 0, "จัดการกลุ่ม" active. |
| Back to `/` from `/status`; signed-in applicant registration editor | 1440×900 | ![before application 1440](before/before-08-application-again-1440x900.png)<br>**BEFORE · `/` · 1440×900 · Web f43057de** | ![after application 1440](after/after-08-application-again-1440x900.png)<br>**AFTER · `/` · 1440×900 · Web 9944f5a7** | Before: shell remount + refresh +1. After: same shell, refresh 0, editor content unchanged. |
| Mid-switch frame during `/messages` → `/help` on mobile (extracted from the WebM clips at the same timestamp) | 390×844 | ![before during](during/during-switch-before-390x844.png)<br>**BEFORE · mid-switch guide · 390×844 · Web f43057de** | ![after during](during/during-switch-after-390x844.png)<br>**AFTER · mid-switch guide · 390×844 · Web 9944f5a7** | Before: guide content visibly faded/translated as `.main pageIn` replays on the remounted shell. After: guide fully opaque; `pageIn` runs only on initial app mount. |
| `/status` content loading while `/v1/registration/status` is held pending (shell stays mounted) | 390×844 | n/a (same loading state existed before inside remounted page) | ![after status loading](verify/content-loading-390x844-status.png)<br>**AFTER · `/status` loading · 390×844 · Web 9944f5a7** | Skeleton renders only inside content; top bar + bottom tab bar stay visible and clickable (verified click to `/help` succeeded). |
| `/status` error + retry inside content | 390×844 | n/a | ![after status error](verify/content-error-390x844-status.png)<br>**AFTER · `/status` error · 390×844 · Web 9944f5a7** | Error alert + retry button stay inside content; shell remains. |
| `/status` after anonymous deep link → login at the same URL (before login) | 390×844 | n/a | ![anon status login](verify/gate-login-390x844-status.png)<br>**AFTER · `/status` anonymous login gate · 390×844 · Web 9944f5a7** | Anonymous visitor sees login at `/status`, no applicant shell. After real OTP form with stubbed Turnstile, same URL renders `/status` with shell and no extra refresh. |
| `/help` anonymous guest shell | 1440×900 | n/a | ![guest help](verify/gate-guest-help-1440x900.png)<br>**AFTER · `/help` guest · 1440×900 · Web 9944f5a7** | Guide renders immediately without login; nav visible, no account/sign-out. |
| Staff `/staff` after Staff login (regression) | 1440×900 | n/a | ![staff dashboard](verify/staff-regression-1440x900.png)<br>**AFTER · `/staff` · 1440×900 · Web 9944f5a7** | Staff login + dashboard unchanged; no applicant nav; 0 calls to `/v1/auth/refresh`. |

### Tab-switch clips (real app, Chromium, 390×844, WebM)

- Before `f43057de`: [video/switch-before-390x844.webm](video/switch-before-390x844.webm) — switching `/` → `/status` → `/messages` → `/help` → `/status` → `/` → `/yl/groups`.
- After `9944f5a7`: [video/switch-after-390x844.webm](video/switch-after-390x844.webm) — same click sequence; top/bottom bars never remount.

## What was not tested / limitations

- Local production builds plus the synthetic THYC-59 fixture API only. No real API, database, email, Turnstile service, or production environment was used; no merge or deploy was performed.
- Support inbox/thread payloads are synthetic responses injected in the browser because the fixture server does not implement `/v1/registration/tickets`. The real support API contract was not exercised here (existing support unit tests cover page behaviour).
- Addendum YL success and permission evidence uses synthetic JSON injected in the browser for endpoints the fixture server does not implement (`candidate-search`, group `endorsements`) and a synthetic non-leader group response. Those addendum shots are not real API integration; the real API was not changed or exercised.
- Login form completion used a browser Turnstile stub (fixture OTP `654321`); real Cloudflare Turnstile and real email delivery were not exercised.
- Chromium headless only (screenshots at 390×844 and 1440×900); no real iPhone/Safari, no Firefox/WebKit run. Videos are mobile only; desktop is covered by screenshots and DOM measurements.
- First cold switch to `/status` shows about 300 ms of blank content area while the code-split `ApplicationStatusPage` chunk loads; the top bar and bottom tab bar remain mounted, visible and clickable, and the loading skeleton then appears inside the content area. This chunk fallback was pre-existing in `core/loadable` and was left unchanged because page internals are out of scope for this layout/session ticket.
- Staff regression was a login + dashboard smoke only (plus existing unit tests); deep Staff CRUD/upload/report flows were not re-run in the browser.
- 401-triggered access-token recovery and cross-tab logout were not re-driven in the browser beyond the existing unit tests for session expiry/logout; the real client single-flight refresh code was not modified.
- Geolocation/network throttling was not simulated; refresh counts were measured against the local fixture with normal local latency.
