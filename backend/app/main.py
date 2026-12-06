
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from uuid import uuid4
import shutil
import cv2
import numpy as np

from detection import detect_classroom

app = FastAPI(
    title="AI Attendance Monitoring API",
    description="Classroom people and equipment detection API",
    version="1.0.0"
)

UPLOAD_DIR = Path("uploads")
RESULT_DIR = Path("results")

UPLOAD_DIR.mkdir(exist_ok=True)
RESULT_DIR.mkdir(exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}

app.mount(
    "/results",
    StaticFiles(directory=str(RESULT_DIR)),
    name="results"
)


@app.get("/")
def home():
    return {
        "message": "AI Attendance Monitoring API is running",
        "status": "success"
    }


@app.post("/detect")
async def detect_image(file: UploadFile = File(...)):

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, JPEG and PNG images are accepted."
        )

    # Read uploaded content
    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB."
        )

    # Verify that the content is a readable image
    image_array = np.frombuffer(content, np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image file."
        )

    # Generate unique filenames
    unique_name = f"{uuid4().hex}{extension}"

    image_path = UPLOAD_DIR / unique_name
    output_path = RESULT_DIR / f"{image_path.stem}_result.jpg"

    try:
        # Save validated image
        with image_path.open("wb") as buffer:
            buffer.write(content)

        # Run YOLO detection
        result = detect_classroom(
            str(image_path),
            str(output_path)
        )

        result["annotated_image_url"] = (
            f"/results/{output_path.name}"
        )

        return result

    except (ValueError, RuntimeError, OSError) as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        await file.close()
