# THYC-215 Web — rebased evidence (tested `ac9185bd9d3aa937633a4c018f338d7e94b9902f`)

- PR: Thai-YC/registration-web#139 (base `origin/main` `038a01f8d639f5165839120f7293b9b1152db4e8`)
- API dependency: Thai-YC/registration-api#80 THYC-214 at `d22d494a685dab2cac79d59753b83fefbf3910aa`
- Environment: local production builds BEFORE `038a01f8` :4261 / AFTER `ac9185bd` :4260; local API `d22d494` :18230; isolated synthetic PostgreSQL `registration_thyc215_rebase` :55741 (THYC-214 seed, 153 eligible rows, 2 rounds / 3 workshops). Synthetic staff accounts only (passwords never stored in evidence).
- Checks at `ac9185bd`: `pnpm test` 108 files / 947 tests + tooling 8 + 11 tests PASS; `pnpm lint` 0 errors / 1 pre-existing warning; `pnpm typecheck` PASS; `pnpm ds:check` PASS; `pnpm sitemap:check` 31 routes / 85 local links; `pnpm build` BEFORE + AFTER PASS; `verify-215.mjs` 57/57 PASS (Chromium, 1440×900 and 390×844).
- Evidence: `evidence/` screenshots, manifest, downloaded vs API CSV; `logs/` check logs; `scripts/verify-215.mjs`.
- Not merged/deployed; owner approval required.
