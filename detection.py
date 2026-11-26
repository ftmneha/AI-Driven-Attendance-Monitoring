
from ultralytics import YOLO
import os
import cv2

# Load YOLOv8s model
model = YOLO("yolov8s.pt")

# Detection settings
CONFIDENCE_THRESHOLD = 0.25
IMAGE_SIZE = 1280

# Supported equipment classes from COCO
class_names = {
    0: "Person",
    56: "Chair",
    63: "Laptop",
    62: "TV/Monitor",
    66: "Keyboard",
    64: "Mouse"
}


def detect_classroom(image_path, output_path="classroom_detected.jpg"):

    # Check whether image exists
    if not os.path.exists(image_path):
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    # Read image
    image = cv2.imread(image_path)

    if image is None:
        raise ValueError(
            "Unable to read image. Invalid image file."
        )

    image_height, image_width = image.shape[:2]

    # Create output directory if required
    output_folder = os.path.dirname(output_path)

    if output_folder:
        os.makedirs(output_folder, exist_ok=True)

    # Run YOLOv8s detection
    results = model(
        image_path,
        conf=CONFIDENCE_THRESHOLD,
        imgsz=IMAGE_SIZE
    )

    people_count = 0
    equipment_counts = {
        "Chair": 0,
        "Laptop": 0,
        "TV/Monitor": 0,
        "Keyboard": 0,
        "Mouse": 0
    }

    detections = []

    for result in results:

        for box in result.boxes:

            class_id = int(box.cls[0])
            confidence = float(box.conf[0])

            x1, y1, x2, y2 = map(
                int,
                box.xyxy[0].tolist()
            )

            if class_id not in class_names:
                continue

            class_name = class_names[class_id]

            if class_id == 0:
                people_count += 1
            else:
                equipment_counts[class_name] += 1

            detections.append({
                "class": class_name,
                "confidence": round(confidence, 3),
                "bounding_box": {
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2
                }
            })

        # Save annotated image
        result.save(filename=output_path)

    total_equipment = sum(equipment_counts.values())

    # Prepare API-friendly output
    response = {
        "model": "YOLOv8s",
        "image": os.path.basename(image_path),
        "image_width": image_width,
        "image_height": image_height,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "image_size": IMAGE_SIZE,
        "people_count": people_count,
        "equipment_counts": equipment_counts,
        "total_equipment": total_equipment,
        "total_detections": len(detections),
        "detections": detections,
        "annotated_image": output_path
    }

    return response


# Run detection on three sample classroom images
if __name__ == "__main__":

    test_images = [
        "images/classroom.jpg",
        "images/classroom2.jpg",
        "images/classroom3.jpg"
    ]

    for image_path in test_images:

        if os.path.exists(image_path):

            filename = os.path.splitext(
                os.path.basename(image_path)
            )[0]

            output_path = (
                f"results/{filename}_yolov8s_result.jpg"
            )

            result = detect_classroom(
                image_path,
                output_path
            )

            print("\nCLASSROOM DETECTION RESULT")
            print("==========================")
            print("Image:", result["image"])
            print("Model:", result["model"])
            print("People detected:", result["people_count"])
            print("Equipment:", result["equipment_counts"])
            print("Total detections:", result["total_detections"])
            print("Saved image:", result["annotated_image"])

        else:
            print(f"Image not found: {image_path}")
