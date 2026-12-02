"""Phase 5 — dashboard summary endpoint and aggregation tests."""

from datetime import timedelta

from fastapi.testclient import TestClient

from app.auth import hash_password
from app.db.models import (
    Alert,
    Centre,
    DetectionResult,
    ReportedAttendance,
    Snapshot,
    User,
    utcnow,
)
from app.db.session import get_db
from app.main import app
from app.services.centre_stats import get_dashboard_summary
from tests.conftest import auth_header


def test_dashboard_requires_auth(client):
    assert client.get("/dashboard/summary").status_code == 401


def test_dashboard_admin_and_officer_see_all_centres(
    client, seeded_db, admin_token, officer_token
):
    for token in (admin_token, officer_token):
        resp = client.get("/dashboard/summary", headers=auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_centres"] == 4
        assert sum(data["centres_by_status"].values()) == 4
        assert set(data["centres_by_status"]) == {"compliant", "warning", "flagged"}
        assert set(data["open_alerts_by_severity"]) == {
            "low",
            "medium",
            "high",
            "critical",
        }
        assert data["open_alerts"] == sum(data["open_alerts_by_severity"].values())
        assert data["critical_alerts"] == data["open_alerts_by_severity"]["critical"]
        assert data["latest_reported"] is not None
        assert data["latest_detected"] is not None
        assert data["avg_attendance_gap_pct"] > 0


def test_dashboard_manager_scoped_to_own_centre(
    client, seeded_db, manager_delhi_token
):
    resp = client.get("/dashboard/summary", headers=auth_header(manager_delhi_token))
    assert resp.status_code == 200
    data = resp.json()

    delhi_open = (
        seeded_db.query(Alert)
        .filter(Alert.centre_id == "DEL-01", Alert.status != "resolved")
        .count()
    )
    assert data["total_centres"] == 1
    assert sum(data["centres_by_status"].values()) == 1
    assert data["open_alerts"] == delhi_open
    assert data["latest_reported"] is not None
    assert data["latest_detected"] is not None


def test_dashboard_30_day_mean_absolute_gap_and_empty_db(test_db):
    admin = User(
        username="empty_admin",
        password_hash=hash_password("pw"),
        full_name="Empty Admin",
        role="admin",
        centre_id=None,
    )
    test_db.add(admin)
    test_db.commit()

    # Empty centres -> zeroes and None latest counts
    empty_summary = get_dashboard_summary(test_db, admin)
    assert empty_summary["total_centres"] == 0
    assert empty_summary["open_alerts"] == 0
    assert empty_summary["avg_attendance_gap_pct"] == 0.0
    assert empty_summary["latest_reported"] is None
    assert empty_summary["latest_detected"] is None

    # Add 1 centre with 2 recent sessions (gaps 25.0% and 10.0% -> mean 17.5%)
    # and 1 old session (>30 days ago, gap 100% -> excluded)
    test_db.add(
        Centre(id="TST-01", name="Test Centre", city="Pune", state="MH", capacity=50)
    )
    test_db.flush()

    now = utcnow()
    samples = [
        (now - timedelta(days=2), 40, 30, "h1"),   # |30-40|/40 = 25.0%
        (now - timedelta(days=5), 20, 22, "h2"),   # |22-20|/20 = 10.0%
        (now - timedelta(days=45), 10, 0, "h3"),   # >30 days, excluded
    ]
    for ts, rep, det, sha in samples:
        att = ReportedAttendance(
            centre_id="TST-01",
            session_time=ts,
            reported_count=rep,
            submitted_by=admin.id,
        )
        test_db.add(att)
        test_db.flush()
        snap = Snapshot(
            centre_id="TST-01",
            file_path="seed/none",
            sha256=sha * 16,
            uploaded_at=ts,
            uploaded_by=admin.id,
            reported_attendance_id=att.id,
            status="processed",
        )
        test_db.add(snap)
        test_db.flush()
        test_db.add(
            DetectionResult(
                snapshot_id=snap.id,
                centre_id="TST-01",
                timestamp=ts,
                headcount=det,
                equipment_counts={"chair": 10},
                model="mock",
                method="auto",
            )
        )
    test_db.commit()

    app.dependency_overrides[get_db] = lambda: test_db
    try:
        c = TestClient(app)
        from app.auth import create_token

        tok = create_token({"sub": admin.username, "role": admin.role, "centre_id": None})
        resp = c.get("/dashboard/summary", headers=auth_header(tok))
        assert resp.status_code == 200
        body = resp.json()
        assert body["avg_attendance_gap_pct"] == 17.5
        assert body["latest_reported"] == 40
        assert body["latest_detected"] == 30
    finally:
        app.dependency_overrides.clear()
