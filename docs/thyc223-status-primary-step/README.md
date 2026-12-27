# THYC-223 — real-app Before/After evidence (/status primary step + remove refresh buttons)

- **Before (baseline main):** `2c6137cbc1cf2a8c925a076608a09b087c734805` · production build served at `http://127.0.0.1:4481`
- **After (PR head):** `4820f984003c173694772c39b60e3b3dc99b9361` · production build served at `http://127.0.0.1:4482`
- **API:** synthetic local API stub at `http://127.0.0.1:18780` (`NEXT_PUBLIC_API_URL=http://127.0.0.1:18780`), synthetic applicant `synthetic.applicant223@example.test` only — no real API/Postgres/production data
- **Browser:** Chromium (Playwright 1.65.1), `reducedMotion: reduce`, locale `th-TH`; viewports 1440×900 and 390×844
- **Runs:** 24 page runs (6 scenarios × Before/After × 2 viewports) + 10 After click-through captures to the editor; 34 PNGs in `shots/`; 0 console errors; 0 horizontal overflow on /status and editor
- **Scenario data:** all scenarios are Draft except `submitted`; all have `nationalIdConsent=true` and `nationalIdLast4=1234` (identity unlocked) so deep links can be exercised. `receipt-missing` is the owner case (profileComplete=true, workshopsComplete=true, seatsHeld=true, receiptPassed=false, receiptPendingScan=false).

## What changed (measured)

- `/status`: both "อัปเดตสถานะ" buttons (Draft overview actions and non-Draft shortcuts card) are removed. FAQ ("ดูคำถามที่พบบ่อย") and non-Draft back link ("กลับไปหน้าใบสมัคร") remain. No new secondary receipt button was added.
- Draft primary CTA follows the first unfinished step and deep-links to the matching editor step: profile → `/?step=1`, Workshop → `/?step=2`, receipt → `/?step=3`, review/submit → `/?step=3`. Heading "ขั้นต่อไป: …" matches the same step.
- `receiptPendingScan` with `receiptPassed=false` maps to "ตรวจสอบและส่งใบสมัคร" (step 3) instead of asking to attach a receipt again.
- Editor `?step=1|2|3` maps to `data-step=0|1|2` and is gated by the existing consent/identity unlock; plain `/` still opens step 1.

## Status page Before vs After (measured)

| Case | Viewport | Status | Heading Before → After | Primary Before (href) | Primary After (href) | "อัปเดตสถานะ" buttons/text Before → After | Click landing Before → After | Status GET on /status mount |
|---|---:|---|---|---|---|---|---|---:|
| ข้อมูลทั่วไปยังไม่ครบ (`profile-missing`) | 1440×900 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: กรอกข้อมูลทั่วไป** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ไปกรอกข้อมูลทั่วไป" (/?step=1)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 1 · มารู้จักกันอีกนิดนะ** | 1 (both) |
| ข้อมูลทั่วไปยังไม่ครบ (`profile-missing`) | 390×844 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: กรอกข้อมูลทั่วไป** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ไปกรอกข้อมูลทั่วไป" (/?step=1)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 1 · มารู้จักกันอีกนิดนะ** | 1 (both) |
| ข้อมูลทั่วไปครบ แต่ Workshop ยังไม่ครบ/ยังไม่ Hold (`workshop-missing`) | 1440×900 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: เลือก Workshop** | "ไปกรอกข้อมูลทั่วไป" (/) | **"เลือก Workshop" (/?step=2)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 2 · เลือก Workshop** | 1 (both) |
| ข้อมูลทั่วไปครบ แต่ Workshop ยังไม่ครบ/ยังไม่ Hold (`workshop-missing`) | 390×844 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: เลือก Workshop** | "ไปกรอกข้อมูลทั่วไป" (/) | **"เลือก Workshop" (/?step=2)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 2 · เลือก Workshop** | 1 (both) |
| เจ้าของ: ข้อมูลทั่วไป + Workshop พร้อม แต่ receipt ยังไม่พร้อม (`receipt-missing`) | 1440×900 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: แนบหลักฐานการชำระเงิน** | "ไปกรอกข้อมูลทั่วไป" (/) | **"แนบหลักฐานการชำระเงิน" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย · uploader visible** | 1 (both) |
| เจ้าของ: ข้อมูลทั่วไป + Workshop พร้อม แต่ receipt ยังไม่พร้อม (`receipt-missing`) | 390×844 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: แนบหลักฐานการชำระเงิน** | "ไปกรอกข้อมูลทั่วไป" (/) | **"แนบหลักฐานการชำระเงิน" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย · uploader visible** | 1 (both) |
| ครบทุกขั้น (receipt ผ่านแล้ว) (`all-ready`) | 1440×900 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: ตรวจสอบและส่งใบสมัคร** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ตรวจสอบและส่งใบสมัคร" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย** | 1 (both) |
| ครบทุกขั้น (receipt ผ่านแล้ว) (`all-ready`) | 390×844 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: ตรวจสอบและส่งใบสมัคร** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ตรวจสอบและส่งใบสมัคร" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย** | 1 (both) |
| ส่งใบสมัครแล้ว (Submitted) (`submitted`) | 1440×900 | ส่งแล้ว รอ Staff ตรวจ | — → **—** | — | **—** | 1/1 → **0/0** | — → **—** | 1 (both) |
| ส่งใบสมัครแล้ว (Submitted) (`submitted`) | 390×844 | ส่งแล้ว รอ Staff ตรวจ | — → **—** | — | **—** | 1/1 → **0/0** | — → **—** | 1 (both) |
| receipt อัปโหลดแล้วรอตรวจไฟล์ (receiptPendingScan) — extra (`receipt-pending-scan`) | 1440×900 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: ตรวจสอบและส่งใบสมัคร** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ตรวจสอบและส่งใบสมัคร" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย · uploader visible** | 1 (both) |
| receipt อัปโหลดแล้วรอตรวจไฟล์ (receiptPendingScan) — extra (`receipt-pending-scan`) | 390×844 | ยังไม่ส่งใบสมัคร | ขั้นต่อไป: กรอกข้อมูลทั่วไป → **ขั้นต่อไป: ตรวจสอบและส่งใบสมัคร** | "ไปกรอกข้อมูลทั่วไป" (/) | **"ตรวจสอบและส่งใบสมัคร" (/?step=3)** | 1/1 → **0/0** | step 1 · มารู้จักกันอีกนิดนะ → **step 3 · ใบเสร็จสมัครค่าย · uploader visible** | 1 (both) |

**Editor landing details (After click from /status):**

| Case | Viewport | URL after click | data-step | Heading | Receipt subtitle | Receipt uploader visible | Active stepper label |
|---|---:|---|---:|---|---|---|---|
| `profile-missing` | 1440 | `?step=1` | 0 | มารู้จักกันอีกนิดนะ | — | false | ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป · กำลังทำขั้นตอนนี้ |
| `profile-missing` | 390 | `?step=1` | 0 | มารู้จักกันอีกนิดนะ | — | false | ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป · กำลังทำขั้นตอนนี้ |
| `workshop-missing` | 1440 | `?step=2` | 1 | เลือก Workshop | — | false | ขั้นตอนที่ 2 จาก 3: เลือก Workshop · กำลังทำขั้นตอนนี้ |
| `workshop-missing` | 390 | `?step=2` | 1 | เลือก Workshop | — | false | ขั้นตอนที่ 2 จาก 3: เลือก Workshop · กำลังทำขั้นตอนนี้ |
| `receipt-missing` | 1440 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | true | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |
| `receipt-missing` | 390 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | true | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |
| `all-ready` | 1440 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | false | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |
| `all-ready` | 390 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | false | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |
| `receipt-pending-scan` | 1440 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | true | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |
| `receipt-pending-scan` | 390 | `?step=3` | 2 | ใบเสร็จสมัครค่าย | แนบสลิปหรือใบเสร็จค่าลงทะเบียน เพื่อให้ฝ่ายการเงินตรวจ | true | ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย · กำลังทำขั้นตอนนี้ |

**Sidebar shortcuts on /status (Submitted):**

| Viewport | Before | After |
|---|---|---|
| 1440 | link "กลับไปหน้าใบสมัคร" → /, link "ดูคำถามที่พบบ่อย" → /help, button "อัปเดตสถานะ" | **link "กลับไปหน้าใบสมัคร" → /, link "ดูคำถามที่พบบ่อย" → /help** |
| 390 | link "กลับไปหน้าใบสมัคร" → /, link "ดูคำถามที่พบบ่อย" → /help, button "อัปเดตสถานะ" | **link "กลับไปหน้าใบสมัคร" → /, link "ดูคำถามที่พบบ่อย" → /help** |

**Network on /status mount (all scenarios, both views):** `POST /v1/auth/refresh` (session restore, synthetic stub) then exactly **1 × GET /v1/registration/status**; no PUT/PATCH/DELETE and no refresh-driven second GET.

## Screenshots (34 files)

All files live in `shots/`. Status screenshots are viewport captures after load/scroll; After click-through screenshots show the editor step reached in one click.

| File | Phase | Case | Viewport | Head | SHA-256 |
|---|---|---|---|---|---|
| `shots/thyc223-after-all-ready-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `8d1c87b06fba864f336a4dffcf8936efa57e1dddd6f4552a6e4f85ff571c038f` |
| `shots/thyc223-after-all-ready-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `24f53309cbee6ff79b6272bf06027e5c6c805e983fe9ef9a9c8c930703f68cb4` |
| `shots/thyc223-after-click-all-ready-1440x900.png` | After click → editor | `` | undefined×undefined | `4820f984` | `2c15c1576e47c2a7c35a2cae08e37ad48ce7865746271b95a07f4521bd7a44c2` |
| `shots/thyc223-after-click-all-ready-390x844.png` | After click → editor | `` | undefined×undefined | `4820f984` | `88b706ae1fd914d5bf44465ed5267e4203c7deb42986c8c1341abd8737299856` |
| `shots/thyc223-after-click-profile-missing-1440x900.png` | After click → editor | `` | undefined×undefined | `4820f984` | `17228d5a876ebcafd7cd2a4c358c0dc2e6485853879965be19197bf588562617` |
| `shots/thyc223-after-click-profile-missing-390x844.png` | After click → editor | `` | undefined×undefined | `4820f984` | `718b2e01ec09085561373ba02819963ada27f2bcb2833bda5cfbb2b34ffdd100` |
| `shots/thyc223-after-click-receipt-missing-1440x900.png` | After click → editor | `` | undefined×undefined | `4820f984` | `1fbe633d3c66c0cf5e4fa33081df5f5dfff9cf3d31e617b4ffdfd5ba903563de` |
| `shots/thyc223-after-click-receipt-missing-390x844.png` | After click → editor | `` | undefined×undefined | `4820f984` | `ac97270054948f0d6637ffcbfae9655b05ab2c1f186e8bee0e24f79fa3582c54` |
| `shots/thyc223-after-click-receipt-pending-scan-1440x900.png` | After click → editor | `` | undefined×undefined | `4820f984` | `c092d8de55bdc4d453294f66121cd6b4424fa20b1f9299f54e61183d1074044d` |
| `shots/thyc223-after-click-receipt-pending-scan-390x844.png` | After click → editor | `` | undefined×undefined | `4820f984` | `b5b4ea846320270af603c764e66c87972fb7850b94e4e490309315cd7cea42c6` |
| `shots/thyc223-after-click-workshop-missing-1440x900.png` | After click → editor | `` | undefined×undefined | `4820f984` | `39a762a62caaa50aa205297b2e8f33e58d0692b70b02e40a17d3870a5870c515` |
| `shots/thyc223-after-click-workshop-missing-390x844.png` | After click → editor | `` | undefined×undefined | `4820f984` | `e746284635779422f6c85adbcea05d5433ee528bbf24637507d268f7b5924827` |
| `shots/thyc223-after-profile-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `32b2a62fe11429e82f6636adb7c6bce1d533197e522bea780f58760a5b8aee78` |
| `shots/thyc223-after-profile-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `7d3658d0d0b6255b88c3852d33facfe28675d5952608b7f07604d69eb41396dc` |
| `shots/thyc223-after-receipt-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `f13c0baa1bb2565215269455921b06ab6d685cd3c760de8607f716651f592e44` |
| `shots/thyc223-after-receipt-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `a1cd7066422b0598279f0b1c335c9555e5a4d952074ef5ce920710d225d09983` |
| `shots/thyc223-after-receipt-pending-scan-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `1f21d236f25585241ad56d0226a15d8d2dd132f3d272fd987f466bd4e766b663` |
| `shots/thyc223-after-receipt-pending-scan-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `5cc1e7cd168c4ddf177385ce059e40c89dbb104d1102902ff855f3cb2c972837` |
| `shots/thyc223-after-submitted-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `12034b2d58d6f150e16463e6d14f1d3a576d5e22934aa5ef18fb7f4c143893d0` |
| `shots/thyc223-after-submitted-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `c5b9c427bc24c94abcb632b6da0081771fc379fff64f381ad67e702f4b7dc9a9` |
| `shots/thyc223-after-workshop-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `42f30dee22ed9847be9e08b12d0eb97eaec7b4ac352f67a5bcc3c454086c6a29` |
| `shots/thyc223-after-workshop-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `103f643d8a568d67ba902be1bd18f8da05d3657f5f1d6a43ab6734464b7b905d` |
| `shots/thyc223-before-all-ready-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `5a54e43411c4a9850ff7a01b6f1dc8f732e9e720d48103c62dded24a54253cb0` |
| `shots/thyc223-before-all-ready-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `fa16221becfcb85fa9906abb57be349a5cf2fee7084ee8b32012794b2930c95f` |
| `shots/thyc223-before-profile-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `1579c591685d8d5f57daafe4c5e36f5ce5a33ce4215db59ca47769e13a2e65d0` |
| `shots/thyc223-before-profile-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `003f3174e40355fddfd4a7c6e9395adfbfa101a04a15afaa702d3b96f986e19b` |
| `shots/thyc223-before-receipt-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `e8aedc10733aca2e08ccf88dff26320ccc263a3ba9105597eb6c93dde376a89e` |
| `shots/thyc223-before-receipt-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `0d33c589caebbd0ba087395c29f13f7a28b79ac2670fcfa76f91a8aa0a9cc60b` |
| `shots/thyc223-before-receipt-pending-scan-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `00dad9046430e4e03cb6057c3ac9742989d8601ae2318f81b9608a224d63f6dd` |
| `shots/thyc223-before-receipt-pending-scan-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `0d33c589caebbd0ba087395c29f13f7a28b79ac2670fcfa76f91a8aa0a9cc60b` |
| `shots/thyc223-before-submitted-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `7d8bd771a6afdba13ec1889c68a2b6d769919c388e89fcd1beb2ec3dedd2cee7` |
| `shots/thyc223-before-submitted-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `14c29b42c488703674843c77937698b81510ea08320143bef313eecf0f546c5c` |
| `shots/thyc223-before-workshop-missing-1440x900.png` | After /status | `` | undefined×undefined | `4820f984` | `b999b6d7a28e66ddf8296a5cb9cdc99e45ac1c9e200d54bb9e0a280a92664588` |
| `shots/thyc223-before-workshop-missing-390x844.png` | After /status | `` | undefined×undefined | `4820f984` | `0d33c589caebbd0ba087395c29f13f7a28b79ac2670fcfa76f91a8aa0a9cc60b` |

## Checks (clean archive of `4820f984003c173694772c39b60e3b3dc99b9361`)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) |
| `pnpm test` | **PASS** — Vitest **113 files / 1011 tests** + Node tooling 8 + 11 tests. First clean-archive run hit an unrelated timing failure in `Workspace/index.spec.tsx` (kept as `logs/clean-test-run1-unrelated-timing.log`); solo rerun passed all (this card adds 1 test file and 14 tests, including `stale.spec.tsx` for the retained stale retry alert) |
| `pnpm typecheck` | **PASS** (exit 0) |
| `pnpm lint` | **PASS** — 0 errors, 1 pre-existing warning (`src/modules/staff/services/operations/index.ts`) |
| `pnpm sitemap:check` | **PASS** — 31 routes, 89 local links |
| `pnpm build` (After and Before) | **PASS** (exit 0) |

## Limits

- Verified locally against a synthetic API stub with synthetic applicant data only; no real API, Postgres, deploy or production applicant data.
- Approved / Rejected / Expired / noApplication / loading have no Draft primary CTA; removing the refresh buttons applies to all states (unit tests cover Draft, Submitted, Changes requested, Approved, Rejected, Expired; stale alert retry kept).
- A manual deep link with `?step=3` still falls back to step 1 when consent/identity is not saved (same gate as the stepper); server validation and submission rules are untouched.
- `receiptPendingScan` is covered as an extra scenario; it maps to "ตรวจสอบและส่งใบสมัคร" to avoid prompting a duplicate upload.
- GitHub Actions CI is billing-blocked and not claimed green.
- Not merged / not deployed / Jira not closed.
