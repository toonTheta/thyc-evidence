# THYC-234 captions — Before/After login quota copy

Tested Web: Before = baseline main `e49e37d8` (parent of THYC-234 change); After = `4eba910e1c5e63c4706d707fa884585e5f6a3dd3` (branch `fix/thyc-resend-quota-web`).
Environment: local Next.js production builds served on 127.0.0.1:4481 (Before) and 127.0.0.1:4482 (After), against a synthetic API stub (127.0.0.1:18780) with synthetic email `synthetic.applicant234@example.test`, Chromium via Playwright 1.65.1, reduced motion, locale th-TH. Turnstile widget script is stubbed locally (synthetic token); no production API or real email was contacted.

| File | Page / section / state | Viewport | Tested SHA | Observed |
|---|---|---|---|---|
| `shots/thyc234-before-login-email-unavailable-1440x900.png` | `/` login, email card, alert after OTP request returns 503 `email_unavailable` (pre-change provider quota outcome) | 1440×900 | e49e37d8 | Old generic Thai: “ไม่สามารถส่งอีเมลได้ กรุณาลองใหม่ภายหลัง”; email retained; overflowX false |
| `shots/thyc234-before-login-email-unavailable-390x844.png` | same on mobile | 390×844 | e49e37d8 | same old copy; alert 326×58.64; email retained; overflowX false; contrast 7.15 |
| `shots/thyc234-before-login-rate-limited-1440x900.png` | `/` login, alert after 429 `rate_limited` (pre-change local global_day cap outcome) | 1440×900 | e49e37d8 | Old generic Thai: “มีการร้องขอมากเกินไป กรุณาลองใหม่ภายหลัง”; email retained; overflowX false |
| `shots/thyc234-before-login-rate-limited-390x844.png` | same on mobile | 390×844 | e49e37d8 | same old copy; overflowX false; contrast 7.15 |
| `shots/thyc234-after-login-quota-1440x900.png` | `/` login, alert after 429 `email_quota_exhausted` with owner copy | 1440×900 | 4eba910e1c5e63c4706d707fa884585e5f6a3dd3 | Exact owner copy: “เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้”; email retained; overflowX false; contrast 7.15 |
| `shots/thyc234-after-login-quota-390x844.png` | same on mobile, alert scrolled into view | 390×844 | 4eba910e1c5e63c4706d707fa884585e5f6a3dd3 | Exact owner copy, fully visible and wrapped; email retained; overflowX false; contrast 7.15 |
| `shots/thyc234-after-login-quota-retry-otp-1440x900.png` | `/` OTP entry screen after pressing retry following the quota alert | 1440×900 | 4eba910e1c5e63c4706d707fa884585e5f6a3dd3 | Retry succeeded without page refresh and reached OTP screen; owner copy no longer shown |
| `shots/thyc234-after-login-quota-retry-otp-390x844.png` | same on mobile | 390×844 | 4eba910e1c5e63c4706d707fa884585e5f6a3dd3 | Retry succeeded without refresh; reached OTP screen |

Measurements: `measurements.json` (6 main runs + retry assertions). All 6 main runs: `alert_matches_expected=true`, `overflowX=false`, alert contrast 7.15:1, 0 page errors; console entries are only the expected browser “Failed to load resource” messages for the synthetic 401 refresh and configured 429/503 responses.
