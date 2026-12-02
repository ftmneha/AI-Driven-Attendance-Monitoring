# Backend API Reference

REST API for the AI-Driven Attendance & Infrastructure Compliance Monitoring system (FastAPI + SQLAlchemy).

## Base URL & Authentication

- **Local default URL:** `http://127.0.0.1:8000` (use `--port 8001` if port `8000` is occupied locally, e.g., by Windows PostgreSQL)
- **Interactive Swagger Docs:** `/docs`
- **Authentication:** Bearer JWT (`HS256`) obtained from `POST /auth/login`

Include the token on every protected endpoint:

```text
Authorization: Bearer <access_token>
```

JWT payload claims: `sub` (username), `role`, `centre_id`, `exp` (`TOKEN_EXPIRY_MINUTES`, default `60`).

---

## Seeded Demo Accounts & Role Matrix

| Username | Password | Role | `centre_id` | Permissions |
|---|---|---|---|---|
| `admin` | `admin123` | `admin` | `null` | All centres, upload, review/update alerts |
| `officer` | `officer123` | `monitoring_officer` | `null` | All centres, upload, review/update alerts |
| `manager_delhi` | `manager123` | `centre_manager` | `DEL-01` | Own centre only (403 on others); upload; read-only alerts (403 on `PATCH`) |
| `manager_mumbai` | `manager123` | `centre_manager` | `MUM-02` | Own centre only (403 on others); upload; read-only alerts (403 on `PATCH`) |

---

## Endpoints

### 1. Health

#### `GET /health`
Public liveness probe.

**Response (`200 OK`):**
```json
{ "status": "ok" }
```

---

### 2. Authentication

#### `POST /auth/login`
Authenticate with username and password (`Content-Type: application/json`).

**Request Body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response (`200 OK`):**
```json
{
  "access_token": "<jwt>",
  "token_type": "bearer"
}
```

**Errors:** `401 Unauthorized` on unknown user or wrong password.

#### `GET /auth/me`
Return the currently authenticated user profile (no `password_hash`).

**Response (`200 OK`):**
```json
{
  "id": 1,
  "username": "admin",
  "full_name": "Admin User",
  "role": "admin",
  "centre_id": null
}
```

**Errors:** `401 Unauthorized` if missing, malformed, or expired JWT.

---

### 3. Dashboard

#### `GET /dashboard/summary`
Role-scoped aggregate KPIs across visible centres (`30`-day rolling mean attendance gap, latest session pair, open alert severity breakdown, centre status counts).

**Response (`200 OK`):**
```json
{
  "total_centres": 5,
  "open_alerts": 6,
  "critical_alerts": 1,
  "avg_attendance_gap_pct": 14.2,
  "latest_reported": 45,
  "latest_detected": 20,
  "centres_by_status": {
    "compliant": 2,
    "warning": 1,
    "flagged": 2
  },
  "open_alerts_by_severity": {
    "low": 1,
    "medium": 2,
    "high": 2,
    "critical": 1
  }
}
```

---

### 4. Centres

All `/centres*` routes require authentication. `centre_manager` access is restricted to their assigned `centre_id`; requesting another centre returns `403 Forbidden`. Unmapped centre IDs return `404 Not Found` for `admin`/`monitoring_officer` (and `403 Forbidden` for `centre_manager`).

#### `GET /centres`
List visible centres enriched with derived status (`compliant`, `warning`, `flagged`), open alert count, latest gap percent, `latest_reported`, `latest_detected`, and `has_recent_data` (`true` if a detection exists in the last 14 days).

#### `GET /centres/{centre_id}`
Return enriched detail object for one centre.

**Sample Centre Object (`200 OK`):**
```json
{
  "id": "DEL-01",
  "name": "Delhi Skill Centre",
  "city": "Delhi",
  "state": "Delhi",
  "capacity": 50,
  "compliance_status": "flagged",
  "open_alert_count": 2,
  "latest_gap_percent": 55.6,
  "latest_reported": 45,
  "latest_detected": 20,
  "has_recent_data": true
}
```

#### `GET /centres/{centre_id}/attendance`
Return one row per `ReportedAttendance` session ordered chronologically (`session_time ASC`).

- **Optional query parameters:** `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`).

**Response (`200 OK`):**
```json
[
  {
    "session_time": "2026-12-02T10:00:00",
    "reported_count": 45,
    "detected_count": 20,
    "gap": 25,
    "method": "auto"
  }
]
```

#### `GET /centres/{centre_id}/inventory`
Compare `SanctionedEquipment` quantities against the latest `DetectionResult`. If no detection exists yet, returns `detected_qty: null` and `status: "unknown"`.

**Response (`200 OK`):**
```json
[
  { "item": "chair", "sanctioned_qty": 50, "detected_qty": 50, "status": "ok" },
  { "item": "laptop", "sanctioned_qty": 24, "detected_qty": 21, "status": "short" }
]
```

#### `GET /centres/{centre_id}/detections`
List raw detection runs for a centre ordered newest first (`timestamp DESC`).

---

### 5. Snapshots & Evidence Images

#### `POST /snapshots`
Upload a classroom image (`multipart/form-data`), validate it, store it on disk, run the configured detector (`DETECTOR=mock` by default), evaluate attendance & equipment rules, and persist `ReportedAttendance`, `Snapshot`, `DetectionResult`, and any `Alert` records atomically.

**Form Fields:**
- `centre_id` (string, required)
- `reported_count` (int `>= 0`, required)
- `session_time` (ISO-8601 datetime, optional; defaults to current UTC time)
- `file` (JPEG or PNG image, required; max `10 MB`, max `4000x4000 px`)

**Response (`200 OK`):**
```json
{
  "snapshot": {
    "id": 121,
    "centre_id": "DEL-01",
    "uploaded_at": "2026-12-02T10:05:00",
    "status": "processed"
  },
  "detection": {
    "headcount": 19,
    "equipment_counts": { "chair": 40, "laptop": 24, "monitor": 25, "keyboard": 26, "mouse": 23 },
    "confidence_mean": 0.81,
    "model": "mock"
  },
  "alerts": [
    {
      "id": 17,
      "centre_id": "DEL-01",
      "snapshot_id": 121,
      "timestamp": "2026-12-02T10:05:00",
      "type": "attendance_mismatch",
      "reported_count": 40,
      "detected_count": 19,
      "missing_items": null,
      "severity": "critical",
      "status": "pending",
      "description": "Attendance mismatch: reported 40, detected 19 (gap 52.5%)",
      "remark": null,
      "reviewed_by": null,
      "updated_at": null
    }
  ]
}
```

**Error Codes:**
- `400 Bad Request` — empty upload, invalid/corrupt image, unsupported format (non-JPEG/PNG), or dimensions `> 4000x4000`
- `403 Forbidden` — `centre_manager` uploading to another centre
- `404 Not Found` — unknown `centre_id`
- `409 Conflict` — duplicate SHA-256 image already uploaded for that centre (same image at a different centre is allowed)
- `413 Content Too Large` — image larger than `10 MB`
- `422 Unprocessable Entity` — missing form fields or `reported_count < 0`
- `500 Internal Server Error` — detector failure (database transaction rolls back and saved file is deleted)

#### `GET /snapshots/{snapshot_id}/image`
Stream the stored image with matching media type (`image/jpeg` or `image/png`) after authenticating and checking centre access.

**Errors:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found` (missing snapshot or seeded snapshot with no file on disk).

---

### 6. Alerts

#### `GET /alerts`
List alerts ordered newest first (`timestamp DESC`, `id DESC`). Automatically scoped to the manager's `centre_id`.

**Optional Query Filters:**
- `centre_id` (`403 Forbidden` if a `centre_manager` requests another centre)
- `type` (`attendance_mismatch` | `missing_equipment`)
- `severity` (`low` | `medium` | `high` | `critical`)
- `status` (`pending` | `under_review` | `resolved`)
- `date_from` (`YYYY-MM-DD`)
- `date_to` (`YYYY-MM-DD`)

#### `GET /alerts/{alert_id}`
Fetch a single alert (enforces centre access).

#### `PATCH /alerts/{alert_id}`
Update review status and optional remark (`admin` and `monitoring_officer` only; `centre_manager` receives `403 Forbidden`).

**Request Body:**
```json
{
  "status": "under_review",
  "remark": "Requested centre attendance register verification."
}
```

**Validation (`422`):** `status` must be one of `pending`, `under_review`, `resolved`. Omitting `remark` preserves any existing remark.

---

## Alert Rules Summary (`app/services/rules.py`)

- **Attendance Tolerance:** `abs(detected - reported) <= max(1, 0.10 * reported)` triggers **no alert**.
- **Attendance Gap Severity** (`abs(detected - reported) / max(reported, 1) * 100`):
  - `<= 20%` -> `low`
  - `<= 35%` -> `medium`
  - `<= 50%` -> `high`
  - `> 50%` -> `critical`
- **Equipment Shortfall Severity** (sum of `max(0, sanctioned_qty - detected_qty)` across sanctioned items):
  - `1–2` units short -> `low`
  - `3–5` units short -> `medium`
  - `>= 6` units short -> `high`

---

## Environment Variables (`backend/.env`)

| Variable | Default | Notes |
|---|---|---|
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins (add Vercel domain on deployment) |
| `DATABASE_URL` | `sqlite:///./app.db` | Swap to PostgreSQL URI (e.g. Supabase) in production |
| `SECRET_KEY` | `dev-secret-key-change-me-in-production` | Override with a strong random secret in production |
| `TOKEN_EXPIRY_MINUTES` | `60` | JWT expiration duration |
| `DETECTOR` | `mock` | Adapter selection (`mock`; Phase 13 adds `yolo`) |
| `SEED_ON_START` | `false` | Set `true` to populate base seed automatically if `centres` table is empty |
| `STORAGE_DIR` | `backend/storage` | Local directory for uploaded snapshots (`storage/images/{centre_id}/{YYYY-MM-DD}/`) |
