# 🏋️ Suvi AI — Real-Time AI Gym Trainer

A full-stack **Computer Vision & Generative AI** fitness trainer built as a decoupled monorepo (**Next.js** + **FastAPI** + **PostgreSQL/SQLite**). It runs 60 FPS pose estimation directly in the browser, analyzes exercise form and reps in real time, persists workout history, and streams low-latency AI voice coaching cues via **Groq (Llama 3.3 70B)** and **Edge-TTS**.

---

## ✨ Key Features

- **60 FPS Browser Pose Tracking:** Runs **MediaPipe PoseLandmarker** (`@mediapipe/tasks-vision`) on HTML5 `<video>` + `<canvas>` on the client device for zero-lag skeleton overlays and minimal server compute overhead.
- **5 Supported Exercises & EMA Angle Smoothing:**
  - **Squats:** Knee angle, back lean angle, and squat depth (`GOOD DEPTH` / `TOO HIGH` / `STANDING`)
  - **Push-ups:** Elbow angle, body alignment, and hip position (`LEVEL` / `SAGGING` / `PIKED UP`)
  - **Biceps Curls (Dumbbell):** Elbow angle, elbow drift stability, and torso swing detection
  - **Shoulder Press:** Elbow angle, arm extension status, and lower-back arch detection
  - **Lunges:** Front knee angle, torso angle, and lateral balance status
- **Real-Time AI Voice Coaching (`WS /ws/coach`):** Event-driven WebSocket coaching pipeline powered by **Groq (`llama-3.3-70b-versatile`)** and **Edge-TTS** (`gTTS` fallback) with 15s cooldown and 30s same-issue deduplication.
- **Workout Logging & AI Summaries:** Tracks sets, reps, and duration with **SQLModel** (local SQLite dev or cloud **PostgreSQL**), plus on-demand post-workout AI summaries.

---

## 🛠️ Tech Stack

- **Frontend (`frontend/`):** Next.js 16 (App Router, TypeScript), Tailwind CSS, Redux Toolkit (`@reduxjs/toolkit`), TanStack Query, `@mediapipe/tasks-vision`, Lucide Icons
- **Backend (`backend/`):** Python FastAPI, Uvicorn, WebSockets, SQLModel, `psycopg` (PostgreSQL), `AsyncGroq`, `edge-tts`
- **Database:** PostgreSQL (Neon / Supabase) or local SQLite (`suvi_dev.db`)

---

## 📁 Monorepo Structure

```text
├── backend/
│   ├── app/
│   │   ├── api/                 # REST routes (/api/*) & WebSocket (/ws/coach)
│   │   ├── core/                # Settings (.env) & SQLModel database engine
│   │   ├── models/              # User & WorkoutSession ORM tables
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/            # Async Groq + Edge-TTS coaching session
│   │   └── main.py              # FastAPI entrypoint
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   │   ├── models/              # pose_landmarker_full.task (not tracked in git)
│   │   └── wasm/                # MediaPipe WASM files (not tracked in git)
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx         # Landing page (/)
│   │   │   └── coach/page.tsx   # Live workout dashboard (/coach)
│   │   ├── components/          # WorkoutCamera, Redux/Query Providers
│   │   ├── lib/                 # API client & TypeScript ExerciseTracker
│   │   ├── store/               # Redux Toolkit store & workoutSlice
│   │   └── types/               # Shared TypeScript interfaces
│   ├── package.json
│   └── .env.example
├── PROJECT_CONTEXT.md           # Internal architecture & roadmap reference
└── .gitignore
```

---

## 🚀 Getting Started Locally

### 1. Configure Environment Variables
Add your Groq API key to root `.env` (or `backend/.env`):
```env
GROQ_API_KEY=your_groq_api_key_here
# Optional: switch from local SQLite to PostgreSQL (Neon/Supabase)
# DATABASE_URL=postgresql+psycopg://user:password@host:5432/dbname?sslmode=require
```

Create `frontend/.env.local` (already defaults to `localhost:8000`):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

### 2. Setup & Run Backend (`FastAPI`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API docs available at `http://127.0.0.1:8000/docs`.

### 3. Setup & Run Frontend (`Next.js`)
```powershell
cd frontend
npm install
```
Copy MediaPipe WASM runtime from `node_modules/@mediapipe/tasks-vision/wasm/*` into `frontend/public/wasm/` and download `pose_landmarker_full.task` into `frontend/public/models/`:
```powershell
New-Item -ItemType Directory -Force -Path "public\models", "public\wasm" | Out-Null
Copy-Item "node_modules\@mediapipe\tasks-vision\wasm\*" "public\wasm\" -Force
Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task" -OutFile "public\models\pose_landmarker_full.task"
npm run dev
```

Open **`http://localhost:3000`** for the landing page, and click **Try it live** to launch **`/coach`**.
