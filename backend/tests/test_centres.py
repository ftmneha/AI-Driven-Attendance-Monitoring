"""Phase 5 — centre read endpoints, scoping, and edge-case tests."""

from datetime import timedelta

from app.auth import create_token, hash_password
from app.db.models import (
    Centre,
    DetectionResult,
    ReportedAttendance,
    SanctionedEquipment,
    Snapshot,
    User,
    utcnow,
)
from tests.conftest import auth_header


def test_centres_requires_auth(client):
    assert client.get("/centres").status_code == 401


def test_centres_list_and_role_scoping(
    client, admin_token, officer_token, manager_delhi_token
):
    for token in (admin_token, officer_token):
        resp = client.get("/centres", headers=auth_header(token))
        assert resp.status_code == 200
        items = resp.json()
        assert [c["id"] for c in items] == ["BLR-03", "DEL-01", "HYD-04", "MUM-02"]
        for item in items:
            assert item["compliance_status"] in ("compliant", "warning", "flagged")
            assert item["latest_reported"] is not None
            assert item["latest_detected"] is not None
            assert item["has_recent_data"] is True

    mgr_resp = client.get("/centres", headers=auth_header(manager_delhi_token))
    assert mgr_resp.status_code == 200
    mgr_items = mgr_resp.json()
    assert [c["id"] for c in mgr_items] == ["DEL-01"]


def test_single_centre_and_cross_centre_403_and_404(
    client, admin_token, manager_delhi_token
):
    own = client.get("/centres/DEL-01", headers=auth_header(manager_delhi_token))
    assert own.status_code == 200
    assert own.json()["id"] == "DEL-01"

    other = client.get("/centres/MUM-02", headers=auth_header(manager_delhi_token))
    assert other.status_code == 403

    missing_mgr = client.get("/centres/NOPE-99", headers=auth_header(manager_delhi_token))
    assert missing_mgr.status_code == 403

    missing_admin = client.get("/centres/NOPE-99", headers=auth_header(admin_token))
    assert missing_admin.status_code == 404


def test_manager_blocked_from_other_centre_subresources(client, manager_delhi_token):
    for suffix in ("attendance", "inventory", "detections"):
        resp = client.get(
            f"/centres/MUM-02/{suffix}", headers=auth_header(manager_delhi_token)
        )
        assert resp.status_code == 403


def test_attendance_per_session_date_filters_and_missing_detection(
    client, seeded_db, admin_token, manager_delhi_token
):
    full = client.get(
        "/centres/DEL-01/attendance", headers=auth_header(manager_delhi_token)
    )
    assert full.status_code == 200
    rows = full.json()
    assert len(rows) == 30
    assert "session_time" in rows[0]
    assert rows[0]["gap"] == rows[0]["reported_count"] - rows[0]["detected_count"]
    assert rows[0]["method"] == "auto"

    # Filter to a single day (latest day has a seeded session, plus add a second session on same day without detection)
    latest_date = rows[-1]["session_time"][:10]
    mgr = seeded_db.query(User).filter_by(username="manager_delhi").one()
    seeded_db.add(
        ReportedAttendance(
            centre_id="DEL-01",
            session_time=utcnow().replace(hour=15, minute=30, second=0, microsecond=0),
            reported_count=33,
            submitted_by=mgr.id,
        )
    )
    seeded_db.commit()

    filtered = client.get(
        f"/centres/DEL-01/attendance?from={latest_date}&to={latest_date}",
        headers=auth_header(admin_token),
    )
    assert filtered.status_code == 200
    day_rows = filtered.json()
    assert len(day_rows) == 2
    assert day_rows[1]["reported_count"] == 33
    assert day_rows[1]["detected_count"] is None
    assert day_rows[1]["gap"] is None
    assert day_rows[1]["method"] is None

    empty = client.get(
        "/centres/DEL-01/attendance?from=2020-01-01&to=2020-01-02",
        headers=auth_header(admin_token),
    )
    assert empty.status_code == 200
    assert empty.json() == []


def test_inventory_status_and_detections_history(client, manager_delhi_token):
    inv = client.get(
        "/centres/DEL-01/inventory", headers=auth_header(manager_delhi_token)
    )
    assert inv.status_code == 200
    items = inv.json()
    assert len(items) == 5
    for it in items:
        expected_status = "ok" if it["detected_qty"] >= it["sanctioned_qty"] else "short"
        assert it["status"] == expected_status

    dets = client.get(
        "/centres/DEL-01/detections", headers=auth_header(manager_delhi_token)
    )
    assert dets.status_code == 200
    det_rows = dets.json()
    assert len(det_rows) == 30
    assert det_rows[0]["model"] == "seed"
    assert det_rows[0]["timestamp"] >= det_rows[-1]["timestamp"]


def test_inventory_unknown_when_no_detection_and_stale_has_recent_data(test_db):
    from fastapi.testclient import TestClient
    from app.db.session import get_db
    from app.main import app

    admin = User(
        username="u_admin",
        password_hash=hash_password("pw"),
        full_name="Admin",
        role="admin",
        centre_id=None,
    )
    test_db.add(admin)
    test_db.add(
        Centre(id="NODET-1", name="No Detection", city="Jaipur", state="RJ", capacity=30)
    )
    test_db.add(
        Centre(id="STALE-2", name="Stale Centre", city="Kochi", state="KL", capacity=30)
    )
    test_db.flush()
    test_db.add(SanctionedEquipment(centre_id="NODET-1", item="laptop", sanctioned_qty=15))

    old_ts = utcnow() - timedelta(days=20)
    att = ReportedAttendance(
        centre_id="STALE-2",
        session_time=old_ts,
        reported_count=20,
        submitted_by=admin.id,
    )
    test_db.add(att)
    test_db.flush()
    snap = Snapshot(
        centre_id="STALE-2",
        file_path="seed/none",
        sha256="b" * 64,
        uploaded_at=old_ts,
        uploaded_by=admin.id,
        reported_attendance_id=att.id,
        status="processed",
    )
    test_db.add(snap)
    test_db.flush()
    test_db.add(
        DetectionResult(
            snapshot_id=snap.id,
            centre_id="STALE-2",
            timestamp=old_ts,
            headcount=18,
            equipment_counts={"chair": 20},
            model="mock",
            method="auto",
        )
    )
    test_db.commit()

    tok = create_token({"sub": admin.username, "role": admin.role, "centre_id": None})
    app.dependency_overrides[get_db] = lambda: test_db
    try:
        c = TestClient(app)
        inv = c.get("/centres/NODET-1/inventory", headers=auth_header(tok))
        assert inv.status_code == 200
        assert inv.json() == [
            {"item": "laptop", "sanctioned_qty": 15, "detected_qty": None, "status": "unknown"}
        ]

        nodet = c.get("/centres/NODET-1", headers=auth_header(tok)).json()
        stale = c.get("/centres/STALE-2", headers=auth_header(tok)).json()
        assert nodet["has_recent_data"] is False
        assert nodet["latest_reported"] is None
        assert nodet["latest_detected"] is None
        assert stale["has_recent_data"] is False
        assert stale["latest_reported"] == 20
        assert stale["latest_detected"] == 18
    finally:
        app.dependency_overrides.clear()
