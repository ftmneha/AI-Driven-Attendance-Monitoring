"""Snapshot upload and protected image download endpoints."""

from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.adapters.factory import get_detector
from app.auth import ensure_centre_access, get_current_user
from app.db.models import (
    Alert,
    Centre,
    DetectionResult,
    ReportedAttendance,
    SanctionedEquipment,
    Snapshot,
    User,
    utcnow,
)
from app.db.session import get_db
from app.schemas.snapshots import SnapshotUploadResponse
from app.services import rules
from app.services.storage import (
    cloudinary_enabled,
    content_type_for_path,
    delete_image,
    fetch_cloudinary_image,
    is_cloud_ref,
    save_image_bytes,
    upload_to_cloudinary,
    validate_image,
)

router = APIRouter(prefix="/snapshots", tags=["snapshots"])


@router.post("", response_model=SnapshotUploadResponse)
async def upload_snapshot(
    centre_id: str = Form(...),
    reported_count: int = Form(..., ge=0),
    session_time: datetime | None = Form(default=None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    ensure_centre_access(current_user, centre_id)

    centre = db.get(Centre, centre_id)
    if centre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Centre not found"
        )

    file_bytes = await file.read()
    sha256, ext, _ = validate_image(file_bytes)

    duplicate = (
        db.query(Snapshot)
        .filter(Snapshot.centre_id == centre_id, Snapshot.sha256 == sha256)
        .first()
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate image: this photo has already been uploaded for this centre.",
        )

    saved_path = save_image_bytes(centre_id, file_bytes, ext)
    stored_ref = str(saved_path)  # becomes "cloudinary:<id>" when Cloudinary is on
    effective_time = (
        session_time.replace(tzinfo=None)
        if session_time is not None and session_time.tzinfo is not None
        else (session_time or utcnow())
    )

            try:
        detection = get_detector().detect(str(saved_path))

        if cloudinary_enabled():
            stored_ref = upload_to_cloudinary(saved_path, centre_id)

        attendance = ReportedAttendance(
            centre_id=centre_id,
            session_time=effective_time,
            reported_count=reported_count,
            submitted_by=current_user.id,
        )
        db.add(attendance)
        db.flush()

        snapshot = Snapshot(
            centre_id=centre_id,
            file_path=stored_ref,
            sha256=sha256,
            uploaded_at=utcnow(),
            uploaded_by=current_user.id,
            reported_attendance_id=attendance.id,
            status="processed",
        )
        db.add(snapshot)
        db.flush()

        db.add(
            DetectionResult(
                snapshot_id=snapshot.id,
                centre_id=centre_id,
                timestamp=effective_time,
                headcount=int(detection["headcount"]),
                equipment_counts=detection["equipment_counts"],
                confidence_mean=detection.get("confidence_mean"),
                model=detection["model"],
                method="auto",
            )
        )
        db.flush()

        sanctioned = (
            db.query(SanctionedEquipment)
            .filter(SanctionedEquipment.centre_id == centre_id)
            .all()
        )
        alert_dicts = rules.evaluate(reported_count, detection, sanctioned)
        created_alerts: list[Alert] = []
        for item in alert_dicts:
            alert = Alert(
                centre_id=centre_id,
                snapshot_id=snapshot.id,
                timestamp=effective_time,
                type=item["type"],
                reported_count=item["reported_count"],
                detected_count=item["detected_count"],
                missing_items=item["missing_items"],
                severity=item["severity"],
                status="pending",
                description=item["description"],
            )
            db.add(alert)
            created_alerts.append(alert)

        db.commit()
        db.refresh(snapshot)
        for alert in created_alerts:
            db.refresh(alert)
        if stored_ref != str(saved_path):
            delete_image(saved_path)  # cloud copy is saved, so drop the temporary local file
    except HTTPException:
        db.rollback()
        delete_image(saved_path)
        if stored_ref != str(saved_path):
            delete_image(stored_ref)
        raise
    except Exception as exc:
        db.rollback()
        delete_image(saved_path)
        if stored_ref != str(saved_path):
            delete_image(stored_ref)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Snapshot processing failed: {exc}",
        ) from exc

    return {
        "snapshot": snapshot,
        "detection": detection,
        "alerts": created_alerts,
    }

@router.get("/{snapshot_id}/image")
def get_snapshot_image(
    snapshot_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    snapshot = db.get(Snapshot, snapshot_id)
    if snapshot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found"
        )

    ensure_centre_access(current_user, snapshot.centre_id)

    if is_cloud_ref(snapshot.file_path):
        try:
            data, content_type = fetch_cloudinary_image(snapshot.file_path)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot image not found"
            ) from exc
        return Response(content=data, media_type=content_type)

    file_path = Path(snapshot.file_path)
    if not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot image not found"
        )

    return FileResponse(path=file_path, media_type=content_type_for_path(file_path))
