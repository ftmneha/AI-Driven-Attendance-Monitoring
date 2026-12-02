"""FastAPI application entry point."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db.seed import seed_if_empty
from app.db.session import SessionLocal, create_tables
from app.routes.alert_routes import router as alert_router
from app.routes.auth_routes import router as auth_router
from app.routes.centre_routes import router as centre_router
from app.routes.dashboard_routes import router as dashboard_router
from app.routes.snapshot_routes import router as snapshot_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    if os.getenv("SEED_ON_START", "false").strip().lower() == "true":
        db = SessionLocal()
        try:
            seed_if_empty(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title="Skilling Centre Monitoring API",
    version="0.1.0",
    description="AI-driven attendance and infrastructure compliance monitoring.",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routers ──────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(centre_router)
app.include_router(snapshot_router)
app.include_router(alert_router)


# ── Health check ─────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok"}
