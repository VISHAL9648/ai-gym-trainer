# Project Context: AI Gym Trainer (Apna AI Coach)

> **Purpose of this file:** Comprehensive technical and architectural reference for AI assistants and developers working on this repository. It captures the current codebase structure, runtime flow, known bugs, architectural decisions, and target roadmap.

---

## 1. Project Overview

**Apna AI Coach** is a real-time AI fitness trainer that uses live webcam video to detect human body poses, count repetitions, evaluate exercise form using biomechanical joint-angle rules, log workout sets to a database, and deliver proactive spoken coaching cues via an LLM + Text-to-Speech pipeline.

### Developer & Target Positioning
- **Target Roles:** AI Engineer, AI Full-Stack Engineer, Generative AI Engineer.
- **Planned Evolution:** Migrate the current Streamlit prototype into a production, subscription-based **Next.js (App Router, TypeScript) + FastAPI + PostgreSQL** full-stack SaaS application (monorepo with decoupled `frontend/` and `backend/`), enhanced with lower-latency voice interaction, 3D/smoothed pose evaluation, and structured post-workout AI analytics.

---

## 2. Current Tech Stack (Prototype)

Defined in `requirements.txt`:
- **UI & WebRTC Streaming:** `streamlit==1.54.0`, `streamlit-webrtc==0.64.5`
- **Computer Vision:** `mediapipe==0.10.14` (`PoseLandmarker` Tasks API), `opencv-python-headless==4.10.0.84`
- **Generative AI & Voice:** `groq>=0.12.0` (`llama-3.3-70b-versatile`), `gtts==2.5.3`
- **Data & Persistence:** `pandas==2.2.3`, Python `sqlite3` (`data.db`)
- **Env Config:** `python-dotenv==1.2.2`
- **Virtual Env:** `.venv` (Python 3.10)

---

## 3. Repository Structure & Module Map

```text
f:\AI Gym Trainer\
├── main.py                                   # Streamlit app entry point, UI layout, WebRTC & polling loop
├── requirements.txt                          # Python dependencies
├── .env                                      # Environment variables (currently empty; expects GROQ_API_KEY)
├── .streamlit/config.toml                    # Streamlit dark theme config
├── core/
│   └── base_exercise.py                      # BaseExercise ABC (calculate_angle, get_point, process, reset)
├── detectors/
│   ├── squat.py                              # SquatDetector
│   ├── pushup.py                             # PushUpDetector
│   ├── biceps_curl.py                        # BicepsCurlDetector
│   ├── shoulder.py                           # ShoulderPressDetector
│   └── lunges.py                             # LungesDetector
├── ml_models/                                # Expected location for pose_landmarker_full.task (currently missing)
├── services/
│   ├── auth/login_wall.py                    # Simple username gate (render_login_wall)
│   ├── coaching/
│   │   ├── llm.py                            # LLMCoach (Groq llama-3.3-70b-versatile)
│   │   ├── tts.py                            # TextToSpeech (gTTS -> MP3 bytes)
│   │   └── voice_pipeline.py                 # VoicePipeline (event filtering, 5s cooldown, autoplay_audio)
│   ├── config/workout_config.py              # EXERCISE_OPTIONS, POSE_CONNECTIONS, METRICS_FIELDS, PROMPT
│   ├── persistence/exercise_repository.py    # SQLite persistence (data.db)
│   ├── state/session_defaults.py             # initial_session_defaults()
│   ├── tracking/metrics.py                   # sync_metrics_update() bridging WebRTC thread -> session_state
│   ├── ui/style_loader.py                    # CSS/font loaders & WebRTC iframe MUI style patcher
│   └── vision/exercise_video_processor.py    # VideoProcessorClass (MediaPipe + OpenCV + Detectors)
└── static/
    ├── style.css                             # Custom dark UI CSS
    └── AdobeClean.otf                        # Custom font file (currently 0 bytes)
```

---

## 4. How the Current System Works

### A. Runtime Execution Flow
1. **Startup (`main.py`):**
   - Loads `static/style.css` and `static/AdobeClean.otf`.
   - Calls `init_db()` (`services/persistence/exercise_repository.py`).
   - Checks `render_login_wall()` (`services/auth/login_wall.py`), which asks for a username and currently sets `user_id = 101` in `st.session_state`.
   - Initializes `st.session_state` defaults (`initial_session_defaults()`) and creates `VoicePipeline(LLMCoach(Groq), TextToSpeech)` if `GROQ_API_KEY` is available.
2. **Workout Configuration (Sidebar):**
   - User selects Exercise (`EXERCISE_OPTIONS`), Sets, and Reps per Set, then clicks **Start Workout**.
   - Emits `workout_started` to `VoicePipeline` and sets `workout_started = True`.
3. **Real-Time Video & Pose Pipeline (`VideoProcessorClass` in `services/vision/exercise_video_processor.py`):**
   - Subclasses `streamlit_webrtc.VideoProcessorBase`.
   - Loads `ml_models/pose_landmarker_full.task` via `mediapipe.tasks.python.vision.PoseLandmarker` in `RunningMode.VIDEO` (`min_pose_detection_confidence=0.7`, `min_pose_presence_confidence=0.7`, `min_tracking_confidence=0.7`).
   - On each frame in `recv(frame)`:
     - Flips frame horizontally for mirror view.
     - Increments `_frame_timestamps_ms += 30` and runs `detect_for_video`.
     - If landmarks are found: draws skeleton (`POSE_CONNECTIONS` where `visibility > 0.7`), runs the active exercise detector, attaches `"pose_detected": True`, draws OpenCV status text (`_draw_overlays`), and updates `_latest_metrics` under `threading.Lock()`.
     - If no landmarks are found: draws `"NO POSE DETECTED"` warning and sets `"pose_detected": False`.
4. **UI Sync & Polling Loop (`main.py` + `services/tracking/metrics.py`):**
   - While `context.state.playing` is `True`, `main.py` runs `sync_metrics_update(context)`, sleeps `0.25s`, and calls `st.rerun()`.
   - `sync_metrics_update()` pushes the active `exercise_type` to `VideoProcessorClass`, reads `get_latest_metrics()`, updates sidebar KPIs, calculates `sets_completed = reps // reps_per_set` and `current_set_reps = reps % reps_per_set`, logs newly completed sets to SQLite via `add_exercise()`, and dispatches coaching events.
5. **AI Voice Coaching Pipeline (`services/coaching/`):**
   - `VoicePipeline.process_event(event, exercise, metrics)` handles:
     - Major lifecycle events (bypass cooldown): `workout_started`, `set_completed`, `workout_completed`.
     - Ongoing events (5-second cooldown via `self.last_spoken_at`): `no_pose_detected`, `ongoing_form_check`.
   - `_find_form_issue()` maps detector status strings/angles to natural-language issue descriptions.
   - `LLMCoach.give_feedback(event, issue)` sends `PROMPT` + last 10 assistant messages + current event/issue to Groq (`llama-3.3-70b-versatile`, `temperature=0.4`) for a 10–15 word coaching cue.
   - `TextToSpeech.speak()` converts the response to MP3 bytes via `gTTS`, and `autoplay_audio()` plays it via a CSS-hidden `st.audio(..., autoplay=True)`.

### B. Exercise Detectors Reference
All detectors inherit from `BaseExercise` (`core/base_exercise.py`), which computes 2D planar angles (`calculate_angle(a, b, c)`) and extracts normalized `(x, y)` landmark points (`get_point`).

| Exercise Name | Class & File | Stage Thresholds | Returned Metrics |
| :--- | :--- | :--- | :--- |
| `Squats` | `SquatDetector` (`detectors/squat.py`) | Down `< 100°`, Up `>= 160°` (knee) | `reps`, `knee_angle`, `back_angle`, `depth_status` |
| `Push-ups` | `PushUpDetector` (`detectors/pushup.py`) | Down `< 90°`, Up `> 160°` (elbow) | `reps`, `elbow_angle`, `body_alignment`, `hip_status` |
| `Biceps Curls (Dumbbell)` | `BicepsCurlDetector` (`detectors/biceps_curl.py`) | Up `< 50°`, Down `> 160°` (elbow) | `reps`, `elbow_angle`, `shoulder_status`, `swing_status` |
| `Shoulder Press` | `ShoulderPressDetector` (`detectors/shoulder.py`) | Up `> 160°`, Down `< 90°` (elbow) | `reps`, `elbow_angle`, `extension_status`, `back_arch_status` |
| `Lunges` | `LungesDetector` (`detectors/lunges.py`) | Down `< 100°`, Up `> 160°` (front knee) | `reps`, `front_knee_angle`, `torso_angle`, `balance_status` |

---

## 5. Known Bugs & Missing Assets in Current Codebase

These issues exist in the current repository and must be fixed before running or deploying:

1. **Import & Symbol Mismatches:**
   - `services/vision/exercise_video_processor.py` line 13 imports `from detectors.shoulder_press import ShoulderPressDetector`, but the module is `detectors/shoulder.py`.
   - `main.py` line 13 imports `get_users_exercises`, whereas `services/persistence/exercise_repository.py` defines `get_user_exercises` (and uses `.fetchone()` instead of `.fetchall()`).
2. **SQLite Schema & Query Bugs (`services/persistence/exercise_repository.py`):**
   - `init_db()` creates table `execrises` with column `execrise_name` (typos), while `add_exercise` and `get_user_exercises` query `exercises` and `exercise_name`.
   - `create_user()` inserts into `user` instead of `users`.
   - `add_exercise()` has invalid SQL (`WHERE user_id = ? AND username = ? Date('created_at) = Date('now')`).
   - `get_user()`, `create_user()`, and `get_user_exercises()` pass `(username)` / `(user_id)` instead of 1-element tuples `(username,)` / `(user_id,)`.
   - `services/auth/login_wall.py` hardcodes `user_id = 101` instead of calling `get_or_create_user(username)`.
3. **Missing / Empty Files & Env Loading:**
   - `ml_models/pose_landmarker_full.task` is missing (`ml_models/` only has `__init__.py`).
   - `.env` is 0 bytes, and `dotenv.load_dotenv()` is not called in `main.py`.
   - `static/AdobeClean.otf` is 0 bytes.
4. **Vision, State & UI Issues:**
   - `exercise_video_processor.py` line 199 uses `cv2.COLOR_RGB2BGR` on a `bgr24` frame instead of `cv2.COLOR_BGR2RGB` before passing `mp.ImageFormat.SRGB` to MediaPipe.
   - `services/state/session_defaults.py` defines `"repo"`, `"workout_complete"`, and `"last_notified_sets_complete"` instead of `"reps"`, `"workout_completed"`, and `"last_notified_sets_completed"`.
   - `detector.reset()` is never called when starting a new workout.
   - `main.py` triggers `st.rerun()` every `0.25s`, causing UI flicker and blocking during synchronous Groq + gTTS calls.

---

## 6. Target Architecture & Locked-In Stack (Production SaaS)

### Repository Layout Strategy
- **Monorepo with Decoupled Services:** Keep `frontend/` and `backend/` in one repository, deployed independently (`frontend/` on Vercel / Cloudflare Pages, `backend/` on Railway / Render / Docker VPS).

### Chosen Frontend Stack (`frontend/` — Replacing Streamlit)
- **Framework:** **Next.js (App Router) + TypeScript** (supports SEO landing/pricing pages + client-side `"use client"` live workout HUD)
- **Styling / UI:** **Tailwind CSS + shadcn/ui**
- **Browser Computer Vision:** **`@mediapipe/tasks-vision`** running on `<video>` + `<canvas>` on the client device (reduces backend server video-processing cost by ~90%)
- **State Management:**
  - **No Redux** (30–60 FPS pose/frame data should never be dispatched into Redux).
  - **`useRef` + `requestAnimationFrame`:** Raw webcam frames, landmarks, and `<canvas>` skeleton rendering.
  - **Zustand:** Lightweight global workout session & audio/coach state (`workout_started`, `reps`, `sets_completed`, form statuses, TTS audio queue).
  - **TanStack Query (React Query):** Server state (user profile, subscription status, workout history, analytics).

### Backend, Database & Monetization Stack (`backend/`)
- **API & Real-Time Server:** **FastAPI (Python)**
  - **REST API:** Auth verification, subscription gating, workout history, post-workout AI summaries, payment webhooks.
  - **WebSockets (`/ws/coach`):** Non-blocking bidirectional stream for live form events, tier-throttled LLM coaching text, and TTS audio delivery.
- **Database:** **PostgreSQL** (Neon or Supabase free/managed tier) via **SQLAlchemy / SQLModel**
  - Relational tables: `users`, `subscriptions`, `workout_sessions`, `set_logs`, `usage_quotas`.
  - Future-ready for **`pgvector`** inside the same PostgreSQL instance for RAG-based exercise/form Q&A.
- **Auth & Subscriptions:**
  - **Auth:** Supabase Auth / Clerk / JWT verified by FastAPI.
  - **Payments:** **Razorpay** (India/UPI) or **Stripe** (Global) with backend webhook verification updating `subscriptions` and enforcing Free vs. Pro tier rate limits/features.

---

## 7. Planned Roadmap (AI Engineer & AI Full-Stack SaaS)

1. **Phase 1 — Fix Baseline Prototype Bugs:** Repair `exercise_repository.py`, `exercise_video_processor.py`, `session_defaults.py`, and `main.py`; download `pose_landmarker_full.task`; verify `.env` (`GROQ_API_KEY`).
2. **Phase 2 — Decoupled Monorepo & Core Migration (`frontend/` + `backend/`):**
   - Scaffold Next.js App Router (`frontend/`) with Tailwind + shadcn/ui + Zustand + TanStack Query + `@mediapipe/tasks-vision` `<canvas>` HUD.
   - Scaffold FastAPI (`backend/`) with PostgreSQL (`SQLModel`/`SQLAlchemy`), REST endpoints, and `/ws/coach` WebSocket.
3. **Phase 3 — AI & CV Depth Upgrades:**
   - **CV Robustness:** Add angle smoothing (Exponential Moving Average) to reduce false rep counts and leverage MediaPipe `pose_world_landmarks` (3D coordinates) for camera-angle invariance.
   - **Structured Post-Workout AI Summary:** Send full-session form error counts & set timings to Groq for structured JSON feedback and next-session recommendations.
   - **Two-Way Voice Coach:** Add STT (`whisper-large-v3` on Groq) so users can ask voice questions mid-workout, answered with live session telemetry + exercise form context (`pgvector` RAG optional).
   - **Low-Latency TTS & Evaluation:** Replace `gTTS` with faster streaming TTS (e.g., Edge-TTS / Web Speech API), and benchmark rep-counting accuracy + end-to-end LLM/TTS latency (`ms`).
4. **Phase 4 — Production SaaS & Subscriptions:** Add Auth, Razorpay/Stripe subscription billing + webhook handlers, tier-based AI quota/cooldown enforcement (Free vs. Pro), and deploy `frontend/` + `backend/` + PostgreSQL.
