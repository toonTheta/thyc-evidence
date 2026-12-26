# THYC-218 — Step 3 “ใบเสร็จสมัครค่าย”: gutter bullets in YL gray panel (PR #144, round 3)

- **PR:** https://github.com/Thai-YC/registration-web/pull/144
- **Branch:** `fix/thyc-218-step3-banner-alignment-copy`
- **Tested head:** `d0c9f6f916fe41fedc4a2f8b75c016d2bfa59881`
- **Before baseline:** `7f9a911ea89f03e843587a0a916cc5a4e4cf6891` (`origin/main`, not merged)
- **Date:** 2026-12-27
- **Page:** `/` → step 3 `ใบเสร็จสมัครค่าย` → action bar below the receipt uploader (`SubmissionSummary`)

Round 3 is the owner/Vera delta: **only the gray YL panel gets bullet markers in the left gutter**, so item text and wrapped lines begin at the same left edge as the heading. Heading/footer copy and style stay as round 2; the yellow warning panel is untouched from round 2.

## Round 3 delta (2 files, +21/−0; cumulative PR vs main: 13 files, +275/−34)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/SubmissionSummary/styles.css` | 2 | 0 | `.receipt-submit-followups li { position: relative; }` and `.receipt-submit-followups li::before` 4px dot at `left: -8px`, `top: 0.8em`, `border-radius: 50%`, `background: currentColor`, `translateY(-50%)` |
| `src/modules/registration/components/SubmissionSummary/styles.spec.ts` | 19 | 0 | CSS regression: bullet rule only on gray `li::before`, `ul` still `padding-left: 0; list-style: none;`, no bullet rule on `.receipt-submit-blockers` |

### How the gutter works

- The gray `<aside>` is `display:flex; gap:10px; padding:12px 14px`; the Info icon is 18px wide, followed by the content column. At 1440 the icon spans x=355..373 and content starts x=383 (10px gap); at 390 icon spans x=55..73 and content starts x=83.
- Each `li` has `position: relative` and its `::before` dot is absolutely positioned 8px left of the li text edge (x=375..379 at 1440, x=75..79 at 390). The dot sits in the 10px gutter: **2px from the icon, 4px before the text**. Because the dot does not consume inline space, item text and every wrapped line stay at x=383/83, exactly the heading and footer left edge (`Δ = 0px`).
- `ul` keeps `padding-left: 0; list-style: none;`, so no native marker indents text; **only** `.receipt-submit-followups` has the `li::before` rule. Yellow warning items have computed `::before` content `none`.
- List semantics remain real `<ul><li>` items; the dot is decorative CSS so screen readers still announce a normal list.
- Heading copy/style and footer copy/style are unchanged from round 2; bullet color uses `currentColor` (#222021) and is vertically centered on each item's first line (measured center vs first-line center within 0.4px).

## Round 3 real-app measurements

**Before** = production build of `7f9a911e` on `127.0.0.1:4492`; **After** = production build of `d0c9f6f9` on `127.0.0.1:4493`; synthetic local API stub on `127.0.0.1:18779`. `measure.json` includes per-line `Range.getClientRects()` lefts and computed `::before` geometry.

States captured: `missing` (yellow missing-upload + gray short items), `scanning` (provisional submit, gray only), `rejected` (yellow rejected + gray short items), and `wrapped` (yellow missing-upload + gray long real status items: `group_ineligible` “ปรับจำนวนสมาชิกให้เข้าเงื่อนไข 3–5 คน หรือรออนุมัติกรณีพิเศษ” and `endorsement_pending_scan` “จดหมายรับรองจาก YL ของกลุ่มกำลังรอตรวจไฟล์ (ไม่บล็อกการส่งใบสมัคร)”). Viewports 1440×900 and 390×844.

| Viewport | State | Gray heading / lines | Gray items: text + all line lefts | Gray footer lines | Bullets (gutter x) | Δ |
|---|---|---|---|---|---|---:|
| 1440×900 | missing / rejected / scanning / wrapped | x=383 (1 line, [383]) | x=383; all line lefts [383] | x=383; [383] (1 line) | x=375..379 (4px dot), icon right 373 → 2px gap, text at 383 → 4px gap; `inGutter=true` for every item | 0px |
| 390×844 | missing / rejected / scanning | x=83 (1 line, [83]) | x=83; both items 1 line [83] | x=83; **2 lines [83, 83]** | x=75..79 (4px dot), icon right 73 → 2px gap, text at 83 → 4px gap; `inGutter=true` | 0px |
| 390×844 | **wrapped** | x=83 (1 line, [83]) | item 1: **2 lines [83, 83]**; item 2: **2 lines [83, 83]** | x=83; **2 lines [83, 83]** | x=75..79 for both items (each on its first line: center vs first-line center Δ≤0.41px); `inGutter=true` | 0px |

- **1440 wrapped note:** with the owner-locked copy and existing layout, every gray item and the footer naturally fit on one line at 1440 (measured max text width 397.63px for the longest item, footer 484.63px, content width 484.63px; all `lineCount=1`). No wrap is forced or faked at desktop; the real wrapped-line proof is at 390 with the `wrapped` state (two 2-line items + 2-line footer, all lines at x=83). At both widths bullets sit in the gutter and text starts on the heading edge.
- **Before baseline:** gray `li::before` computed content `none` for every item; item text started x=401 vs title x=383 at 1440 (`Δ18`) and x=101 vs title x=83 at 390 (`Δ18`); `wrapped` at 390 had item lines [101,101] vs heading 83 and footer 3 lines [83,83,83].
- **Yellow panel unchanged from round 2:** missing 1440 h=70.59 with title x=382/item x=382; missing 390 h=69.05 with title x=80/item x=80; rejected 1440 h=70.59, rejected 390 h=89.84; yellow `li::before` content `none`; same copy as round 2. No yellow CSS/markup change in round 3.
- **Gray heading/footer positions unchanged from round 2:** title x=383/83, footer x=383/83; box heights for `missing` unchanged (119.84 at 1440, 139.84 at 390) because bullets are absolute in the gutter; `wrapped` at 390 box h=181.44 due to the two 2-line items + 2-line footer.
- **No horizontal overflow** (`scrollWidth` 1440 / 390); **console errors 0** in all captures; same GET reads only; submit state parity: missing/ rejected/ wrapped disabled, scanning enabled with ready line + scanning note.

## Checks on clean archive of `d0c9f6f9`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) |
| `pnpm test` | PASS — Vitest **112 files / 997 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | PASS (exit 0) |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | PASS — 31 routes, 89 local links |
| `pnpm build` | PASS (exit 0) |

Logs: `logs/` (`install-clean.log`, `test-clean.log`, `typecheck-clean.log`, `lint-clean.log`, `sitemap-check-clean.log`, `build-clean.log`, capture builds/servers/api/capture). Capture builds set `NEXT_PUBLIC_API_URL=http://127.0.0.1:18779`.

## Limitations

- Verification uses a **synthetic local API stub** on `127.0.0.1:18779` with synthetic applicant data and synthetic document rows; not real API/Postgres/deploy; no production applicant data read or written.
- `wrapped` uses real status codes `group_ineligible` + `endorsement_pending_scan` from the API contract solely to exercise the existing status-driven long copy; it does not change submission/approval rules.
- At 1440 the locked copy does not naturally wrap; desktop screenshots show bullets/gutter with single-line items/footer, mobile 390 shows real wrapped lines. `Error` scan status remains unit-tested only.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed. Owner approval is required before merge/deploy; Vera re-checks this delta and Mara reviews the delta.

## Files

- `shots/` — 18 PNGs: `missing`, `scanning`, `rejected`, `wrapped` × 2 viewports (1440×900, 390×844) × Before/After = 16, plus `before/after-scanning-uploader-390x844.png`.
- `measure.json` — rendered text lefts, per-line rects, bullets (marker geometry, gutter gaps, `inGutter`), panel heights, icon slots, submit/ready/scan-note state, uploader excerpt, old-copy flags, overflow, console errors, requests.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic API stub.
- `logs/` — clean-archive checks + capture logs.
