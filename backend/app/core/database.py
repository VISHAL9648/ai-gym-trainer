from typing import Generator
from sqlmodel import SQLModel, Session, create_engine
from app.core.config import settings


def _build_engine():
    url = settings.DATABASE_URL
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, echo=False, pool_pre_ping=True, connect_args=connect_args)


engine = _build_engine()


def init_db() -> None:
    """Create database tables if they do not exist."""
    import app.models.workout  # noqa: F401
    SQLModel.metadata.create_all(engine)


def get_session() -> Generator[Session, None, None]:
    """Provide a scoped SQLModel database session."""
    with Session(engine) as session:
        yield session
