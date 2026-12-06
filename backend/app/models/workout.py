from datetime import datetime, timezone
from typing import Optional
from sqlmodel import Field, SQLModel


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True, nullable=False)
    plan_tier: str = Field(default="free", nullable=False)
    created_at: datetime = Field(default_factory=_utcnow, nullable=False)


class WorkoutSession(SQLModel, table=True):
    __tablename__ = "workout_sessions"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True, nullable=False)
    exercise_name: str = Field(index=True, nullable=False)
    target_sets: int = Field(default=0, nullable=False)
    reps_per_set: int = Field(default=0, nullable=False)
    total_reps: int = Field(default=0, nullable=False)
    sets_completed: int = Field(default=0, nullable=False)
    duration_sec: float = Field(default=0.0, nullable=False)
    ai_summary: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=_utcnow, nullable=False)
