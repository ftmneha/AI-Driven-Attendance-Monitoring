from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.auth import get_current_user # Check exact name in app/routes/auth.py
from app.services.audit import AuditLog, log_audit
from app.services.security import validate_timestamp, verify_hmac_signature

router = APIRouter(tags=["Security & Audit"])


@router.get("/audit-logs")
def get_audit_logs(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Only Admin can view the security audit logs."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view audit logs")

    logs = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(100).all()
    return [
        {
            "id": log.id,
            "actor": log.actor,
            "role": log.role,
            "action": log.action,
            "target": log.target,
            "status": log.status,
            "details": log.details,
            "created_at": str(log.created_at),
        }
        for log in logs
    ]


@router.post("/snapshots/verify-upload")
async def verify_signed_upload(
    centre_id: str = Form(...),
    file: UploadFile = File(...),
    x_timestamp: str | None = Header(None),
    x_signature: str | None = Header(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Verify Timestamp + HMAC signature before accepting an image."""
    content = await file.read()
    try:
        ts = validate_timestamp(x_timestamp)
        verify_hmac_signature(centre_id, ts, content, x_signature)
    except HTTPException as exc:
        log_audit(
            db,
            actor=current_user.username,
            role=current_user.role,
            action="signed_upload_rejected",
            status="failure",
            target=centre_id,
            details=exc.detail,
        )
        raise

    log_audit(
        db,
        actor=current_user.username,
        role=current_user.role,
        action="signed_upload_verified",
        status="success",
        target=centre_id,
        details=f"Verified {file.filename} ({len(content)} bytes)",
    )
    return {"status": "verified", "centre_id": centre_id, "timestamp": ts}