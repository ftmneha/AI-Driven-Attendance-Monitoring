"""Centre monitoring read endpoints."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import ensure_centre_access, get_current_user
from app.db.models import Centre, User
from app.db.session import get_db
from app.schemas.centres import (
    AttendanceSessionResponse,
    CentreResponse,
    DetectionResponse,
    InventoryItemResponse,
)
from app.services.centre_stats import (
    get_attendance_history,
    get_centre_enriched,
    get_detection_history,
    get_inventory_status,
    get_scoped_centre_ids,
)

router = APIRouter(prefix="/centres", tags=["centres"])


def _get_scoped_centre(db: Session, user: User, centre_id: str) -> Centre:
    ensure_centre_access(user, centre_id)
    centre = db.get(Centre, centre_id)
    if centre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Centre not found"
        )
    return centre


@router.get("", response_model=list[CentreResponse])
def list_centres(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    centre_ids = get_scoped_centre_ids(db, current_user)
    if not centre_ids:
        return []
    centres = (
        db.query(Centre)
        .filter(Centre.id.in_(centre_ids))
        .order_by(Centre.id.asc())
        .all()
    )
    return [get_centre_enriched(db, c) for c in centres]


@router.get("/{centre_id}", response_model=CentreResponse)
def get_centre(
    centre_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    centre = _get_scoped_centre(db, current_user, centre_id)
    return get_centre_enriched(db, centre)


@router.get("/{centre_id}/attendance", response_model=list[AttendanceSessionResponse])
def get_centre_attendance(
    centre_id: str,
    date_from: date | None = Query(default=None, alias="from"),
    date_to: date | None = Query(default=None, alias="to"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    _get_scoped_centre(db, current_user, centre_id)
    return get_attendance_history(db, centre_id, date_from=date_from, date_to=date_to)


@router.get("/{centre_id}/inventory", response_model=list[InventoryItemResponse])
def get_centre_inventory(
    centre_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    _get_scoped_centre(db, current_user, centre_id)
    return get_inventory_status(db, centre_id)


@router.get("/{centre_id}/detections", response_model=list[DetectionResponse])
def get_centre_detections(
    centre_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_scoped_centre(db, current_user, centre_id)
    return get_detection_history(db, centre_id)
