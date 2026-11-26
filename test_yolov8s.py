
from ultralytics import YOLO

model = YOLO("yolov8s.pt")

images = {
    "classroom.jpg": 14,
    "classroom2.jpg": 14,
    "classroom3.jpg": 8
}

total_error = 0

print("\nYOLOv8s EVALUATION")
print("===================")

for filename, actual_count in images.items():

    image_path = f"images/{filename}"

    results = model(
        image_path,
        conf=0.25,
        imgsz=1280
    )

    people_count = 0

    for result in results:
        for box in result.boxes:
            if int(box.cls[0]) == 0:
                people_count += 1

        output_name = filename.replace(".jpg", "_yolov8s_result.jpg")
        result.save(filename=f"results/{output_name}")

    error = abs(actual_count - people_count)
    total_error += error

    print(f"\nImage: {filename}")
    print(f"Actual people: {actual_count}")
    print(f"Detected people: {people_count}")
    print(f"Absolute error: {error}")

mae = total_error / len(images)

print("\n===================")
print("YOLOv8s MAE:", round(mae, 2))
