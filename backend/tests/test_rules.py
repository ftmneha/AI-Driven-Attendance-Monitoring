"""Phase 7 — pure-function alert rules unit tests."""

from types import SimpleNamespace

import pytest

from app.services.rules import evaluate, evaluate_attendance, evaluate_equipment

BASE_SANCTIONED = {"chair": 20, "laptop": 10, "monitor": 10, "keyboard": 10, "mouse": 10}


def test_exact_match_and_within_tolerance_produce_no_alerts():
    # Exact match
    assert evaluate_attendance(30, 30) is None
    # Small gap within max(1, 0.10 * R): R=5 -> trigger=1, diff=1 -> no alert
    assert evaluate_attendance(5, 4) is None
    # Exactly at 10% boundary: R=30 -> trigger=3.0, diff=3 -> no alert
    assert evaluate_attendance(30, 27) is None
    # R=0 -> trigger=1 -> diff=1 no alert
    assert evaluate_attendance(0, 1) is None

    detection = {"headcount": 30, "equipment_counts": dict(BASE_SANCTIONED)}
    assert evaluate(30, detection, BASE_SANCTIONED) == []


@pytest.mark.parametrize(
    ("reported", "detected", "expected_severity"),
    [
        (20, 16, "low"),       # diff=4 (>2), gap=20.0% (<=20%)
        (20, 15, "medium"),    # gap=25.0% (>20%, <=35%)
        (100, 65, "medium"),   # gap=35.0% boundary
        (100, 64, "high"),     # gap=36.0% (>35%, <=50%)
        (100, 50, "high"),     # gap=50.0% boundary
        (100, 49, "critical"), # gap=51.0% (>50%)
        (20, 30, "high"),      # over-detected: diff=10, gap=50.0%
        (0, 2, "critical"),    # R=0, H=2 -> diff=2 (>1), gap=200.0%
    ],
)
def test_attendance_severity_thresholds(reported, detected, expected_severity):
    alert = evaluate_attendance(reported, detected)
    assert alert is not None
    assert alert["type"] == "attendance_mismatch"
    assert alert["severity"] == expected_severity
    assert alert["reported_count"] == reported
    assert alert["detected_count"] == detected
    assert alert["missing_items"] is None


@pytest.mark.parametrize(
    ("detected_counts", "expected_severity", "expected_missing"),
    [
        ({"chair": 19, "laptop": 10, "monitor": 10, "keyboard": 10, "mouse": 10}, "low", {"chair": 1}),
        ({"chair": 18, "laptop": 10, "monitor": 10, "keyboard": 10, "mouse": 10}, "low", {"chair": 2}),
        ({"chair": 18, "laptop": 9, "monitor": 10, "keyboard": 10, "mouse": 10}, "medium", {"chair": 2, "laptop": 1}),
        ({"chair": 17, "laptop": 8, "monitor": 10, "keyboard": 10, "mouse": 10}, "medium", {"chair": 3, "laptop": 2}),
        ({"chair": 16, "laptop": 8, "monitor": 10, "keyboard": 10, "mouse": 10}, "high", {"chair": 4, "laptop": 2}),
    ],
)
def test_equipment_shortfall_severity_bands(detected_counts, expected_severity, expected_missing):
    alert = evaluate_equipment(detected_counts, BASE_SANCTIONED)
    assert alert is not None
    assert alert["type"] == "missing_equipment"
    assert alert["severity"] == expected_severity
    assert alert["missing_items"] == expected_missing


def test_equipment_surplus_produces_no_alert():
    surplus = {k: v + 5 for k, v in BASE_SANCTIONED.items()}
    assert evaluate_equipment(surplus, BASE_SANCTIONED) is None


def test_evaluate_returns_both_alerts_together_with_orm_like_rows():
    sanctioned_rows = [
        SimpleNamespace(item=k, sanctioned_qty=v) for k, v in BASE_SANCTIONED.items()
    ]
    detection = {
        "headcount": 10,  # reported 30 -> 66.7% critical
        "equipment_counts": {"chair": 17, "laptop": 10, "monitor": 10, "keyboard": 10, "mouse": 10},
    }
    alerts = evaluate(30, detection, sanctioned_rows)
    assert len(alerts) == 2
    assert {a["type"] for a in alerts} == {"attendance_mismatch", "missing_equipment"}
    by_type = {a["type"]: a for a in alerts}
    assert by_type["attendance_mismatch"]["severity"] == "critical"
    assert by_type["missing_equipment"]["severity"] == "medium"
    assert by_type["missing_equipment"]["missing_items"] == {"chair": 3}
