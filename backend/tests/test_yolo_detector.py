from pathlib import Path

from app.adapters.yolo_detector import YoloDetector


def test_yolo_detector_smoke():
    sample_image = (
        Path(__file__).resolve().parents[2]
        / "frontend"
        / "public"
        / "sample"
        / "classroom_sample_1.jpg"
    )

    assert sample_image.exists(), f"Sample image not found: {sample_image}"

    detector = YoloDetector()
    result = detector.detect(str(sample_image))

    assert result["model"] == "yolov8s"
    assert isinstance(result["headcount"], int)
    assert isinstance(result["equipment_counts"], dict)
    assert isinstance(result["boxes"], list)

    for box in result["boxes"]:
        assert set(box.keys()) == {"label", "conf", "xyxy"}
        assert isinstance(box["xyxy"], list)
        assert len(box["xyxy"]) == 4

    print("YOLO detector smoke test passed.")
    print("Headcount:", result["headcount"])
    print("Equipment:", result["equipment_counts"])
    print("Detected boxes:", len(result["boxes"]))