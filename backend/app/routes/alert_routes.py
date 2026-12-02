"""Alert retrieval and review workflow endpoints."""

from datetime import date, datetime, time

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import ensure_centre_access, get_current_user, require_role
from app.db.models import Alert, User, utcnow
from app.db.session import get_db
from app.schemas.alerts import AlertResponse, AlertUpdateRequest

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertResponse])
def list_alerts(
    centre_id: str | None = Query(default=None),
    type: str | None = Query(default=None),
    severity: str | None = Query(default=None),
    alert_status: str | None = Query(default=None, alias="status"),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Alert)

    if current_user.role == "centre_manager":
        if centre_id is not None:
            ensure_centre_access(current_user, centre_id)
        if not current_user.centre_id:
            return []
        query = query.filter(Alert.centre_id == current_user.centre_id)
    elif centre_id is not None:
        query = query.filter(Alert.centre_id == centre_id)

    if type is not None:
        query = query.filter(Alert.type == type)
    if severity is not None:
        query = query.filter(Alert.severity == severity)
    if alert_status is not None:
        query = query.filter(Alert.status == alert_status)
    if date_from is not None:
        query = query.filter(Alert.timestamp >= datetime.combine(date_from, time.min))
    if date_to is not None:
        query = query.filter(Alert.timestamp <= datetime.combine(date_to, time.max))

    return query.order_by(Alert.timestamp.desc(), Alert.id.desc()).all()


@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found"
        )
    ensure_centre_access(current_user, alert.centre_id)
    return alert


@router.patch("/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    body: AlertUpdateRequest,
    current_user: User = Depends(require_role("admin", "monitoring_officer")),
    db: Session = Depends(get_db),
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found"
        )

    alert.status = body.status
    if "remark" in body.model_fields_set:
        alert.remark = body.remark
    alert.reviewed_by = current_user.id
    alert.updated_at = utcnow()

    db.commit()
    db.refresh(alert)
    return alert
