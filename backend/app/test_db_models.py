"""Phase 2 — database models, relationships, lifespan, and seed tests."""

from datetime import datetime

import bcrypt
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect

from app.db.models import (
    Alert,
    Centre,
    DetectionResult,
    ReportedAttendance,
    SanctionedEquipment,
    Snapshot,
    User,
)
from app.db.seed import SEED_ALERTS, seed_if_empty
from app.db.session import create_tables


def test_crud_and_relationships_across_all_seven_tables(test_db):
    centre = Centre(
        id="DEL-01",
        name="Delhi Skill Centre",
        city="Delhi",
        state="Delhi",
        capacity=50,
    )
    test_db.add(centre)
    test_db.flush()

    pw_hash = bcrypt.hashpw(b"secret123", bcrypt.gensalt()).decode("utf-8")
    manager = User(
        username="mgr_del",
        password_hash=pw_hash,
        full_name="Delhi Manager",
        role="centre_manager",
        centre_id="DEL-01",
    )
    officer = User(
        username="off_1",
        password_hash=pw_hash,
        full_name="Officer One",
        role="monitoring_officer",
        centre_id=None,
    )
    test_db.add_all([manager, officer])
    test_db.flush()

    equipment = SanctionedEquipment(
        centre_id="DEL-01",
        item="laptop",
        sanctioned_qty=30,
    )
    attendance = ReportedAttendance(
        centre_id="DEL-01",
        session_time=datetime(2026, 11, 30, 10, 0, 0),
        reported_count=40,
        submitted_by=manager.id,
    )
    test_db.add_all([equipment, attendance])
    test_db.flush()

    snapshot = Snapshot(
        centre_id="DEL-01",
        file_path="backend/storage/images/DEL-01/2026-11-30/sample.jpg",
        sha256="a" * 64,
        uploaded_by=manager.id,
        reported_attendance_id=attendance.id,
        status="processed",
    )
    test_db.add(snapshot)
    test_db.flush()

    detection = DetectionResult(
        snapshot_id=snapshot.id,
        centre_id="DEL-01",
        headcount=25,
        equipment_counts={"chair": 50, "laptop": 26},
        confidence_mean=0.81,
        model="mock",
        method="auto",
    )
    alert = Alert(
        centre_id="DEL-01",
        snapshot_id=snapshot.id,
        type="attendance_mismatch",
        reported_count=40,
        detected_count=25,
        missing_items=None,
        severity="high",
        status="under_review",
        description="Gap of 15",
        remark="Checking register",
        reviewed_by=officer.id,
    )
    test_db.add_all([detection, alert])
    test_db.commit()

    saved_centre = test_db.get(Centre, "DEL-01")
    assert saved_centre is not None
    assert len(saved_centre.users) == 1
    assert saved_centre.users[0].username == "mgr_del"
    assert saved_centre.sanctioned_equipment[0].item == "laptop"
    assert saved_centre.reported_attendance[0].submitter.username == "mgr_del"
    assert saved_centre.snapshots[0].detection_result.equipment_counts["laptop"] == 26
    assert saved_centre.alerts[0].reviewer.username == "off_1"
    assert saved_centre.alerts[0].snapshot.id == snapshot.id


def test_seed_counts_and_idempotency(test_db):
    first = seed_if_empty(test_db)
    second = seed_if_empty(test_db)

    assert first is True
    assert second is False

    assert test_db.query(Centre).count() == 4
    assert test_db.query(User).count() == 4
    assert test_db.query(SanctionedEquipment).count() == 20
    assert test_db.query(ReportedAttendance).count() == 120
    assert test_db.query(Snapshot).count() == 120
    assert test_db.query(DetectionResult).count() == 120
    assert test_db.query(Alert).count() == len(SEED_ALERTS)
    assert 15 <= test_db.query(Alert).count() <= 20

    # Verify bcrypt hashing and seeded alerts having no image
    admin = test_db.query(User).filter_by(username="admin").one()
    assert bcrypt.checkpw(b"admin123", admin.password_hash.encode("utf-8"))

    alerts = test_db.query(Alert).all()
    assert all(a.snapshot_id is None for a in alerts)
    assert any(a.severity == "critical" for a in alerts)
    assert any(a.status == "resolved" for a in alerts)
    assert any(a.status == "under_review" for a in alerts)


def test_lifespan_creates_sqlite_tables_on_temp_file(tmp_path, monkeypatch):
    db_file = tmp_path / "temp_app.db"
    temp_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )

    from app import main as app_main

    monkeypatch.setattr(app_main, "create_tables", lambda: create_tables(temp_engine))

    with TestClient(app_main.app) as client:
        resp = client.get("/health")
        assert resp.status_code == 200

    tables = set(inspect(temp_engine).get_table_names())
    temp_engine.dispose()

    assert tables == {
        "users",
        "centres",
        "sanctioned_equipment",
        "reported_attendance",
        "snapshots",
        "detection_results",
        "alerts",
        "audit_logs",
    }


def test_seed_demo_scenarios_and_idempotency(test_db):
    from app.db.seed_demo import DAYS_HISTORY, DEMO_ALERTS, seed_demo
    from app.services.centre_stats import (
        get_centre_enriched,
        get_dashboard_summary,
        get_inventory_status,
    )

    assert seed_demo(test_db) is True
    assert seed_demo(test_db) is False
    assert seed_demo(test_db, reset=True) is True

    assert test_db.query(Centre).count() == 5
    assert test_db.query(Alert).count() == len(DEMO_ALERTS)
    assert test_db.query(DetectionResult).filter_by(centre_id="DEL-01").count() == DAYS_HISTORY

    alerts = test_db.query(Alert).all()
    assert all(a.snapshot_id is None for a in alerts)
    assert any(a.status == "under_review" for a in alerts)
    assert any(a.status == "resolved" and a.remark for a in alerts)

    admin = test_db.query(User).filter_by(username="admin").one()
    summary = get_dashboard_summary(test_db, admin)
    assert summary["total_centres"] == 5
    assert summary["centres_by_status"] == {"compliant": 2, "warning": 1, "flagged": 2}
    assert all(count >= 1 for count in summary["open_alerts_by_severity"].values())

    blr = get_centre_enriched(test_db, test_db.get(Centre, "BLR-03"))
    del_c = get_centre_enriched(test_db, test_db.get(Centre, "DEL-01"))
    mum = get_centre_enriched(test_db, test_db.get(Centre, "MUM-02"))
    hyd = get_centre_enriched(test_db, test_db.get(Centre, "HYD-04"))
    jai = get_centre_enriched(test_db, test_db.get(Centre, "JAI-05"))

    assert blr["compliance_status"] == "compliant"
    assert del_c["compliance_status"] == "flagged" and del_c["latest_gap_percent"] > 50
    assert mum["compliance_status"] == "warning"
    assert hyd["has_recent_data"] is False
    assert jai["has_recent_data"] is False
    assert all(item["status"] == "unknown" for item in get_inventory_status(test_db, "JAI-05"))
