"""Deterministic mock detector driven by image SHA-256 (no torch required)."""

import hashlib
from pathlib import Path

from app.adapters.interfaces import Detector

_BASE_EQUIPMENT = (
    ("chair", 42),
    ("laptop", 26),
    ("monitor", 26),
    ("keyboard", 26),
    ("mouse", 26),
)


class MockDetector(Detector):
    """Generates reproducible occupancy and equipment counts without bounding boxes."""

    def detect(self, image_path: str) -> dict:
        raw_bytes = Path(image_path).read_bytes()
        digest = hashlib.sha256(raw_bytes).digest()

        headcount = 5 + (int.from_bytes(digest[0:2], "big") % 26)
        equipment_counts: dict[str, int] = {}
        for idx, (item, baseline) in enumerate(_BASE_EQUIPMENT):
            # Deterministic offset in [-4, +2] so uploads occasionally trigger shortfalls.
            offset = (digest[2 + idx] % 7) - 4
            equipment_counts[item] = max(0, baseline + offset)

        confidence_mean = round(0.65 + (digest[10] / 255.0) * 0.25, 2)

        return {
            "headcount": headcount,
            "equipment_counts": equipment_counts,
            "confidence_mean": confidence_mean,
            "model": "mock",
        }
