# MASTER PLAN — AI-Driven Attendance and Infrastructure Compliance Monitoring

> **Version:** 2.0 · **Date:** 2026-11-30 · **Deadline:** ~2026-12-06 (7 days)
> **Status:** APPROVED (Phases 0–1 complete; Phase 2 next)

---

## 1. Summary

The system monitors government skilling centres for attendance fraud and equipment shortfalls. Cameras at each centre capture periodic snapshots. A YOLOv8 detector anonymously counts visible people and equipment in each image. The web application compares those counts against self-reported attendance and sanctioned inventory, automatically raises severity-graded alerts for mismatches, and lets officials review and resolve them through a dashboard.

**End-to-end data flow:**

```
Centre Manager uploads image + reported attendance
  → Backend validates (Pillow format JPEG/PNG, ≤10 MB, ≤4000×4000 px, duplicate SHA-256)
  → Image saved under backend/storage/images/{centre_id}/{YYYY-MM-DD}/{uuid}.{ext}
    (extension matches Pillow-detected format: .jpg or .png)
  → Detector (mock or YOLO) counts people and equipment
  → Rules engine compares detected vs reported counts and sanctioned inventory
  → Alerts created for any mismatches (attendance_mismatch, missing_equipment)
  → Results (detection + alerts) returned to the frontend and stored in SQLite
  → Officials review alerts: Pending → Under Review → Resolved
```

---

## 2. Final Folder Structure

```
<project root>/
├── README.md
├── .gitignore
│
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── requirements-ai.txt              (Phase 13 — torch, ultralytics)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                      (FastAPI app, CORS, lifespan startup)
│   │   ├── config.py                    (env vars, constants, alert thresholds)
│   │   ├── auth.py                      (JWT helpers, password hashing, dependencies)
│   │   ├── db/
│   │   │   ├── __init__.py
│   │   │   ├── session.py               (engine, SessionLocal, get_db, create_tables)
│   │   │   ├── models.py                (7 SQLAlchemy models)
│   │   │   ├── seed.py                  (idempotent base seed)
│   │   │   └── seed_demo.py             (extended demo seed, Phase 14)
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── centres.py
│   │   │   ├── alerts.py
│   │   │   ├── snapshots.py
│   │   │   └── dashboard.py
│   │   ├── adapters/
│   │   │   ├── __init__.py
│   │   │   ├── interfaces.py            (Detector ABC)
│   │   │   ├── factory.py               (env-var-driven wiring)
│   │   │   ├── mock_detector.py
│   │   │   └── yolo_detector.py         (Phase 13)
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── auth_routes.py
│   │   │   ├── dashboard_routes.py
│   │   │   ├── centre_routes.py
│   │   │   ├── alert_routes.py
│   │   │   └── snapshot_routes.py
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── centre_stats.py          (compliance status, gap, dashboard aggregation)
│   │       ├── rules.py                 (pure-function alert evaluation)
│   │       └── storage.py               (image save/delete helpers)
│   ├── storage/                         (gitignored, runtime images)
│   │   └── images/
│   └── tests/
│       ├── __init__.py
│       ├── conftest.py                  (shared fixtures: StaticPool DB, client, tokens)
│       ├── test_health.py
│       ├── test_db_models.py
│       ├── test_auth.py
│       ├── test_centres.py
│       ├── test_dashboard.py
│       ├── test_alerts.py
│       ├── test_upload.py
│       ├── test_rules.py
│       ├── test_mock_detector.py
│       └── test_yolo_detector.py        (Phase 13)
│
├── frontend/                            (Tailwind v4 + Inspection-Register UI)
│   ├── .env.example
│   ├── INTEGRATION.md
│   ├── package.json
│   ├── vite.config.js                   (React + @tailwindcss/vite)
│   ├── index.html                       (Big Shoulders Display + Hanken Grotesk + theme init)
│   ├── public/
│   │   └── sample/                      (2–3 sample JPEG images for demo uploads, Phase 9)
│   └── src/
│       ├── main.jsx
│       ├── index.css                    (Tailwind v4 @theme + light/dark tokens + .ruled)
│       ├── App.jsx                      (router + layout, Phase 4)
│       ├── lib/
│       │   ├── cn.js
│       │   ├── rules.js                 (client-side rule bands matching §3.2–3.3)
│       │   └── theme.jsx                (ThemeProvider + useTheme)
│       ├── api/
│       │   ├── client.js                (Axios instance + interceptors)
│       │   ├── auth.js
│       │   ├── centres.js
│       │   ├── alerts.js
│       │   ├── dashboard.js
│       │   └── snapshots.js
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── components/
│       │   ├── landing/                 (Hero, FloorPlan, Nav, Pipeline, Roles, RulesPlayground, Safeguards, Centres, Footer)
│       │   ├── vendor/                  (reactbits/, skiper/, watermelon/)
│       │   ├── layout/
│       │   │   ├── Sidebar.jsx
│       │   │   ├── TopBar.jsx
│       │   │   └── AppLayout.jsx
│       │   ├── common/
│       │   │   ├── ProtectedRoute.jsx
│       │   │   ├── StatCard.jsx
│       │   │   └── States.jsx           (Loading, Empty, Error)
│       │   ├── charts/
│       │   │   ├── SeverityDoughnut.jsx
│       │   │   ├── AttendanceChart.jsx
│       │   │   └── InventoryChart.jsx
│       │   ├── upload/
│       │   │   └── ResultsPanel.jsx
│       │   └── alerts/
│       │       └── AlertDrawer.jsx
│       ├── pages/
│       │   ├── Landing.jsx              (public landing page at /)
│       │   ├── LoginPage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── CentresPage.jsx
│       │   ├── CentreDetailPage.jsx
│       │   ├── UploadPage.jsx
│       │   └── AlertsPage.jsx
│       └── utils/
│           └── csv.js
│
├── frontend_old/                        (archived Phase 1 Bootstrap scaffold, backup only)
│
└── docs/
    ├── MASTER_PLAN.md                   (this file)
    ├── API.md                           (Phase 14)
    ├── FRONTEND.md                      (Phase 14)
    └── POSTMAN_CHECKS.md                (Phase 14)
```

---

## 3. Business Rules

### 3.1 Permission matrix

| Action | admin | monitoring_officer | centre_manager |
|---|---|---|---|
| See centres, attendance, inventory, alerts | all centres | all centres | own centre only |
| Upload an image and reported attendance | any centre | any centre | own centre only |
| View a stored image | any | any | own centre only |
| Change alert status and add a remark | yes | yes | no (read only) |

A centre manager must get 403 or 404 for any other centre's data, enforced in the backend, not only in the UI.

### 3.2 Attendance mismatch alert

| Symbol | Meaning |
|---|---|
| R | Reported attendance count |
| H | Detected headcount (estimated visible occupancy) |
| `T_MIN` | Minimum absolute threshold = **1** |
| `gap` | `R - H` (signed: `reported - detected`) |
| `gap%` | `abs(H - R) / max(R, 1) * 100` |

- **Trigger:** Raise an `attendance_mismatch` alert if `abs(H - R) > max(T_MIN, 0.10 * R)` (with `T_MIN = 1`).
- **Severity (by `gap%`):**

| `gap%` range | Severity |
|---|---|
| Above threshold up to 20% (`<= 20%`) | `low` |
| Over 20% up to 35% (`> 20% and <= 35%`) | `medium` |
| Over 35% up to 50% (`> 35% and <= 50%`) | `high` |
| Over 50% (`> 50%`) | `critical` |

### 3.3 Missing equipment alert

For each sanctioned item where `detected_qty < sanctioned_qty`, record the shortfall (`sanctioned_qty - detected_qty`). Raise a `missing_equipment` alert with severity based on **total missing units across all items**:

| Total missing units | Severity |
|---|---|
| 1 to 2 | `low` |
| 3 to 5 | `medium` |
| 6 or more | `high` |

### 3.4 Duplicate image

Same SHA-256 for the same centre → reject with HTTP 409, no alert created. Same SHA-256 at a different centre is allowed.

### 3.5 Upload limits and storage

| Rule | Value |
|---|---|
| Allowed formats | JPEG, PNG only (validated by opening with Pillow, not by extension) |
| Maximum file size | 10 MB |
| Maximum dimensions | 4000 × 4000 px |
| File naming | Server-generated UUID filename; extension matches Pillow-detected format (`.jpg` for JPEG, `.png` for PNG) |
| Storage path | `backend/storage/images/{centre_id}/{YYYY-MM-DD}/{uuid}.{ext}` |
| Image response | `GET /snapshots/{id}/image` returns the matching `Content-Type` (`image/jpeg` or `image/png`) |

### 3.6 Compliance status and "No recent data" badge

Centre `compliance_status` is derived dynamically (not stored):

| Status | Condition |
|---|---|
| `compliant` | No open alerts (all alerts are `resolved`, or none exist) |
| `warning` | Open alerts exist, all `low` or `medium` severity |
| `flagged` | Any open `high` or `critical` alert |

"Open" means `status != "resolved"`.

**No recent data badge:** Derived flag `has_recent_data` is `false` when a centre has **no detection results in the last 14 days** (and `true` otherwise). When `has_recent_data` is `false`, the frontend displays a visible **"No recent data"** badge alongside the centre's status.

### 3.7 Average attendance gap %

Defined as the **mean of the absolute gap percentages over the last 30 days** across sessions that have a detection result:

`mean(abs(H - R) / max(R, 1) * 100)` over all sessions in the 30-day window.

### 3.8 Seeded alerts and mock detection rules

- **Seeded alerts have no image:** Alerts created by `seed.py` and `seed_demo.py` have `snapshot_id = null`. The frontend does not display an image link when `snapshot_id` is `null` (shows "No linked image").
- **Mock badge:** Wherever a detection result has `model == "mock"`, the UI displays a visible **"Simulated detection (mock)"** badge.
- **No bounding boxes in mock:** `MockDetector` does not return `boxes`; bounding-box canvas overlays render only when `boxes` is present (real YOLO detector).

---

## 4. Backend Design

### 4.1 Module responsibilities

| Module | Responsibility |
|---|---|
| `main.py` | FastAPI app creation, CORS middleware, router includes, FastAPI `lifespan` handler (create tables, optional seed) |
| `config.py` | Reads env vars with defaults. Holds constants: `T_MIN = 1`, gap/equipment severity thresholds (§3.2–3.3), class map, confidence threshold, allowed image formats, max upload size/dimensions, JWT expiry, CORS origins |
| `auth.py` | `hash_password(plain)`, `verify_password(plain, hashed)` using bcrypt; `create_token(data)`, `decode_token(token)` using PyJWT; `get_current_user` dependency; `require_role(*roles)` dependency |
| `db/session.py` | Engine from `DATABASE_URL`, `SessionLocal` factory, `get_db()` FastAPI dependency yielding a session, `create_tables()` |
| `db/models.py` | 7 SQLAlchemy 2.0 declarative models (see §5) |
| `db/seed.py` | `seed_if_empty(db)` — idempotent, deterministic. Runnable as `python -m app.db.seed`. Auto-runs in lifespan when `SEED_ON_START=true` |
| `db/seed_demo.py` | Extended demo seed (6–8 weeks + required scenarios). Runnable as `python -m app.db.seed_demo` |
| `adapters/interfaces.py` | Abstract base class: `Detector` |
| `adapters/factory.py` | `get_detector()` — returns `MockDetector` or `YoloDetector` based on `DETECTOR` env var |
| `adapters/mock_detector.py` | Deterministic detection from image bytes SHA-256. Returns `"model": "mock"` and omits `boxes`. No torch required |
| `adapters/yolo_detector.py` | Calls teammate's YOLO module or Ultralytics once loaded, maps class names, applies `YOLO_CONFIDENCE`, includes `boxes` |
| `services/centre_stats.py` | Computes `compliance_status`, `open_alert_count`, `latest_gap_percent`, `latest_reported`, `latest_detected`, `has_recent_data`, `avg_attendance_gap_pct`, and `dashboard_summary` so routers stay thin |
| `services/rules.py` | `evaluate(reported_count, detection, sanctioned) -> list[dict]` — pure functions, no DB access |
| `services/storage.py` | `validate_and_save_image(centre_id, file_bytes) -> (path, sha256, content_type)`, `delete_image(path)` — uses `pathlib.Path` and Pillow-detected extension |
| `routes/*.py` | Thin routers depending on `get_db`, `get_current_user`, `centre_stats`, and `get_detector` |
| `schemas/*.py` | Pydantic models for request validation and response serialization |

### 4.2 Interface list

```python
class Detector(ABC):
    @abstractmethod
    def detect(self, image_path: str) -> dict: ...
```

Routers access the database through SQLAlchemy sessions (`get_db`) and delegate aggregations to `services/centre_stats.py`. The detector sits behind `adapters/factory.py` so `MockDetector` and `YoloDetector` swap via `DETECTOR`.

### 4.3 Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./app.db` | SQLAlchemy database URL |
| `SECRET_KEY` | `change-me-in-production` | JWT signing key |
| `TOKEN_EXPIRY_MINUTES` | `60` | JWT token lifetime |
| `DETECTOR` | `mock` | `mock` or `yolo` |
| `YOLO_WEIGHTS` | `yolov8s.pt` | Path to YOLO weights file |
| `YOLO_CONFIDENCE` | `0.35` | Minimum confidence threshold |
| `SEED_ON_START` | `false` | Run base seed on app startup |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins |

### 4.4 Error response format

```json
{ "detail": "Human-readable error message" }
```

Standard HTTP codes: 400 (invalid image / dimensions), 401 (unauthenticated), 403 (forbidden), 404 (not found), 409 (duplicate image), 413 (file > 10 MB), 422 (invalid status enum / validation), 500 (detection/server error).

### 4.5 CORS settings

```python
CORSMiddleware(
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 5. Database Design

### 5.1 Tables, keys, and indexes

#### `users`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `username` | String(50) | Unique, not null, indexed |
| `password_hash` | String(255) | Not null |
| `full_name` | String(100) | Not null |
| `role` | String(30) | Not null (`admin`, `monitoring_officer`, `centre_manager`) |
| `centre_id` | String(10) | FK → `centres.id`, nullable |

#### `centres`
| Column | Type | Constraints |
|---|---|---|
| `id` | String(10) | PK (e.g., `DEL-01`) |
| `name` | String(100) | Not null |
| `city` | String(50) | Not null |
| `state` | String(50) | Not null |
| `capacity` | Integer | Not null |

#### `sanctioned_equipment`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `centre_id` | String(10) | FK → `centres.id`, not null, indexed |
| `item` | String(50) | Not null |
| `sanctioned_qty` | Integer | Not null |

Unique constraint on `(centre_id, item)`.

#### `reported_attendance`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `centre_id` | String(10) | FK → `centres.id`, not null, indexed |
| `session_time` | DateTime | Not null |
| `reported_count` | Integer | Not null |
| `submitted_by` | Integer | FK → `users.id`, not null |

Index on `(centre_id, session_time)`.

#### `snapshots`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `centre_id` | String(10) | FK → `centres.id`, not null, indexed |
| `file_path` | String(500) | Not null |
| `sha256` | String(64) | Not null |
| `uploaded_at` | DateTime | Not null |
| `uploaded_by` | Integer | FK → `users.id`, not null |
| `reported_attendance_id` | Integer | FK → `reported_attendance.id`, not null |
| `status` | String(20) | Not null, default `processed` (`processed` or `failed`) |

Unique constraint on `(centre_id, sha256)`.

#### `detection_results`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `snapshot_id` | Integer | FK → `snapshots.id`, not null, unique |
| `centre_id` | String(10) | FK → `centres.id`, not null, indexed |
| `timestamp` | DateTime | Not null |
| `headcount` | Integer | Not null |
| `equipment_counts` | Text (JSON) | Not null |
| `confidence_mean` | Float | Nullable |
| `model` | String(50) | Not null |
| `method` | String(20) | Not null, default `auto` |

Index on `(centre_id, timestamp)`.

#### `alerts`
| Column | Type | Constraints |
|---|---|---|
| `id` | Integer | PK, autoincrement |
| `centre_id` | String(10) | FK → `centres.id`, not null, indexed |
| `snapshot_id` | Integer | FK → `snapshots.id`, nullable (`null` for seeded alerts) |
| `timestamp` | DateTime | Not null |
| `type` | String(30) | Not null (`attendance_mismatch`, `missing_equipment`) |
| `reported_count` | Integer | Nullable |
| `detected_count` | Integer | Nullable |
| `missing_items` | Text (JSON) | Nullable |
| `severity` | String(10) | Not null (`low`, `medium`, `high`, `critical`) |
| `status` | String(20) | Not null, default `pending` (`pending`, `under_review`, `resolved`) |
| `description` | String(500) | Not null |
| `remark` | Text | Nullable |
| `reviewed_by` | Integer | FK → `users.id`, nullable |
| `updated_at` | DateTime | Nullable |

Indexes on `(centre_id, status)` and `(centre_id, timestamp)`.

### 5.2 Seed data

- **Base seed (`backend/app/db/seed.py`):**
  - 4 centres: `DEL-01` (Delhi), `MUM-02` (Mumbai), `BLR-03` (Bengaluru), `HYD-04` (Hyderabad)
  - 4 users: `admin/admin123`, `officer/officer123`, `manager_delhi/manager123` (`DEL-01`), `manager_mumbai/manager123` (`MUM-02`)
  - 20 sanctioned equipment rows (5 items × 4 centres: `chair`, `laptop`, `monitor`, `keyboard`, `mouse`)
  - 30 days × 4 centres = 120 `reported_attendance`, 120 `snapshots` (`file_path="seed/none"`, unique fake sha256), 120 `detection_results` (`model="seed"`)
  - 15–20 alerts across types, severities, and statuses, all with `snapshot_id = null` (no linked image)
- **Extended demo seed (`backend/app/db/seed_demo.py`):**
  - 6–8 weeks of history containing all presentation scenarios in §10.1 (including `gap > 50%` critical alert and a centre with no recent data in the last 14 days).

---

## 6. API Specification

### 6.1 Authentication

#### `POST /auth/login`
- **Roles:** Public
- **Request:** `{ "username": "admin", "password": "admin123" }`
- **Response 200:** `{ "access_token": "...", "token_type": "bearer" }`
- **Errors:** 401 invalid credentials

#### `GET /auth/me`
- **Roles:** Any authenticated
- **Response 200:** `{ "id": 1, "username": "admin", "full_name": "Admin User", "role": "admin", "centre_id": null }`
- **Errors:** 401 missing/expired token

### 6.2 Dashboard

#### `GET /dashboard/summary`
- **Roles:** All (scoped: manager sees own centre only)
- **Response 200:**
```json
{
  "total_centres": 4,
  "open_alerts": 8,
  "critical_alerts": 2,
  "avg_attendance_gap_pct": 12.5,
  "latest_reported": 45,
  "latest_detected": 38,
  "centres_by_status": { "compliant": 1, "warning": 2, "flagged": 1 },
  "open_alerts_by_severity": { "low": 2, "medium": 3, "high": 1, "critical": 2 }
}
```
`avg_attendance_gap_pct` is the mean absolute gap % over the last 30 days (§3.7). `latest_reported` and `latest_detected` come from the most recent session with a detection (or `null` if none).

### 6.3 Centres

#### `GET /centres`
- **Roles:** All (manager sees own centre only)
- **Response 200:** Array of:
```json
{
  "id": "DEL-01",
  "name": "Delhi Centre",
  "city": "Delhi",
  "state": "Delhi",
  "capacity": 50,
  "compliance_status": "warning",
  "open_alert_count": 3,
  "latest_gap_percent": 15.6,
  "latest_reported": 45,
  "latest_detected": 38,
  "has_recent_data": true
}
```

#### `GET /centres/{id}`
- **Roles:** All (manager: own centre only → 403)
- **Response 200:** Same shape as list item
- **Errors:** 403, 404

#### `GET /centres/{id}/attendance?from=&to=`
- **Roles:** All (scoped)
- **Query params:** `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`), optional
- **Response 200:** Array of **one row per session**:
```json
{
  "session_time": "2026-11-25T10:00:00",
  "reported_count": 45,
  "detected_count": 38,
  "gap": 7,
  "method": "auto"
}
```
`gap = reported_count - detected_count`. `detected_count`, `gap`, and `method` are `null` if no detection exists for that session.
- **Errors:** 403, 404

#### `GET /centres/{id}/inventory`
- **Roles:** All (scoped)
- **Response 200:** Array of:
```json
{ "item": "laptop", "sanctioned_qty": 30, "detected_qty": 27, "status": "short" }
```
`status` is `ok` if `detected_qty >= sanctioned_qty`, `short` if below. When there is **no detection** for the centre, `detected_qty` is `null` and `status` is `"unknown"`.
- **Errors:** 403, 404

#### `GET /centres/{id}/detections`
- **Roles:** All (scoped)
- **Response 200:** Array of:
```json
{
  "id": 1,
  "snapshot_id": 5,
  "timestamp": "2026-11-25T10:00:00",
  "headcount": 38,
  "equipment_counts": { "chair": 45, "laptop": 27, "monitor": 29, "keyboard": 28, "mouse": 28 },
  "confidence_mean": 0.71,
  "model": "mock",
  "method": "auto"
}
```
- **Errors:** 403, 404

### 6.4 Snapshots

#### `POST /snapshots`
- **Roles:** All (manager: own centre only → 403)
- **Request:** Multipart form — `centre_id` (str), `reported_count` (int), `session_time` (ISO datetime, optional), `file` (JPEG/PNG validated by Pillow, ≤10 MB, ≤4000×4000 px)
- **Response 200:**
```json
{
  "snapshot": { "id": 1, "centre_id": "DEL-01", "uploaded_at": "...", "status": "processed" },
  "detection": { "headcount": 38, "equipment_counts": { ... }, "confidence_mean": 0.71, "model": "mock" },
  "alerts": [ { "id": 1, "type": "attendance_mismatch", "severity": "low", ... } ]
}
```
- **Errors:** 400 (invalid image / >4000×4000), 403, 409 (duplicate SHA-256 for this centre), 413 (>10 MB), 500 (detection failure)

#### `GET /snapshots/{id}/image`
- **Roles:** All (scoped — manager own centre only)
- **Response 200:** Image file with matching `Content-Type` (`image/jpeg` or `image/png`)
- **Errors:** 401, 403, 404

### 6.5 Alerts

#### `GET /alerts`
- **Roles:** All (manager sees own centre only)
- **Query params:** `centre_id`, `type`, `severity`, `status`, `date_from`, `date_to` (all optional)
- **Response 200:** Array of:
```json
{
  "id": 1,
  "centre_id": "DEL-01",
  "snapshot_id": null,
  "timestamp": "2026-11-25T10:00:00",
  "type": "attendance_mismatch",
  "reported_count": 45,
  "detected_count": 20,
  "missing_items": null,
  "severity": "critical",
  "status": "pending",
  "description": "Attendance mismatch: reported 45, detected 20 (gap 55.6%)",
  "remark": null,
  "reviewed_by": null,
  "updated_at": null
}
```
Note: `snapshot_id` is `null` for seeded alerts (no linked image).

#### `GET /alerts/{id}`
- **Roles:** All (scoped)
- **Response 200:** Single alert object (same shape)
- **Errors:** 403, 404

#### `PATCH /alerts/{id}`
- **Roles:** `admin`, `monitoring_officer` only. Manager → 403
- **Request:** `{ "status": "under_review", "remark": "Investigating discrepancy" }`
- **Validation:** `status` must be `pending`, `under_review`, or `resolved` → 422 otherwise
- **Response 200:** Updated alert object (`reviewed_by` and `updated_at` set)
- **Errors:** 403, 404, 422

---

## 7. Frontend Design

### 7.0 Visual & styling schematic (all pages)

- **Stack:** React 19 + Vite 8 + **Tailwind CSS v4** (`@tailwindcss/vite`), `motion/react`, `lucide-react`, `@number-flow/react`, `react-router-dom`, `axios`, `chart.js`, `react-chartjs-2`. **No Bootstrap.**
- **Inspection-register palette (`src/index.css`):**
  - Surfaces: `--paper` (`#eef1f5` light / `#0d1424` dark), `--paper-deep` (`#e1e6ee` / `#131c30`), `--paper-raised` (`#ffffff` / `#18223a`), borders `--rule`, text `--ink` / `--ink-soft`.
  - Semantic accents: `--blue` (primary action/register accent), `--sage` (compliant / `low` / `ok`), `--turmeric` (warning / `medium`), `--kiln` (`high`), `--crimson` (critical / flagged / `409` duplicate).
- **Typography & surfaces:** `font-display` (`Big Shoulders Display`) for titles/KPI figures; `font-sans` (`Hanken Grotesk`) with `tabular-nums` for counts, gaps, percentages, and timestamps; `border-rule bg-paper-raised rounded-[24px] border` cards, subtle `.ruled` register surfaces, pill CTAs (`rounded-full`), and light/dark switching via `ThemeProvider` (`src/lib/theme.jsx`) + `SwitchMode`.

### 7.1 Page map and routes

| Route | Page | Visible to | Sidebar label |
|---|---|---|---|
| `/` | Landing | Public (top landing Nav, "Sign in" → `/login`) | — |
| `/login` | LoginPage | Public (no sidebar) | — |
| `/dashboard` | DashboardPage | All authenticated | Dashboard |
| `/centres` | CentresPage | All | Centres |
| `/centres/:id` | CentreDetailPage | All (scoped) | — (linked from Centres/Dashboard) |
| `/upload` | UploadPage | All | Upload |
| `/alerts` | AlertsPage | All | Alerts |

### 7.2 Sidebar items per role

| Item | admin | monitoring_officer | centre_manager |
|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ |
| Centres | ✓ | ✓ | ✓ |
| Upload | ✓ | ✓ | ✓ |
| Alerts | ✓ | ✓ | ✓ |

### 7.3 Page wireframes

#### LoginPage
```
┌────────────────────────────────────┐
│      [Mark] AI Attendance          │
│      (SwitchMode theme toggle)     │
│    ┌──────────────────────────┐    │
│    │  Username: [________]    │    │
│    │  Password: [________]    │    │
│    │  [ Sign in ]             │    │
│    │  Error message area      │    │
│    └──────────────────────────┘    │
└────────────────────────────────────┘
```
- API: `POST /auth/login` → stores token → redirects to `/dashboard`

#### DashboardPage
```
┌─ TopBar: user name, role, [Logout] ──────────────────────────────────┐
│ Sidebar │  KPI Cards Row (6 StatCards):                              │
│         │  [Total Centres] [Open Alerts] [Critical] [Avg Gap%]       │
│ Dash    │  [Latest Reported] [Latest Detected]                       │
│ Centres │                                                            │
│ Upload  │  ┌─ Centres Status Table ──────┐  ┌─ Doughnut ────────────┐│
│ Alerts  │  │ ID, Name, Status, Open,     │  │ Open alerts           ││
│         │  │ Latest Reported / Detected, │  │ by severity           ││
│         │  │ "No recent data" badge      │  │                       ││
│         │  │ Click row → /centres/:id    │  │                       ││
│         │  └─────────────────────────────┘  └───────────────────────┘│
└─────────┴────────────────────────────────────────────────────────────┘
```
- API: `GET /dashboard/summary`, `GET /centres`
- Charts: `SeverityDoughnut`
- Components: `StatCard` × 6, `States`

#### CentresPage
```
┌─────────┬──────────────────────────────────────────────────────┐
│ Sidebar │  Centres Table:                                      │
│         │  ID | Name | City | State | Capacity | Status |      │
│         │  Open Alerts | Latest Gap% | Latest Rep. | Latest Det│
│         │  Colours: green=compliant, amber=warning, red=flagged│
│         │  "No recent data" badge when has_recent_data=false   │
│         │  Click row → /centres/:id                            │
└─────────┴──────────────────────────────────────────────────────┘
```
- API: `GET /centres`

#### CentreDetailPage
```
┌─────────┬──────────────────────────────────────────────────────┐
│ Sidebar │  Centre Header: name, city, capacity, status         │
│         │  "No recent data" badge if has_recent_data=false     │
│         │                                                      │
│         │  Section 1 — Attendance (per session):               │
│         │  [From date] [To date]                               │
│         │  Line chart: reported vs estimated visible occ.      │
│         │  Table: session_time, reported, detected, gap        │
│         │                                                      │
│         │  Section 2 — Equipment Inventory:                    │
│         │  Grouped bar chart: sanctioned vs detected           │
│         │  Table: item, sanctioned, detected, status           │
│         │  Missing items in red; "unknown" if no detection     │
│         │                                                      │
│         │  Section 3 — Detection History:                      │
│         │  Table: time, headcount, equipment, model            │
│         │  "Simulated detection (mock)" badge when model="mock"│
│         │                                                      │
│         │  Section 4 — Centre Alerts:                          │
│         │  Filtered alerts table (no image link if seeded)     │
└─────────┴──────────────────────────────────────────────────────┘
```
- API: `GET /centres/{id}`, `/attendance`, `/inventory`, `/detections`, `GET /alerts?centre_id=X`
- Charts: `AttendanceChart` (line), `InventoryChart` (grouped bar)

#### UploadPage
```
┌─────────┬──────────────────────────────────────────────────────┐
│ Sidebar │  Upload Form:                                        │
│         │  Centre: [dropdown — manager sees own only]          │
│         │  Reported Attendance: [number]                       │
│         │  Session Date/Time: [datetime, default=now]          │
│         │  Image: [file picker] (JPEG/PNG, ≤10 MB)             │
│         │  [Preview of selected image]                         │
│         │  [Upload] button + progress bar                      │
│         │  Errors: duplicate (409), invalid (400), >10MB (413) │
│         │                                                      │
│         │  ── After Success (ResultsPanel) ──                  │
│         │  "Simulated detection (mock)" badge if model="mock"  │
│         │  Reported vs Estimated Visible Occupancy + gap       │
│         │  Equipment table: sanctioned vs detected             │
│         │  Alerts raised list                                  │
│         │  Uploaded image (canvas boxes only if boxes present) │
└─────────┴──────────────────────────────────────────────────────┘
```
- API: `POST /snapshots`, `GET /snapshots/{id}/image`
- Note: `MockDetector` returns no `boxes`, so no bounding-box overlay is drawn in mock mode.

#### AlertsPage
```
┌─────────┬──────────────────────────────────────────────────────┐
│ Sidebar │  Filters: [Centre][Type][Severity][Status][From][To] │
│         │  [CSV Export]                                        │
│         │  Alerts Table: ID | Centre | Type | Severity |       │
│         │                Status | Date                         │
│         │  Click row → opens AlertDrawer                       │
│         │                                                      │
│         │  AlertDrawer:                                        │
│         │  Reported vs detected, missing items, remark         │
│         │  Linked image (only if snapshot_id != null;          │
│         │  otherwise "No linked image")                        │
│         │  Admin/Officer: Pending / Under Review / Resolved +  │
│         │                 remark form                          │
│         │  Manager: read-only view                             │
│         │                                                      │
│         │  Footer: "An alert is a reason for review,           │
│         │           not proof of non-compliance."              │
└─────────┴──────────────────────────────────────────────────────┘
```
- API: `GET /alerts`, `GET /alerts/{id}`, `PATCH /alerts/{id}`, `GET /snapshots/{id}/image`

### 7.4 Auth flow

1. `LoginPage` calls `POST /auth/login`, stores JWT in `localStorage`.
2. `AuthContext` provides `user`, `login()`, `logout()`, `isAuthenticated`.
3. `ProtectedRoute` redirects unauthenticated users to `/login`.
4. Axios request interceptor attaches `Authorization: Bearer <token>`.
5. Axios response interceptor logs user out and redirects to `/login` on 401.
6. 15-minute inactivity timeout resets on user events and logs out on expiry.

---

## 8. Build Phases

### Phase 1 — Scaffold (DONE)

| Field | Value |
|---|---|
| **Goal** | Both apps run with "hello world". CORS connected. Test runners work. |
| **Layer** | Both |
| **Files (new)** | `README.md`, `.gitignore`, `backend/.env.example`, `backend/requirements.txt`, `backend/app/__init__.py`, `backend/app/main.py`, `backend/app/config.py`, `backend/tests/__init__.py`, `backend/tests/conftest.py`, `backend/tests/test_health.py`, `frontend/.env.example`, `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/pages/Landing.jsx` |
| **Steps** | Scaffolded backend `/health` + CORS, initial frontend scaffold archived to `frontend_old/`, replaced `frontend/` with the Tailwind v4 + Inspection-Register landing page (`Landing.jsx`), `.gitignore`, `README.md`, `test_health.py`. |
| **Accept when** | `pytest` passes (1 test), `npm run build` passes, `/health` returns 200 with CORS headers. |
| **Effort** | 0.5 day |
| **Dependencies** | None |

### Phase 2 — Database Models, Session, and Base Seed Data

| Field | Value |
|---|---|
| **Goal** | All 7 tables exist, `@app.on_event("startup")` is replaced with a `lifespan` handler, and base seed data loads cleanly. |
| **Layer** | Backend |
| **Files (new, 5)** | `backend/app/db/__init__.py`, `backend/app/db/session.py`, `backend/app/db/models.py`, `backend/app/db/seed.py`, `backend/tests/test_db_models.py` |
| **Files (changed, 4)** | `backend/app/main.py` (replace `@app.on_event("startup")` with `lifespan` calling `create_tables()` + optional seed), `backend/requirements.txt` (add `sqlalchemy`, `bcrypt`), `backend/.env.example` (verify `DATABASE_URL`, `SEED_ON_START`), `backend/tests/conftest.py` (add `test_db` using `StaticPool` for in-memory SQLite + `seeded_db`) |
| **Steps** | 1. SQLAlchemy 2.0 models for all 7 tables. 2. `session.py`: engine, `SessionLocal`, `get_db`, `create_tables()`. 3. `seed.py`: `seed_if_empty(db)` (4 centres, 4 users, 20 equipment rows, 120 attendance + snapshots + detections, 15–20 alerts with `snapshot_id = null`). 4. Replace `@app.on_event("startup")` in `main.py` with `lifespan` context manager. 5. Configure `conftest.py` with `StaticPool` in-memory SQLite fixtures. 6. Test CRUD, FK relationships, seed idempotency, row counts. |
| **Must NOT do** | No routes, no adapters, no demo seed script yet (`seed_demo.py` is Phase 14). |
| **Accept when** | New DB tests pass, old test passes without `on_event` deprecation warning, `app.db` created on startup, seed runs twice without duplicates. |
| **Effort** | 1 day |
| **Dependencies** | Phase 1 |

### Phase 3 — Authentication and Role-Based Access

| Field | Value |
|---|---|
| **Goal** | Login works, JWT tokens issued, role-based access dependencies ready. |
| **Layer** | Backend |
| **Files (new, 6)** | `backend/app/auth.py`, `backend/app/schemas/__init__.py`, `backend/app/schemas/auth.py`, `backend/app/routes/__init__.py`, `backend/app/routes/auth_routes.py`, `backend/tests/test_auth.py` |
| **Files (changed, 4)** | `backend/app/main.py` (include auth router), `backend/requirements.txt` (add `pyjwt`), `backend/app/config.py` (add `SECRET_KEY`, `TOKEN_EXPIRY_MINUTES`), `backend/tests/conftest.py` (add `client` fixture + token fixtures for all 4 demo users) |
| **Steps** | 1. `auth.py`: bcrypt hash/verify, JWT create/decode, `get_current_user`, `require_role(*roles)`. 2. Schemas: `LoginRequest`, `LoginResponse`, `UserResponse`. 3. Routes: `POST /auth/login`, `GET /auth/me`. 4. Add `client` and token fixtures to `conftest.py`. 5. Tests: valid login, wrong password (401), `/me` with/without token, role dependencies. |
| **Must NOT do** | No other routes, no frontend changes. |
| **Accept when** | All tests pass, `/auth/login` issues valid JWT, `/auth/me` returns user, unauthorized roles blocked. |
| **Effort** | 0.5 day |
| **Dependencies** | Phase 2 |

### Phase 4 — Frontend Foundation

| Field | Value |
|---|---|
| **Goal** | Login works, sidebar layout matching the Tailwind v4 Inspection-Register schematic and shared UI states in place, landing page preserved at `/`, and route guards protect placeholder pages. |
| **Layer** | Frontend |
| **Files (new — core, 8)** | `frontend/src/api/client.js`, `frontend/src/api/auth.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/layout/Sidebar.jsx`, `frontend/src/components/layout/TopBar.jsx`, `frontend/src/components/layout/AppLayout.jsx`, `frontend/src/components/common/ProtectedRoute.jsx`, `frontend/src/components/common/States.jsx` |
| **Files (new — pages, 6)** | `frontend/src/App.jsx` (new router + layout), `frontend/src/pages/LoginPage.jsx`, plus placeholder pages `frontend/src/pages/DashboardPage.jsx`, `frontend/src/pages/CentresPage.jsx`, `frontend/src/pages/UploadPage.jsx`, `frontend/src/pages/AlertsPage.jsx` |
| **Files (changed, 2)** | `frontend/src/main.jsx` (wrap `<App />` with `ThemeProvider` + `AuthProvider`), `frontend/package.json` (add `axios`, `react-router-dom`, `chart.js`, `react-chartjs-2` — no Bootstrap) |
| **Steps** | 1. Axios client (`VITE_API_URL`, Bearer interceptor, 401 logout). 2. `auth.js` (`login`, `getMe`) + `AuthContext`. 3. `LoginPage` styled with Inspection-Register tokens (`--paper`, `--paper-raised`, `--rule`, `--blue`, `Mark`, `SwitchMode`). 4. `AppLayout` (`Sidebar` + `TopBar` with `Mark`, `SwitchMode`, user badge & logout), `ProtectedRoute`, `States.jsx` (Loading/Empty/Error). 5. Keep `/` rendering `Landing` (`Sign in` links to `/login`); `/login` redirects to `/dashboard` on auth. 6. Placeholder pages (`DashboardPage`, `CentresPage`, `UploadPage`, `AlertsPage`) inside `AppLayout`. 7. 15-minute inactivity timeout. |
| **Must NOT do** | No Bootstrap, no data fetching beyond auth, no chart rendering yet, do not alter existing landing sections. |
| **Accept when** | `/` shows landing page, all 4 demo users log in at `/login`, sidebar renders in light & dark themes, route guards redirect, placeholder pages show, inactivity logout works, `npm run build` passes. |
| **Effort** | 1 day |
| **Dependencies** | Phase 3 |

### Phase 5 — Read APIs

| Field | Value |
|---|---|
| **Goal** | Dashboard and centre read endpoints serving DB data with thin routers backed by `centre_stats.py`. |
| **Layer** | Backend |
| **Files (new, 8)** | `backend/app/schemas/centres.py`, `backend/app/schemas/dashboard.py`, `backend/app/routes/dashboard_routes.py`, `backend/app/routes/centre_routes.py`, `backend/app/services/__init__.py`, `backend/app/services/centre_stats.py`, `backend/tests/test_centres.py`, `backend/tests/test_dashboard.py` |
| **Files (changed, 1)** | `backend/app/main.py` (include dashboard & centre routers) |
| **Steps** | 1. `centre_stats.py`: `compliance_status` (§3.6), `has_recent_data` (14-day check), `avg_attendance_gap_pct` (mean absolute gap % over 30 days, §3.7), `latest_reported`/`latest_detected`, and dashboard aggregation. 2. Schemas for dashboard and centres. 3. `GET /dashboard/summary` (scoped). 4. `GET /centres` & `GET /centres/{id}` (incl. `latest_reported`, `latest_detected`, `has_recent_data`). 5. `GET /centres/{id}/attendance` (one row per session with `session_time`, date filters). 6. `GET /centres/{id}/inventory` (`detected_qty: null, status: "unknown"` when no detection). 7. `GET /centres/{id}/detections`. 8. Tests for all endpoints, roles, edge cases. |
| **Must NOT do** | No alert routes, no upload, no frontend changes. |
| **Accept when** | All tests pass, manager gets 403 for other centres, attendance returns per-session rows, inventory returns `"unknown"` when no detection exists. |
| **Effort** | 1 day |
| **Dependencies** | Phase 3 |

### Phase 6a — Dashboard and Centres List Pages

| Field | Value |
|---|---|
| **Goal** | Dashboard and Centres list pages wired to real APIs with KPI cards, doughnut chart, and status badges. |
| **Layer** | Frontend |
| **Files (new, 4)** | `frontend/src/api/centres.js`, `frontend/src/api/dashboard.js`, `frontend/src/components/common/StatCard.jsx`, `frontend/src/components/charts/SeverityDoughnut.jsx` |
| **Files (changed, 3)** | `frontend/src/pages/DashboardPage.jsx`, `frontend/src/pages/CentresPage.jsx`, `frontend/src/App.jsx` (add `/centres/:id` placeholder route) |
| **Steps** | 1. API functions: `getDashboardSummary()`, `getCentres()`. 2. `DashboardPage`: 6 `StatCard`s (incl. `latest_reported`, `latest_detected`), centres status table with `"No recent data"` badge when `has_recent_data` is false, `SeverityDoughnut` styled with `--sage`/`--turmeric`/`--kiln`/`--crimson`. 3. `CentresPage`: full table with status colours (`--sage`, `--turmeric`, `--crimson`), `latest_reported`, `latest_detected`, `"No recent data"` badge, row click → `/centres/:id`. 4. Use `States.jsx` and Tailwind Inspection-Register tokens. |
| **Must NOT do** | No CentreDetailPage implementation yet, no upload/alerts pages, no backend changes. |
| **Accept when** | All roles see scoped dashboard & centres, doughnut renders, `"No recent data"` badge renders when false, `npm run build` passes. |
| **Effort** | 0.5 day |
| **Dependencies** | Phase 5, Phase 4 |

### Phase 6b — Centre Detail Page with Charts

| Field | Value |
|---|---|
| **Goal** | Full centre monitoring page with attendance, inventory, detection history, and centre alerts. |
| **Layer** | Frontend |
| **Files (new, 3)** | `frontend/src/pages/CentreDetailPage.jsx`, `frontend/src/components/charts/AttendanceChart.jsx`, `frontend/src/components/charts/InventoryChart.jsx` |
| **Files (changed, 2)** | `frontend/src/api/centres.js` (add `getCentre`, `getAttendance`, `getInventory`, `getDetections`), `frontend/src/App.jsx` (wire real `CentreDetailPage`) |
| **Steps** | 1. Add detail API calls to `centres.js` (plus `GET /alerts?centre_id=X` via Axios client or `alerts.js` in Phase 11—keep `CentreDetailPage` using `client.get('/alerts', ...)` if `alerts.js` is Phase 11). 2. `CentreDetailPage`: header with `"No recent data"` badge, Section 1 Attendance (`AttendanceChart` + per-session table with `session_time` + date filter), Section 2 Inventory (`InventoryChart` + table handling `unknown` status), Section 3 Detection history (with `"Simulated detection (mock)"` badge when `model === "mock"`), Section 4 Centre alerts. |
| **Must NOT do** | No upload page, no alerts management page, no backend changes. |
| **Accept when** | Charts render from API data, manager blocked from other centres with clear error, `"Simulated detection (mock)"` badge shows for mock rows, `npm run build` passes. |
| **Effort** | 0.5 day |
| **Dependencies** | Phase 6a |

### Phase 7 — Detector Interface, MockDetector, and Alert Rules

| Field | Value |
|---|---|
| **Goal** | Detection interface, `MockDetector`, and pure-function alert rules engine independently tested. |
| **Layer** | Backend |
| **Files (new, 7)** | `backend/app/adapters/__init__.py`, `backend/app/adapters/interfaces.py`, `backend/app/adapters/factory.py`, `backend/app/adapters/mock_detector.py`, `backend/app/services/rules.py`, `backend/tests/test_rules.py`, `backend/tests/test_mock_detector.py` |
| **Files (changed, 1)** | `backend/app/config.py` (alert threshold & class map constants per §3) |
| **Steps** | 1. `Detector` ABC. 2. `MockDetector`: deterministic output from image SHA-256 (`model="mock"`, **no `boxes` field**). 3. `factory.py`: `get_detector()` (`DETECTOR=mock` default). 4. `rules.py`: `evaluate(reported_count, detection, sanctioned) -> list[dict]` using exact thresholds in §3.2–3.3. 5. Tests covering all severity tiers, equipment shortfalls, combined alerts, and confirming `MockDetector` omits `boxes`. |
| **Must NOT do** | No routes, no upload, no torch/ultralytics. |
| **Accept when** | All tests pass, thresholds match §3 exactly, `MockDetector` is deterministic without `boxes`. |
| **Effort** | 0.5 day |
| **Dependencies** | Phase 2 |

### Phase 8 — Upload and Image Endpoints

| Field | Value |
|---|---|
| **Goal** | End-to-end upload pipeline with Pillow validation, format-matched storage, detection, rules, rollback, and image download. |
| **Layer** | Backend |
| **Files (new, 4)** | `backend/app/schemas/snapshots.py`, `backend/app/routes/snapshot_routes.py`, `backend/app/services/storage.py`, `backend/tests/test_upload.py` |
| **Files (changed, 2)** | `backend/app/main.py` (include snapshot router), `backend/requirements.txt` (add `pillow`, `python-multipart`) |
| **Steps** | 1. `storage.py`: Pillow validates JPEG/PNG, ≤10 MB, ≤4000×4000 px, saves under `backend/storage/images/{centre_id}/{YYYY-MM-DD}/{uuid}.{ext}` using **Pillow-detected format** (`.jpg` or `.png`), returns `(path, sha256, content_type)`. 2. `POST /snapshots`: permission check → duplicate SHA-256 check (409) → save → detect → DB writes → `rules.evaluate` → alerts; rollback DB and delete file on error. 3. `GET /snapshots/{id}/image`: scoped download returning matching `Content-Type` (`image/jpeg` or `image/png`). 4. Tests: valid JPEG & PNG, fake `.jpg` text file (400), >10 MB (413), >4000×4000 (400), duplicate (409), cross-centre same image (200), manager other centre (403), alert creation, image auth/scoping/content-type, and **rollback test** (simulate detector exception → verify no DB rows and no file left on disk). |
| **Must NOT do** | No frontend, no YOLO. |
| **Accept when** | All upload, content-type, scoping, and rollback tests pass. |
| **Effort** | 1 day |
| **Dependencies** | Phase 7, Phase 5 |

### Phase 9 — Upload Page and Results Panel

| Field | Value |
|---|---|
| **Goal** | Frontend upload form, validation, results panel (with mock badge), and sample demo images. |
| **Layer** | Frontend |
| **Files (new, 3 + samples)** | `frontend/src/api/snapshots.js`, `frontend/src/components/upload/ResultsPanel.jsx`, 2–3 sample JPEGs in `frontend/public/sample/` |
| **Files (changed, 1)** | `frontend/src/pages/UploadPage.jsx` |
| **Steps** | 1. `snapshots.js`: `uploadSnapshot()`, `getSnapshotImage()`. 2. `UploadPage`: centre select (scoped), reported attendance, session time, image picker + preview, client validation, progress bar, error mapping (400, 403, 409, 413). 3. `ResultsPanel`: shows **"Simulated detection (mock)"** badge if `model === "mock"`, reported vs estimated visible occupancy + gap, equipment table, raised alerts, blob image (canvas boxes drawn **only** when `boxes` exists). 4. Add 2–3 sample JPEG images in `frontend/public/sample/`. |
| **Must NOT do** | No backend changes. |
| **Accept when** | Upload succeeds for manager's centre, mock badge displays, no boxes drawn in mock mode, 409/400 mapped cleanly, sample images present, `npm run build` passes. |
| **Effort** | 1 day |
| **Dependencies** | Phase 8, Phase 4 |

### Phase 10 — Alerts APIs

| Field | Value |
|---|---|
| **Goal** | Alerts listing with filters, single-alert detail, and review status workflow. |
| **Layer** | Backend |
| **Files (new, 3)** | `backend/app/schemas/alerts.py`, `backend/app/routes/alert_routes.py`, `backend/tests/test_alerts.py` |
| **Files (changed, 1)** | `backend/app/main.py` (include alert router) |
| **Steps** | 1. `GET /alerts` (filters: `centre_id`, `type`, `severity`, `status`, `date_from`, `date_to`, manager scoped). 2. `GET /alerts/{id}` (scoped). 3. `PATCH /alerts/{id}` (`admin`/`monitoring_officer` only, validates status enum → 422, sets `reviewed_by` and `updated_at`). 4. Tests covering filters, allowed/forbidden PATCH, 422 invalid status, manager cross-centre access. |
| **Must NOT do** | No frontend changes. |
| **Accept when** | All alert tests pass; manager receives 403 on PATCH. |
| **Effort** | 0.5 day |
| **Dependencies** | Phase 3, Phase 2 |

### Phase 11 — Alerts Management Page

| Field | Value |
|---|---|
| **Goal** | Alerts UI with filters, slide-in detail drawer, status review controls, and CSV export. |
| **Layer** | Frontend |
| **Files (new, 3)** | `frontend/src/api/alerts.js`, `frontend/src/components/alerts/AlertDrawer.jsx`, `frontend/src/utils/csv.js` |
| **Files (changed, 1)** | `frontend/src/pages/AlertsPage.jsx` |
| **Steps** | 1. `alerts.js`: `getAlerts(filters)`, `getAlert(id)`, `updateAlert(id, data)`. 2. `AlertsPage`: filters, table, CSV export, disclaimer footer ("An alert is a reason for review, not proof of non-compliance."). 3. `AlertDrawer`: details, linked image only when `snapshot_id !== null` (else "No linked image"), status + remark controls for admin/officer, read-only for manager. |
| **Must NOT do** | No backend changes. |
| **Accept when** | Officer updates status across all 3 states and changes persist; manager is read-only; seeded alerts show no broken image; CSV downloads; `npm run build` passes. |
| **Effort** | 1 day |
| **Dependencies** | Phase 10, Phase 4 |

### Phase 12 — Responsive Layout and Polish

| Field | Value |
|---|---|
| **Goal** | Clean responsive behavior at 375 px, 768 px, and 1280 px across all pages and drawers, with full loading/empty/error states. |
| **Layer** | Frontend |
| **Files (changed, exact list of 8)** | `frontend/src/components/layout/Sidebar.jsx`, `frontend/src/components/layout/AppLayout.jsx`, `frontend/src/pages/DashboardPage.jsx`, `frontend/src/pages/CentresPage.jsx`, `frontend/src/pages/CentreDetailPage.jsx`, `frontend/src/pages/UploadPage.jsx`, `frontend/src/pages/AlertsPage.jsx`, `frontend/src/components/alerts/AlertDrawer.jsx` |
| **Steps** | 1. Ensure `States.jsx` covers loading/empty/error on every page. 2. Mobile hamburger collapse in `Sidebar.jsx` and responsive wrapper in `AppLayout.jsx`. 3. Horizontal scroll containers for all tables, vertical card stacking at <768 px, responsive Chart.js containers, full-width labelled form inputs on 375 px, mobile-friendly `AlertDrawer`. 4. Verify at 375 px, 768 px, 1280 px. |
| **Must NOT do** | No API changes, no new features. |
| **Accept when** | Zero horizontal page scroll at 375 px on all pages, before/after summary in report, `npm run build` passes. |
| **Effort** | 0.5 day |
| **Dependencies** | Phases 6b, 9, 11 |

### Phase 13 — Real YOLO Detector

| Field | Value |
|---|---|
| **Goal** | Real YOLOv8 integration via Neha's module (or Ultralytics fallback). |
| **Layer** | Backend |
| **Preconditions** | User start message must supply: (a) module location, (b) function name + args, (c) return format, (d) weights path. **Needed by Day 3.** If missing → stop and ask. |
| **Files (new, 3)** | `backend/app/adapters/yolo_detector.py`, `backend/requirements-ai.txt`, `backend/tests/test_yolo_detector.py` |
| **Files (changed, 2)** | `backend/app/adapters/factory.py` (add `yolo`), `backend/app/config.py` (class map + `YOLO_CONFIDENCE`) |
| **Steps** | 1. Implement `YoloDetector(Detector)` loading model once. 2. Map classes: `person→headcount`, `chair→chair`, `laptop→laptop`, `tv→monitor`, `keyboard→keyboard`, `mouse→mouse`. 3. Apply `YOLO_CONFIDENCE` (default 0.35), return `boxes`. 4. Keep `DETECTOR=mock` default; `requirements-ai.txt` lists `ultralytics`, `opencv-python-headless`, CPU `torch`. 5. Smoke test skipped if `ultralytics` absent. 6. On detection failure: mark snapshot `failed`, return 500, create no alerts. |
| **Must NOT do** | No router/rule changes, no modifying Neha's code. |
| **Accept when** | `DETECTOR=yolo` returns real counts + `boxes` and raises alerts; `DETECTOR=mock` still passes all tests without torch. |
| **Effort** | 1 day |
| **Dependencies** | Phase 8; Neha's module details by Day 3 |

### Phase 14 — Tests, Demo Data, and Documentation

| Field | Value |
|---|---|
| **Goal** | Full test coverage, extended demo seed data in `seed_demo.py`, and complete documentation. |
| **Layer** | Both |
| **Files (new, 4)** | `backend/app/db/seed_demo.py`, `docs/API.md`, `docs/FRONTEND.md`, `docs/POSTMAN_CHECKS.md` |
| **Files (changed, 2+)** | `backend/tests/*` (gap-fill tests), `README.md` (final Windows/PowerShell & `DETECTOR` run guide) |
| **Steps** | 1. Complete backend test suite and fix any failures. 2. Create `seed_demo.py` (6–8 weeks of history + §10.1 scenarios, runnable via `python -m app.db.seed_demo`). 3. Write `docs/API.md`, `docs/FRONTEND.md`, `docs/POSTMAN_CHECKS.md`. 4. Update `README.md`. 5. Run `npm run build` with zero warnings. |
| **Must NOT do** | No new features. |
| **Accept when** | All pytest tests pass, `seed_demo.py` creates all demo scenarios, docs & Postman table complete, `npm run build` clean. |
| **Effort** | 0.5 day |
| **Dependencies** | All previous phases |

---

## 9. Schedule — 7-Day Plan (11 Days of Effort)

**Total estimated effort: 11.0 working days** executed over **7 calendar days**:

| Phase | Effort |
|---|---|
| 1. Scaffold (DONE) | 0.5 day |
| 2. DB models, session, base seed, lifespan | 1.0 day |
| 3. Auth & role access | 0.5 day |
| 4. Frontend foundation & placeholders | 1.0 day |
| 5. Read APIs & `centre_stats.py` | 1.0 day |
| 6a. Dashboard & centres list | 0.5 day |
| 6b. Centre detail & charts | 0.5 day |
| 7. Detector interface, MockDetector, rules | 0.5 day |
| 8. Upload & image endpoints | 1.0 day |
| 9. Upload page, ResultsPanel & samples | 1.0 day |
| 10. Alerts APIs | 0.5 day |
| 11. Alerts management page | 1.0 day |
| 12. Responsive layout & polish | 0.5 day |
| 13. Real YOLO detector | 1.0 day |
| 14. Tests, `seed_demo.py`, docs | 0.5 day |
| **Total** | **11.0 days** |

> **Milestone Gate — Day 3:** **Neha's YOLOv8 module details (path, function signature, return format, weights path) are needed by Day 3** so Phase 13 can execute cleanly on Day 5–6. If unavailable by Day 3, Phase 13 is deferred and the demo runs with `MockDetector` + the `"Simulated detection (mock)"` badge.

### Day-by-day execution plan

| Day | Date | Phases | Daily Goal | Effort |
|---|---|---|---|---|
| **Day 1** | Nov 30 | Phase 1 (Done), Phase 2 | Scaffold complete; DB models, `lifespan`, base seed, `StaticPool` fixtures | 1.5 d |
| **Day 2** | Dec 1 | Phase 3, Phase 4 | Auth APIs + frontend login, sidebar layout, `States.jsx`, placeholder pages | 1.5 d |
| **Day 3** | Dec 2 | Phase 5, Phase 7 | Read APIs (`centre_stats.py`) + `MockDetector` & rules; **collect Neha's YOLO module details** | 1.5 d |
| **Day 4** | Dec 3 | Phase 6a, Phase 6b, Phase 8 | Dashboard/Centres/CentreDetail UI + backend upload/image endpoints | 2.0 d |
| **Day 5** | Dec 4 | Phase 9, Phase 10, Phase 13 (part 1) | Upload UI + sample images + Alerts API + start `YoloDetector` integration | 2.0 d |
| **Day 6** | Dec 5 | Phase 13 (part 2), Phase 11 | Finish `YoloDetector` & smoke test + Alerts management UI & drawer | 1.5 d |
| **Day 7** | Dec 6 | Phase 12, Phase 14 | Responsive 375/768/1280 polish + `seed_demo.py`, full pytest, docs, dry-run demo | 1.0 d |

---

## 10. Demo Plan

### 10.1 Seed scenarios (`backend/app/db/seed_demo.py`)

| Scenario | Purpose |
|---|---|
| Centre with matching counts (5+ days) | Show `compliant` status, no alerts |
| Centre with large attendance mismatch (**gap over 50%**) | `critical` alert, `flagged` status |
| Centre with missing equipment (3–5 units short) | `missing_equipment` alert, `medium` severity |
| Resolved alert with officer remark | Show completed review workflow |
| `under_review` alert | Show mid-workflow state |
| Centre with no detection in the last 14 days | Show `"No recent data"` badge (and `"unknown"` inventory if no detections at all) |
| Mix of severities across centres | Doughnut chart displays all 4 colours |
| 6–8 weeks of history | Line charts show meaningful multi-week trends |

All seeded alerts have `snapshot_id = null` (no linked image).

### 10.2 Sample images

2–3 sample JPEG images placed in `frontend/public/sample/` during Phase 9 for live upload demos (not pre-stored in `backend/storage/`).

### 10.3 Five-minute demo script

| Time | Who | Action | What evaluators see |
|---|---|---|---|
| 0:00 | — | Start backend (`uvicorn`) and frontend (`npm run dev`) | Both servers running |
| 0:30 | admin | Log in as `admin/admin123` | Dashboard: 6 KPI cards (`latest_reported`, `latest_detected`, etc.), doughnut chart, status table with `"No recent data"` badge |
| 1:00 | admin | Click a `flagged` centre | `CentreDetailPage`: per-session attendance chart, inventory chart/table, detection history with `"Simulated detection (mock)"` badge (if mock), centre alerts |
| 1:30 | admin | Open Alerts page, filter by `critical` | Critical alerts (`gap > 50%`) |
| 2:00 | admin | Click a seeded alert → drawer opens | Reported vs detected, `"No linked image"` (since `snapshot_id` is `null`) |
| 2:15 | officer | Log in as `officer/officer123`, move pending alert → `under_review` → `resolved` with remark | Persists after page refresh |
| 3:00 | manager | Log in as `manager_delhi/manager123` | Only `DEL-01` visible; `/centres/MUM-02` shows 403 error |
| 3:30 | manager | Upload sample image from `frontend/public/sample/` | `ResultsPanel`: `"Simulated detection (mock)"` badge (if mock, no `boxes`), headcount vs reported, equipment, alerts, image |
| 4:00 | manager | Open new alert in Alerts page + download CSV | Read-only drawer with linked image; CSV downloads; footer review disclaimer visible |
| 4:30 | — | Resize to 375 px | Sidebar collapses, tables scroll inside container, cards stack |

---

## 11. Test Strategy

### 11.1 Backend (pytest)

| Phase | Test file | Coverage |
|---|---|---|
| 1 | `test_health.py` | `GET /health` returns 200 |
| 2 | `test_db_models.py` | Insert/read 1 row per table, FKs, `seed.py` idempotency, row counts |
| 3 | `test_auth.py` | Valid/invalid login, JWT decode, `/auth/me` auth, role dependencies |
| 5 | `test_dashboard.py`, `test_centres.py` | Summary aggregation, `avg_attendance_gap_pct`, `latest_reported`/`latest_detected`, `has_recent_data`, per-session attendance, inventory `unknown` fallback, manager 403 |
| 7 | `test_rules.py`, `test_mock_detector.py` | Exact §3.2–3.3 thresholds (`≤20%`, `>20%`, `>35%`, `>50%`, equipment units), deterministic `MockDetector` without `boxes` |
| 8 | `test_upload.py` | JPEG/PNG uploads, format-matched file & `Content-Type`, bad file (400), >10 MB (413), >4000 px (400), duplicate SHA-256 (409), cross-centre duplicate (200), manager 403, image auth, **rollback on detector failure** |
| 10 | `test_alerts.py` | Filters, detail, PATCH roles (403 for manager), invalid status (422), cross-centre scoping |
| 13 | `test_yolo_detector.py` | Smoke test skipped when `ultralytics` absent; checks output shape + `boxes` |

### 11.2 Test fixtures (`backend/tests/conftest.py`)

- `test_db`: In-memory SQLite configured with **`StaticPool`** (`sqlalchemy.pool.StaticPool`) so FastAPI `TestClient` and tests share the same in-memory connection safely.
- `seeded_db`: `test_db` populated with `seed_if_empty`.
- `client`: `TestClient(app)` with `get_db` overridden to `test_db`.
- Token fixtures: `admin_token`, `officer_token`, `manager_delhi_token`, `manager_mumbai_token`, plus `auth_header(token)`.
- Image helpers: minimal in-memory JPEG and PNG generators using Pillow.

### 11.3 Postman checks (`docs/POSTMAN_CHECKS.md`, Phase 14)

| # | Check | Method | Endpoint | Expected |
|---|---|---|---|---|
| 1 | Login with wrong password | POST | `/auth/login` | 401 |
| 2 | Login as admin | POST | `/auth/login` | 200, token |
| 3 | `/me` with token | GET | `/auth/me` | 200, user |
| 4 | `/me` without token | GET | `/auth/me` | 401 |
| 5 | Centres as manager | GET | `/centres` | 200, own centre only |
| 6 | Other centre as manager | GET | `/centres/MUM-02/attendance` | 403 or 404 |
| 7 | Dashboard as admin | GET | `/dashboard/summary` | 200 with `latest_reported`, `latest_detected` |
| 8 | Upload valid image | POST | `/snapshots` | 200 with detection + alerts |
| 9 | Upload same image again | POST | `/snapshots` | 409 |
| 10 | Upload text file as `.jpg` | POST | `/snapshots` | 400 |
| 11 | Upload for other centre as manager | POST | `/snapshots` | 403 |
| 12 | PATCH alert as manager | PATCH | `/alerts/{id}` | 403 |
| 13 | PATCH alert as officer | PATCH | `/alerts/{id}` | 200 |
| 14 | PATCH with invalid status | PATCH | `/alerts/{id}` | 422 |
| 15 | Image without token | GET | `/snapshots/{id}/image` | 401 |

---

## 12. Risks and Assumptions

| # | Risk / Assumption | Impact | Mitigation |
|---|---|---|---|
| 1 | **Neha's YOLO module not ready by Day 3** | Cannot complete Phase 13 on Day 5–6 | MockDetector provides identical UX with `"Simulated detection (mock)"` badge; Phase 13 deferred cleanly. |
| 2 | **YOLO install size** (~2 GB) | Slow setup | Separate `requirements-ai.txt`; CPU-only torch. |
| 3 | **Windows path handling** | Slash/path errors | `pathlib.Path` used everywhere. |
| 4 | **SQLite write locking** | Concurrency bottleneck | Fine for demo; `DATABASE_URL` swaps to PostgreSQL via config. |
| 5 | **Large image uploads** | Memory / latency spikes | 10 MB and 4000×4000 px Pillow caps enforced before saving. |
| 6 | **JWT in localStorage** | XSS risk in production | Acceptable for capstone demo; httpOnly cookies noted for production. |
| 7 | **11 days of effort in 7 days** | Schedule compression | Day-by-day schedule (§9); Phases 12/14 trimmable, Phase 13 deferrable if Day 3 gate slips. |
| 8 | **bcrypt on Windows** | Build-tool errors | Pre-built wheels on Python 3.12+; fallback `passlib[bcrypt]` if needed. |
| 9 | **Seeded alerts lack images** | Missing image in AlertDrawer | `snapshot_id = null` handled explicitly with `"No linked image"`. |
| 10 | **Mock detector omits `boxes`** | No bounding boxes in mock mode | Canvas overlay renders conditionally; `"Simulated detection (mock)"` badge clarifies simulation. |

---

## 13. Status Table

| Phase | Name | Done |
|---|---|---|
| 0 | Master plan (this document) | [x] |
| 1 | Scaffold | [x] |
| 2 | Database models, session, base seed, lifespan | [x] |
| 3 | Authentication and role-based access | [x] |
| 4 | Frontend foundation | [x] |
| 5 | Read APIs | [x] |
| 6a | Dashboard and centres list pages | [x] |
| 6b | Centre detail page with charts | [x] |
| 7 | Detector interface, MockDetector, rules | [x] |
| 8 | Upload and image endpoints | [x] |
| 9 | Upload page and results panel | [x] |
| 10 | Alerts APIs | [x] |
| 11 | Alerts management page | [x] |
| 12 | Responsive layout and polish | [x] |
| 13 | Real YOLO detector | [ ] |
| 14 | Tests, demo data, and documentation | [x] |
