# THYC-224 — optical alignment ของ label ในปุ่มกลาง (Ivy evidence)

- **Card:** [THYC-224](https://thaiyc.atlassian.net/browse/THYC-224) · **Branch:** `fix/thyc-224-button-label-alignment`
- **Before (baseline main):** `2c6137cbc1cf2a8c925a076608a09b087c734805` · production standalone build served at `http://127.0.0.1:4489`
- **After (tested PR head):** `511de0b9b7c3c6af930dcec5ece8bf35ec06e1e9` · branch `fix/thyc-224-button-label-alignment` · production standalone build served at `http://127.0.0.1:4490`
- **Scope (final call A + trailing-icon guard):** positive allowlist only for labeled primary/secondary in shared `YCButton` (`EditorialButton`) + `YCButtonLink`, with `:not(:has(> svg))` guard; labels with a direct child SVG get **no transform and no counter-transform**; ghost/step pills receive **no transform**; no API/DB/validation/copy/color/layout change.
- **Status:** revision implemented, local checks + real-app captures passed; **not merged / not deployed / Jira not closed**.

## What changed

- `src/common/design-system/yc/yc.module.css`: scoped to `.buttonLink.buttonLink_primary .buttonLabel:not(:has(> svg)), .buttonLink.buttonLink_secondary .buttonLabel:not(:has(> svg)) { display:inline-block; transform:translateY(2px); }`; removed the `> svg` counter-transform rule entirely.
- `src/common/design-system/yc/components.tsx`: added `styles.buttonLabel` to the existing text wrapper of `YCButtonLink`; DOM structure and accessible name unchanged.
- `src/common/design-system/editorial/components.module.css`: scoped to `.button.button_primary .buttonLabel:not(:has(> svg)), .button.button_secondary .buttonLabel:not(:has(> svg)) { display:inline-block; transform:translateY(2px); }`; removed the `> svg` counter-transform rule entirely; kept the base `.buttonLabel { display:inline-flex; align-items:center; gap:8px }` unchanged.
- `src/common/design-system/editorial/components.tsx`: no markup change needed (existing `<span className={styles.buttonLabel}>` already wraps children; icon/spinner remain siblings outside it).
- Tests: updated `button-label-alignment.spec.ts` CSS guard to assert `:not(:has(> svg))` selectors + `display:inline-block` + `translateY(2px)`, no unscoped rules, no `:not(.button_ghost)`, no transform on child SVG/trailing-icon labels, and no `translateY(-2px)`; label-wrapper/icon-only/loading-only tests remain green.

**Guard note:** labels containing a direct child `<svg>` (e.g. `YCButtonLink` secondary `เข้าสู่พื้นที่ YL` + `ArrowRight` in YlShortcut, or `YCButton` primary `บันทึกและถัดไป` + `ArrowRight`) match none of the scoped rules, so they keep Before's display/transform/geometry exactly. A source scan of all `YCButton`/`EditorialButton`/`YCButtonLink` usages found no nested SVG inside a label wrapper (all icon-children labels use direct SVG children). Ghost and other variants remain outside the allowlist.

## Optical measurement — exact branch CSS + IBM Plex Sans Thai Bold 700 (DPR3)

Method: `harness/harness-{before,after}-{core,states-a,states-b}.html` loads the real `editorial/tokens.css`, `editorial/components.module.css` and `yc/yc.module.css` from each revision, plus real `public/yc27/IBMPlexSansThai-Bold.ttf`. Editorial `.buttonLabel` is isolated as `.ed-buttonLabel` in the harness to mirror CSS Modules hashing between the two modules. Screenshots at 390×700 and 1440×700, DPR3, Chromium headless, reduced motion. Ink bbox is measured from screenshot pixels against each button's computed background; offset = ink center − button border-box center. Negative = ink sits high.

### Core labels (all 6 design-review labels)

| Viewport | Label | Before offset (CSS px) | After offset (CSS px) | After top / bottom gap (CSS px) | Gap diff | Height Before → After | Width Before → After | Icon center offset Before → After |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 390 | Primary `ไปกรอกข้อมูลทั่วไป` (icon prop) | -1.5 | **0.5** | 16.33 / 15.33 | 1 | 54 → 54 | 198.734 → 198.734 | 0.5 → 0.5 |
| 390 | Primary `เลือก Workshop` (icon prop · label จาก PR #151) | -1.17 | **0.83** | 19.33 / 17.67 | 1.67 | 54 → 54 | 187.469 → 187.469 | 0.5 → 0.5 |
| 390 | Primary `แนบหลักฐานการชำระเงิน` (icon prop · label จาก PR #151) | -1 | **1** | 19 / 17 | 2 | 54 → 54 | 244.703 → 244.703 | 0.5 → 0.5 |
| 390 | Primary `ตรวจสอบและส่งใบสมัคร` (icon prop · worst · label จาก PR #151) | -3.33 | **-1.33** | 18 / 20.67 | 2.67 | 54 → 54 | 239.656 → 239.656 | 0.5 → 0.5 |
| 390 | Secondary `ดูคำถามที่พบบ่อย` (YCButtonLink · /status mobile 13.5px override) | -0.67 | **1.33** | 18.67 / 16 | 2.67 | 54 → 54 | 121.594 → 121.594 | — |
| 390 | Secondary `อัปเดตสถานะ` (YCButton · /status mobile 13.5px override) | -1.67 | **0.33** | 21.33 / 20.67 | 0.67 | 54 → 54 | 98.703 → 98.703 | — |
| 1440 | Primary `ไปกรอกข้อมูลทั่วไป` (icon prop) | -1.5 | **0.5** | 15.33 / 14.33 | 1 | 52 → 52 | 198.734 → 198.734 | 0.5 → 0.5 |
| 1440 | Primary `เลือก Workshop` (icon prop · label จาก PR #151) | -1.17 | **0.83** | 18.33 / 16.67 | 1.67 | 52 → 52 | 187.469 → 187.469 | 0.5 → 0.5 |
| 1440 | Primary `แนบหลักฐานการชำระเงิน` (icon prop · label จาก PR #151) | -1 | **1** | 18 / 16 | 2 | 52 → 52 | 244.703 → 244.703 | 0.5 → 0.5 |
| 1440 | Primary `ตรวจสอบและส่งใบสมัคร` (icon prop · worst · label จาก PR #151) | -3.33 | **-1.33** | 17 / 19.67 | 2.67 | 52 → 52 | 239.656 → 239.656 | 0.5 → 0.5 |
| 1440 | Secondary `ดูคำถามที่พบบ่อย` (YCButtonLink · /status mobile 13.5px override) | -1.67 | **0.33** | 15 / 14.33 | 0.67 | 52 → 52 | 160.047 → 160.047 | — |
| 1440 | Secondary `อัปเดตสถานะ` (YCButton · /status mobile 13.5px override) | -2.67 | **-0.67** | 17.33 / 18.67 | 1.33 | 50 → 50 | 132.906 → 132.906 | — |

- **Before worst:** -3.33 CSS px (`ตรวจสอบและส่งใบสมัคร`) · **After worst:** |1.33| CSS px → **PASS ≤ 1.5** for every listed label at 390 and 1440.
- **After worst top/bottom gap diff:** 2.67 CSS px → **PASS ≤ 3.0**.
- **Geometry:** height/width delta = **0** for every core label at both viewports (primary mobile 54, secondary `YCButton` mobile 54/desktop 50; `YCButtonLink` secondary measured 52 desktop in the actual CSS, unchanged Before → After; secondary mobile 54). Note: design review's 50px desktop secondary matches `YCButton`; actual `YCButtonLink` secondary inherits 52px from `.buttonLink` before and after, so it was not changed.

### State coverage (exact-CSS harness)

| Viewport | Case | Before offset | After offset | After gap diff | Height | Width | Icon/spinner center Before → After | Lines |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 390 | `button-icon-label` | -3.33 | -1.33 | 2.67 | 54 → 54 | 224.016 → 224.016 | 0.5 → 0.5 | 1 → 1 |
| 1440 | `button-icon-label` | -3.33 | -1.33 | 2.67 | 52 → 52 | 224.016 → 224.016 | 0.5 → 0.5 | 1 → 1 |
| 390 | `button-loading-label` | -3 | -1 | 2 | 54 → 54 | 149.094 → 149.094 | 0 → 0 | 1 → 1 |
| 1440 | `button-loading-label` | -3 | -1 | 2 | 52 → 52 | 149.094 → 149.094 | 0 → 0 | 1 → 1 |
| 390 | `button-disabled-primary` | -3.33 | -1.33 | 2.67 | 54 → 54 | 210.656 → 210.656 | — | 1 → 1 |
| 1440 | `button-disabled-primary` | -3.33 | -1.33 | 2.67 | 52 → 52 | 210.656 → 210.656 | — | 1 → 1 |
| 390 | `button-disabled-secondary` | -3.33 | -1.33 | 2.67 | 54 → 54 | 103.219 → 103.219 | — | 1 → 1 |
| 1440 | `button-disabled-secondary` | -3.33 | -1.33 | 2.67 | 50 → 50 | 103.219 → 103.219 | — | 1 → 1 |
| 390 | `button-loading-only` | — | — | — | 54 → 54 | 70 → 70 | 0 → 0 | — → — |
| 1440 | `button-loading-only` | — | — | — | 50 → 50 | 70 → 70 | 0 → 0 | — → — |
| 390 | `button-icon-only` | — | — | — | 54 → 54 | 71 → 71 | 0.5 → 0.5 | — → — |
| 1440 | `button-icon-only` | — | — | — | 50 → 50 | 71 → 71 | 0.5 → 0.5 | — → — |
| 390 | `link-icon-only` | — | — | — | 54 → 54 | 73 → 73 | 0.5 → 0.5 | — → — |
| 1440 | `link-icon-only` | — | — | — | 52 → 52 | 73 → 73 | 0.5 → 0.5 | — → — |
| 390 | `button-legacy-icon-children` | 2.33 | 2.33 | 4.67 | 54 → 54 | 151.031 → 151.031 | -0.5 → -0.5 | 1 → 1 |
| 1440 | `button-legacy-icon-children` | 2.14 | 2.14 | 4.28 | 46.391 → 46.391 | 151.031 → 151.031 | 0.3 → 0.3 | 1 → 1 |
| 390 | `link-trailing-icon-children` | 1.5 | 1.5 | 3 | 54 → 54 | 153.109 → 153.109 | -2 → -2 | 1 → 1 |
| 1440 | `link-trailing-icon-children` | 1.11 | 1.11 | 2.22 | 52 → 52 | 153.109 → 153.109 | -2.39 → -2.39 | 1 → 1 |
| 390 | `button-primary-trailing-icon-children` | -3.17 | -3.17 | 6.33 | 54 → 54 | 172.625 → 172.625 | -0.5 → -0.5 | 1 → 1 |
| 1440 | `button-primary-trailing-icon-children` | -3.56 | -3.56 | 7.11 | 52 → 52 | 172.625 → 172.625 | 0.11 → 0.11 | 1 → 1 |
| 390 | `multiline-secondary` | -0.75 | 1.25 | 2.49 | 89.172 → 89.172 | 190 → 190 | — | 3 → 3 |
| 1440 | `multiline-secondary` | -1.14 | 0.86 | 1.71 | 89.172 → 89.172 | 190 → 190 | — | 3 → 3 |

- **Icon-only / spinner-only:** icon/spinner center offsets unchanged; button dimensions unchanged; empty label wrapper stays empty.
- **Loading with label:** spinner center offset 0.00 → 0.00 at both viewports; label moved +2px; height/width unchanged; no overlap.
- **Multiline:** 3 lines, height 89.172 → 89.172, width 190 → 190, `scrollWidth === clientWidth` (188 = 188), no clipping/overflow.
- **Ghost `.button_ghost` (exact-CSS harness):** offsets and gap diffs are identical Before → After; Delta = **0** at both viewports; DOM icon center / raster ink center unchanged (1440: 0.3 → 0.3; 390: -0.5 → -0.5); no transform applies.
- **Trailing icon inside link children (YlShortcut pattern, guard):** Before == After exactly — 390 offset **+1.50 / gap 3.00** (Before and After), 1440 **+1.11 / gap 2.22**; icon center −2.00 → −2.00 (390) and −2.39 → −2.39 (1440); geometry H/W delta 0; computed label/icon transform **none**.
- **Trailing icon inside primary button children (guard):** Before == After exactly — 390 offset −3.17 / gap 6.33, 1440 −3.56 / gap 7.11; icon center −0.50 / +0.11 unchanged; geometry H/W delta 0; computed label/icon transform **none**.

## Real-app measurements (production standalone builds + synthetic API stub)

Before/After production builds were run against synthetic local API stub `127.0.0.1:18783` with synthetic applicant `synthetic.applicant224@example.test` only (including synthetic YL manageGroups for YlShortcut). No production API, Postgres, deploy, or real applicant data. Console errors: **0** across all 20 real-app captures.

### /status — owner-reported Draft state (profile ยังไม่ครบ)

| Viewport | Button | Before offset | After offset | Shift | Height Before → After | Width Before → After | Icon center Before → After |
|---|---|---:|---:|---:|---:|---:|---:|
| 390 | ไปกรอกข้อมูลทั่วไป | -1.81 | **0.19** | 2 | 54 → 54 | 314 → 314 | 0.19 → 0.19 |
| 390 | ดูคำถามที่พบบ่อย | -0.81 | **1.19** | 2 | 54 → 54 | 152 → 152 | — |
| 390 | อัปเดตสถานะ | -1.81 | **0.19** | 2 | 54 → 54 | 152 → 152 | — |
| 1440 | ไปกรอกข้อมูลทั่วไป | -1.89 | **0.11** | 2 | 52 → 52 | 198.734 → 198.734 | 0.11 → 0.11 |
| 1440 | ดูคำถามที่พบบ่อย | -1.89 | **0.11** | 2 | 52 → 52 | 160.047 → 160.047 | — |
| 1440 | อัปเดตสถานะ | -3.39 | **-1.39** | 2 | 50 → 50 | 132.906 → 132.906 | — |

- Real-app offsets are measured on DPR1 screenshots (1 CSS px raster grid), so they are supplemental to the DPR3 exact-CSS harness. All three owner-reported buttons moved +2 CSS px and remain within ±1.5 CSS px after the fix at both viewports.
- Loading: click “อัปเดตสถานะ” with delayed `GET /v1/registration/status` (2.2s); spinner center offset **0.00 → 0.00** CSS px; button dimensions unchanged; spinner sits left of label with no overlap. Screenshot captures show the loading state at 390 and 1440.
- Representative page `/` (RegistrationEditor, synthetic incomplete profile): “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon prop), “บันทึกร่าง” (icon prop), “บันทึกและถัดไป” (trailing arrow direct child) all keep identical height/width Before → After at 390 and 1440 (e.g. 390 reference copy 54 → 54 / 320 → 320; actions 52 → 52 / 320 → 320; 1440 reference copy 50 → 50 / 195.438 → 195.438; actions 52 → 52 / 137.25 → 137.25 and 172.625 → 172.625). “บันทึกและถัดไป” guard: 390 offset −2.25 → −2.25, gap 4.50 → 4.50, icon offset +0.25 → +0.25; 1440 offset −2.33 → −2.33, gap 4.66 → 4.66, icon offset −0.33 → −0.33; computed label/icon transform `none`.
- Real-app YlShortcut (`/` receipt step, synthetic YL manageGroups; link “เข้าสู่พื้นที่ YL” + ArrowRight in children): Before == After exactly — 390 offset −3.07 → −3.07, gap 6.14 → 6.14, H 63.391 → 63.391, W 324 → 324, label transform `none`, icon offset 10.93 → 10.93; 1440 offset −2.32 → −2.32, gap 4.64 → 4.64, H 63.391 → 63.391, W 129.75 → 129.75, label transform `none`, icon offset 11.68 → 11.68 (existing real-app layout wraps the arrow below the text; unchanged).

### Ghost regression guard — real-app `/` step pills (Before == After exactly)

Final call A removes ghost from scope; before/after pixel offsets and gap diffs are identical (Delta = 0.00 CSS px) at 390 and 1440. Computed label transform on ghost is `none` After.

| Scenario | Viewport | Ghost step pill | Before offset | After offset | Delta | Gap diff Before → After | H Before → After | W Before → After |
|---|---:|---|---:|---:|---:|---:|---:|---:|
| `editor-actions` | 390 | 2 เลือก Workshop | 0 | 0 | **0.00** | 0 → 0 | 47 → 47 | 114 → 114 |
| `editor-actions` | 390 | 3 ใบเสร็จสมัครค่าย | -2 | -2 | **0.00** | 4 → 4 | 47 → 47 | 114 → 114 |
| `editor-reference` | 390 | 1 ข้อมูลทั่วไป | -0.05 | -0.05 | **0.00** | 0.09 → 0.09 | 44 → 44 | 114 → 114 |
| `editor-reference` | 390 | 2 เลือก Workshop | -0.05 | -0.05 | **0.00** | 0.09 → 0.09 | 47 → 47 | 114 → 114 |
| `editor-reference` | 390 | 3 ใบเสร็จสมัครค่าย | -2.05 | -2.05 | **0.00** | 4.09 → 4.09 | 47 → 47 | 114 → 114 |
| `editor-reference` | 1440 | 1 ข้อมูลทั่วไป | -2.4 | -2.4 | **0.00** | 4.8 → 4.8 | 50.391 → 50.391 | 148.328 → 148.328 |
| `editor-reference` | 1440 | 2 เลือก Workshop | -1.9 | -1.9 | **0.00** | 3.8 → 3.8 | 50.391 → 50.391 | 162.953 → 162.953 |
| `editor-reference` | 1440 | 3 ใบเสร็จสมัครค่าย | -2.4 | -2.4 | **0.00** | 4.8 → 4.8 | 50.391 → 50.391 | 165.063 → 165.063 |

- 390 `editor-actions` ghost pills: **+0.5 / 0 / −2.0** Before → **+0.5 / 0 / −2.0** After (Delta 0); gap diffs identical (1.0 / 0 / 4.0).
- 390 `editor-reference` ghost pills: **−0.05 / −0.05 / −2.05** Before → **−0.05 / −0.05 / −2.05** After (Delta 0); gap diffs identical (0.09 / 0.09 / 4.09).
- 1440 ghost pills were visible and measured in `editor-reference` (3/3): −2.4 / −1.9 / −2.4 Before → identical After (Delta 0; gap diff 4.8 / 3.8 / 4.8 identical). The 1440 `editor-actions` capture is scrolled to the bottom action buttons, so ghost pills are outside that viewport; both 1440 ghost measurements present are Delta 0. Pre-existing desktop ghost offsets are not part of this card and were not changed.

### Copy reference — accepted limitation (not counted as passing <= 1.5, not blocking THYC-224)

| Viewport | Button | Before offset | After offset | Delta | Gap diff Before → After | H Before → After | W Before → After | Status |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 390 | Secondary `คัดลอกรหัสอ้างอิง` | -4.12 | -2.12 | +2 | 8.25 → 4.25 | 54 → 54 | 320 → 320 | accepted limitation; improved 2px vs Before; **not passing <=1.5** |
| 1440 | Secondary `คัดลอกรหัสอ้างอิง` | -4.08 | -2.08 | +2 | 8.16 → 4.16 | 50 → 50 | 195.438 → 195.438 | accepted limitation; improved 2px vs Before; **not passing <=1.5** |

- Expected values confirmed: **After −2.12 (390) / −2.08 (1440)** vs Before −4.12 / −4.08 (improved, not worsened); no per-button override; follow-up card separate.

## Clean-archive checks (`511de0b9b7c3c6af930dcec5ece8bf35ec06e1e9`)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) |
| `pnpm test` | **PASS** — Vitest **113 files / 1002 tests** + Node tooling **8** + **11** tests (first run; no rerun needed) |
| `pnpm typecheck` | **PASS** (exit 0) |
| `pnpm lint` | **PASS** — 0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts` |
| `pnpm sitemap:check` | **PASS** — 31 routes, 89 local links |
| `pnpm build` (After + Before) | **PASS** (exit 0 both) |

GitHub Actions CI is billing-blocked and is not claimed green. Logs are in `logs/`.

## Screenshots (32 files in `shots/`)

| File | Caption | SHA-256 |
|---|---|---|
| `shots/thyc224-app-after-editor-actions-1440x900.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ghost step pills unchanged + “บันทึกและถัดไป” trailing arrow label transform none · After · head 511de0b9 · 1440x900 | `965b0aa3ab832f86c4b9b6300450cd37f83ce679e0a182b6736becd081e60678` |
| `shots/thyc224-app-after-editor-actions-390x844.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ghost step pills unchanged + “บันทึกและถัดไป” trailing arrow label transform none · After · head 511de0b9 · 390x844 | `dba374b7cb79899245502798e3388c827f93a44512c52061f1e1db9e29974bcb` |
| `shots/thyc224-app-after-editor-reference-1440x900.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) + ghost step pills unchanged · After · head 511de0b9 · 1440x900 | `63e6d5309692ebd3897366e27d85cdaa686798f7cd6c1fb2b83c599ef1769303` |
| `shots/thyc224-app-after-editor-reference-390x844.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) + ghost step pills unchanged · After · head 511de0b9 · 390x844 | `6592e1bee2006ea4a76fb8d6c4539b1c328f93edd7c3415f825a249554acb014` |
| `shots/thyc224-app-after-status-1440x900.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · After · head 511de0b9 · 1440x900 | `5271d9d2b671522e96235a309f7712dd4bf02896d973224cc620c614e75a09ea` |
| `shots/thyc224-app-after-status-390x844.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · After · head 511de0b9 · 390x844 | `48d668e265311e80f32e4b2df943507745fbe634a348f01d3c3e2a03f41869f9` |
| `shots/thyc224-app-after-status-loading-1440x900.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · After · head 511de0b9 · 1440x900 | `741ae1beb619536b5626bb22b4e52beb20a594f209041075e555fd132370bbb8` |
| `shots/thyc224-app-after-status-loading-390x844.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · After · head 511de0b9 · 390x844 | `df60c65a6bfe00dfcf813968136dd0cecf71a00609badd4243af72894f2b8655` |
| `shots/thyc224-app-after-yl-shortcut-1440x900.png` | หน้า / · Receipt step (synthetic YL manageGroups) · YlShortcut “เข้าสู่พื้นที่ YL” + ArrowRight trailing icon child · guard no transform, Before == After · After · head 511de0b9 · 1440x900 | `38287e898f9bd12b2130a8c5a92f95c7874a33b031698ff7eb09307cbfc77824` |
| `shots/thyc224-app-after-yl-shortcut-390x844.png` | หน้า / · Receipt step (synthetic YL manageGroups) · YlShortcut “เข้าสู่พื้นที่ YL” + ArrowRight trailing icon child · guard no transform, Before == After · After · head 511de0b9 · 390x844 | `14d98eaedc0ca3735353360967750d244e112dfed39ae919e99fd7c74654fa8e` |
| `shots/thyc224-app-before-editor-actions-1440x900.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow direct child) · Before · head 2c6137cb · 1440x900 | `4ced938882cc9b8b9930dd6d86e30077189cdcee2fa15fdaf33f6ba0398ed327` |
| `shots/thyc224-app-before-editor-actions-390x844.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow direct child) · Before · head 2c6137cb · 390x844 | `c87467e7efb5a34353ac331ddfb596717d3f5e59e434259b3d22690e754c93f7` |
| `shots/thyc224-app-before-editor-reference-1440x900.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · Before · head 2c6137cb · 1440x900 | `0308bde669732e03e8baaa5d184dffba2585272ba894cf8d041172a156790b0d` |
| `shots/thyc224-app-before-editor-reference-390x844.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · Before · head 2c6137cb · 390x844 | `0940186f4d30c9efc1a1269b5fdd54bdf4ef2ab2308f7f5e5143ef65a2333578` |
| `shots/thyc224-app-before-status-1440x900.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · Before · head 2c6137cb · 1440x900 | `d7ddda3f19b6922e1a30a66ce36a8dce1e4b679ebc95e883583de1174473b3a7` |
| `shots/thyc224-app-before-status-390x844.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · Before · head 2c6137cb · 390x844 | `003f3174e40355fddfd4a7c6e9395adfbfa101a04a15afaa702d3b96f986e19b` |
| `shots/thyc224-app-before-status-loading-1440x900.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · Before · head 2c6137cb · 1440x900 | `9523104f266a394a14cc9bce4e03b24fb2cd7fa7a8cbe2deabec6908ae86e319` |
| `shots/thyc224-app-before-status-loading-390x844.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · Before · head 2c6137cb · 390x844 | `e895e47fff04a7eeb53eeb9bd4dbe6cc371d4e85844e86568a28285d74ab5f65` |
| `shots/thyc224-app-before-yl-shortcut-1440x900.png` | หน้า / · Receipt step (synthetic YL manageGroups) · YlShortcut “เข้าสู่พื้นที่ YL” + ArrowRight trailing icon child · Before · head 2c6137cb · 1440x900 | `38287e898f9bd12b2130a8c5a92f95c7874a33b031698ff7eb09307cbfc77824` |
| `shots/thyc224-app-before-yl-shortcut-390x844.png` | หน้า / · Receipt step (synthetic YL manageGroups) · YlShortcut “เข้าสู่พื้นที่ YL” + ArrowRight trailing icon child · Before · head 2c6137cb · 390x844 | `14d98eaedc0ca3735353360967750d244e112dfed39ae919e99fd7c74654fa8e` |
| `shots/thyc224-harness-after-core-1440x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · After · head 511de0b9 · DPR3 · 1440x700 | `299590fedfd5eb192eb1aa06c50934ad46859004034b567fefa94bb1c9da4173` |
| `shots/thyc224-harness-after-core-390x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · After · head 511de0b9 · DPR3 · 390x700 | `8ee0233d96b71b2229d4a29b2c2354fd560f496d72a53d1ba9587a21b1540cc4` |
| `shots/thyc224-harness-after-states-a-1440x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · After · head 511de0b9 · DPR3 · 1440x700 | `cf5708696cf495a68ad69a01d67df8b8de007a09b5ea32c59aeb55fc5816a02e` |
| `shots/thyc224-harness-after-states-a-390x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · After · head 511de0b9 · DPR3 · 390x700 | `c69bcc9c9084df4544b36043546fcd030ac8b40aec8e6b5d562a73839d0ecfc7` |
| `shots/thyc224-harness-after-states-b-1440x700.png` | exact-CSS harness · icon-only, ghost Δ 0, trailing icon link + primary button guard Before==After (Δ 0), multiline 3 บรรทัด · After · head 511de0b9 · DPR3 · 1440x700 | `8a01eb8e29238958f393e78ea1f18eacde9064d2fd6be835dd8258d5603c8821` |
| `shots/thyc224-harness-after-states-b-390x700.png` | exact-CSS harness · icon-only, ghost Δ 0, trailing icon link + primary button guard Before==After (Δ 0), multiline 3 บรรทัด · After · head 511de0b9 · DPR3 · 390x700 | `5b78a3283c2d2838a9f31d860077f87ed0cdb96c937634233a7589ddf480661e` |
| `shots/thyc224-harness-before-core-1440x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · Before · head 2c6137cb · DPR3 · 1440x700 | `a4943f8b18c2fc70d0ff481795eff84f85a7ea95e3c867b929695714b65c7a4d` |
| `shots/thyc224-harness-before-core-390x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · Before · head 2c6137cb · DPR3 · 390x700 | `5f68e88971b09d26d771d8912de8f2d4d45f4f7a9177a47d66eb58d8fd01c831` |
| `shots/thyc224-harness-before-states-a-1440x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · Before · head 2c6137cb · DPR3 · 1440x700 | `5567c354fecc3fd8a072ffdb0b644b4e4c1f018ee9d64b6ee749227150d3db77` |
| `shots/thyc224-harness-before-states-a-390x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · Before · head 2c6137cb · DPR3 · 390x700 | `d159ae496a7c2355e8e13bc1c4bbcf41689abc7d393ab6e61305c5dfed22465f` |
| `shots/thyc224-harness-before-states-b-1440x700.png` | exact-CSS harness · icon-only, ghost unchanged, trailing icon link + primary button, multiline 3 บรรทัด · Before · head 2c6137cb · DPR3 · 1440x700 | `d47e7f746a0b01d0c39c7477bea85421054458c73e0e3fc4653bb48048d1c1d0` |
| `shots/thyc224-harness-before-states-b-390x700.png` | exact-CSS harness · icon-only, ghost unchanged, trailing icon link + primary button, multiline 3 บรรทัด · Before · head 2c6137cb · DPR3 · 390x700 | `7f12f26b130809da67143d9c098036a709aa02b713178326cd57181ed0ee6e48` |

## Limitations / review notes

- Local verification only against synthetic API stub + synthetic applicant data; no real API/Postgres/deploy/production data.
- GitHub Actions CI is billing-blocked and not claimed green; local clean-archive checks above are the evidence.
- PR #151 / THYC-223 is not merged and was not touched; labels from THYC-223 are covered in the exact-CSS harness only.
- Final call A: positive allowlist primary/secondary only; ghost buttons/step pills receive no transform and are verified Before == After exactly (Delta 0). Desktop ghost pre-existing offsets are not in scope.
- `คัดลอกรหัสอ้างอิง` is an accepted limitation / out-of-scope follow-up: Before −4.12 (390) / −4.08 (1440) → After −2.12 / −2.08 (improved 2px, not worsened); it is NOT counted as passing <=1.5 and does not block THYC-224. No per-button override.
- Trailing-icon guard: direct child SVG labels in primary/secondary (`YCButtonLink` YlShortcut and `YCButton` primary “บันทึกและถัดไป”) keep Before exactly (Delta 0 offset/gap/icon/geometry; no transform); no nested SVG inside a label wrapper was found in source scan. Ghost/legacy icon-in-children also Delta 0.
- Not merged / not deployed / Jira evidence comment revision only; no Jira status change or close.
