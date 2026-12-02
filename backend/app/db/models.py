"""SQLAlchemy 2.0 ORM models for all 7 tables."""

import json
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    TypeDecorator,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def utcnow() -> datetime:
    """Return a timezone-naive UTC timestamp compatible with SQLite DateTime."""
    return datetime.now(UTC).replace(tzinfo=None)


class JSONText(TypeDecorator):
    """Store Python dicts/lists as JSON strings in a portable TEXT column."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value: Any, dialect: Any) -> str | None:
        if value is None:
            return None
        if isinstance(value, str):
            return value
        return json.dumps(value)

    def process_result_value(self, value: str | None, dialect: Any) -> Any:
        if value is None:
            return None
        return json.loads(value)


class Centre(Base):
    __tablename__ = "centres"

    id: Mapped[str] = mapped_column(String(10), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    city: Mapped[str] = mapped_column(String(50), nullable=False)
    state: Mapped[str] = mapped_column(String(50), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)

    users: Mapped[list["User"]] = relationship(back_populates="centre")
    sanctioned_equipment: Mapped[list["SanctionedEquipment"]] = relationship(
        back_populates="centre"
    )
    reported_attendance: Mapped[list["ReportedAttendance"]] = relationship(
        back_populates="centre"
    )
    snapshots: Mapped[list["Snapshot"]] = relationship(back_populates="centre")
    detection_results: Mapped[list["DetectionResult"]] = relationship(
        back_populates="centre"
    )
    alerts: Mapped[list["Alert"]] = relationship(back_populates="centre")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False, index=True
    )
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False)
    centre_id: Mapped[str | None] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=True
    )

    centre: Mapped["Centre | None"] = relationship(back_populates="users")
    submitted_attendance: Mapped[list["ReportedAttendance"]] = relationship(
        back_populates="submitter"
    )
    uploaded_snapshots: Mapped[list["Snapshot"]] = relationship(
        back_populates="uploader"
    )
    reviewed_alerts: Mapped[list["Alert"]] = relationship(back_populates="reviewer")


class SanctionedEquipment(Base):
    __tablename__ = "sanctioned_equipment"
    __table_args__ = (
        UniqueConstraint("centre_id", "item", name="uq_sanctioned_centre_item"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    centre_id: Mapped[str] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=False, index=True
    )
    item: Mapped[str] = mapped_column(String(50), nullable=False)
    sanctioned_qty: Mapped[int] = mapped_column(Integer, nullable=False)

    centre: Mapped["Centre"] = relationship(back_populates="sanctioned_equipment")


class ReportedAttendance(Base):
    __tablename__ = "reported_attendance"
    __table_args__ = (
        Index("ix_reported_attendance_centre_time", "centre_id", "session_time"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    centre_id: Mapped[str] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=False, index=True
    )
    session_time: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    reported_count: Mapped[int] = mapped_column(Integer, nullable=False)
    submitted_by: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    centre: Mapped["Centre"] = relationship(back_populates="reported_attendance")
    submitter: Mapped["User"] = relationship(back_populates="submitted_attendance")
    snapshot: Mapped["Snapshot | None"] = relationship(
        back_populates="reported_attendance", uselist=False
    )


class Snapshot(Base):
    __tablename__ = "snapshots"
    __table_args__ = (
        UniqueConstraint("centre_id", "sha256", name="uq_snapshot_centre_sha256"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    centre_id: Mapped[str] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=False, index=True
    )
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=utcnow
    )
    uploaded_by: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    reported_attendance_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("reported_attendance.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="processed"
    )

    centre: Mapped["Centre"] = relationship(back_populates="snapshots")
    uploader: Mapped["User"] = relationship(back_populates="uploaded_snapshots")
    reported_attendance: Mapped["ReportedAttendance"] = relationship(
        back_populates="snapshot"
    )
    detection_result: Mapped["DetectionResult | None"] = relationship(
        back_populates="snapshot", uselist=False
    )
    alerts: Mapped[list["Alert"]] = relationship(back_populates="snapshot")


class DetectionResult(Base):
    __tablename__ = "detection_results"
    __table_args__ = (
        Index("ix_detection_results_centre_time", "centre_id", "timestamp"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    snapshot_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("snapshots.id"), nullable=False, unique=True
    )
    centre_id: Mapped[str] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=False, index=True
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=utcnow
    )
    headcount: Mapped[int] = mapped_column(Integer, nullable=False)
    equipment_counts: Mapped[dict[str, int]] = mapped_column(JSONText, nullable=False)
    confidence_mean: Mapped[float | None] = mapped_column(Float, nullable=True)
    model: Mapped[str] = mapped_column(String(50), nullable=False)
    method: Mapped[str] = mapped_column(String(20), nullable=False, default="auto")

    snapshot: Mapped["Snapshot"] = relationship(back_populates="detection_result")
    centre: Mapped["Centre"] = relationship(back_populates="detection_results")


class Alert(Base):
    __tablename__ = "alerts"
    __table_args__ = (
        Index("ix_alerts_centre_status", "centre_id", "status"),
        Index("ix_alerts_centre_time", "centre_id", "timestamp"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    centre_id: Mapped[str] = mapped_column(
        String(10), ForeignKey("centres.id"), nullable=False, index=True
    )
    snapshot_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("snapshots.id"), nullable=True
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=utcnow
    )
    type: Mapped[str] = mapped_column(String(30), nullable=False)
    reported_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    detected_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    missing_items: Mapped[dict[str, int] | list[dict[str, Any]] | None] = mapped_column(
        JSONText, nullable=True
    )
    severity: Mapped[str] = mapped_column(String(10), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending"
    )
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    remark: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    centre: Mapped["Centre"] = relationship(back_populates="alerts")
    snapshot: Mapped["Snapshot | None"] = relationship(back_populates="alerts")
    reviewer: Mapped["User | None"] = relationship(back_populates="reviewed_alerts")
