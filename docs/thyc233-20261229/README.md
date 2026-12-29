# THYC-233 — Staff Workspace dark brown navigation

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repo / branch:** `registration-web` · branch `fix/thyc-233-staff-dark-nav` · head `e7c62b3e01e5bfcc7d38d74d66d82d7bd15bd81a` · base main `11687ae030ad54331adbdf8eb13f378243c8ec3f` · PR https://github.com/Thai-YC/registration-web/pull/158
- **Jira:** THYC-233 (owner screenshot `IMG_7245.png`, design flow 3A)
- **Scope:** navigation only — `src/common/design-system/editorial/AppShell/shell.module.css` + new `shell.styles.spec.ts`; no API change, applicant/leader shells untouched, staff content layout unchanged.

## Implemented
- Desktop ≥960px staff sidebar: dark surface `#222021` (`--yc-color-bg-inverse`), cream ink `#E9E1D6`, white tile behind existing brand logo, yellow workspace accent, hover contrast, active item `#FCA805` with `#222021` text (removed old right border and white active card).
- Mobile ≤959px: dark staff top bar + bottom tabbar `#222021`, inactive `#BDB3A7`, active yellow `#FCA805`; safe-area padding kept; `เพิ่มเติม` dark sheet/close/exit/legacy links match chrome.
- Focus ring on dark surfaces overridden to yellow `#FCA805` (3px) = 8.29:1 against `#222021`; applicant/leader/paper shells unchanged.
- Behavior preserved: same menu order/hrefs/icons/roles, `aria-current="page"`, overflow More sheet, sign out/pending, touch heights (desktop 48px, mobile 61px ≥44px).

## P2 follow-up from Mara review
- **Focus screenshot corrected on the evidence side only; production code unchanged (same head `e7c62b3e`).** The original capture evaluated a temporary brand-link `.focus()` then `.blur()` before screenshotting, clearing the keyboard focus ring and producing a PNG identical to the overview shot. The capture script now records only the actual focused element (no focus stealing), tabs with the keyboard until a non-current staff nav link has `:focus-visible`, and fails if focus does not reach it.
- New `shots/thyc233-after-focus-nav-1440x900.png` shows the yellow 3px focus ring around the `ผู้สมัคร` nav link. Measured `focusedElement`: text `ผู้สมัคร`, href `/staff/applicants`, `focusVisible=True`, outline `rgb(252, 168, 5) 3px solid`. PNG SHA-256 differs from `shots/thyc233-after-staff-overview-1440x900.png` (focus `99e38800…` vs overview `8c4714a0…`).
- `measurements.json` is now included in this evidence folder and listed in `SHA256SUMS`; captions accurately state focus only on the focus screenshot.

## Verification (local only)
| Check | Result | Evidence |
|---|---|---|
| `pnpm test` | PASS — 120 files / 1056 tests + tooling 8 + 11 | `logs/web-233-test.log` |
| `pnpm typecheck` | PASS | `logs/web-233-typecheck.log` |
| `pnpm lint` | PASS — 0 errors (1 pre-existing warning) | `logs/web-233-lint.log` |
| `pnpm build` | PASS | `logs/web-233-build.log` |
| New style contract spec | PASS 3 tests: dark rules scoped to staff only, design-flow tokens, focus AA tokens | `logs/web-233-test.log` |
| Real-app before/after captures | PASS — 12 captures, 0 failures · 0 page errors · overflowX 0/12 · 0 console errors | `captions.md`, `measurements.json`, `shots/` |

## Measured contrast (WCAG)
| Pair | Ratio |
|---|---:|
| Cream `#E9E1D6` on `#222021` | 12.50:1 |
| Inactive `#D9D1C4` on `#222021` | 10.70:1 |
| Active `#222021` on `#FCA805` | 8.29:1 |
| Muted `#BDB3A7` on `#222021` | 7.84:1 |
| Focus ring `#FCA805` on `#222021` | 8.29:1 |
| White `#FFFFFF` on `#222021` | 16.20:1 |

Browser computed: desktop aside `rgb(34,32,33)`, active `rgb(252,168,5)` with `rgb(34,32,33)` text; mobile nav `rgb(34,32,33)`, active text `rgb(252,168,5)`; real keyboard-focused nav link outline `rgb(252, 168, 5) 3px solid`; nav heights 48 desktop / 61 mobile; overflowX false.

## Screenshots (Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce; Before = main `11687ae0` :4491, After = `e7c62b3e` :4493, synthetic API stub :18782)
- Before/After `/staff` and `/staff/check-in` at 1440×900 and 390×844 (`shots/thyc233-*.png`)
- Dark More sheet 390×844; keyboard focus on `ผู้สมัคร` nav link 1440×900 (real Tab focus)
- `/status` after for applicant shell unchanged check (`shots/thyc233-after-other-status-*.png`)

## Limitations
- No merge/deploy; local production build only.
- Chromium headless only; physical device safe-area rendering and screen reader not tested.
- GitHub Actions billing-blocked; local checks only.

## Deploy / QA checks required before production go-live (Theo / owner)
1. On physical iOS Safari and Android Chrome, verify dark staff sidebar/top bar/bottom tabbar safe-area insets, notch overlap, touch heights and the dark More sheet.
2. Verify keyboard/switch focus order and screen reader labels on staff nav (focus ring must remain visible yellow 3px), including after sign-out state.
3. Record device, OS, browser and screenshots; not tested locally.
