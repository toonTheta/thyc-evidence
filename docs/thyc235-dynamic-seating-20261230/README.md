# THYC-235 — Dynamic Workshop room allocation (10 rooms / 880 seats, opt-in per round)

[THYC-235](https://siradanai.atlassian.net/browse/THYC-235) · tested 2026-12-30 · local verification only · **not merged / not deployed**

## Branches / final heads
- **API:** `Thai-YC/registration-api` branch `feat/dynamic-workshop-seating-api` · head `a69764ec118dde525a9559ffba5367eb5a274f9b` (prior `f7587a7`) · base main `f967d4a` · PR #87
- **Web:** `Thai-YC/registration-web` branch `feat/dynamic-workshop-seating-web` · head `3732f2483409f430843e72659883484b9119d7a5` (prior `cae5a14f`) · base main `aa8708ca` · PR #162
- **Evidence:** this pack (`README.md`, `captions.md`, `measurements.json`, `production-catalog-readonly-20261230.md`, `shots/`, `logs/`, `stub-api.mjs`, `capture.mjs`)

## Production catalog — read-only facts (2026-12-30 ~07:40 ICT)
Source: registration MCP `list_workshops` + `get_workshop_catalog`, revision `9ebc42b2269bbb13310f8dc77d225830` (no production write/import/config change).
- Production has **2 published/open rounds**: `yc27-workshop-2027` (รอบที่ 1) and `yc27-workshop-2027-r2` (รอบที่ 2), each with 10 workshops capacity 100; synthetic unpublished round exists.
- Current pending: round 1 total 6 (`w01` 3, `w03` 2, `w04` 1); round 2 total 6 (`w02-r2` 1, `w03-r2` 1, `w06-r2` 1, `w09-r2` 2, `w10-r2` 1); confirmed 0.
- Both rounds currently share the same `startsAt`/`endsAt` registration window. **Owner decision THYC-235 comment 13158:** real r1/r2 schedules are non-overlapping and reuse the same 10-room pool; the timestamps are registration windows, not actual workshop times. Before enabling `dynamicSeating` on production, owner/Theo must supply/confirm real workshop times or equivalent config; production stays legacy (`dynamic_seating=false`) after migration 000040.
- Main before migration 000040 had no room tables.

## Implementation
### API (`registration-api`)
- Additive migration `000040_dynamic_workshop_rooms` (coordinate with open PR #85 which owns `000039`; merge #85 first or renumber): seeds exact 10 rooms / 880 seats (`David1` 100, `David2` 100, `Avana Church` 80, `Nazareth` 100, `Bethlehem` 100, `Bethel` 100, `Jerusalem` 100, `GrandPark main` 100, `GP06+TV` 50, `A003+TV` 50), adds `workshop_rounds.dynamic_seating boolean NOT NULL DEFAULT false`, `workshop_room_assignments` with PK `(round_id,workshop_id)` / UNIQUE `(round_id,room_id)`, and deferred invariant triggers (enabled room covers occupancy ≤100, no room shared by overlapping dynamic rounds, no assignment on legacy rounds). **Migration 34's fixed-quota trigger/constraints and migration 21's checks are kept unchanged** (not dropped/rewritten). Down migration refuses while dynamic rounds/assignments exist; not cherry-picked from old `629c445`.
- Allocator (`internal/workshop/rooms.go`): capacity-only deterministic matching; preserve existing complete feasible assignment; otherwise sessions sorted occupancy DESC / workshop ID ASC / round ID ASC, rooms capacity DESC / ID ASC, DFS/backtracking with overlap conflict checks; `ErrRoomInfeasible`; `AvailableRoomAdd` binary search max-addable per workshop; max 100 per workshop enforced.
- `workshop.Store`: `Import` accepts `dynamicSeating`, locks rounds/workshops/rooms in existing order, reconciles and rolls back infeasible configurations; public `Catalog` returns dynamic availability/capacity (`dynamicSeating` flag) but **never room/inventory**; `StaffCatalog` returns provisional `room {id,name,capacity,status:"provisional"}` + 10-room `rooms` inventory; `OperatorCatalog` also includes rooms; HTTP `GET /v1/workshops` uses public catalog, `GET /v1/staff/workshops` uses staff catalog.
- Transactional reconciliation added to applicant/YL/Staff `replaceSeatsLocked`, `reservation.Effect` (cancel/expiry/reject/approve/confirm), `applicantdelete.Execute` after seat delete, and catalog import; lock order extended with `workshop_rooms` sorted ID. Infeasible booking maps to existing `ErrFull` / `409 workshop_full` and rolls back seats + assignments. Staff cannot bypass physical room capacity; legacy fixed quota behavior unchanged.
- Docs: `docs/dynamic-workshops.md`, `README.md` contract note.

### Web (`registration-web`)
- Applicant/YL `WorkshopSelection`: shows dynamic allocation note when any round has `dynamicSeating`; still uses server `available`; never displays room names/IDs (type rejects room; test injects room to prove not rendered).
- Delegated Staff/YL `Editor`: dynamic guidance copy; full choices disabled; no Staff bypass on dynamic rounds.
- Staff `/staff/workshops`: for dynamic rounds shows provisional room + capacity + "ยังไม่ยืนยันห้อง" per workshop, updates lead/metric to room capacity wording, adds 10-room inventory section with capacities and current round assignment/'ว่างในรอบนี้'; legacy rounds render unchanged (snapshot preserved).

## Verification on final heads (local only; GitHub Actions billing-blocked)
| Check | Result | Log |
|---|---|---|
| API `go test ./...` | PASS — 35 packages with tests, 0 fail | `logs/api-go-test-all.log` |
| API `go vet ./...` / `go build ./...` / gofmt | PASS | `logs/api-go-vet.log`, `logs/api-go-build.log`, `logs/api-gofmt.txt` |
| Fresh PostgreSQL 17.6, all migrations through 000040, `-race`: `workshop` + `reservation` | PASS — 19 top-level tests incl. inventory, public vs staff catalog, idempotent import, overlap/non-overlap, rollback, 8×85 fail, 9×51 fail, 7×100=700 feasible, 8×51 feasible, 10×100 fail, 700 seats DB feasible, 80-room 81st booking rejected, **7×88 + 8th 80 -> Avana Church 80 / capacity 80 available 0 / 81st ErrFull**, legacy fixed quota retained | `logs/api-db-workshop-reservation.log`, `logs/api-db-eighth.log` |
| Fresh PostgreSQL 17.6 `-race`: `httpserver`, `mcpserver`, `applicantdelete`, `expiry`, `admissionsreview`, `paymentreview` | PASS — all 6 packages | `logs/api-db-other.log` |
| Migration 000040 up → down → up on disposable DB | PASS — rooms 10/880; down drops new tables; legacy constraints retained 3/3 | `logs/migration-roundtrip.log` |
| Web targeted Vitest (WorkshopSelection, Editor, StaffPages) | PASS — 95 tests | `logs/web-targeted-test.log` |
| Web `pnpm test` | PASS — 120 files / 1071 tests + tooling 8 + 11 | `logs/web-test.log` |
| Web `pnpm typecheck` / `pnpm lint` / `pnpm build` (Before main & After) | PASS | `logs/web-typecheck.log`, `logs/web-lint.log`, `logs/web-build.log`, `logs/web-before-build.log` |

## Verification Matrix — owner hard room-ceiling rule

See `verification-matrix-owner-hard-rule.md` for the full requirement-to-test map. Summary: API unit and DB tests prove the 8th workshop is capped at its assigned Avana Church 80-seat room (7×88 + 80 = 696 total), its public/staff effective capacity is 80 with `available=0`, an 81st booking returns `ErrFull` / HTTP 409 `workshop_full` and leaves 80 seats and the room assignment unchanged, and the Web applicant UI marks an `available=0` dynamic workshop `เต็ม`, `data-state="full"`, unselectable, with no room name shown. `AvailableRoomAdd` keeps all-workshops feasibility (8×51 -> 49 each; 8th at 80 -> 0).

## Before/After screenshots
- Before = production build of Web main `aa8708ca` on `:4481`; After = production build of Web head `cae5a14f` on `:4482`; both call synthetic API stub `:8080` (`stub-api.mjs`) returning dynamicSeating=true 10-room fixture with synthetic occupancy 643 pending (not production data); Chromium Playwright 1.65.1, `th-TH`, reduced motion, viewports 1440×900 and 390×844.
- 6 PNG in `shots/`: Before top ×2 (0 room hints, no inventory, overflowX false), After top ×2 (10 room hints, provisional room + "ยังไม่ยืนยันห้อง", overflowX false), After inventory ×2 (10 rooms / 880 seats, capacities + assignments, overflowX false). 0 console errors, 0 page errors. Details in `captions.md` and `measurements.json`.
- Visual review completed on rendered screenshots at both viewports (inventory 2-column mobile grid readable, no overflow; desktop 5-column grid; heading font overlap is pre-existing on both Before/After builds).

## Boundaries
- No production migration/import/deploy/merge/Jira status change; no production writes. Production rounds remain legacy until owner GO + Theo preflight + actual workshop-time/overlap config confirmation (owner decision 13158).
- Out of scope per card: room CRUD/admin UI, hard locks/staff room confirmation, assignment history, waitlist, subject-room compatibility; old commit `629c445` not cherry-picked.
- Migration numbering: `000040` intentionally avoids PR #85's `000039`; merge #85 first or renumber before deployment.
