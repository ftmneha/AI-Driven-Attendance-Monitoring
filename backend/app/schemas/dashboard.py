"""Dashboard summary response schema."""

from pydantic import BaseModel


class DashboardSummaryResponse(BaseModel):
    total_centres: int
    open_alerts: int
    critical_alerts: int
    avg_attendance_gap_pct: float
    latest_reported: int | None = None
    latest_detected: int | None = None
    centres_by_status: dict[str, int]
    open_alerts_by_severity: dict[str, int]
