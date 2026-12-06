from datetime import datetime
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class UserLoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)


class UserResponse(BaseModel):
    id: int
    username: str
    plan_tier: str
    created_at: datetime


class WorkoutCreateRequest(BaseModel):
    user_id: int
    exercise_name: str
    target_sets: int = 0
    reps_per_set: int = 0
    total_reps: int = 0
    sets_completed: int = 0
    duration_sec: float = 0.0


class WorkoutSessionResponse(BaseModel):
    id: int
    user_id: int
    exercise_name: str
    target_sets: int
    reps_per_set: int
    total_reps: int
    sets_completed: int
    duration_sec: float
    ai_summary: Optional[str] = None
    created_at: datetime


class CoachEventPayload(BaseModel):
    event: str
    exercise: str
    metrics: Dict[str, Any] = Field(default_factory=dict)
