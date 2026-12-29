# THYC-232 real API curl evidence
- Date: 2026-12-29T16:20:35Z UTC
- API revision: 4d05da4c4c4e6b5d8034842a744a2de42cd4f9dc (final commit SHA; rebuilt binary from this commit)
- Environment: local disposable PostgreSQL 17 on 127.0.0.1:55732 + local API on 127.0.0.1:18232; synthetic fixtures only; no production access

## Staff login (admissions and finance; token redacted)
```bash
curl -sS -X POST $BASE/v1/staff/auth/login -H "Origin: $ORIGIN" -H "Content-Type: application/json" --data-binary @-  # password from synthetic fixture stdin; accessToken redacted
```
- admissions: HTTP 200, staff.id=9b0b736a-f3c0-4aa5-9e7d-437919c0ac5b, roles=['admissions'], mustChangePassword=False, accessToken=<redacted len=339>
- finance: HTTP 200, staff.id=584e2a8c-3d64-41da-8db1-e767bd5872ba, roles=['finance'], mustChangePassword=False, accessToken=<redacted len=339>

## 1. Applicant status when Approved
Command: `curl -sS $BASE/v1/registration/status -H 'X-USER-ID: 23200000-0000-4000-8000-000000000001'` (local dev bypass, synthetic applicant)
- status=Approved referenceCode=2320000001 checkInQrSvg bytes=12400
- QR SVG shape: viewBox `0 0 37 37` = 29 QR modules (version 3, ECC H) + 4-module white quiet zone each side; centre YC27 mark on white rounded tile; payload decoded with macOS Vision: `2320000001`.
- QR SVG head: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37" width="37" height="37" role="img" aria-label="QR เช็คอินเข้า`

## 2. Applicant status when not Approved
- status=Submitted referenceCode=<absent> checkInQrSvg=<absent>

## 3. Staff resolve QR code (admissions)
Command: `curl -sS -X POST $BASE/v1/staff/check-in/resolve -H "Authorization: Bearer <redacted>" -H "Content-Type: application/json" -d '{"referenceCode":"2320000001"}'`
- HTTP 200: id=23200000-0000-4000-8000-000000000001 name=พลอย สุขใจ email=synthetic.applicant232@example.test version=2 status=Approved checkIn=None workshops=[{'roundId': '232-round', 'roundName': 'รอบทดสอบ 232', 'workshopId': '232-workshop', 'workshopName': 'Workshop ทดสอบ 232', 'status': 'Confirmed'}]

## 4. Finance role cannot resolve/check in
- HTTP 403: code=forbidden message=You do not have permission for this action.

## 4. Anonymous cannot resolve/check in
- HTTP 401: code=unauthenticated message=Invalid credentials or expired Staff session.

## 5. Unknown QR code
- HTTP 404: code=not_found message=Applicant not found.

## 6. Eligible-gate failure
- HTTP 409: code=registration_not_eligible message=Approved registration and all confirmed workshops required.

## 7. Check-in write remains idempotent; duplicate scan shows existing record
- first POST check-in: HTTP 200 `{'actorId': '9b0b736a-f3c0-4aa5-9e7d-437919c0ac5b', 'checkedInAt': '2026-12-29T23:20:36.297476+07:00', 'alreadyCheckedIn': False}`
- repeat POST check-in: HTTP 200 `{'actorId': '9b0b736a-f3c0-4aa5-9e7d-437919c0ac5b', 'checkedInAt': '2026-12-29T23:20:36.297476+07:00', 'alreadyCheckedIn': True}`
- resolve again: checkIn={'actorId': '9b0b736a-f3c0-4aa5-9e7d-437919c0ac5b', 'checkedInAt': '2026-12-29T23:20:36.297476+07:00'}
- registration_check_ins rows for synthetic applicant: 1
- RESULT: PASS
