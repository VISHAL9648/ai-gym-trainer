from typing import List
from fastapi import APIRouter, Depends, HTTPException
from groq import AsyncGroq
from sqlmodel import Session, select

from app.core.config import settings
from app.core.database import get_session
from app.models.workout import User, WorkoutSession
from app.schemas.workout import (
    UserLoginRequest,
    UserResponse,
    WorkoutCreateRequest,
    WorkoutSessionResponse,
)

router = APIRouter(prefix="/api", tags=["suvi-api"])


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "llm_configured": bool(settings.GROQ_API_KEY),
    }


@router.post("/users/login", response_model=UserResponse)
def login_or_register(payload: UserLoginRequest, session: Session = Depends(get_session)):
    cleaned = payload.username.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Username cannot be empty.")

    user = session.exec(select(User).where(User.username == cleaned)).first()
    if user is None:
        user = User(username=cleaned)
        session.add(user)
        session.commit()
        session.refresh(user)
    return user


@router.post("/workouts", response_model=WorkoutSessionResponse)
def log_workout(payload: WorkoutCreateRequest, session: Session = Depends(get_session)):
    user = session.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    workout = WorkoutSession(**payload.model_dump())
    session.add(workout)
    session.commit()
    session.refresh(workout)
    return workout


@router.get("/workouts/{user_id}", response_model=List[WorkoutSessionResponse])
def get_user_workouts(user_id: int, session: Session = Depends(get_session)):
    stmt = (
        select(WorkoutSession)
        .where(WorkoutSession.user_id == user_id)
        .order_by(WorkoutSession.created_at.desc())
    )
    return list(session.exec(stmt).all())


@router.post("/workouts/{session_id}/summary", response_model=WorkoutSessionResponse)
async def generate_workout_summary(session_id: int, db: Session = Depends(get_session)):
    workout = db.get(WorkoutSession, session_id)
    if not workout:
        raise HTTPException(status_code=404, detail="Workout session not found.")

    if not settings.GROQ_API_KEY:
        workout.ai_summary = (
            f"Completed {workout.total_reps} reps across {workout.sets_completed} sets "
            f"of {workout.exercise_name} in {int(workout.duration_sec)}s."
        )
    else:
        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        prompt = (
            f"Give a concise 2-sentence encouraging workout summary and 1 actionable tip for: "
            f"Exercise={workout.exercise_name}, Sets={workout.sets_completed}/{workout.target_sets}, "
            f"Total Reps={workout.total_reps}, Duration={workout.duration_sec:.1f}s."
        )
        res = await client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are Suvi AI, an expert fitness coach."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.4,
        )
        workout.ai_summary = (res.choices[0].message.content or "").strip()

    db.add(workout)
    db.commit()
    db.refresh(workout)
    return workout
