"""Shared test fixtures."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.db.models  # noqa: F401 — ensure ORM models are registered on Base
from app.auth import create_token
from app.db.models import User
from app.db.seed import seed_if_empty
from app.db.session import Base, get_db
from app.main import app


def auth_header(token: str) -> dict[str, str]:
    """Return Bearer Authorization header dict for TestClient requests."""
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def test_db() -> Generator[Session, None, None]:
    """Provide a fresh in-memory SQLite session backed by StaticPool."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def seeded_db(test_db: Session) -> Session:
    """Populate test_db with base seed data."""
    seed_if_empty(test_db)
    return test_db


@pytest.fixture()
def client(seeded_db: Session) -> Generator[TestClient, None, None]:
    """FastAPI TestClient wired to the seeded in-memory database."""

    def _override_get_db() -> Generator[Session, None, None]:
        yield seeded_db

    app.dependency_overrides[get_db] = _override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def _token_for_username(db: Session, username: str) -> str:
    user = db.query(User).filter(User.username == username).one()
    return create_token(
        {"sub": user.username, "role": user.role, "centre_id": user.centre_id}
    )


@pytest.fixture()
def admin_token(seeded_db: Session) -> str:
    return _token_for_username(seeded_db, "admin")


@pytest.fixture()
def officer_token(seeded_db: Session) -> str:
    return _token_for_username(seeded_db, "officer")


@pytest.fixture()
def manager_delhi_token(seeded_db: Session) -> str:
    return _token_for_username(seeded_db, "manager_delhi")


@pytest.fixture()
def manager_mumbai_token(seeded_db: Session) -> str:
    return _token_for_username(seeded_db, "manager_mumbai")
