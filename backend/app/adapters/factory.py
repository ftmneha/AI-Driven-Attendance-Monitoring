import os

from app.adapters.interfaces import Detector
from app.adapters.mock_detector import MockDetector


def get_detector(detector_name: str | None = None) -> Detector:
    choice = (detector_name or os.getenv("DETECTOR", "mock")).strip().lower()

    if choice == "mock":
        return MockDetector()

    if choice == "yolo":
        from app.adapters.yolo_detector import YoloDetector
        return YoloDetector()

    raise ValueError(
        f"Unsupported detector '{choice}'. Choose 'mock' or 'yolo'."
    )