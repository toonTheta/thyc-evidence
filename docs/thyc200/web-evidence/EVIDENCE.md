# THYC-200 — Staff session false sign-out evidence

- Repo / PR: Thai-YC/registration-web PR #128
- Tested fix SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`
- Baseline SHA: `76a702db2784cebd610c02f765b662084b792b40`
- Stack: isolated local synthetic PostgreSQL + registration-api `ea77072` + production Web build; synthetic `test-finance-only` account only. No Production data or credentials.
- All captures are unmodified viewport PNGs with exact dimensions 1440×900 or 390×844, device scale factor 1.

## Owner-approved Chrome evidence (2026-12-25)

The Owner approved using real Chrome in place of genuine Safari app screenshots for THYC-200 (relayed via Gordon on 2026-12-25). Captured with **Google Chrome 159.0.8154.113** via Playwright `chromium.launch({ channel: "chrome", headless: true })` using an ephemeral Playwright profile. No personal Chrome or Safari profile was used.

**Method note:** Playwright keeps automated pages foreground/visible, so the stale-tab step dispatches `document.dispatchEvent(new Event("visibilitychange"))` while `document.visibilityState === "visible"` and does **not** dispatch `focus`. Tab B opens `/staff` while logged out; Tab A logs in with synthetic `test-finance-only` in the same browser context; then Tab B receives `visibilitychange`. Before: Tab B stays on `/staff/login?returnTo=%2Fstaff&notice=expired` with no revalidation requests. After: Tab B revalidates via `GET /v1/staff/auth/session` 401 → `POST /v1/staff/auth/refresh` 200 → session 200 and recovers to `/staff` dashboard.

### BEFORE — baseline `76a702db`

**1. Desktop 1440×900 · fresh `/staff/login`**

- Page: `/staff/login`
- Status: signed out on Staff sign in, wrongly showing “Staff session ended. Please sign in again.”
- Viewport: 1440×900 · Browser: Chrome 159.0.8154.113 · Tested SHA: `76a702db2784cebd610c02f765b662084b792b40`

![BEFORE desktop 1440x900 fresh /staff/login shows false Staff session ended notice, Chrome 159](chrome-before-desktop-1440x900-fresh-login.png)

**2. Desktop 1440×900 · stale Staff tab after `visibilitychange`**

- Page: `/staff/login?returnTo=%2Fstaff&notice=expired`
- Status: still on Staff sign in with false “Staff session ended. Please sign in again.”; zero revalidation requests after another tab logged in
- Viewport: 1440×900 · Browser: Chrome 159.0.8154.113 · Tested SHA: `76a702db2784cebd610c02f765b662084b792b40`

![BEFORE desktop 1440x900 stale Staff tab after visibilitychange stays on Staff sign in with false notice, Chrome 159](chrome-before-desktop-1440x900-stale-tab.png)

**3. Mobile 390×844 · fresh `/staff/login`**

- Page: `/staff/login`
- Status: signed out on Staff sign in, wrongly showing “Staff session ended. Please sign in again.”
- Viewport: 390×844 · Browser: Chrome 159.0.8154.113 · Tested SHA: `76a702db2784cebd610c02f765b662084b792b40`

![BEFORE mobile 390x844 fresh /staff/login shows false Staff session ended notice, Chrome 159](chrome-before-mobile-390x844-fresh-login.png)

**4. Mobile 390×844 · stale Staff tab after `visibilitychange`**

- Page: `/staff/login?returnTo=%2Fstaff&notice=expired`
- Status: still on Staff sign in with false notice; zero revalidation requests after another tab logged in
- Viewport: 390×844 · Browser: Chrome 159.0.8154.113 · Tested SHA: `76a702db2784cebd610c02f765b662084b792b40`

![BEFORE mobile 390x844 stale Staff tab after visibilitychange stays on Staff sign in with false notice, Chrome 159](chrome-before-mobile-390x844-stale-tab.png)

### AFTER — fix `8868a1d7`

**5. Desktop 1440×900 · fresh `/staff/login`**

- Page: `/staff/login`
- Status: signed out page with no “Staff session ended. Please sign in again.” notice
- Viewport: 1440×900 · Browser: Chrome 159.0.8154.113 · Tested SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`

![AFTER desktop 1440x900 fresh /staff/login has no false notice, Chrome 159](chrome-after-desktop-1440x900-fresh-login.png)

**6. Desktop 1440×900 · stale Staff tab after `visibilitychange`**

- Page: `/staff`
- Status: recovered automatically as authenticated `test-finance-only` Staff dashboard, no false notice; revalidated through session/refresh
- Viewport: 1440×900 · Browser: Chrome 159.0.8154.113 · Tested SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`

![AFTER desktop 1440x900 stale Staff tab after visibilitychange recovers to /staff dashboard as test-finance-only, Chrome 159](chrome-after-desktop-1440x900-stale-tab.png)

**7. Mobile 390×844 · fresh `/staff/login`**

- Page: `/staff/login`
- Status: signed out page with no false notice
- Viewport: 390×844 · Browser: Chrome 159.0.8154.113 · Tested SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`

![AFTER mobile 390x844 fresh /staff/login has no false notice, Chrome 159](chrome-after-mobile-390x844-fresh-login.png)

**8. Mobile 390×844 · stale Staff tab after `visibilitychange`**

- Page: `/staff`
- Status: recovered automatically to authenticated Staff dashboard (`พื้นที่ทีมงาน · ฝ่ายการเงิน`), no false notice; mobile navigation collapses the account label into “เพิ่มเติม”, while desktop check shows `test-finance-only`
- Viewport: 390×844 · Browser: Chrome 159.0.8154.113 · Tested SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`

![AFTER mobile 390x844 stale Staff tab after visibilitychange recovers to authenticated /staff dashboard, Chrome 159](chrome-after-mobile-390x844-stale-tab.png)

Capture checks: `chrome-capture-before.json` (8/8 expected checks) and `chrome-capture-after.json` (13/13 checks).

## Earlier Playwright WebKit 27.2 evidence (1486×1118)

Retained as earlier reproduction on Playwright WebKit 27.2 (same WebKit version shipped with Safari 27.2 on this Mac, **not the Safari app/profile**):

1. `before-stale-tab-notice.png`
2. `after-stale-tab-recovered.png`
3. `after-fresh-login-clean.png`

## Remaining limitations

- Chrome uses Blink, not WebKit; these Chrome captures are the Owner-approved substitute for genuine Safari app screenshots, not a test of the Safari app/profile.
- Captures use the isolated local synthetic API/PostgreSQL stack and synthetic `test-finance-only` account; no Production environment or real data was touched.
- The `visibilitychange` event in automated Chrome was dispatched programmatically as noted above; the final artifact was read back from the production Web build served through the local HTTPS proxy.
