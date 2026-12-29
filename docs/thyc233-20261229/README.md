# THYC-233 — Staff Workspace dark brown navigation

- **Date:** 2026-12-29 (Asia/Bangkok) · local verification only · **not merged / not deployed / production unchanged**
- **Repo / branches:** `registration-web` · dark navigation was merged in PR #158 (head `e7c62b3e01e5bfcc7d38d74d66d82d7bd15bd81a`, main merge `56d5ac8293fd75235348cd5daf7dc6d3b4ea3f46`). Owner orange H badge follow-up is on branch `fix/thyc-233-staff-dark-nav` head `75431775c77fff8dbb8c4f44b7d25f725fe34f15` in the follow-up PR (see Jira THYC-233 comment); base main `56d5ac82`.
- **Jira:** THYC-233 (owner screenshot `IMG_7245.png`, design flow 3A)
- **Scope:** navigation only — `AppShell/shell.module.css`, `shell.styles.spec.ts`, staff nav badge `StaffBrandMark` + `public/yc27/h-mark.png`, `StaffWorkspace` brand usage; no API change, applicant/leader shells untouched, staff content layout unchanged.

## Implemented
- Desktop ≥960px staff sidebar: dark surface `#222021` (`--yc-color-bg-inverse`), cream ink `#E9E1D6`, white rounded tile behind the staff brand badge, yellow workspace accent, hover contrast, active item `#FCA805` with `#222021` text (removed old right border and white active card).
- Mobile ≤959px: dark staff top bar + bottom tabbar `#222021`, inactive `#BDB3A7`, active yellow `#FCA805`; safe-area padding kept; `เพิ่มเติม` dark sheet/close/exit/legacy links match chrome.
- **Owner feedback (2026-12-29):** staff nav badge now shows only the **orange H figure** from HERE I AM instead of the full YC27/HERE I AM wordmark, on the existing white rounded tile. Matched Mise's updated design crop exactly: `Shared/THYC-232-qr-design/src/yc27-figure.png` · 461×777 RGBA · SHA-256 `bdaa6d16ac2a1c9a33a26e4f502f0cff3bfd9c1f699506cc53b7a3f4f88f72ac` (source `IMG_7239.jpg` SHA-256 `daaa35e9…`). Web asset `public/yc27/h-mark.png` is that exact file (same SHA-256). Displayed 34px high desktop / 28px high mobile (`width:auto`, aspect preserved), link height 46px desktop / 44px+ mobile, `alt=""`, existing link label `Youth Challenge 2027 · พื้นที่ทีมงาน` retained.
- Focus ring on dark surfaces overridden to yellow `#FCA805` (3px) = 8.29:1 against `#222021`; applicant/leader/paper shells unchanged.
- Behavior preserved: same menu order/hrefs/icons/roles, `aria-current="page"`, overflow More sheet, sign out/pending, touch heights (desktop 48px, mobile 61px ≥44px).

## P2 follow-up from Mara review
- **Focus screenshot recaptured with real keyboard Tab focus** (code unchanged). Capture no longer calls `.focus()`/`.blur()` during metrics; `shots/thyc233-after-focus-nav-1440x900.png` shows yellow 3px ring around `ผู้สมัคร` nav link, `focusVisible=True`, outline `rgb(252, 168, 5) 3px solid`, PNG hash differs from overview (`0a853bbc…` vs `bade3514…`).
- `measurements.json` included in this evidence folder and listed in `SHA256SUMS`; captions state focus only on the focus screenshot.

## Verification (local only)
| Check | Result | Evidence |
|---|---|---|
| `pnpm test` | PASS — 120 files / 1058 tests + tooling 8 + 11 | `logs/web-233-test.log` |
| `pnpm typecheck` | PASS | `logs/web-233-typecheck.log` |
| `pnpm lint` | PASS — 0 errors (1 pre-existing warning) | `logs/web-233-lint.log` |
| `pnpm build` | PASS | `logs/web-233-build.log` |
| Style contract spec | PASS 4 tests: dark rules scoped to staff only, design-flow tokens, focus AA tokens, orange H badge sizing | `logs/web-233-test.log` |
| Real-app before/after captures | PASS — 12 captures, 0 failures · 0 page errors · overflowX 0/12 · 0 console errors | `captions.md`, `measurements.json`, `shots/` |

## Measured contrast (WCAG)
| Pair | Ratio |
|---|---:|
| Cream `#E9E1D6` on `#222021` | 12.50:1 |
| Inactive `#D9D1C4` on `#222021` | 10.70:1 |
| Active `#222021` on `#FCA805` | 8.29:1 |
| Muted `#BDB3A7` on `#222021` | 7.84:1 |
| Focus ring `#FCA805` on `#222021` | 8.29:1 |
| White `#FFFFFF` on `#222021` (and white tile vs dark) | 16.20:1 |
| Orange H `#FD6C01` on white tile `#FFFFFF` | 2.87:1 (decorative brand mark, `alt=""`, link has text/accessible name) |
| Orange H `#FD6C01` reference on `#222021` | 5.65:1 |

Browser computed: desktop aside `rgb(34,32,33)`, active `rgb(252,168,5)` with `rgb(34,32,33)` text; mobile nav `rgb(34,32,33)`, active text `rgb(252,168,5)`; real keyboard-focused nav link outline `rgb(252, 168, 5) 3px solid`; nav heights 48 desktop / 61 mobile; brand link height 46 desktop; overflowX false. Orange H figure on white tile is 2.87:1 (<3:1 for standalone graphics) because it uses the existing brand orange `#FD6C01` on white per owner/Mise design; flagged for owner/Vera if a stricter non-text contrast target is required.

## Screenshots (Chromium Playwright 1.65.1, th-TH, reducedMotion=reduce; Before = main `11687ae0` :4491, After = `75431775` :4493, synthetic API stub :18782)
- Before/After `/staff` and `/staff/check-in` at 1440×900 and 390×844 (`shots/thyc233-*.png`) — After shows orange H badge on white rounded tile
- Dark More sheet 390×844; keyboard focus on `ผู้สมัคร` nav link 1440×900 (real Tab focus)
- `/status` after for applicant shell unchanged check (`shots/thyc233-after-other-status-*.png`)

## Limitations
- No merge/deploy; local production build only.
- Chromium headless only; physical device safe-area rendering and screen reader not tested.
- GitHub Actions billing-blocked; local checks only.

## Deploy / QA checks required before production go-live (Theo / owner)
1. On physical iOS Safari and Android Chrome, verify dark staff sidebar/top bar/bottom tabbar safe-area insets, notch overlap, touch heights and the dark More sheet.
2. Verify keyboard/switch focus order and screen reader labels on staff nav (focus ring must remain visible yellow 3px), including after sign-out state.
3. Verify the orange H badge on white rounded tile at device pixel ratios and confirm whether the decorative brand orange contrast (2.87:1 on white) is acceptable to owner/Vera.
4. Record device, OS, browser and screenshots; not tested locally.
