"""Alert listing, detail, and status update schemas."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict

AlertStatus = Literal["pending", "under_review", "resolved"]


class AlertResponse(BaseModel):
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


class AlertUpdateRequest(BaseModel):
    status: AlertStatus
    remark: str | None = None
