# THYC-234 — Email quota exhausted UX + approval email retry

- Jira: https://siradanai.atlassian.net/browse/THYC-234
- Created: 2026-12-30 (Agent Rhea — backlog preparation only, no implementation)
- Type: Task · Priority: High · Status: To Do · Assignee: unassigned
- Labels: email, launch-readiness, quota, server, web, yc27
- Related links: THYC-228, THYC-232

## Owner request (2026-12-30 via Gordon)

1. When the 100/day email quota is exhausted, the login page must show Thai copy:
   `เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้`
2. Approval-confirmation emails that hit quota must be persisted/marked and retried next morning.

## Scope decisions (confirmed 2026-12-30 via Gordon)

1. Login page message exact Thai `เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้` for **both** Resend daily quota and local OTP `global_day` cap.
2. Approval confirmation email queue only; quota failures schedule retry at **07:05 ICT (00:05 UTC)** after Resend daily reset.
3. Scan-failure and support workers are **out of scope** (future note only).

## Card contents

- Scope boundaries, known baseline from THYC-228 (Resend Free 100/day, OTP cap 100/day, approval queue + worker retry backoff), 8 ACs (AC1–AC8)
- Mandatory Verification Matrix V1–V9, all marked **Not run** at preparation time; V1/V2 cover both local OTP `global_day` cap and Resend daily quota; V4–V6 assert 07:05 ICT (00:05 UTC) retry boundary and exactly-once send
- Reference to THYC-228 evidence: `/Users/siradanaisutin/OpenBot/Shared/THYC-228-resend-audit-20261228/REPORT.md` (+ `SHA256SUMS` 15/15 OK) and comments 13136/13137/13140
- Dependencies: awaiting Ivy facts brief on Resend/quota handling, login OTP flow, approval email worker, and any existing queue/retry mechanism; coordinate with THYC-232 (approval email PRs #157/#84)
- Remaining decision before implementation: API error code/contract name after Ivy facts brief

No app code, PR, deployment, or production change was made by Rhea.
