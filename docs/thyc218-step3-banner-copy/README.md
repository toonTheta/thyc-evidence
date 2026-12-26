# THYC-218 — Step 3 “ใบเสร็จสมัครค่าย”: aligned banners + owner-refined warning/YL copy (PR #144, round 2)

- **PR:** https://github.com/Thai-YC/registration-web/pull/144
- **Branch:** `fix/thyc-218-step3-banner-alignment-copy`
- **Tested head:** `0c0508b4ba5cce0a2457d39144b6edaa09bbbd99`
- **Before baseline:** `7f9a911ea89f03e843587a0a916cc5a4e4cf6891` (`origin/main`, not yet merged)
- **Date:** 2026-12-27
- **Page:** `/` → step 3 `ใบเสร็จสมัครค่าย` → action bar below the receipt uploader (`SubmissionSummary`: yellow `.receipt-submit-blockers` + gray `.receipt-submit-followups`)

Round 2 replaces the first copy set per owner/Vera request (yellow “cannot submit” vs gray “can submit” contradiction). The alignment fix and status-driven behaviour remain.

## What changed (13 files, +254/−34 vs `7f9a911e`)

| File | + | − | Purpose |
|---|---:|---:|---|
| `src/modules/registration/components/SubmissionSummary/styles.css` | 3 | 2 | Keep both `ul`s at `padding-left: 0; list-style: none;` (left edges aligned) and style the blocked/fallback note under the yellow heading |
| `src/modules/registration/components/SubmissionSummary/locales.ts` | 11 | 7 | Owner-locked gray heading/footer, new yellow heading + receipt-state messages, scanning note copy |
| `src/modules/registration/components/SubmissionSummary/index.tsx` | 19 | 5 | Yellow heading always `ยังส่งใบสมัครไม่ได้`; receipt reason selected from real document state; provisional scan fallback excludes false receipt blocker |
| `src/modules/registration/components/SubmissionSummary/styles.spec.ts` | 30 | 0 | CSS regression for alignment, icons and note style |
| `src/modules/registration/components/SubmissionSummary/index.spec.tsx` | 86 | 8 | Tests for new copy, missing/scanning/rejected/error/unknown receipt messages, both-panels case, fallback heading |
| `src/modules/registration/documentTypes.ts` | 2 | 0 | `ReceiptDocumentState` union |
| `src/modules/registration/components/DocumentUpload/receiptState.ts` | 32 | 0 | Pure derivation from real `/v1/registration/documents` scanStatus values |
| `src/modules/registration/components/DocumentUpload/receiptState.spec.ts` | 29 | 0 | Unit tests for all scanStatus mappings and precedence |
| `src/modules/registration/components/DocumentUpload/ReceiptUpload.tsx` | 6 | 3 | Report derived receipt document state to parent |
| `src/modules/registration/components/DocumentUpload/index.tsx` | 2 | 2 | Pass optional `onReceiptStateChange` prop |
| `src/modules/registration/components/DocumentUpload/LegacyUpload.tsx` | 4 | 4 | Accept/ignore optional prop (no behaviour change) |
| `src/modules/registration/components/DocumentUpload/index.spec.tsx` | 26 | 0 | Verify callback reports missing / scanning / rejected / passed |
| `src/modules/registration/components/RegistrationEditor/index.tsx` | 4 | 3 | Hold receipt document state and pass it to `DocumentUpload` + `SubmissionSummary` |

## Copy after round 2

### Gray panel (YL info)

| Element | Before `7f9a911e` | After `0c0508b4` |
|---|---|---|
| Heading | `สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ` | **`สิ่งที่ผู้นำกลุ่ม (YL) ต้องทำ`** |
| Group missing item | `สร้างกลุ่มและเพิ่มสมาชิกให้ครบเงื่อนไข` | **`สร้างกลุ่มและเพิ่มสมาชิกให้ครบ`** (kept from round 1) |
| Endorsement item | `อัปโหลดจดหมายรับรองจาก YL ของกลุ่ม` | **`อัปโหลดจดหมายรับรอง`** (kept from round 1) |
| Footer | `รายการเหล่านี้เป็นงานของ YL จึงไม่บล็อกการส่งใบสมัครของคุณ ส่วน Staff ยังตรวจเงื่อนไขกลุ่มและจดหมายตามเดิมก่อนอนุมัติ` | **`คุณไม่ต้องรอให้ YL ทำรายการข้างต้นก่อนส่งใบสมัคร ทีมงานจะตรวจกลุ่มและจดหมายก่อนอนุมัติ`** |

Other status codes remain: `group_not_confirmed` → `ยืนยันกลุ่ม`, `group_ineligible`, `new_church_letter_required`, `endorsement_pending_scan` unchanged. The list is still filtered from the real `blockers` + `requirements.endorsementPendingScan`.

### Yellow panel (warning)

Heading is always **`ยังส่งใบสมัครไม่ได้`**. Body reasons depend on actual status:

| State | What the real API returns | Yellow warning copy | Submit |
|---|---|---|---|
| Not uploaded (`missing`) | `items: []`, `candidates: []`; status `receiptPassed:false`, `receiptPendingScan:false`, `receipt_not_passed` in `submissionBlockers` | **`อัปโหลดใบเสร็จสมัครค่ายเพื่อส่งใบสมัคร`** | disabled (`canSubmit:false`) |
| Scanning (`Pending` / `Scanning`) | `candidates[]` (or current row) has `scanStatus` Pending/Scanning; status `receiptPendingScan:true`; server adds **no** `receipt_not_passed` | **No yellow banner** (receipt is provisional submit evidence, `canSubmit:true`). Dedicated scanning copy shown under the ready line: **`ใบเสร็จสมัครค่ายกำลังตรวจไฟล์ ส่งใบสมัครได้ทันทีระหว่างรอตรวจ ฝ่ายการเงินจะตรวจหลักฐานหลังไฟล์ผ่านการตรวจความปลอดภัยเท่านั้น`**; uploader chip **`กำลังตรวจไฟล์`** | enabled (`canSubmit:true`) |
| Rejected (`Rejected`) | latest receipt `scanStatus:"Rejected"` (e.g. `security threat detected`); status `receiptPassed:false`, `receiptPendingScan:false`, `receipt_not_passed` | **`ไฟล์ใบเสร็จสมัครค่ายไม่ผ่านการตรวจ กรุณาอัปโหลดไฟล์ใหม่`** | disabled |
| Scan/prep error (`Error`) | latest receipt `scanStatus:"Error"` (e.g. `scanner unavailable`); same receipt blocker | **`ตรวจไฟล์ใบเสร็จสมัครค่ายไม่สำเร็จ ระบบจะลองตรวจใหม่ หรือเลือกไฟล์ใหม่`** (unit-tested; not captured as a separate screenshot) | disabled |
| Unknown (documents loading/error, or mismatched state) | no trusted document state yet | Fallback **`ตรวจสอบสถานะใบเสร็จสมัครค่าย แล้วกด «ตรวจข้อมูลล่าสุด»`** — never guesses “not uploaded” | unchanged |

Other applicant blockers (`profile_incomplete`, `workshops_incomplete`, etc.) keep their existing copy. The blocked variant (unsaved edits / active upload / pending save) now also uses heading `ยังส่งใบสมัครไม่ได้` with the existing body `บันทึกข้อมูลที่แก้ไขและรอการอัปโหลดให้เสร็จก่อนส่งใบสมัคร`. If `receiptPendingScan` is true and an old requirement-fallback list would otherwise add `receipt_not_passed`, it is filtered from display so scanning is never shown as a receipt blocker. If a stale/fallback status pairs `receipt_not_passed` with `receiptPendingScan`, copy is `กำลังตรวจไฟล์ใบเสร็จสมัครค่าย กรุณารอผลตรวจหรือกด «ตรวจข้อมูลล่าสุด»`.

### Real status contract read before implementing (no invented states)

- `registration-api` `origin/main` `cd7a68b3` → `internal/files/readiness/readiness.go` (`DocumentReadiness`): `receiptPassed` = current activated Passed receipt; `receiptPendingScan` = latest non-activated receipt with `scan_status IN ('Pending','Scanning')` before restart.
- `internal/submission/store.go`: `receipt_not_passed` is added only when `!ReceiptPassed && !ReceiptPendingScan`; `canSubmit` is false only on applicant-owned `submissionBlockers` (group/endorsement are non-blocking YL follow-ups); `ready` remains the strict Staff approval gate.
- `internal/files/store.go` `List`: `items` = current receipt row; `candidates` = latest non-activated receipt newer than current; both expose real `scanStatus` `Pending | Scanning | Passed | Rejected | Error` (+ optional `scanReason`) and `active`.
- Web `DocumentUpload/ReceiptUpload` already branches on the same statuses; `receiptState.ts` mirrors that precedence so the warning never claims “not uploaded” for loading/error/unknown or a still-usable old receipt.

## Real-app Before/After measurements

**Before** = production build of `7f9a911e` on `127.0.0.1:4492`; **After** = production build of `0c0508b4` on `127.0.0.1:4493`; both on `/` against the synthetic local API stub on `127.0.0.1:18778` (`NEXT_PUBLIC_API_URL=http://127.0.0.1:18778`). Synthetic mode mappings:
- `missing`: documents `items:[], candidates:[]`; status `submissionBlockers:["receipt_not_passed"]`, `blockers:["group_missing","endorsement_not_passed","receipt_not_passed"]`, `receiptPassed:false`, `receiptPendingScan:false`, `canSubmit:false`.
- `scanning`: documents `candidates:[{kind:"receipt", scanStatus:"Scanning", name:"receipt-scanning.pdf", active:false}]`, `items:[]`; status `receiptPassed:false`, `receiptPendingScan:true`, `submissionBlockers:[]`, `blockers:["group_missing","endorsement_not_passed"]`, `canSubmit:true`. This mirrors the real provisional-submit rule.
- `rejected`: documents `candidates:[{kind:"receipt", scanStatus:"Rejected", scanReason:"security threat detected", name:"receipt-rejected.pdf", active:false}]`, `items:[]`; status same receipt blocker as `missing`, `canSubmit:false`.

Left edges are DOM Range bounding boxes of rendered text blocks relative to viewport; `Δ` = max − min across title, list items and footer within a panel.

| Viewport | State | Panel | Before `7f9a911e` | After `0c0508b4` |
|---|---|---|---|---|
| 1440×900 | missing (+ gray) | Yellow | title x=382, item x=400 (`Δ18`), h=70.59, old catch-all copy | title x=382, item x=382 (**`Δ0`**), h=70.59, **`อัปโหลดใบเสร็จสมัครค่ายเพื่อส่งใบสมัคร`** |
| 1440×900 | missing (+ gray) | Gray | title x=383, items x=401, footer x=383 (`Δ18`), h=119.84 | title/items/footer x=383 (**`Δ0`**), h=119.84, new heading + footer |
| 1440×900 | scanning | Yellow | not shown (canSubmit true) | not shown (`receiptPendingScan` provisional; no `receipt_not_passed`) |
| 1440×900 | scanning | Gray | `Δ18`, h=119.84 | **`Δ0`**, h=119.84; submit enabled; ready line + scanning note with `ใบเสร็จสมัครค่ายกำลังตรวจไฟล์`; uploader chip `กำลังตรวจไฟล์` |
| 1440×900 | rejected (+ gray) | Yellow | `Δ18`, h=70.59, old catch-all copy | **`Δ0`**, h=70.59, **`ไฟล์ใบเสร็จสมัครค่ายไม่ผ่านการตรวจ กรุณาอัปโหลดไฟล์ใหม่`** |
| 1440×900 | rejected (+ gray) | Gray | `Δ18`, h=119.84 | **`Δ0`**, h=119.84 |
| 390×844 | missing (+ gray) | Yellow | title x=80, item x=98 (`Δ18`), h=89.84 | title x=80, item x=80 (**`Δ0`**), h=69.05 (−20.79 from shorter copy) |
| 390×844 | missing (+ gray) | Gray | title x=83, items x=101, footer x=83 (`Δ18`), h=159.84 | title/items/footer x=83 (**`Δ0`**), h=139.84 (−20, footer wraps 3→2 lines) |
| 390×844 | scanning | Yellow | not shown | not shown (`canSubmit:true`) |
| 390×844 | scanning | Gray | `Δ18`, h=159.84 | **`Δ0`**, h=139.84; submit enabled; scanning note + uploader chip `กำลังตรวจไฟล์` (extra `scanning-uploader` shot) |
| 390×844 | rejected (+ gray) | Yellow | `Δ18`, h=89.84 | **`Δ0`**, h=89.84, rejected copy |
| 390×844 | rejected (+ gray) | Gray | `Δ18`, h=159.84 | **`Δ0`**, h=139.84 |

- **Icons/layout unchanged:** icon left x stays 354/355 (1440) and 52/55 (390); outer box left x 340/40 and widths unchanged; panel gaps 10px; no horizontal overflow (`scrollWidth` 1440 / 390); console errors 0 in all captures.
- **Old copy absent in After:** `สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ`, `รายการเหล่านี้เป็นงานของ YL`, `ยังขาดเงื่อนไขต่อไปนี้`, `รอไฟล์ผ่านการตรวจหรือเลือกไฟล์ใหม่` all false in After; all true where applicable in Before.
- **Requests parity:** same GET reads only (profile, status, documents, references, workshops/reservations, yl-access); no mutation/API contract change. The only new wiring is parent callback state from the existing documents response; no extra network call.
- **Submit state parity:** `missing` disabled, `scanning` enabled (+ ready line), `rejected` disabled; `ตรวจข้อมูลล่าสุด` present in every capture.

## Checks on clean archive of `0c0508b4`

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) |
| `pnpm test` | PASS — Vitest **112 files / 996 tests** + Node tooling 8 + 11 tests |
| `pnpm typecheck` | PASS (exit 0) |
| `pnpm lint` | PASS — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | PASS — 31 routes, 89 local links |
| `pnpm build` | PASS (exit 0) |

Logs: `logs/` (`install-clean.log`, `test-clean.log`, `typecheck-clean.log`, `lint-clean.log`, `sitemap-check-clean.log`, `build-clean.log`, capture builds/servers/api/capture). Capture builds set `NEXT_PUBLIC_API_URL=http://127.0.0.1:18778` (`build-before-capture.log`, `build-after-capture.log`).

## Limitations

- Verification uses a **synthetic local API stub** on `127.0.0.1:18778` with synthetic applicant data, not real API/Postgres/deploy; no production applicant data read or written.
- `scanning` intentionally has no yellow “ยังส่งใบสมัครไม่ได้” box because the real API (`receiptPendingScan`) allows submit in that state and adds no `receipt_not_passed` blocker; the dedicated scanning copy and uploader chip are captured instead. `Error` scan status is covered by unit tests and uses its own copy, not a separate screenshot.
- `ApplicationStatusPage` (`/status`) has separate YL copy and was not changed.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged, not deployed, Jira not closed. Owner approval is required before merge/deploy; Vera re-checks this delta and Mara reviews the delta.

## Files

- `shots/` — 14 PNGs: `missing`, `scanning`, `rejected` × 2 viewports (1440×900, 390×844) × Before/After = 12, plus `before/after-scanning-uploader-390x844.png` showing the mobile scanning receipt row + chip.
- `measure.json` — rendered left edges, deltas, panel heights, icon slots, text, submit/ready/scan-note state, uploader excerpt, old-copy flags, overflow, console errors, requests.
- `capture.mjs`, `api-server.mjs` — Playwright capture script and synthetic API stub.
- `logs/` — clean-archive checks + capture logs.
