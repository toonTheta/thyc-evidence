# THYC-233 — Staff Workspace dark brown navigation

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repo / branch:** `registration-web` · branch `fix/thyc-233-staff-dark-nav` · head `e7c62b3e01e5bfcc7d38d74d66d82d7bd15bd81a` · base main `11687ae030ad54331adbdf8eb13f378243c8ec3f`
- **Jira:** THYC-233 (owner screenshot `IMG_7245.png`, design flow 3A)
- **Scope:** navigation only — `src/common/design-system/editorial/AppShell/shell.module.css` + new `shell.styles.spec.ts`; no API change, applicant/leader shells untouched, staff content layout unchanged.

## Implemented
- Desktop ≥960px staff sidebar: dark surface `#222021` (`--yc-color-bg-inverse`), cream ink `#E9E1D6`, white tile behind existing brand logo, yellow workspace accent, hover contrast, active item `#FCA805` with `#222021` text (removed old right border and white active card).
- Mobile ≤959px: dark staff top bar + bottom tabbar `#222021`, inactive `#BDB3A7`, active yellow `#FCA805`; safe-area padding kept; `เพิ่มเติม` dark sheet/close/exit/legacy links match chrome.
- Focus ring on dark surfaces overridden to yellow `#FCA805` (3px) = 8.29:1 against `#222021`; applicant/leader/paper shells unchanged.
- Behavior preserved: same menu order/hrefs/icons/roles, `aria-current="page"`, overflow More sheet, sign out/pending, touch heights (desktop 48px, mobile 61px ≥44px).

## Verification (local only)
| Check | Result | Evidence |
|---|---|---|
| `pnpm test` | PASS — 120 files / 1056 tests + tooling 8 + 11 | `logs/web-233-test.log` |
| `pnpm typecheck` | PASS | `logs/web-233-typecheck.log` |
| `pnpm lint` | PASS — 0 errors (1 pre-existing warning) | `logs/web-233-lint.log` |
| `pnpm build` | PASS | `logs/web-233-build.log` |
| New style contract spec | PASS 3 tests: dark rules scoped to staff only, design-flow tokens, focus AA tokens | `logs/web-233-test.log` |
| Real-app before/after captures | PASS — no failures/console errors/page errors/overflowX | `captions.md`, `measurements.json`, `shots/` |

## Measured contrast (WCAG)
| Pair | Ratio |
|---|---:|
| Cream `#E9E1D6` on `#222021` | 12.50:1 |
| Inactive `#D9D1C4` on `#222021` | 10.70:1 |
| Active `#222021` on `#FCA805` | 8.29:1 |
| Muted `#BDB3A7` on `#222021` | 7.84:1 |
| Focus ring `#FCA805` on `#222021` | 8.29:1 |
| White `#FFFFFF` on `#222021` | 16.20:1 |

Browser computed: desktop aside `rgb(34,32,33)`, active `rgb(252,168,5)` with `rgb(34,32,33)` text; mobile nav `rgb(34,32,33)`, active text `rgb(252,168,5)`; brand/nav focus outline yellow 3px solid; nav heights 48 desktop / 61 mobile; overflowX false.

## Screenshots (Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce; Before = main `11687ae0` :4491, After = `e7c62b3e` :4493, synthetic API stub :18782)
- Before/After `/staff` and `/staff/check-in` at 1440×900 and 390×844 (`shots/thyc233-*.png`)
- Dark More sheet 390×844; keyboard focus nav 1440×900
- `/status` after for applicant shell unchanged check (`shots/thyc233-after-other-status-*.png`)

## Limitations
- No merge/deploy; local production build only.
- Physical device safe-area rendering and screen reader not tested; Chromium headless only.
- GitHub Actions billing-blocked; local checks only.
