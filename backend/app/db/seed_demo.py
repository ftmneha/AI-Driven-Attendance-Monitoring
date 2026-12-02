"""Extended 7-week demo dataset covering all MASTER_PLAN §10.1 scenarios.

Run standalone with:
    python -m app.db.seed_demo [--reset]
"""

import argparse
import hashlib
import random
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.db.models import (
    Alert,
    Centre,
    DetectionResult,
    ReportedAttendance,
    SanctionedEquipment,
    Snapshot,
    User,
    utcnow,
)
from app.db.seed import CENTRES, EQUIPMENT_BY_CENTRE, USERS
from app.db.session import SessionLocal, create_tables

DAYS_HISTORY = 49

DEMO_CENTRES = [
    *CENTRES,
    ("JAI-05", "Jaipur Skill Centre", "Jaipur", "Rajasthan", 35),
]

DEMO_EQUIPMENT = {
    **EQUIPMENT_BY_CENTRE,
    "JAI-05": {"chair": 35, "laptop": 20, "monitor": 20, "keyboard": 20, "mouse": 20},
}

# (centre_id, days_ago, type, rep, det, missing, severity, status, desc, remark, has_review)
DEMO_ALERTS = [
    ("DEL-01", 0, "attendance_mismatch", 45, 20, None, "critical", "pending",
     "Attendance mismatch: reported 45, detected 20 (gap 55.6%)", None, False),
    ("DEL-01", 3, "attendance_mismatch", 42, 25, None, "high", "under_review",
     "Attendance mismatch: reported 42, detected 25 (gap 40.5%)",
     "Requested biometric log and trainer sign-off.", True),
    ("DEL-01", 22, "attendance_mismatch", 40, 33, None, "low", "resolved",
     "Attendance mismatch: reported 40, detected 33 (gap 17.5%)",
     "Verified morning batch split with coordinator.", True),
    ("MUM-02", 0, "missing_equipment", None, None, {"laptop": 3, "mouse": 1}, "medium", "pending",
     "Missing equipment: 4 total units short (laptop: 3, mouse: 1)", None, False),
    ("MUM-02", 4, "attendance_mismatch", 30, 25, None, "low", "under_review",
     "Attendance mismatch: reported 30, detected 25 (gap 16.7%)",
     "Checking staggered lab arrival schedule.", True),
    ("MUM-02", 19, "missing_equipment", None, None, {"chair": 4}, "medium", "resolved",
     "Missing equipment: 4 total units short (chair: 4)",
     "Spare chairs returned from seminar hall.", True),
    ("BLR-03", 21, "attendance_mismatch", 50, 40, None, "low", "resolved",
     "Attendance mismatch: reported 50, detected 40 (gap 20.0%)",
     "Confirmed placement drive half-day schedule.", True),
    ("BLR-03", 35, "missing_equipment", None, None, {"monitor": 2}, "low", "resolved",
     "Missing equipment: 2 total units short (monitor: 2)",
     "Two monitors returned from service vendor.", True),
    ("HYD-04", 18, "missing_equipment", None, None, {"chair": 4, "laptop": 2}, "high", "pending",
     "Missing equipment: 6 total units short (chair: 4, laptop: 2)", None, False),
    ("HYD-04", 20, "attendance_mismatch", 38, 28, None, "medium", "under_review",
     "Attendance mismatch: reported 38, detected 28 (gap 26.3%)",
     "Awaiting regional audit sign-off.", True),
    ("HYD-04", 30, "attendance_mismatch", 36, 30, None, "low", "resolved",
     "Attendance mismatch: reported 36, detected 30 (gap 16.7%)",
     "Batch split confirmed with lab instructor.", True),
]


def _clear_all_tables(db: Session) -> None:
    for model in (Alert, DetectionResult, Snapshot, ReportedAttendance, SanctionedEquipment, User, Centre):
        db.query(model).delete()
    db.flush()


def _add_session(
    db: Session,
    cid: str,
    session_dt: datetime,
    submitter_id: int,
    reported: int,
    detected: int,
    eq_counts: dict[str, int],
    confidence: float,
    day_offset: int,
) -> None:
    attendance = ReportedAttendance(
        centre_id=cid,
        session_time=session_dt,
        reported_count=reported,
        submitted_by=submitter_id,
    )
    db.add(attendance)
    db.flush()

    sha = hashlib.sha256(f"demo:{cid}:{day_offset}".encode("utf-8")).hexdigest()
    snapshot = Snapshot(
        centre_id=cid,
        file_path="seed/none",
        sha256=sha,
        uploaded_at=session_dt + timedelta(minutes=5),
        uploaded_by=submitter_id,
        reported_attendance_id=attendance.id,
        status="processed",
    )
    db.add(snapshot)
    db.flush()

    db.add(
        DetectionResult(
            snapshot_id=snapshot.id,
            centre_id=cid,
            timestamp=session_dt + timedelta(minutes=6),
            headcount=detected,
            equipment_counts=eq_counts,
            confidence_mean=confidence,
            model="seed",
            method="auto",
        )
    )


def _session_metrics(
    cid: str,
    day_offset: int,
    capacity: int,
    sanctioned: dict[str, int],
    rng: random.Random,
) -> tuple[int, int, dict[str, int]]:
    eq_counts = dict(sanctioned)
    if cid == "DEL-01":
        if day_offset == 0:
            return 45, 20, eq_counts
        if day_offset == 3:
            return 42, 25, eq_counts
    elif cid == "MUM-02":
        if day_offset == 0:
            eq_counts["laptop"] = max(0, sanctioned["laptop"] - 3)
            eq_counts["mouse"] = max(0, sanctioned["mouse"] - 1)
            return 32, 31, eq_counts
        if day_offset == 4:
            return 30, 25, eq_counts
    elif cid == "BLR-03":
        if day_offset <= 6:
            rep = 48 + (day_offset % 4)
            return rep, rep - (day_offset % 2), eq_counts
        if day_offset in (21, 35):
            return 50, 40, eq_counts
    elif cid == "HYD-04" and day_offset == 18:
        eq_counts["chair"] = max(0, sanctioned["chair"] - 4)
        eq_counts["laptop"] = max(0, sanctioned["laptop"] - 2)
        return 37, 36, eq_counts

    reported = rng.randint(int(capacity * 0.62), int(capacity * 0.90))
    if cid != "BLR-03" and day_offset % 9 in (2, 6):
        detected = max(1, round(reported * (1 - rng.uniform(0.20, 0.45))))
    else:
        detected = max(1, reported + rng.randint(-2, 2))
    return reported, detected, eq_counts


def seed_demo(db: Session, *, reset: bool = False) -> bool:
    """Populate the 7-week demo dataset covering all §10.1 scenarios."""
    if db.query(Centre).first() is not None:
        if not reset:
            return False
        _clear_all_tables(db)

    rng = random.Random(101)
    base_time = utcnow().replace(hour=10, minute=0, second=0, microsecond=0)

    for cid, name, city, state, capacity in DEMO_CENTRES:
        db.add(Centre(id=cid, name=name, city=city, state=state, capacity=capacity))
    db.flush()

    users_by_name: dict[str, User] = {}
    for username, raw_pw, full_name, role, cid in USERS:
        user = User(
            username=username,
            password_hash=hash_password(raw_pw),
            full_name=full_name,
            role=role,
            centre_id=cid,
        )
        db.add(user)
        users_by_name[username] = user
    db.flush()

    for cid, items in DEMO_EQUIPMENT.items():
        for item, qty in items.items():
            db.add(SanctionedEquipment(centre_id=cid, item=item, sanctioned_qty=qty))

    submitters = {
        "DEL-01": users_by_name["manager_delhi"].id,
        "MUM-02": users_by_name["manager_mumbai"].id,
        "BLR-03": users_by_name["admin"].id,
        "HYD-04": users_by_name["officer"].id,
    }

    for cid, _, _, _, capacity in DEMO_CENTRES:
        if cid == "JAI-05":
            continue  # Keeps 0 detections -> "No recent data" + "unknown" inventory
        end_offset = 15 if cid == "HYD-04" else -1
        sanctioned = DEMO_EQUIPMENT[cid]
        for day_offset in range(DAYS_HISTORY - 1, end_offset, -1):
            reported, detected, eq_counts = _session_metrics(
                cid, day_offset, capacity, sanctioned, rng
            )
            _add_session(
                db, cid, base_time - timedelta(days=day_offset), submitters[cid],
                reported, detected, eq_counts, round(rng.uniform(0.75, 0.93), 2), day_offset,
            )

    officer_id = users_by_name["officer"].id
    for cid, days_ago, alert_type, rep, det, missing, severity, status, desc, remark, has_review in DEMO_ALERTS:
        alert_dt = base_time - timedelta(days=days_ago)
        db.add(
            Alert(
                centre_id=cid, snapshot_id=None, timestamp=alert_dt, type=alert_type,
                reported_count=rep, detected_count=det, missing_items=missing,
                severity=severity, status=status, description=desc, remark=remark,
                reviewed_by=officer_id if has_review else None,
                updated_at=alert_dt + timedelta(hours=2) if has_review else None,
            )
        )

    db.commit()
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed extended §10.1 demo dataset.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Clear existing rows (including user uploads) before seeding demo data.",
    )
    args = parser.parse_args()

    create_tables()
    db = SessionLocal()
    try:
        has_demo = db.get(Centre, "JAI-05") is not None
        has_uploads = (
            db.query(Snapshot).filter(Snapshot.file_path != "seed/none").first() is not None
        )
        if args.reset:
            seed_demo(db, reset=True)
            print("Demo dataset reset and seeded (5 centres, 7-week history).")
        elif has_demo or has_uploads:
            print(
                "Database already has demo data or uploaded snapshots; pass --reset to overwrite."
            )
        else:
            should_reset = db.query(Centre).first() is not None
            seed_demo(db, reset=should_reset)
            print("Demo dataset seeded (5 centres, 7-week history).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
