
# AI-Driven Attendance and Infrastructure Compliance Monitoring for Skilling Centres

## 1. Project Overview

This project uses Artificial Intelligence and Computer Vision to monitor classroom occupancy and selected infrastructure in skilling centres.

The system uses a pretrained YOLOv8s object detection model to:
- Detect and count visible people in classroom images.
- Detect supported equipment such as chairs, laptops, TVs/monitors, keyboards and mice.
- Generate annotated images showing detected objects.
- Return structured JSON results through a FastAPI backend.

The system is designed to support attendance comparison and infrastructure compliance monitoring.

## 2. Technology Stack

- Python 3.12
- YOLOv8s (Ultralytics)
- OpenCV
- NumPy
- FastAPI
- Uvicorn

## 3. Project Structure

```text
AI_Attendance_Monitoring/
│
├── images/
│   ├── classroom.jpg
│   ├── classroom2.jpg
│   └── classroom3.jpg
│
├── results/
│   └── Annotated detection images
│
├── uploads/
│   └── Uploaded classroom images
│
├── detection.py
├── main.py
├── test_yolov8s.py
├── requirements.txt
├── requirements-lock.txt
└── README.md
```

## 4. AI Detection Module

The AI module uses the pretrained YOLOv8s model.

Detection settings:

- Model: YOLOv8s
- Confidence threshold: 0.25
- Image size: 1280

Supported object classes:

| Object | Purpose |
|---|---|
| Person | Visible people counting |
| Chair | Chair detection |
| Laptop | Laptop detection |
| TV/Monitor | Display detection |
| Keyboard | Keyboard detection |
| Mouse | Mouse detection |

## 5. Installation and Setup

### Step 1: Create virtual environment

```powershell
py -3.12 -m venv yolov8_env
```

### Step 2: Activate virtual environment

```powershell
.\yolov8_env\Scripts\Activate.ps1
```

### Step 3: Install dependencies

```powershell
pip install -r requirements.txt
```

The first model run downloads the YOLOv8s model automatically.

## 6. Run AI Detection

To run detection on the three sample classroom images:

```powershell
python detection.py
```

Annotated images are saved in the `results` folder.

## 7. Run FastAPI Backend

Start the API server:

```powershell
uvicorn main:app --reload
```

Open the interactive API documentation:

http://127.0.0.1:8000/docs

### Detection API

Endpoint:

`POST /detect`

Input:
- Classroom image (JPG, JPEG or PNG)

Output:
- Model name
- Image dimensions
- Visible people count
- Equipment counts
- Detection confidence scores
- Bounding box coordinates
- Annotated image URL

## 8. Sample Detection Evaluation

Three sample classroom images were tested using YOLOv8s.

| Image | Actual People | Detected People | Absolute Error |
|---|---:|---:|---:|
| classroom.jpg | 14 | 14 | 0 |
| classroom2.jpg | 14 | 13 | 1 |
| classroom3.jpg | 8 | 7 | 1 |

Mean Absolute Error:

MAE = (0 + 1 + 1) / 3 = 0.67

These results represent preliminary testing on three sample images, not a large-scale accuracy evaluation.

## 9. Limitations

- The system estimates visible occupancy, not individual attendance.
- People outside the camera view may not be detected.
- Detection accuracy can be affected by occlusion, lighting and image quality.
- Equipment detection is limited to supported YOLO classes.
- Equipment detection does not confirm whether an item is functional or compliant.

## 10. Team Integration

The AI detection module is designed to be integrated with the project's FastAPI backend and frontend dashboard.

The detection function is available in `detection.py`:

```python
from detection import detect_classroom

result = detect_classroom(
    "images/classroom2.jpg",
    "results/output.jpg"
)
```

The function returns structured detection results that can be used by other project modules.
