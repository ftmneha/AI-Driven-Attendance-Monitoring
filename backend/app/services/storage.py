"""Image validation and disk storage helpers using Pillow and pathlib."""

import hashlib
import os
import uuid
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from PIL import Image, UnidentifiedImageError

from app.db.models import utcnow

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_DIMENSION_PX = 4000

FORMAT_META: dict[str, tuple[str, str]] = {
    "JPEG": (".jpg", "image/jpeg"),
    "PNG": (".png", "image/png"),
}


def get_storage_root() -> Path:
    """Return the root storage directory (overridable via STORAGE_DIR)."""
    override = os.getenv("STORAGE_DIR")
    if override:
        return Path(override)
    return Path(__file__).resolve().parents[2] / "storage"


def validate_image(file_bytes: bytes) -> tuple[str, str, str]:
    """Validate upload size, format (JPEG/PNG via Pillow), and dimensions.

    Returns (sha256_hex, file_extension, content_type).
    """
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Image exceeds maximum allowed size of 10 MB.",
        )

    try:
        with Image.open(BytesIO(file_bytes)) as img:
            fmt = (img.format or "").upper()
            if fmt not in FORMAT_META:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Unsupported image format. Only JPEG and PNG are allowed.",
                )
            width, height = img.size
            if width > MAX_DIMENSION_PX or height > MAX_DIMENSION_PX:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image dimensions ({width}x{height}) exceed 4000x4000 px limit.",
                )
            img.verify()
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File is not a valid JPEG or PNG image.",
        ) from exc

    ext, content_type = FORMAT_META[fmt]
    sha256 = hashlib.sha256(file_bytes).hexdigest()
    return sha256, ext, content_type


def save_image_bytes(
    centre_id: str,
    file_bytes: bytes,
    ext: str,
    storage_root: Path | None = None,
) -> Path:
    """Save image bytes under storage/images/{centre_id}/{YYYY-MM-DD}/{uuid}{ext}."""
    root = storage_root or get_storage_root()
    date_part = utcnow().strftime("%Y-%m-%d")
    target_dir = root / "images" / centre_id / date_part
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / f"{uuid.uuid4().hex}{ext}"
    target_path.write_bytes(file_bytes)
    return target_path


def delete_image(file_path: str | Path) -> None:
    """Delete a saved image file if it exists."""
    Path(file_path).unlink(missing_ok=True)


def content_type_for_path(file_path: str | Path) -> str:
    """Return HTTP media type matching the stored file extension."""
    suffix = Path(file_path).suffix.lower()
    if suffix == ".png":
        return "image/png"
    return "image/jpeg"
