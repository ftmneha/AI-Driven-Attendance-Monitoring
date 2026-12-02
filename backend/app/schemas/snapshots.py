"""Snapshot upload and detection response schemas."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class SnapshotInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    centre_id: str
    uploaded_at: datetime
    status: str


class DetectionInfo(BaseModel):
    model_config = ConfigDict(extra="allow")

    headcount: int
    equipment_counts: dict[str, int]
    confidence_mean: float | None = None
    model: str


class SnapshotAlertInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    centre_id: str
    snapshot_id: int | None = None
    timestamp: datetime
    type: str
    reported_count: int | None = None
    detected_count: int | None = None
    missing_items: dict[str, int] | list[dict[str, Any]] | None = None
    severity: str
    status: str
    description: str
    remark: str | None = None
    reviewed_by: int | None = None
    updated_at: datetime | None = None


class SnapshotUploadResponse(BaseModel):
    snapshot: SnapshotInfo
    detection: DetectionInfo
    alerts: list[SnapshotAlertInfo]
