"""Database engine, session factory, and table creation helpers."""

import os
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy 2.0 ORM models."""


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL", "sqlite:///./app.db").strip()
    # Some hosts give "postgres://..." but SQLAlchemy needs "postgresql://..."
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    return url


def build_engine(database_url: str | None = None):
    url = database_url or get_database_url()
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    # pool_pre_ping reconnects safely if the cloud database closed an idle connection.
    return create_engine(url, connect_args=connect_args, pool_pre_ping=True)


engine = build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and close it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables(bind_engine=None) -> None:
    """Create all tables defined on Base metadata if they do not exist."""
    import app.db.models  # noqa: F401 — ensure ORM models are registered on Base

    Base.metadata.create_all(bind=bind_engine or engine)
