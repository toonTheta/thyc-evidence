# Screenshot captions — THYC-235

Both phases use the same synthetic API stub (`stub-api.mjs`) serving a `dynamicSeating: true` catalog with the 10-room / 880-seat inventory and synthetic occupancy (643 pending, 0 confirmed; not production data). No production API is called.

| File | Phase / SHA | State | Viewport | Observed |
| --- | --- | --- | --- | --- |
| `shots/thyc-dynamic-before-staff-top-1440x900.png` | Before `aa8708ca` | Staff `/staff/workshops`; old build ignores the new `dynamicSeating` / `room` / `rooms` fields | 1440×900 | Legacy quota UI; lead "วิชาละไม่เกิน 100 คน", metric "จากโควตารวม 900 คน", 0 room hints, no inventory section, no horizontal overflow |
| `shots/thyc-dynamic-before-staff-top-390x844.png` | Before `aa8708ca` | Same, mobile | 390×844 | Same legacy UI, no room hints/inventory, no horizontal overflow |
| `shots/thyc-dynamic-after-staff-top-1440x900.png` | After `cae5a14f` | Staff `/staff/workshops`; dynamic round selected | 1440×900 | Lead "วิชาละไม่เกินความจุห้องและไม่เกิน 100 คน"; metric "จากความจุห้องรวม 880 คน"; every row shows `ห้องที่จัดให้ (ชั่วคราว): <room> · <cap> ที่นั่ง · ยังไม่ยืนยันห้อง`; 10 room hints, no horizontal overflow |
| `shots/thyc-dynamic-after-staff-top-390x844.png` | After `cae5a14f` | Same, mobile | 390×844 | Mobile layout intact; dynamic lead + 643 from 880 capacity; no horizontal overflow |
| `shots/thyc-dynamic-after-staff-inventory-1440x900.png` | After `cae5a14f` | Staff page scrolled to room inventory | 1440×900 | Section "ห้องและความจุในรอบนี้", badge "ห้องชั่วคราว 10 ห้อง · 880 ที่นั่ง", all 10 rooms with capacities and assigned workshop or "ว่างในรอบนี้" |
| `shots/thyc-dynamic-after-staff-inventory-390x844.png` | After `cae5a14f` | Same, mobile scrolled | 390×844 | Inventory 2-column grid, all room cards readable, no horizontal overflow |

All runs: 0 console errors, 0 page errors, `overflowX=false`; measured in `measurements.json` and `logs/capture.log`.
