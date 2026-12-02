# Postman Verification Checklist

End-to-end manual API verification checks matching [MASTER_PLAN.md §11.3](./MASTER_PLAN.md#L1055-L1074).

## Postman Setup

1. Create a Postman Environment with variables:
   - `base_url`: `http://127.0.0.1:8001` (or `http://127.0.0.1:8000` if port 8000 is free)
   - `admin_token`: *(leave blank — auto-populated on Check 2)*
   - `officer_token`: *(leave blank)*
   - `manager_token`: *(leave blank)*
   - `snapshot_id`: *(from Check 8 response `snapshot.id`)*
   - `alert_id`: *(from `GET /alerts` or Check 8 response `alerts[0].id`)*
2. Ensure backend is running and seeded (`python -m app.db.seed_demo`).
3. Optional Postman Test script snippet for login requests:
   ```javascript
   pm.environment.set("admin_token", pm.response.json().access_token);
   ```

---

## Verification Matrix (15 Checks)

| # | Check | Method | Endpoint | Auth / Headers | Body / Params | Expected Result |
|---:|---|---|---|---|---|---|
| 1 | Login with wrong password | `POST` | `{{base_url}}/auth/login` | `Content-Type: application/json` | `{"username":"admin","password":"wrong"}` | **`401 Unauthorized`** with `detail` |
| 2 | Login as admin | `POST` | `{{base_url}}/auth/login` | `Content-Type: application/json` | `{"username":"admin","password":"admin123"}` | **`200 OK`**, returns `access_token` and `token_type: "bearer"` |
| 3 | Current user with valid token | `GET` | `{{base_url}}/auth/me` | `Bearer {{admin_token}}` | — | **`200 OK`**, `username: "admin"`, `role: "admin"`, no `password_hash` |
| 4 | Current user without token | `GET` | `{{base_url}}/auth/me` | *(no Authorization header)* | — | **`401 Unauthorized`** |
| 5 | Centres list as centre manager | `GET` | `{{base_url}}/centres` | `Bearer {{manager_token}}` (`manager_delhi` / `manager123`) | — | **`200 OK`**, array containing **only** `DEL-01` |
| 6 | Other centre attendance as manager | `GET` | `{{base_url}}/centres/MUM-02/attendance` | `Bearer {{manager_token}}` (`manager_delhi`) | — | **`403 Forbidden`** (cross-centre access denied) |
| 7 | Dashboard summary as admin | `GET` | `{{base_url}}/dashboard/summary` | `Bearer {{admin_token}}` | — | **`200 OK`**, includes `latest_reported`, `latest_detected`, `avg_attendance_gap_pct`, `centres_by_status`, `open_alerts_by_severity` |
| 8 | Upload valid classroom snapshot | `POST` | `{{base_url}}/snapshots` | `Bearer {{admin_token}}`, `multipart/form-data` | `centre_id=DEL-01`, `reported_count=45`, `file=@classroom_sample_1.jpg` | **`200 OK`**, returns `snapshot`, `detection` (`model`, `headcount`, `equipment_counts`), and `alerts` |
| 9 | Re-upload same image to same centre | `POST` | `{{base_url}}/snapshots` | `Bearer {{admin_token}}`, `multipart/form-data` | `centre_id=DEL-01`, `reported_count=45`, same `file` | **`409 Conflict`** (duplicate SHA-256 for this centre) |
| 10 | Upload disguised text file as `.jpg` | `POST` | `{{base_url}}/snapshots` | `Bearer {{admin_token}}`, `multipart/form-data` | `centre_id=DEL-01`, `reported_count=20`, `file=@notes.txt` renamed `fake.jpg` | **`400 Bad Request`** (Pillow rejects non-JPEG/PNG bytes) |
| 11 | Upload for another centre as manager | `POST` | `{{base_url}}/snapshots` | `Bearer {{manager_token}}` (`manager_delhi`), `multipart/form-data` | `centre_id=MUM-02`, `reported_count=20`, valid `file` | **`403 Forbidden`** |
| 12 | Update alert as centre manager | `PATCH` | `{{base_url}}/alerts/{{alert_id}}` | `Bearer {{manager_token}}`, `Content-Type: application/json` | `{"status":"under_review","remark":"test"}` | **`403 Forbidden`** (only `admin` & `monitoring_officer` can review) |
| 13 | Update alert as monitoring officer | `PATCH` | `{{base_url}}/alerts/{{alert_id}}` | `Bearer {{officer_token}}` (`officer` / `officer123`), `Content-Type: application/json` | `{"status":"under_review","remark":"Verified lab schedule"}` | **`200 OK`**, `status: "under_review"`, `reviewed_by` & `updated_at` populated |
| 14 | Update alert with invalid status | `PATCH` | `{{base_url}}/alerts/{{alert_id}}` | `Bearer {{officer_token}}`, `Content-Type: application/json` | `{"status":"closed"}` | **`422 Unprocessable Entity`** (must be `pending`, `under_review`, or `resolved`) |
| 15 | Fetch stored image without token | `GET` | `{{base_url}}/snapshots/{{snapshot_id}}/image` | *(no Authorization header)* | — | **`401 Unauthorized`** (repeating with `Bearer {{admin_token}}` returns **`200 OK`** `image/jpeg`) |

---

## Additional Suggested Checks

- `GET {{base_url}}/health` -> `200 OK` `{"status":"ok"}` (no auth required)
- `GET {{base_url}}/centres/JAI-05/inventory` (with `seed_demo.py`) -> `200 OK`, all items show `"status": "unknown"`
- `GET {{base_url}}/alerts?severity=critical&status=pending` -> filtered JSON list ordered newest first
- `POST {{base_url}}/snapshots` with `reported_count=-1` -> `422 Unprocessable Entity`
