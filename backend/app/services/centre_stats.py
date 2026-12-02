"""Centre statistics, compliance status, and dashboard aggregation logic."""

from datetime import date, datetime, time, timedelta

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


def get_scoped_centre_ids(db: Session, user: User) -> list[str]:
    """Return centre IDs visible to the user based on role."""
    if user.role == "centre_manager":
        return [user.centre_id] if user.centre_id else []
    return [row[0] for row in db.query(Centre.id).order_by(Centre.id).all()]


def get_compliance_status(db: Session, centre_id: str) -> tuple[str, int]:
    """Derive compliance status and open alert count for one centre."""
    open_alerts = (
        db.query(Alert)
        .filter(Alert.centre_id == centre_id, Alert.status != "resolved")
        .all()
    )
    if not open_alerts:
        return "compliant", 0
    if any(a.severity in ("high", "critical") for a in open_alerts):
        return "flagged", len(open_alerts)
    return "warning", len(open_alerts)


def has_recent_data(db: Session, centre_id: str, days: int = 14) -> bool:
    """Return True when at least one detection exists within the last `days` days."""
    cutoff = utcnow() - timedelta(days=days)
    latest = (
        db.query(DetectionResult.id)
        .filter(
            DetectionResult.centre_id == centre_id,
            DetectionResult.timestamp >= cutoff,
        )
        .first()
    )
    return latest is not None


def _latest_session_pair(
    db: Session, centre_ids: list[str]
) -> tuple[ReportedAttendance | None, DetectionResult | None]:
    """Return the most recent (ReportedAttendance, DetectionResult) pair across centre_ids."""
    if not centre_ids:
        return None, None
    row = (
        db.query(ReportedAttendance, DetectionResult)
        .join(Snapshot, Snapshot.reported_attendance_id == ReportedAttendance.id)
        .join(DetectionResult, DetectionResult.snapshot_id == Snapshot.id)
        .filter(DetectionResult.centre_id.in_(centre_ids))
        .order_by(DetectionResult.timestamp.desc(), DetectionResult.id.desc())
        .first()
    )
    if row is None:
        return None, None
    return row[0], row[1]


def get_latest_gap_and_counts(
    db: Session, centre_id: str
) -> tuple[float | None, int | None, int | None]:
    """Return (latest_gap_percent, latest_reported, latest_detected) for one centre."""
    attendance, detection = _latest_session_pair(db, [centre_id])
    if attendance is None or detection is None:
        return None, None, None
    gap_pct = round(
        abs(detection.headcount - attendance.reported_count)
        / max(attendance.reported_count, 1)
        * 100,
        1,
    )
    return gap_pct, attendance.reported_count, detection.headcount


def get_centre_enriched(db: Session, centre: Centre) -> dict:
    """Build enriched centre response dict with derived compliance and occupancy fields."""
    status_val, open_count = get_compliance_status(db, centre.id)
    gap_pct, latest_rep, latest_det = get_latest_gap_and_counts(db, centre.id)
    return {
        "id": centre.id,
        "name": centre.name,
        "city": centre.city,
        "state": centre.state,
        "capacity": centre.capacity,
        "compliance_status": status_val,
        "open_alert_count": open_count,
        "latest_gap_percent": gap_pct,
        "latest_reported": latest_rep,
        "latest_detected": latest_det,
        "has_recent_data": has_recent_data(db, centre.id),
    }


def get_dashboard_summary(db: Session, user: User) -> dict:
    """Compute role-scoped KPI summary and breakdowns for the dashboard."""
    centre_ids = get_scoped_centre_ids(db, user)

    centres_by_status = {"compliant": 0, "warning": 0, "flagged": 0}
    open_alerts_by_severity = {"low": 0, "medium": 0, "high": 0, "critical": 0}

    for cid in centre_ids:
        c_status, _ = get_compliance_status(db, cid)
        centres_by_status[c_status] += 1

    open_alerts = (
        db.query(Alert)
        .filter(Alert.centre_id.in_(centre_ids), Alert.status != "resolved")
        .all()
        if centre_ids
        else []
    )
    for alert in open_alerts:
        if alert.severity in open_alerts_by_severity:
            open_alerts_by_severity[alert.severity] += 1

    cutoff_30 = utcnow() - timedelta(days=30)
    sessions_30 = (
        db.query(ReportedAttendance.reported_count, DetectionResult.headcount)
        .join(Snapshot, Snapshot.reported_attendance_id == ReportedAttendance.id)
        .join(DetectionResult, DetectionResult.snapshot_id == Snapshot.id)
        .filter(
            DetectionResult.centre_id.in_(centre_ids),
            DetectionResult.timestamp >= cutoff_30,
        )
        .all()
        if centre_ids
        else []
    )
    if sessions_30:
        gaps = [abs(det - rep) / max(rep, 1) * 100 for rep, det in sessions_30]
        avg_gap = round(sum(gaps) / len(gaps), 1)
    else:
        avg_gap = 0.0

    latest_att, latest_det = _latest_session_pair(db, centre_ids)

    return {
        "total_centres": len(centre_ids),
        "open_alerts": len(open_alerts),
        "critical_alerts": open_alerts_by_severity["critical"],
        "avg_attendance_gap_pct": avg_gap,
        "latest_reported": latest_att.reported_count if latest_att else None,
        "latest_detected": latest_det.headcount if latest_det else None,
        "centres_by_status": centres_by_status,
        "open_alerts_by_severity": open_alerts_by_severity,
    }


def get_attendance_history(
    db: Session,
    centre_id: str,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[dict]:
    """Return one row per reported attendance session, optionally filtered by date."""
    query = (
        db.query(ReportedAttendance, DetectionResult)
        .outerjoin(Snapshot, Snapshot.reported_attendance_id == ReportedAttendance.id)
        .outerjoin(DetectionResult, DetectionResult.snapshot_id == Snapshot.id)
        .filter(ReportedAttendance.centre_id == centre_id)
    )
    if date_from is not None:
        query = query.filter(
            ReportedAttendance.session_time >= datetime.combine(date_from, time.min)
        )
    if date_to is not None:
        query = query.filter(
            ReportedAttendance.session_time <= datetime.combine(date_to, time.max)
        )

    rows = query.order_by(ReportedAttendance.session_time.asc(), ReportedAttendance.id.asc()).all()
    results = []
    for attendance, detection in rows:
        if detection is not None:
            detected_count = detection.headcount
            gap = attendance.reported_count - detection.headcount
            method = detection.method
        else:
            detected_count = None
            gap = None
            method = None
        results.append(
            {
                "session_time": attendance.session_time,
                "reported_count": attendance.reported_count,
                "detected_count": detected_count,
                "gap": gap,
                "method": method,
            }
        )
    return results


def get_inventory_status(db: Session, centre_id: str) -> list[dict]:
    """Compare sanctioned equipment against the latest detection (or 'unknown' if none)."""
    sanctioned = (
        db.query(SanctionedEquipment)
        .filter(SanctionedEquipment.centre_id == centre_id)
        .order_by(SanctionedEquipment.item.asc())
        .all()
    )
    latest_detection = (
        db.query(DetectionResult)
        .filter(DetectionResult.centre_id == centre_id)
        .order_by(DetectionResult.timestamp.desc(), DetectionResult.id.desc())
        .first()
    )

    items = []
    for eq in sanctioned:
        if latest_detection is None:
            items.append(
                {
                    "item": eq.item,
                    "sanctioned_qty": eq.sanctioned_qty,
                    "detected_qty": None,
                    "status": "unknown",
                }
            )
        else:
            detected_qty = int(latest_detection.equipment_counts.get(eq.item, 0))
            status_val = "ok" if detected_qty >= eq.sanctioned_qty else "short"
            items.append(
                {
                    "item": eq.item,
                    "sanctioned_qty": eq.sanctioned_qty,
                    "detected_qty": detected_qty,
                    "status": status_val,
                }
            )
    return items


def get_detection_history(db: Session, centre_id: str) -> list[DetectionResult]:
    """Return detection history for a centre ordered newest first."""
    return (
        db.query(DetectionResult)
        .filter(DetectionResult.centre_id == centre_id)
        .order_by(DetectionResult.timestamp.desc(), DetectionResult.id.desc())
        .all()
    )
