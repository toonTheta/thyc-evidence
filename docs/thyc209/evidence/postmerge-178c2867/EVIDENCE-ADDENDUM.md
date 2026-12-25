# THYC-209 — post-merge rebase addendum (`178c286746c4785bf8a79870c7e32a070d26598d`)

- **Trigger:** THYC-210 PR #135 merged to `main` at `ba498b9733b125c54b5cc2cacb56adaacf25080e` (2026-12-25T16:59:14Z).
- **Change:** rebased `fix/thyc-209-staff-copy-spacing` onto `main` `ba498b97` and retargeted PR #136 base to `main`; no conflicts, tree identical to previously tested `dda862be37916177380f011edf738cc395975141` (11 files / +300/-94).
- **New head:** `178c286746c4785bf8a79870c7e32a070d26598d` (`feat(thyc-209): staff copy, workshop room/quota layout and spacing fixes`).
- **Post-merge checks on `178c2867`:**
  - `pnpm typecheck`: passed (`typecheck.log`)
  - `pnpm lint`: 0 errors / 1 pre-existing warning `src/modules/staff/services/operations/index.ts` (`lint.log`)
  - `pnpm ds:check`: passed 5/5 (`ds.log`)
  - `pnpm test`: **106 files / 899 tests passed** (`test-rerun.log`; first parallel run hit a timing-sensitive existing `Workspace` reference test that passed alone on rerun, `flaky-rerun.log`)
  - `pnpm build`: passed (`build.log`)
  - Browser smoke re-run on `178c2867` production build (Chromium+WebKit 1440×900/390×844): **78/78 checks PASS**, 32 screenshots in local smoke output (`smoke-manifest.json`, `smoke-verify.log`): W1/W2 real API no-room fallback + W3/W4 synthetic room fixture, messages both roles/engines gaps 8/14/12 and 44px inputs, check-in/reports/groups/overview/applicants, shell/tap/focus.
- **Caption update:** PR #136 body + Jira THYC-209 comment 12970 captions updated to tested head `178c2867` with note that screenshot evidence was captured on the identical tree at `dda862be` (evidence commit `49dde9ba`); smoke re-run on `178c2867` included above.
- **Gate:** owner/Gordon approval still required; no merge/deploy/Jira close by Ivy; CI Actions billing-blocked not claimed green.
