from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.workout import CoachEventPayload
from app.services.coach_service import SuviCoachSession

ws_router = APIRouter(tags=["suvi-ws"])


@ws_router.websocket("/ws/coach")
async def coach_websocket(websocket: WebSocket):
    await websocket.accept()
    coach = SuviCoachSession(api_key=settings.GROQ_API_KEY)

    try:
        while True:
            raw = await websocket.receive_json()
            try:
                payload = CoachEventPayload.model_validate(raw)
            except ValidationError as exc:
                await websocket.send_json({"type": "error", "detail": str(exc)})
                continue

            result = await coach.process_event(
                event=payload.event,
                exercise=payload.exercise,
                metrics=payload.metrics,
            )
            if result is not None:
                text, audio_b64, latency_ms = result
                await websocket.send_json(
                    {
                        "type": "coach_feedback",
                        "event": payload.event,
                        "text": text,
                        "audio_base64": audio_b64,
                        "latency_ms": latency_ms,
                    }
                )
    except WebSocketDisconnect:
        return
