from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.orm import Session
from app.db.session import Base  # Check if Base is in app.db.session or app.db.database


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    actor = Column(String, nullable=False)       # username or centre_id
    role = Column(String, nullable=False)        # admin, monitoring_officer, centre_manager, system
    action = Column(String, nullable=False)      # e.g. login_success, upload_rejected, alert_updated
    target = Column(String, nullable=True)       # e.g. DEL-01 or alert #5
    status = Column(String, nullable=False)      # success or failure
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def log_audit(
    db: Session,
    actor: str,
    role: str,
    action: str,
    status: str,
    target: str | None = None,
    details: str | None = None,
):
    """Save one entry into the audit_logs table."""
    entry = AuditLog(
        actor=actor,
        role=role,
        action=action,
        target=target,
        status=status,
        details=details,
    )
    db.add(entry)
    db.commit()
    return entry