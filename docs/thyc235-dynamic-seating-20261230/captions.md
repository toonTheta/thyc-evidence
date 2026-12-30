# Screenshot captions — THYC-235

All phases use the same synthetic API stub (`stub-api.mjs`) serving `dynamicSeating: true` fixtures (staff: 10 rooms / 880 seats with synthetic occupancy 643; applicant/YL public catalog: 8th workshop capped/full at Avana 80 with no room fields). No production API is called. Manifest: Before SHA `aa8708ca898f7ff3b8de670126305b03eea0442f`; After SHA `3732f2483409f430843e72659883484b9119d7a5` (all After `tested_sha` fixed).

| File | Phase / SHA | State | Viewport | Observed |
| --- | --- | --- | --- | --- |
| `shots/thyc-dynamic-before-staff-top-1440x900.png` | Before `aa8708ca` | Staff `/staff/workshops`; old build ignores the new `dynamicSeating` / `room` / `rooms` fields | 1440×900 | Legacy quota UI; lead "วิชาละไม่เกิน 100 คน", metric "จากโควตารวม 900 คน", 0 room hints, no inventory section, no horizontal overflow |
| `shots/thyc-dynamic-before-staff-top-390x844.png` | Before `aa8708ca` | Same, mobile | 390×844 | Same legacy UI, no room hints/inventory, no horizontal overflow |
| `shots/thyc-dynamic-after-staff-top-1440x900.png` | After `3732f248` | Staff `/staff/workshops`; dynamic round selected | 1440×900 | Lead "วิชาละไม่เกินความจุห้องและไม่เกิน 100 คน"; metric "จากความจุห้องรวม 880 คน"; every row shows `ห้องที่จัดให้ (ชั่วคราว): <room> · <cap> ที่นั่ง · ยังไม่ยืนยันห้อง`; 10 room hints, no horizontal overflow |
| `shots/thyc-dynamic-after-staff-top-390x844.png` | After `3732f248` | Same, mobile | 390×844 | Mobile layout intact; dynamic lead + 643 from 880 capacity; no horizontal overflow |
| `shots/thyc-dynamic-after-staff-inventory-1440x900.png` | After `3732f248` | Staff page scrolled to room inventory | 1440×900 | Section "ห้องและความจุในรอบนี้", badge "ห้องชั่วคราว 10 ห้อง · 880 ที่นั่ง", all 10 rooms with capacities and assigned workshop or "ว่างในรอบนี้" |
| `shots/thyc-dynamic-after-staff-inventory-390x844.png` | After `3732f248` | Same, mobile scrolled | 390×844 | Inventory 2-column grid, all room cards readable, no horizontal overflow |

| `shots/thyc-dynamic-after-applicant-workshop-1440x900.png` | After `3732f248` | Applicant `/?step=2` dynamic workshop selection | 1440×900 | 10 radio options, 1 disabled full card (Simple Life · `เต็ม`), dynamic allocation note present, no room name or inventory, no horizontal overflow |
| `shots/thyc-dynamic-after-applicant-workshop-390x844.png` | After `3732f248` | Same, mobile | 390×844 | Mobile layout intact, 1 disabled full card, dynamic note in DOM, no room names, no horizontal overflow |
| `shots/thyc-dynamic-after-applicant-full-1440x900.png` | After `3732f248` | Applicant scrolled to full card | 1440×900 | Full card centered: `Simple Life พร้อมรับใช้ทุกสถานการณ์`, disabled radio, `เต็ม` badge; no room name |
| `shots/thyc-dynamic-after-applicant-full-390x844.png` | After `3732f248` | Same, mobile | 390×844 | Full card centered with disabled radio + `เต็ม`; no room name |
| `shots/thyc-dynamic-after-yl-editor-1440x900.png` | After `3732f248` | YL delegated workshop editor `/yl/groups/.../members/.../workshops` | 1440×900 | Dynamic guidance "รอบนี้จัดสรรห้องอัตโนมัติตามยอดจอง…", 10 options, 1 disabled full choice (`เต็ม`), quota text, no room names, no horizontal overflow |
| `shots/thyc-dynamic-after-yl-editor-390x844.png` | After `3732f248` | Same, mobile | 390×844 | Mobile layout intact, dynamic guidance + disabled full option, no room names, no horizontal overflow |

All runs: 0 console errors, 0 page errors, `overflowX=false`; DOM and network requests recorded in `measurements.json` and `logs/capture.log`.
