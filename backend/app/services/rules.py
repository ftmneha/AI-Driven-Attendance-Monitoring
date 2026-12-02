"""Pure-function alert evaluation rules (no database access)."""

from collections.abc import Iterable
from typing import Any

from app.config import (
    ATTENDANCE_SEVERITY_BANDS,
    ATTENDANCE_TOLERANCE_RATIO,
    EQUIPMENT_SEVERITY_BANDS,
    T_MIN,
)


def _attendance_severity(gap_pct: float) -> str:
    for upper, severity in ATTENDANCE_SEVERITY_BANDS:
        if gap_pct <= upper:
            return severity
    return "critical"


def _equipment_severity(total_missing: int) -> str:
    for upper, severity in EQUIPMENT_SEVERITY_BANDS:
        if total_missing <= upper:
            return severity
    return "high"


def _normalize_sanctioned(sanctioned: dict[str, int] | Iterable[Any]) -> dict[str, int]:
    if isinstance(sanctioned, dict):
        return {str(k): int(v) for k, v in sanctioned.items()}
    normalized: dict[str, int] = {}
    for row in sanctioned:
        if isinstance(row, dict):
            normalized[str(row["item"])] = int(row["sanctioned_qty"])
        else:
            normalized[str(row.item)] = int(row.sanctioned_qty)
    return normalized


def evaluate_attendance(reported_count: int, detected_count: int) -> dict | None:
    """Return an attendance_mismatch alert dict if discrepancy exceeds tolerance."""
    diff = abs(detected_count - reported_count)
    threshold = max(T_MIN, ATTENDANCE_TOLERANCE_RATIO * reported_count)
    if diff <= threshold:
        return None

    gap_pct = (diff / max(reported_count, 1)) * 100.0
    severity = _attendance_severity(gap_pct)
    return {
        "type": "attendance_mismatch",
        "reported_count": reported_count,
        "detected_count": detected_count,
        "missing_items": None,
        "severity": severity,
        "description": (
            f"Attendance mismatch: reported {reported_count}, "
            f"detected {detected_count} (gap {gap_pct:.1f}%)"
        ),
    }


def evaluate_equipment(
    equipment_counts: dict[str, int],
    sanctioned: dict[str, int] | Iterable[Any],
) -> dict | None:
    """Return a missing_equipment alert dict if any sanctioned items are short."""
    sanctioned_map = _normalize_sanctioned(sanctioned)
    missing_items: dict[str, int] = {}

    for item, req_qty in sanctioned_map.items():
        detected_qty = int(equipment_counts.get(item, 0))
        if detected_qty < req_qty:
            missing_items[item] = req_qty - detected_qty

    if not missing_items:
        return None

    total_missing = sum(missing_items.values())
    severity = _equipment_severity(total_missing)
    summary = ", ".join(f"{item}: {qty}" for item, qty in missing_items.items())
    return {
        "type": "missing_equipment",
        "reported_count": None,
        "detected_count": None,
        "missing_items": missing_items,
        "severity": severity,
        "description": f"Missing equipment: {total_missing} total units short ({summary})",
    }


def evaluate(
    reported_count: int,
    detection: dict[str, Any],
    sanctioned: dict[str, int] | Iterable[Any],
) -> list[dict]:
    """Evaluate a detection against reported attendance and sanctioned equipment."""
    alerts: list[dict] = []

    att_alert = evaluate_attendance(reported_count, int(detection.get("headcount", 0)))
    if att_alert is not None:
        alerts.append(att_alert)

    eq_alert = evaluate_equipment(detection.get("equipment_counts", {}), sanctioned)
    if eq_alert is not None:
        alerts.append(eq_alert)

    return alerts
