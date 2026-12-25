# THYC-200 — Staff session false sign-out (Playwright WebKit 27.2, local synthetic stack)

- Repo / PR: Thai-YC/registration-web PR #128
- Tested fix SHA: `8868a1d780a9783a06da772fc11002a5d69fab6d`
- Baseline SHA: `76a702db2784cebd610c02f765b662084b792b40`
- Browser: **Playwright WebKit 27.2**, macOS arm64 — **not the Safari app/profile**
- Viewport: **1486×1118**
- Data: local isolated synthetic PostgreSQL/API + synthetic `test-finance-only` account; no Production data or credentials.

## Images

1. `before-stale-tab-notice.png` — baseline `76a702db`, page `/staff/login?returnTo=%2Fstaff&notice=expired`: stale Staff tab after `visibilitychange` stays on Staff sign in and wrongly shows “Staff session ended. Please sign in again.” Viewport 1486×1118.
2. `after-stale-tab-recovered.png` — fix `8868a1d7`, page `/staff`: stale Staff tab after `visibilitychange` recovers to `/staff` authenticated as `test-finance-only` with no session-ended notice. Viewport 1486×1118.
3. `after-fresh-login-clean.png` — fix `8868a1d7`, page `/staff/login`: fresh login page has no false “Staff session ended. Please sign in again.” notice. Viewport 1486×1118.

**Gap:** genuine Safari app screenshots at 1440 and 390 are not captured yet; Safari Remote Automation is disabled and Safari settings/profile were not changed. These are Playwright WebKit captures only.
