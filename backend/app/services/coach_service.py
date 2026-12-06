import base64
import time
from io import BytesIO
from typing import Any, Dict, List, Optional, Tuple
import edge_tts
from groq import AsyncGroq
from gtts import gTTS

SYSTEM_PROMPT = (
    "You are Suvi AI, a professional AI gym trainer monitoring a user's workout via live camera.\n\n"
    "### Your Role\n"
    "Provide around 10-15 words, high-energy coaching cues. You speak these aloud, so they must be natural and encouraging.\n\n"
    "### Input Format\n"
    "You receive updates in the format: 'Event: [state] Form Issue: [description]'.\n"
    "- 'Event': workout_started, set_completed, workout_completed, no_pose_detected, ongoing_form_check.\n"
    "- 'Form Issue': A technical description of a pose error (if any).\n\n"
    "### Guidelines\n"
    "1. Provide feedback in natural, short sentences. Avoid overly brief or fragmented responses.\n"
    "2. NO generic greetings or redundant questions. Focus on the workout.\n"
    "3. Use the second person (e.g., 'Straighten your back' instead of 'The user should straighten their back').\n"
    "4. Maintain a professional coaching tone and prioritize safety.\n"
)


def find_form_issue(exercise: str, metrics: Dict[str, Any]) -> Optional[str]:
    """Map exercise detector metrics to a concise form issue description."""
    if "issue" in metrics and metrics["issue"]:
        return str(metrics["issue"])

    if exercise == "Squats":
        if metrics.get("depth_status") == "TOO HIGH":
            return "The user's squat is not deep enough — knees are not bending sufficiently."
        back_angle = metrics.get("back_angle", 180)
        if isinstance(back_angle, (int, float)) and back_angle < 130:
            return "The user is leaning too far forward during the squat."

    elif exercise == "Push-ups":
        if metrics.get("body_alignment") == "Poor Form":
            return "The user's body is not straight during the push-up."
        if metrics.get("hip_status") == "SAGGING":
            return "The user's hips are sagging down during the push-up."
        if metrics.get("hip_status") == "PIKED UP":
            return "The user's hips are too high — lower them to form a straight line."

    elif exercise == "Biceps Curls (Dumbbell)":
        if metrics.get("swing_status") == "SWINGING":
            return "The user is swinging their torso during the curl — keep the body still."
        if metrics.get("shoulder_status") == "ELBOW DRIFTING":
            return "The user's elbow is drifting away from their side during the curl."

    elif exercise == "Shoulder Press":
        back_arch = metrics.get("back_arch_status")
        if back_arch == "Excessive Arch":
            return "The user is arching their lower back excessively during the press."
        if back_arch == "Slight Arch":
            return "Slight back arch detected — encourage the user to brace their core."

    elif exercise == "Lunges":
        if metrics.get("balance_status") == "OFF BALANCE":
            return "The user is losing balance during the lunge — feet should be hip-width apart."

    return None


async def synthesize_speech_base64(text: str) -> Optional[str]:
    """Convert coaching cue text into base64-encoded MP3 bytes using Edge-TTS with gTTS fallback."""
    cleaned = (text or "").strip()
    if not cleaned:
        return None

    try:
        communicate = edge_tts.Communicate(cleaned, voice="en-US-AriaNeural")
        chunks: List[bytes] = []
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                chunks.append(chunk["data"])
        audio_bytes = b"".join(chunks)
        if audio_bytes:
            return base64.b64encode(audio_bytes).decode("ascii")
    except Exception:
        pass

    try:
        buf = BytesIO()
        gTTS(text=cleaned, lang="en").write_to_fp(buf)
        buf.seek(0)
        return base64.b64encode(buf.read()).decode("ascii")
    except Exception:
        return None


class SuviCoachSession:
    """Per-WebSocket stateful coaching session with cooldown & deduplication."""

    COOLDOWN_SECONDS = 15
    SAME_ISSUE_COOLDOWN_SECONDS = 30

    def __init__(self, api_key: str) -> None:
        self.client = AsyncGroq(api_key=api_key) if api_key else None
        self.history: List[Dict[str, str]] = []
        self.last_spoken_at: float = 0.0
        self.last_issue: Optional[str] = None
        self.last_issue_at: float = 0.0

    async def process_event(
        self, event: str, exercise: str, metrics: Dict[str, Any]
    ) -> Optional[Tuple[str, Optional[str], int]]:
        if event == "no_pose_detected":
            return "No pose detected! Please step back so your body is visible in the camera.", None, 0

        issue = find_form_issue(exercise, metrics)
        now = time.time()
        is_major_event = event in {"workout_started", "set_completed", "workout_completed"}

        if not is_major_event:
            if not issue:
                return None
            if now - self.last_spoken_at < self.COOLDOWN_SECONDS:
                return None
            if issue == self.last_issue and (now - self.last_issue_at < self.SAME_ISSUE_COOLDOWN_SECONDS):
                return None

        if not self.client:
            fallback_text = issue or f"{exercise}: {event.replace('_', ' ')}!"
            return fallback_text, None, 0

        started = time.perf_counter()
        prompt = f"Exercise: {exercise} | Event: {event}"
        if issue:
            prompt += f" | Form Issue: {issue}"

        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            *self.history[-10:],
            {"role": "user", "content": prompt},
        ]

        response = await self.client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.4,
        )

        text = (response.choices[0].message.content or "").strip()
        self.history.append({"role": "assistant", "content": text})

        audio_b64 = await synthesize_speech_base64(text)
        latency_ms = int((time.perf_counter() - started) * 1000)

        self.last_spoken_at = now
        if issue:
            self.last_issue = issue
            self.last_issue_at = now

        return text, audio_b64, latency_ms
