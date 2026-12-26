# THYC-215 PR #139 rebase + verify — progress

## 15:45 +07 — start
- repo `/Users/siradanaisutin/Repositories/registration-web`; origin/main = `038a01f8`, origin branch = `f0bf2198`
- old worktree `agent-4e6c.../worktrees/thyc215-web` clean at `f0bf2198`
- plan: own worktree `worktrees/thyc215-web`, rebase onto `origin/main`

## 15:46 — rebase
- [x] `git fetch origin`; created own worktree `worktrees/thyc215-web` on branch `fix/thyc-215-workshop-rosters-export`
- [x] `git rebase origin/main`: single conflict `docs/app-sitemap.md`; kept main THYC-212 applicant row + THYC-215 workshops/reports rows; removed duplicate `/dev/design-system` row
- [x] new head `ac9185bd9d3aa937633a4c018f338d7e94b9902f`, parent `038a01f8`, original commit message preserved (no trailer existed on `f0bf2198`)
- [x] diff vs origin/main: 22 files +188/−95, THYC-215 scope only; no THYC-213/216/140 source files

## 15:47 — checks at ac9185bd
- [x] `pnpm install --frozen-lockfile` rc 0
- [x] `pnpm test`: 108 Vitest files / 947 tests passed + node suites 8/8, 11/11
- [x] `pnpm lint`: 0 errors / 1 pre-existing warning; `pnpm typecheck` pass
- [x] `pnpm ds:check` pass 5/5; `pnpm sitemap:check` OK 31 routes / 85 local links
- [x] `pnpm build` pass (after, with `NEXT_PUBLIC_API_URL=http://127.0.0.1:18230`)
- [x] before build `038a01f8` in separate worktree `worktrees/thyc215-before` pass

## 15:48 — environment incident (external)
- shared DB `registration_feature_test` on :55741 was terminated and emptied at 15:48:31 by an external process while verification run 2 was in-flight (PG log: terminating connection due to administrator command; tables now 0 rows). Not caused by this task.
- response: created isolated DB `registration_thyc215_rebase` on same PG cluster (:55741): `pg_dump --schema-only registration_feature_test` -> new DB, applied THYC-214 `seed-workshop-rosters-214.sql` (153 eligible rows, 2 rounds, 3 workshops); started own API instance on :18230 from `thyc214-d22d494-api` with DATABASE_URL pointing to isolated DB; created `ivy214-admissions` / `ivy214-finance` in isolated DB via staff CLI + rotated via Staff API. Did not touch 18215/18216 or shared DB/seed.

## 15:57 — real-app verify
- [x] Web AFTER `ac9185bd` on :4260, BEFORE `038a01f8` on :4261 (own ports; did not touch Ivy's servers)
- [x] `verify-215-rebase.mjs`: **57/57 checks passed**, 15 screenshots, 0 failed; manifest/log/CSV/DB facts in evidence dir
- [x] fixed screenshot polish: restarted own :4260 after Next image optimizer hung on `/yc27/logo.png` w=1200 (own `.next/cache/images` cleared); logo visible in final screenshots
- [x] final evidence re-run after logo fix: 57/57, 15 shots

## 15:58 — publish
- [x] evidence repo commit `850dd36883cc94cd53163e97d9ec9aea9448360e` (`docs/thyc215-rebase/evidence|logs|scripts`, 15 shots, manifest, CSV)
- [x] remote branch `fix/thyc-215-workshop-rosters-export` = `ac9185bd` (verified via ls-remote + GitHub API; PR #139 head `ac9185bd`, mergeable `MERGEABLE`, state OPEN). Note: another process pushed the branch/evidence shortly before our push step; remote now equals our tested HEAD.
- [x] PR #139 body updated from `pr-body.md` (tested SHA `ac9185bd`, 12 evidence images at evidence commit `850dd36`, checks counts, limitations) — 19,362 chars, updated 09:00:38Z
- [x] Jira THYC-215 comment id **13005** (new Dev Result, created 15:59, edited 16:02): body 18,220 chars, **14 `<img>` embedded** raw URLs at evidence commit `850dd36`, 4 tables, old comment 12996 kept intact. First edit attempt rejected only for legacy table attrs (`border/cellpadding/cellspacing`); retried with clean HTML and verified stored body has 14 imgs.
- [x] sync final docs (pr-body.md, jira-comment.html, EVIDENCE.md, PROGRESS.md) into evidence repo second commit

## Notes / limitations
- GitHub Actions billing-blocked -> not a CI-green claim.
- Real-app: Chromium only; local synthetic DB + API only; no production data; no merge/deploy.
- Own background processes started for verify: API :18230, web :4260, web :4261 — stop after evidence sync.
