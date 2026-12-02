"""Adapter interfaces for pluggable object detection."""

from abc import ABC, abstractmethod


class Detector(ABC):
    """Abstract interface for classroom image occupancy and equipment detectors."""

    @abstractmethod
    def detect(self, image_path: str) -> dict:
        """Analyze an image on disk and return counts matching the detector contract."""
