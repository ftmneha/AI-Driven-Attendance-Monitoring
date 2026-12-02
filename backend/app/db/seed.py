"""Deterministic, idempotent base seed data for local development and tests."""

import hashlib
import random
from datetime import timedelta

import bcrypt
from sqlalchemy.orm import Session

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
from app.db.session import SessionLocal, create_tables

CENTRES = [
    ("DEL-01", "Delhi Skill Centre", "Delhi", "Delhi", 50),
    ("MUM-02", "Mumbai Skill Centre", "Mumbai", "Maharashtra", 40),
    ("BLR-03", "Bengaluru Skill Centre", "Bengaluru", "Karnataka", 60),
    ("HYD-04", "Hyderabad Skill Centre", "Hyderabad", "Telangana", 45),
]

USERS = [
    ("admin", "admin123", "Admin User", "admin", None),
    ("officer", "officer123", "Monitoring Officer", "monitoring_officer", None),
    ("manager_delhi", "manager123", "Delhi Centre Manager", "centre_manager", "DEL-01"),
    ("manager_mumbai", "manager123", "Mumbai Centre Manager", "centre_manager", "MUM-02"),
]

EQUIPMENT_BY_CENTRE = {
    "DEL-01": {"chair": 50, "laptop": 30, "monitor": 30, "keyboard": 30, "mouse": 30},
    "MUM-02": {"chair": 40, "laptop": 24, "monitor": 24, "keyboard": 24, "mouse": 24},
    "BLR-03": {"chair": 60, "laptop": 36, "monitor": 36, "keyboard": 36, "mouse": 36},
    "HYD-04": {"chair": 45, "laptop": 25, "monitor": 25, "keyboard": 25, "mouse": 25},
}

SEED_ALERTS = [
    ("DEL-01", 1, "attendance_mismatch", 45, 20, None, "critical", "pending",
     "Attendance mismatch: reported 45, detected 20 (gap 55.6%)", None, False),
    ("DEL-01", 3, "attendance_mismatch", 42, 26, None, "high", "under_review",
     "Attendance mismatch: reported 42, detected 26 (gap 38.1%)",
     "Requested centre verification sheet.", True),
    ("DEL-01", 6, "missing_equipment", None, None, {"laptop": 4, "mouse": 1}, "medium", "pending",
     "Missing equipment: 5 total units short (laptop: 4, mouse: 1)", None, False),
    ("DEL-01", 10, "attendance_mismatch", 40, 34, None, "low", "resolved",
     "Attendance mismatch: reported 40, detected 34 (gap 15.0%)",
     "Batch exited early for placement briefing.", True),
    ("MUM-02", 2, "attendance_mismatch", 36, 17, None, "critical", "pending",
     "Attendance mismatch: reported 36, detected 17 (gap 52.8%)", None, False),
    ("MUM-02", 5, "missing_equipment", None, None, {"chair": 4, "keyboard": 2}, "high", "pending",
     "Missing equipment: 6 total units short (chair: 4, keyboard: 2)", None, False),
    ("MUM-02", 8, "attendance_mismatch", 35, 25, None, "medium", "under_review",
     "Attendance mismatch: reported 35, detected 25 (gap 28.6%)",
     "Checking morning lab split schedule.", True),
    ("MUM-02", 14, "missing_equipment", None, None, {"monitor": 2}, "low", "resolved",
     "Missing equipment: 2 total units short (monitor: 2)",
     "Two monitors returned from repair.", True),
    ("BLR-03", 4, "attendance_mismatch", 52, 43, None, "low", "pending",
     "Attendance mismatch: reported 52, detected 43 (gap 17.3%)", None, False),
    ("BLR-03", 9, "missing_equipment", None, None, {"laptop": 2, "keyboard": 1}, "medium", "resolved",
     "Missing equipment: 3 total units short (laptop: 2, keyboard: 1)",
     "Items located in secondary training hall.", True),
    ("BLR-03", 12, "attendance_mismatch", 50, 38, None, "medium", "resolved",
     "Attendance mismatch: reported 50, detected 38 (gap 24.0%)",
     "Late arrivals verified against biometric log.", True),
    ("BLR-03", 16, "missing_equipment", None, None, {"mouse": 2}, "low", "pending",
     "Missing equipment: 2 total units short (mouse: 2)", None, False),
    ("HYD-04", 2, "attendance_mismatch", 40, 24, None, "high", "pending",
     "Attendance mismatch: reported 40, detected 24 (gap 40.0%)", None, False),
    ("HYD-04", 7, "missing_equipment", None, None, {"chair": 3, "laptop": 3}, "high", "under_review",
     "Missing equipment: 6 total units short (chair: 3, laptop: 3)",
     "Awaiting inventory reconciliation from supervisor.", True),
    ("HYD-04", 11, "attendance_mismatch", 38, 29, None, "medium", "pending",
     "Attendance mismatch: reported 38, detected 29 (gap 23.7%)", None, False),
    ("HYD-04", 18, "attendance_mismatch", 36, 30, None, "low", "resolved",
     "Attendance mismatch: reported 36, detected 30 (gap 16.7%)",
     "Confirmed workshop split.", True),
]


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def seed_if_empty(db: Session) -> bool:
    """Populate initial demo records if the database has no centres yet."""
    if db.query(Centre).first() is not None:
        return False

    rng = random.Random(42)
    base_time = utcnow().replace(hour=10, minute=0, second=0, microsecond=0)

    for cid, name, city, state, capacity in CENTRES:
        db.add(Centre(id=cid, name=name, city=city, state=state, capacity=capacity))
    db.flush()

    users_by_name: dict[str, User] = {}
    for username, raw_pw, full_name, role, cid in USERS:
        user = User(
            username=username,
            password_hash=_hash_password(raw_pw),
            full_name=full_name,
            role=role,
            centre_id=cid,
        )
        db.add(user)
        users_by_name[username] = user
    db.flush()

    for cid, items in EQUIPMENT_BY_CENTRE.items():
        for item, qty in items.items():
            db.add(SanctionedEquipment(centre_id=cid, item=item, sanctioned_qty=qty))

    submitters = {
        "DEL-01": users_by_name["manager_delhi"].id,
        "MUM-02": users_by_name["manager_mumbai"].id,
        "BLR-03": users_by_name["admin"].id,
        "HYD-04": users_by_name["officer"].id,
    }

    for cid, _, _, _, capacity in CENTRES:
        sanctioned = EQUIPMENT_BY_CENTRE[cid]
        submitter_id = submitters[cid]
        for day_offset in range(29, -1, -1):
            session_dt = base_time - timedelta(days=day_offset)
            reported = rng.randint(int(capacity * 0.6), int(capacity * 0.92))
            if day_offset % 10 in (1, 4, 7):  # ~30% clearly mismatched sessions
                drop_pct = rng.uniform(0.22, 0.55)
                detected = max(1, round(reported * (1 - drop_pct)))
            else:
                delta = rng.randint(-max(1, int(reported * 0.08)), max(1, int(reported * 0.08)))
                detected = max(1, reported + delta)

            attendance = ReportedAttendance(
                centre_id=cid,
                session_time=session_dt,
                reported_count=reported,
                submitted_by=submitter_id,
            )
            db.add(attendance)
            db.flush()

            fake_hash = hashlib.sha256(f"seed:{cid}:{day_offset}".encode("utf-8")).hexdigest()
            snapshot = Snapshot(
                centre_id=cid,
                file_path="seed/none",
                sha256=fake_hash,
                uploaded_at=session_dt + timedelta(minutes=5),
                uploaded_by=submitter_id,
                reported_attendance_id=attendance.id,
                status="processed",
            )
            db.add(snapshot)
            db.flush()

            eq_counts = {
                item: max(0, qty - (rng.randint(1, 3) if day_offset % 7 == 0 else 0))
                for item, qty in sanctioned.items()
            }
            db.add(
                DetectionResult(
                    snapshot_id=snapshot.id,
                    centre_id=cid,
                    timestamp=session_dt + timedelta(minutes=6),
                    headcount=detected,
                    equipment_counts=eq_counts,
                    confidence_mean=round(rng.uniform(0.72, 0.92), 2),
                    model="seed",
                    method="auto",
                )
            )

    officer_id = users_by_name["officer"].id
    for (
        cid,
        days_ago,
        alert_type,
        rep,
        det,
        missing,
        severity,
        status,
        desc,
        remark,
        has_review,
    ) in SEED_ALERTS:
        alert_dt = base_time - timedelta(days=days_ago)
        db.add(
            Alert(
                centre_id=cid,
                snapshot_id=None,
                timestamp=alert_dt,
                type=alert_type,
                reported_count=rep,
                detected_count=det,
                missing_items=missing,
                severity=severity,
                status=status,
                description=desc,
                remark=remark,
                reviewed_by=officer_id if has_review else None,
                updated_at=alert_dt + timedelta(hours=2) if has_review else None,
            )
        )

    db.commit()
    return True


def main() -> None:
    create_tables()
    db = SessionLocal()
    try:
        inserted = seed_if_empty(db)
        print("Seed inserted." if inserted else "Database already seeded; skipped.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
