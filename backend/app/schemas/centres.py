"""Centre monitoring response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CentreResponse(BaseModel):
    id: str
    name: str
    city: str
    state: str
    capacity: int
    compliance_status: str
    open_alert_count: int
    latest_gap_percent: float | None = None
    latest_reported: int | None = None
    latest_detected: int | None = None
    has_recent_data: bool


class AttendanceSessionResponse(BaseModel):
    session_time: datetime
    reported_count: int
    detected_count: int | None = None
    gap: int | None = None
    method: str | None = None


class InventoryItemResponse(BaseModel):
    item: str
    sanctioned_qty: int
    detected_qty: int | None = None
    status: str


class DetectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    snapshot_id: int
    timestamp: datetime
    headcount: int
    equipment_counts: dict[str, int]
    confidence_mean: float | None = None
    model: str
    method: str
