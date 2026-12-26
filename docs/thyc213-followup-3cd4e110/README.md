# THYC-213 follow-up evidence at 3cd4e110 — D5 unresolved guard + stale role GET guard + dead CSS removal

- **Repo:** `Thai-YC/registration-web` · PR [#141](https://github.com/Thai-YC/registration-web/pull/141) (`fix/thyc-213-role-choice-gap`)
- **Base main:** `a0b3c1381b057cb9f31e702699dc0ebce474324a`
- **Previous reviewed head (Before in this bundle):** `6a594605a280abe43209eb2adfb1bdfd2c80c0fe`
- **Follow-up head (After in this bundle):** `3cd4e1105caae29e714833b062d07669977c59ac` — single commit on top of `6a594605`, no force-push / no history rewrite
- **Scope:** Mara's GO-with-conditions items on `6a594605`: stale background GET overwriting saved D7 (minor 1), unresolved D5 blocking draft/complete/form-submit with reload focus (minor 2 + Ivy guard), unused `.skeletonButton` CSS removal (nit F3).

## What changed in `3cd4e110` (6 files, +72 / −8)

| File | +/− | Change |
| --- | --- | --- |
| `src/modules/registration/components/RoleChoiceCard/index.tsx` | +12 / −4 | Role POST now claims a fresh `generationRef` before the write (line 228-229 comment + `++generationRef.current`), invalidating any role GET started earlier. `hasBlockingConflict()` added; `ensureSelectedForComplete()` in D5 focuses the alert's `โหลดข้อมูลล่าสุด` button (`actionButtonRef`) instead of the card. Loading/loadError branches unchanged (no new alert). |
| `src/modules/registration/components/RoleChoiceCard/types.ts` | +2 / −0 | Added `hasBlockingConflict: () => boolean` to the editor handle. |
| `src/modules/registration/components/RegistrationEditor/index.tsx` | +4 / −0 | In `save(intent)`, after the `hasPendingChoice()` branch, `else if (roleCard?.hasBlockingConflict()) { roleCard.ensureSelectedForComplete(); return; }` so an unresolved D5 blocks draft saves too. Complete and form submit already return at the `ensureSelectedForComplete()` gate; focus now lands on reload-latest. |
| `src/modules/registration/components/RoleChoiceCard/styles.module.css` | +0 / −2 | Removed unused `.skeletonButton` desktop + mobile rules (no references remained in `src/`; `styles.spec.ts` did not reference it). |
| `src/modules/registration/components/RoleChoiceCard/index.spec.tsx` | +30 / −1 | Added regression: a deferred background GET started before role POST resolves with stale unselected access after save, and saved D7 must remain. Updated D5 conflict tests for `hasBlockingConflict()` and reload-button focus. |
| `src/modules/registration/components/RegistrationEditor/index.spec.tsx` | +24 / −1 | Extended D5 flow: unresolved conflict blocks `บันทึกร่าง`, `บันทึกและถัดไป`, and `requestSubmit()` with no extra role/profile POST, no toast, step stays 1, focus on `โหลดข้อมูลล่าสุด`; then reload → choose → save with `expectedVersion: 2` still works. |

### Stale GET audit (other paths checked)

- Background GET triggers on window `focus` and `refreshKey` change; both share `loadAccess` / `generationRef`. While `busyRef` is true during the role POST, new background and explicit loads are not started (`loadAccess` guard).
- The only unguarded window was a background GET already in flight when `save()` started: it held an older generation that was still current. Claiming `++generationRef.current` before the POST makes that response (and any error path from it) stale.
- Explicit reload already increments `generationRef` and is only available in D5/loadError; D5 blocks `choose` and `save`.
- `loadProfileStatus` uses a separate `statusGenerationRef` and only drives the D8 checklist; it never writes `access` / saved role state.

## Environment (isolated, synthetic only)

- Web **Before**: production build of `6a594605` (worktree `thyc213-gap-after`) on `127.0.0.1:4480`
- Web **After**: production build of `3cd4e110` (worktree `thyc213-role-save-web`) on `127.0.0.1:4481`
- API: local `registration-api` `origin/main` `cd7a68b` build on `127.0.0.1:18780`
- DB: isolated PostgreSQL 17 cluster on `127.0.0.1:55750`, database `registration_feature_test`, synthetic `@example.test` accounts only
- Browser: Playwright Chromium 1.65.1, viewports `1440x900` + `390x844`, `locale th-TH`, `Asia/Bangkok`, reduced motion
- Account `...0007` reset in the isolated clone before each flow (`member`, `role_version 0`, `role_selected false`, synthetic profile fields).
- Real D5 409: bump `users.role_version` by +2 in the isolated DB between page load and save; no mocked 409.
- Stale GET race (controlled): Playwright `route.fetch()` forwards the real background `GET /v1/registration/yl-access` started via window focus before the role POST, holds the real pre-save response, then releases it after saved D7. The real profile `POST` response is also held briefly to keep the pre-refreshKey window open. Both responses are real API responses; no production/staging data or secrets.

## Result

- **Real-app checks:** **126 / 126 passed** (`manifest.json`, `logs/capture.log`), 28 recorded flow snapshots, **24 PNG** in `shots/`, **0 console/page errors**.
- **Checks at `3cd4e110`:**
  - `pnpm typecheck`: pass (`logs/typecheck.log`)
  - `pnpm lint`: **0 errors**, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts` (untouched; `logs/lint.log`)
  - `pnpm ds:check`: pass (`logs/ds-check.log`)
  - `pnpm sitemap:check`: pass — 31 routes, 85 local links (`logs/sitemap-check.log`)
  - targeted Vitest (`RoleChoiceCard`, `RegistrationEditor`, `RegistrationPage`): **4 files / 75 tests pass** (`logs/vitest-targeted.log`)
  - full `pnpm test`: **109 files / 965 tests pass**; tooling eslint 8/8 + ux 11/11 pass (`logs/pnpm-test.log`)
  - `NEXT_PUBLIC_API_URL=http://127.0.0.1:18780 pnpm build`: pass (`logs/build-after-3cd4e110.log`; before build `logs/build-before-6a594605.log`)
- Regression test proof: temporarily reverting `const generation = ++generationRef.current;` to `generationRef.current` makes the new stale-GET test fail with `expected 'D1' to be 'D7'`; restored code passes.

## Before → After: follow-up cases (`6a594605` → `3cd4e110`)

| Case | Viewport | BEFORE `6a594605` | AFTER `3cd4e110` | Evidence |
| --- | --- | --- | --- | --- |
| Unresolved D5 + click `บันทึกร่าง` | 1440×900, 390×844 | **Defect reproduced:** role 1 POST, **profile POST 1**, toast `บันทึกร่างแล้ว`, card stays D5, step 1 | role 1 POST, **profile POST 0**, **0 toast**, card stays D5, step 1, focus moves to `โหลดข้อมูลล่าสุด` button | `shots/before-d5-draft-saves-profile-*.png` vs `shots/after-d5-draft-blocked-*.png` |
| Unresolved D5 + click `บันทึกและถัดไป` | both | blocked: role 1, profile 0, no toast, step 1, focus card container | blocked: role 1, profile 0, no toast, step 1, focus `โหลดข้อมูลล่าสุด` | `shots/before-d5-complete-blocked-*.png` vs `shots/after-d5-complete-blocked-*.png` |
| Unresolved D5 + form `requestSubmit()` | both | blocked: role 1, profile 0, no toast, focus card | blocked: role 1, profile 0, no toast, focus `โหลดข้อมูลล่าสุด` | `manifest.json` flows |
| D5 reload → D1 v2 → choose YL → `บันทึกร่าง` | both | works: role `{YL,expectedVersion:2}` then profile draft, D7, toast once, DB selected | works same: role ev2 then profile draft, D7, toast once, DB selected | `shots/before-d5-reload-choose-save-*.png` / `shots/after-d5-reload-choose-save-*.png` |
| Stale background GET started before role POST resolves after D7 | both | **Defect reproduced:** card flips **D7 → D1** with options rendered while profile response is still in flight (refreshKey GET later restores D7) | **Stale response ignored:** card stays **D7** saved, 0 radios, then profile response completes with one draft toast and stays D7 | `shots/before-stale-get-overwrites-d7-to-d1-*.png` vs `shots/after-stale-get-keeps-d7-*.png` (final snapshots `*-stale-get-after-profile-response-*.png`) |
| Unresolved D5 arrive initial focus | both | reload button focused | reload button focused | `shots/before-d5-conflict-*.png` / `shots/after-d5-conflict-*.png` |

Loading/loadError behavior is unchanged from `6a594605` and remains covered by existing unit tests (`RegistrationEditor/index.spec.tsx` draft saves during loading/loadError; `RoleChoiceCard/index.spec.tsx` complete-loading/loadError gates); no new alert/scope was added.

## Limits

- Synthetic local API + isolated cloned synthetic PostgreSQL only; no staging/production data or secrets.
- Stale GET race uses Playwright route holding of real responses to widen the window deterministically; not a load test.
- CI Actions is billing-blocked; all checks above were run locally at `3cd4e110`.
- D5 409 is real server state conflict via isolated DB version bump; no API/DB/migration changes in this PR.
- Not merged, not deployed, Jira THYC-213 remains open.
