"""Phase 7 — MockDetector and detector factory unit tests."""

import pytest

from app.adapters.factory import get_detector
from app.adapters.interfaces import Detector
from app.adapters.mock_detector import MockDetector


def test_factory_returns_mock_by_default(monkeypatch):
    monkeypatch.delenv("DETECTOR", raising=False)
    detector = get_detector()
    assert isinstance(detector, Detector)
    assert isinstance(detector, MockDetector)


def test_factory_rejects_unknown_detector():
    with pytest.raises(ValueError):
        get_detector("nonexistent")


def test_mock_detector_is_deterministic_and_omits_boxes(tmp_path):
    img_a = tmp_path / "sample_a.jpg"
    img_b = tmp_path / "sample_b.jpg"
    img_a.write_bytes(b"classroom-image-alpha")
    img_b.write_bytes(b"classroom-image-beta")

    detector = MockDetector()
    first = detector.detect(str(img_a))
    second = detector.detect(str(img_a))
    other = detector.detect(str(img_b))

    assert first == second
    assert first != other
    assert first["model"] == "mock"
    assert "boxes" not in first
    assert 5 <= first["headcount"] <= 30
    assert 0.0 < first["confidence_mean"] <= 1.0
    assert set(first["equipment_counts"]) == {
        "chair",
        "laptop",
        "monitor",
        "keyboard",
        "mouse",
    }
    assert all(qty >= 0 for qty in first["equipment_counts"].values())
