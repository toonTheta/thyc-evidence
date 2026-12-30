# Production catalog read-only check — 2026-12-30 ~07:40 ICT

Source: registration MCP `list_workshops` and `get_workshop_catalog` (both read-only), revision `9ebc42b2269bbb13310f8dc77d225830`. No production writes, imports, migrations, or config changes.

## Observed production catalog

| Round | Name | published | open | startsAt | endsAt | Workshops | Pending total | Confirmed total |
| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: |
| `yc27-workshop-2027` | รอบที่ 1 | true | true | 2027-01-03T17:00:00Z | 2027-04-04T16:59:59Z | 10 (`w01`–`w10`) | 6 | 0 |
| `yc27-workshop-2027-r2` | รอบที่ 2 | true | true | 2027-01-03T17:00:00Z | 2027-04-04T16:59:59Z | 10 (`w01-r2`–`w10-r2`) | 6 | 0 |
| `thyc95-v4-synthetic-round-20261216` | [SYNTHETIC THYC-95 V4] approval email test round | false | false | 2026-12-15T19:17:03Z | 2026-12-15T21:18:03Z | 1 unpublished | 0 | 0 |

- Every workshop in both published rounds has capacity 100; current pending counts:
  - Round 1: `w01` 3, `w03` 2, `w04` 1 (others 0).
  - Round 2: `w02-r2` 1, `w03-r2` 1, `w06-r2` 1, `w09-r2` 2, `w10-r2` 1 (others 0).
- **Owner decision (THYC-235 comment 13158, 2026-12-30):** r1 and r2 are NOT concurrent in the real workshop schedule; both reuse the same 10-room pool. The copied `startsAt`/`endsAt` values are the registration window, not actual workshop times, so production must not conclude r1/r2 overlap from these fields. Before enabling `dynamicSeating` on production, owner/Theo must supply/confirm actual workshop times or an equivalent configuration so overlap logic is valid for future rounds. Production remains `dynamic_seating=false` after migration 000040 (legacy fixed behavior unchanged).
- Main before migration 000040 had no room tables.
