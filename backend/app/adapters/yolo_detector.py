"""YOLOv8s adapter for the classroom monitoring application."""

from pathlib import Path
import sys

from app.adapters.interfaces import Detector

PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


class YoloDetector(Detector):
    """Wraps the existing YOLOv8 classroom detection module."""

    def __init__(self):
        # Import only when YOLO mode is selected.
        from detection import detect_classroom

        self.detect_classroom = detect_classroom

    def detect(self, image_path: str) -> dict:
        """Detect people and supported equipment in a classroom image."""

        image_path = str(Path(image_path).resolve())

        result = self.detect_classroom(
            image_path,
            output_path="results/classroom_detected.jpg",
        )

        equipment_counts = {
            "chair": result["equipment_counts"].get("Chair", 0),
            "laptop": result["equipment_counts"].get("Laptop", 0),
            "monitor": result["equipment_counts"].get("TV/Monitor", 0),
            "keyboard": result["equipment_counts"].get("Keyboard", 0),
            "mouse": result["equipment_counts"].get("Mouse", 0),
        }

        detections = result.get("detections", [])

        boxes = [
            {
                "label": item["class"].lower().replace("tv/monitor", "monitor"),
                "conf": item["confidence"],
                "xyxy": [
                    item["bounding_box"]["x1"],
                    item["bounding_box"]["y1"],
                    item["bounding_box"]["x2"],
                    item["bounding_box"]["y2"],
                ],
            }
            for item in detections
        ]

        confidence_mean = (
            round(
                sum(box["conf"] for box in boxes) / len(boxes),
                3,
            )
            if boxes
            else 0.0
        )

        return {
            "headcount": result["people_count"],
            "equipment_counts": equipment_counts,
            "confidence_mean": confidence_mean,
            "model": "yolov8s",
            "boxes": boxes,
        }