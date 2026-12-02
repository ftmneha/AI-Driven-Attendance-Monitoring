# Frontend Architecture Guide

React 19 + Vite 8 + Tailwind CSS v4 single-page application for reviewing classroom occupancy estimates, equipment compliance, snapshot uploads, and alerts.

## Tech Stack

- **Framework:** React `19.3`, React Router DOM `7.18`
- **Build & Styling:** Vite `8.4`, Tailwind CSS `4.3` (`@tailwindcss/vite`)
- **HTTP Client:** Axios (`src/api/client.js`)
- **Charts & Animation:** Chart.js `4.6` + `react-chartjs-2`, Motion, GSAP (`ScrollTrigger`), Lenis (`lenis/react`), `@number-flow/react`, `lucide-react`

---

## Directory Structure

```text
frontend/
├── public/
│   └── sample/                  # Pre-bundled classroom JPEGs for upload demos
└── src/
    ├── api/                     # Axios client & endpoint wrappers (auth, dashboard, centres, snapshots, alerts)
    ├── components/
    │   ├── alerts/              # Slide-over AlertDrawer with review form & image blob loader
    │   ├── charts/              # SeverityDoughnut, AttendanceChart, InventoryChart
    │   ├── common/              # ProtectedRoute, StatCard, States (Loading/Empty/Error)
    │   ├── landing/             # Editorial landing sections (Hero, Pipeline, RulesPlayground, Roles, Safeguards, Centres)
    │   ├── layout/              # AppLayout, TopBar, responsive Sidebar drawer
    │   ├── upload/              # ResultsPanel with conditional bounding-box <canvas> overlay
    │   └── vendor/              # Curated animation primitives (reactbits, skiper, watermelon)
    ├── context/
    │   └── AuthContext.jsx      # JWT token persistence, /auth/me hydration, 15-min inactivity timer
    ├── lib/
    │   ├── cn.js                # Class merge utility
    │   ├── rules.js             # Mirror of backend threshold logic for interactive landing playground
    │   └── theme.jsx            # Light/dark ThemeProvider persisting to localStorage
    ├── pages/                   # Landing, LoginPage, DashboardPage, CentresPage, CentreDetailPage, UploadPage, AlertsPage
    └── utils/
        └── csv.js               # Safe RFC-4180 CSV export for filtered alerts
```

---

## Routes & Protection

| Path | Component | Access | Notes |
|---|---|---|---|
| `/` | `Landing` | Public | Project overview, interactive rule simulator (`RulesPlayground`), safeguards |
| `/login` | `LoginPage` | Public | Username/password login, notice display on session timeout/401 |
| `/dashboard` | `DashboardPage` | Protected | Role-scoped 6 KPI cards, Centre Standings table, Alert Severity Doughnut |
| `/centres` | `CentresPage` | Protected | Centre compliance directory + `"No recent data"` badge |
| `/centres/:id` | `CentreDetailPage` | Protected | Attendance line chart + `from`/`to` filter, sanctioned inventory chart/table, detections log, centre alerts |
| `/upload` | `UploadPage` | Protected | Multipart upload with progress bar, demo sample pickers, preview, and `ResultsPanel` |
| `/alerts` | `AlertsPage` | Protected | 6-filter review queue, CSV export, slide-over `AlertDrawer` |

Unknown routes redirect to `/`. Authenticated routes use `ProtectedRoute` + `AppLayout` and lazy-loaded route chunks with a `LoadingState` Suspense fallback.

---

## Authentication & Session Behaviour

- **Token Storage:** Saved under `window.localStorage` key `'ai-attendance-token'`.
- **Request Interceptor:** Automatically injects `Authorization: Bearer <token>`.
- **Session Expiry (`401`):** Clears token, invokes the registered unauthorized handler, redirects to `/login`, and surfaces a warning banner.
- **Inactivity Timeout:** Logs out automatically after `15` minutes (`900,000 ms`) without mouse, keyboard, scroll, or touch activity.
- **Authenticated Images:** Snapshot images are fetched via `getSnapshotImage()` with `responseType: 'blob'` and converted using `URL.createObjectURL()` (never bare `<img src="/snapshots/...">` without Bearer auth).

---

## Design System & Theme (`src/index.css`)

- **Inspection-Register Aesthetic:**
  - Light (`:root`): `--paper` (`#eef1f5`), `--paper-deep` (`#e1e6ee`), `--paper-raised` (`#ffffff`), `--ink` (`#161b26`), `--ink-soft` (`#4d566a`), `--rule` (`#cbd3e0`), `--blue` (`#2140c8`)
  - Dark (`.dark`): `--paper` (`#0d1424`), `--paper-deep` (`#131c30`), `--paper-raised` (`#18223a`), `--ink` (`#eef1f7`), `--ink-soft` (`#a3adc2`), `--rule` (`#2a3550`), `--blue` (`#7f97ff`)
  - Semantic Severity Tokens: `--sage` (`low` / `compliant`), `--turmeric` (`medium` / `warning`), `--kiln` (`high`), `--crimson` (`critical` / `flagged`)
  - Typography: `--font-display` (`Big Shoulders Display`), `--font-sans` (`Hanken Grotesk`)

---

## Privacy & UX Rules Enforced in UI

- Occupancy counts always use **"Est. Visible Occupancy"** / **"Est. Visible Occ."** (never facial recognition or identity tracking claims).
- Alerts include the explicit review caveat: *"An alert is a reason for review, not proof of non-compliance."*
- `ResultsPanel` shows the `"Simulated detection (mock)"` badge whenever `detection.model === 'mock'`, and draws bounding boxes on `<canvas>` only when `detection.boxes` is present.
- `AlertDrawer` hides editing controls (`Pending` / `Under Review` / `Resolved` buttons and remark box) for `centre_manager`, displaying read-only remarks instead.
- All pages guard layout containers with `min-w-0`, scrollable tables with `overflow-x-auto`, explicit `<label htmlFor>` associations, and shared `LoadingState` / `EmptyState` / `ErrorState` views down to `375px` mobile widths.

---

## Environment Configuration (`frontend/.env`)

```ini
VITE_API_URL=http://127.0.0.1:8000
```

Set `VITE_API_URL` to `http://127.0.0.1:8001` locally if running uvicorn on port `8001`, or to the deployed Render backend URL on Vercel.
