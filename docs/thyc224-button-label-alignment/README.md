# THYC-224 — optical alignment ของ label ในปุ่มกลาง (Ivy evidence)

- **Card:** [THYC-224](https://thaiyc.atlassian.net/browse/THYC-224) · **Branch:** `fix/thyc-224-button-label-alignment`
- **Before (baseline main):** `2c6137cbc1cf2a8c925a076608a09b087c734805` · production standalone build served at `http://127.0.0.1:4485`
- **After (tested PR head):** `d312c6994d22cd85aa831ed46fc2d2af88ebd6f6` · branch `fix/thyc-224-button-label-alignment` · production standalone build served at `http://127.0.0.1:4486`
- **Scope:** shared `YCButton` (`EditorialButton`) + `YCButtonLink` only; label-only `translateY(2px)`; no API/DB/validation/copy/color/layout change.
- **Status:** implemented, local checks + real-app captures passed; **not merged / not deployed / Jira not closed**.

## What changed

- `src/common/design-system/yc/yc.module.css`: added `.buttonLink .buttonLabel { display:inline-block; transform:translateY(2px); }` and kept any icon passed inside children centered with a `-2px` counter-transform.
- `src/common/design-system/yc/components.tsx`: added `styles.buttonLabel` to the existing text wrapper of `YCButtonLink`; DOM structure and accessible name unchanged.
- `src/common/design-system/editorial/components.module.css`: applied `transform:translateY(2px)` to the existing `.buttonLabel` (kept its existing inline-flex/gap:8px layout for legacy icon-in-children buttons) plus a `-2px` counter-transform for direct child SVG icons.
- `src/common/design-system/editorial/components.tsx`: no markup change needed (existing `<span className={styles.buttonLabel}>` already wraps children; icon/spinner remain siblings outside it).
- Tests: added label-wrapper separation, icon-only and loading-only coverage in `editorial/components.spec.tsx` and `yc/components.spec.tsx`; existing disabled/ref/click tests remain green.

**Design note:** the design review's exact suggested `.button .buttonLabel { display:inline-block; ... }` could not be applied literally to `EditorialButton` because its existing `.buttonLabel` is an `inline-flex` layout wrapper used by legacy buttons that put an icon inside `children` (AppShell sign-out, Staff pages). Keeping `inline-flex` and counter-transforming direct child SVGs preserves their `gap:8px` layout and keeps the icon at the same center. `YCButtonLink` uses the exact `display:inline-block` rule.

## Optical measurement — exact branch CSS + IBM Plex Sans Thai Bold 700 (DPR3)

Method: `harness/harness-{before,after}-{core,states-a,states-b}.html` loads the real `editorial/tokens.css`, `editorial/components.module.css` and `yc/yc.module.css` from each revision, plus real `public/yc27/IBMPlexSansThai-Bold.ttf`. Screenshots at 390×700 and 1440×700, DPR3, Chromium headless, reduced motion. Ink bbox is measured from screenshot pixels against each button's computed background; offset = ink center − button border-box center. Negative = ink sits high.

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
| 390 | `button-legacy-icon-children` | 2.33 | 4.33 | 8.67 | 54 → 54 | 151.031 → 151.031 | -0.5 → -0.5 | 1 → 1 |
| 1440 | `button-legacy-icon-children` | 2.14 | 4.14 | 8.28 | 46.391 → 46.391 | 151.031 → 151.031 | 0.3 → 0.3 | 1 → 1 |
| 390 | `link-trailing-icon-children` | 1.5 | 3.5 | 7 | 54 → 54 | 153.109 → 153.109 | -2 → -1.83 | 1 → 1 |
| 1440 | `link-trailing-icon-children` | 1.11 | 3.11 | 6.22 | 52 → 52 | 153.109 → 153.109 | -2.39 → -1.89 | 1 → 1 |
| 390 | `multiline-secondary` | -0.75 | 1.25 | 2.49 | 89.172 → 89.172 | 190 → 190 | — | 3 → 3 |
| 1440 | `multiline-secondary` | -1.14 | 0.86 | 1.71 | 89.172 → 89.172 | 190 → 190 | — | 3 → 3 |

- **Icon-only / spinner-only:** icon/spinner center offsets unchanged; button dimensions unchanged; empty label wrapper stays empty.
- **Loading with label:** spinner center offset 0.00 → 0.00 at both viewports; label moved +2px; height/width unchanged; no overlap.
- **Multiline:** 3 lines, height 89.172 → 89.172, width 190 → 190, `scrollWidth === clientWidth` (188 = 188), no clipping/overflow.
- **Legacy icon inside `children`:** DOM icon center / raster ink center unchanged (e.g. 1440: 0.5 → 0.5; 390: -0.5 → -0.5). The ghost legacy row's optical offset is outside the primary/secondary AC set (it uses ghost styling); icon position is the regression check here.
- **Trailing icon inside link children (YlShortcut pattern):** DOM icon rect is identical Before → After; raster ink bbox center varied 0.17–0.5 CSS px at the antialias edge due the transform layer. Standard icon-prop YCButtonLink/YCButton icons are unchanged (±0.00 raster shift in this harness).

## Real-app measurements (production standalone builds + synthetic API stub)

Before/After production builds were run against synthetic local API stub `127.0.0.1:18781` with synthetic applicant `synthetic.applicant224@example.test` only. No production API, Postgres, deploy, or real applicant data. Console errors: **0** across all 16 real-app captures.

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
- Representative page `/` (RegistrationEditor, synthetic incomplete profile): “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon prop), “บันทึกร่าง” (icon prop), “บันทึกและถัดไป” (trailing arrow inside children) all keep identical height/width Before → After at 390 and 1440 (e.g. 390 reference copy 54 → 54 / 320 → 320; actions 52 → 52 / 320 → 320; 1440 reference copy 50 → 50 / 195.438 → 195.438; actions 52 → 52 / 137.25 → 137.25 and 172.625 → 172.625).

## Clean-archive checks (`d312c6994d22cd85aa831ed46fc2d2af88ebd6f6`)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) |
| `pnpm test` | **PASS** — Vitest **112 files / 1000 tests** + Node tooling **8** + **11** tests |
| `pnpm typecheck` | **PASS** (exit 0) |
| `pnpm lint` | **PASS** — 0 errors, 1 pre-existing warning in `src/modules/staff/services/operations/index.ts` |
| `pnpm sitemap:check` | **PASS** — 31 routes, 89 local links |
| `pnpm build` (After + Before) | **PASS** (exit 0 both) |

GitHub Actions CI is billing-blocked and is not claimed green. Logs are in `logs/`.

## Screenshots (28 files in `shots/`)

| File | Caption | SHA-256 |
|---|---|---|
| `shots/thyc224-app-after-editor-actions-1440x900.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow) · After · head d312c699 · 1440x900 | `86ef9bcd6ca9453c750c2d1c197b10b03c79d258c7dedf1af075300eb4233769` |
| `shots/thyc224-app-after-editor-actions-390x844.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow) · After · head d312c699 · 390x844 | `e1ddab0b396897ec2de358febef5ddb2f668dc0a7cbe7ae7d1b41aec955e5f53` |
| `shots/thyc224-app-after-editor-reference-1440x900.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · After · head d312c699 · 1440x900 | `698d9722b33fcbbf2ce494513d820290de5ebb3441a4551d2270b6fc4d38677a` |
| `shots/thyc224-app-after-editor-reference-390x844.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · After · head d312c699 · 390x844 | `1e400fb88a3c8e01f07fdb05f1c8dcc6aaa541e59b25e255352993f37759fccc` |
| `shots/thyc224-app-after-status-1440x900.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · After · head d312c699 · 1440x900 | `b4fd88b12d95b9b1bbd129b013d57d41ce86ec60a6cb76ee74a90f2848d89dbd` |
| `shots/thyc224-app-after-status-390x844.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · After · head d312c699 · 390x844 | `48d668e265311e80f32e4b2df943507745fbe634a348f01d3c3e2a03f41869f9` |
| `shots/thyc224-app-after-status-loading-1440x900.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · After · head d312c699 · 1440x900 | `50454bfea253451bb0535fe4afd656ab3156f7e60c1064d2d64bc4e13990d372` |
| `shots/thyc224-app-after-status-loading-390x844.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · After · head d312c699 · 390x844 | `df60c65a6bfe00dfcf813968136dd0cecf71a00609badd4243af72894f2b8655` |
| `shots/thyc224-app-before-editor-actions-1440x900.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow) · Before · head 2c6137cb · 1440x900 | `4ced938882cc9b8b9930dd6d86e30077189cdcee2fa15fdaf33f6ba0398ed327` |
| `shots/thyc224-app-before-editor-actions-390x844.png` | หน้า / · RegistrationEditor · synthetic profile ยังไม่ครบ · ปุ่มท้ายฟอร์ม “บันทึกร่าง” (icon prop) + “บันทึกและถัดไป” (trailing arrow) · Before · head 2c6137cb · 390x844 | `c87467e7efb5a34353ac331ddfb596717d3f5e59e434259b3d22690e754c93f7` |
| `shots/thyc224-app-before-editor-reference-1440x900.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · Before · head 2c6137cb · 1440x900 | `0308bde669732e03e8baaa5d184dffba2585272ba894cf8d041172a156790b0d` |
| `shots/thyc224-app-before-editor-reference-390x844.png` | หน้า / · RegistrationEditor ขั้นข้อมูลทั่วไป · synthetic profile ยังไม่ครบ · การ์ดรหัสอ้างอิง + ปุ่ม “คัดลอกรหัสอ้างอิง” (YCButton secondary + icon) · Before · head 2c6137cb · 390x844 | `0940186f4d30c9efc1a1269b5fdd54bdf4ef2ab2308f7f5e5143ef65a2333578` |
| `shots/thyc224-app-before-status-1440x900.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · Before · head 2c6137cb · 1440x900 | `d7ddda3f19b6922e1a30a66ce36a8dce1e4b679ebc95e883583de1174473b3a7` |
| `shots/thyc224-app-before-status-390x844.png` | หน้า /status · Draft ยังไม่ส่งใบสมัคร (profile ยังไม่ครบ) · Before · head 2c6137cb · 390x844 | `003f3174e40355fddfd4a7c6e9395adfbfa101a04a15afaa702d3b96f986e19b` |
| `shots/thyc224-app-before-status-loading-1440x900.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · Before · head 2c6137cb · 1440x900 | `9523104f266a394a14cc9bce4e03b24fb2cd7fa7a8cbe2deabec6908ae86e319` |
| `shots/thyc224-app-before-status-loading-390x844.png` | หน้า /status · Draft · กด “อัปเดตสถานะ” + หน่วง GET status 2.2s (loading spinner+label) · Before · head 2c6137cb · 390x844 | `e895e47fff04a7eeb53eeb9bd4dbe6cc371d4e85844e86568a28285d74ab5f65` |
| `shots/thyc224-harness-after-core-1440x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · After · head d312c699 · DPR3 · 1440x700 | `299590fedfd5eb192eb1aa06c50934ad46859004034b567fefa94bb1c9da4173` |
| `shots/thyc224-harness-after-core-390x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · After · head d312c699 · DPR3 · 390x700 | `8ee0233d96b71b2229d4a29b2c2354fd560f496d72a53d1ba9587a21b1540cc4` |
| `shots/thyc224-harness-after-states-a-1440x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · After · head d312c699 · DPR3 · 1440x700 | `cf5708696cf495a68ad69a01d67df8b8de007a09b5ea32c59aeb55fc5816a02e` |
| `shots/thyc224-harness-after-states-a-390x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · After · head d312c699 · DPR3 · 390x700 | `c69bcc9c9084df4544b36043546fcd030ac8b40aec8e6b5d562a73839d0ecfc7` |
| `shots/thyc224-harness-after-states-b-1440x700.png` | exact-CSS harness · icon-only button/link, legacy icon-in-children, trailing icon link, multiline 3 บรรทัด · After · head d312c699 · DPR3 · 1440x700 | `b3119d80ea8abf25bfe9062815c3714ad772f3fc040fdfa2a4bff8425e41c2dd` |
| `shots/thyc224-harness-after-states-b-390x700.png` | exact-CSS harness · icon-only button/link, legacy icon-in-children, trailing icon link, multiline 3 บรรทัด · After · head d312c699 · DPR3 · 390x700 | `b24d92faaa1314646d76e2990d02178e709289e722cf4a994f746efc302b64c5` |
| `shots/thyc224-harness-before-core-1440x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · Before · head 2c6137cb · DPR3 · 1440x700 | `a4943f8b18c2fc70d0ff481795eff84f85a7ea95e3c867b929695714b65c7a4d` |
| `shots/thyc224-harness-before-core-390x700.png` | exact-CSS harness · core 6 labels (รวม label PR #151) · Before · head 2c6137cb · DPR3 · 390x700 | `5f68e88971b09d26d771d8912de8f2d4d45f4f7a9177a47d66eb58d8fd01c831` |
| `shots/thyc224-harness-before-states-a-1440x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · Before · head 2c6137cb · DPR3 · 1440x700 | `5567c354fecc3fd8a072ffdb0b644b4e4c1f018ee9d64b6ee749227150d3db77` |
| `shots/thyc224-harness-before-states-a-390x700.png` | exact-CSS harness · icon+label, loading+label, disabled primary/secondary, spinner-only · Before · head 2c6137cb · DPR3 · 390x700 | `d159ae496a7c2355e8e13bc1c4bbcf41689abc7d393ab6e61305c5dfed22465f` |
| `shots/thyc224-harness-before-states-b-1440x700.png` | exact-CSS harness · icon-only button/link, legacy icon-in-children, trailing icon link, multiline 3 บรรทัด · Before · head 2c6137cb · DPR3 · 1440x700 | `936c142a8ad44d1d2e9a864b925aade76e16262329a808e6cf66cbc8f9882dc2` |
| `shots/thyc224-harness-before-states-b-390x700.png` | exact-CSS harness · icon-only button/link, legacy icon-in-children, trailing icon link, multiline 3 บรรทัด · Before · head 2c6137cb · DPR3 · 390x700 | `71e4d2243fdedd76f701a0c3a8f8cb5a0a87e71c8fd1713359b0c2a03649f60e` |

## Limitations / review notes

- Local verification only against synthetic API stub + synthetic applicant data; no real API/Postgres/deploy/production data.
- GitHub Actions CI is billing-blocked and not claimed green; local clean-archive checks above are the evidence.
- PR #151 / THYC-223 is not merged and was not touched; labels from THYC-223 are covered in the exact-CSS harness only.
- The final design call is 2px. Labels outside the design-review batch whose ink lacks lower Thai marks (for example `คัดลอกรหัสอ้างอิง` on `/`) can still sit above the ±1.5px optical center target after the shared +2px shift; geometry is unchanged and this is flagged for Mise/owner if they want a per-label follow-up.
- Trailing icon passed inside `YCButtonLink` children keeps an identical DOM rect and visually centered layout; raster antialias edge can vary up to 0.5 CSS px. Standard icon-prop icons and icons inside `EditorialButton` children are unchanged.
- Not merged / not deployed / Jira comment only; no Jira status change or close.
