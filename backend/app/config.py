"""Application configuration — reads environment variables with defaults."""

import os

# ── Alert rule constants (MASTER_PLAN §3.2–3.3) ──────────────────────
T_MIN: int = 1
ATTENDANCE_TOLERANCE_RATIO: float = 0.10

# Upper inclusive bounds for attendance mismatch severity; >50% is critical.
ATTENDANCE_SEVERITY_BANDS: tuple[tuple[float, str], ...] = (
    (20.0, "low"),
    (35.0, "medium"),
    (50.0, "high"),
)

# Upper inclusive bounds for total missing equipment units; >=6 is high.
EQUIPMENT_SEVERITY_BANDS: tuple[tuple[int, str], ...] = (
    (2, "low"),
    (5, "medium"),
)

# YOLO class name mapping (used by Phase 13 detector integration).
YOLO_CLASS_MAP: dict[str, str] = {
    "person": "headcount",
    "chair": "chair",
    "laptop": "laptop",
    "tv": "monitor",
    "keyboard": "keyboard",
    "mouse": "mouse",
}


class Settings:
    cors_origins: list[str]
    secret_key: str
    token_expiry_minutes: int
    jwt_algorithm: str
    detector: str

    def __init__(self):
        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
        self.cors_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
        self.secret_key = os.getenv(
            "SECRET_KEY", "dev-secret-key-change-me-in-production"
        )
        self.token_expiry_minutes = int(os.getenv("TOKEN_EXPIRY_MINUTES", "60"))
        self.jwt_algorithm = "HS256"
        self.detector = os.getenv("DETECTOR", "mock").strip().lower()


settings = Settings()
