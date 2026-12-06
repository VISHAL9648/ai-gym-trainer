# 🏋️ Apna AI Coach — Real-Time AI Gym Trainer

A real-time AI fitness trainer powered by **Computer Vision** and **Generative AI**. It tracks your body pose via live webcam, counts reps, detects exercise form errors using joint-angle geometry, logs workout sets to SQLite, and delivers spoken coaching cues using **Groq (Llama 3.3 70B)** and **Text-to-Speech**.

---

## ✨ Features

- **Real-Time Pose Estimation & Skeleton Overlay:** Uses **MediaPipe PoseLandmarker** (`VIDEO` mode) + **OpenCV** over **WebRTC** (`streamlit-webrtc`) to render live joint skeletons and form status overlays.
- **5 Supported Exercises & Form Checks:**
  - **Squats:** Knee angle, back lean angle, and squat depth (`GOOD DEPTH` / `TOO HIGH` / `STANDING`)
  - **Push-ups:** Elbow angle, body alignment, and hip position (`LEVEL` / `SAGGING` / `PIKED UP`)
  - **Biceps Curls (Dumbbell):** Elbow angle, elbow drift stability, and torso swing detection
  - **Shoulder Press:** Elbow angle, arm extension status, and lower-back arch detection
  - **Lunges:** Front knee angle, torso angle, and lateral balance status
- **Proactive AI Voice Coach:** Event-driven coaching pipeline (`workout_started`, `set_completed`, `workout_completed`, `no_pose_detected`, `ongoing_form_check`) with a 5-second cooldown, powered by **Groq (`llama-3.3-70b-versatile`)** and **gTTS** audio playback.
- **Workout Tracking & History:** Set target sets and reps per set, track live progress, and view aggregated workout history stored in **SQLite**.

---

## 🛠️ Tech Stack (v1 Prototype)

- **Frontend / Streaming:** Streamlit, `streamlit-webrtc`
- **Computer Vision:** MediaPipe (`0.10.14`), OpenCV (`opencv-python-headless`)
- **Generative AI & Voice:** Groq Python SDK (`llama-3.3-70b-versatile`), `gTTS`
- **Data & Persistence:** Python `sqlite3`, Pandas
- **Configuration:** `python-dotenv`

---

## 📁 Project Structure

```text
├── main.py                                   # Streamlit entry point, WebRTC loop & workout history UI
├── requirements.txt                          # Python dependencies
├── core/
│   └── base_exercise.py                      # Abstract base class with 2D joint-angle math
├── detectors/
│   ├── squat.py                              # Squat rep & depth detector
│   ├── pushup.py                             # Push-up rep & alignment detector
│   ├── biceps_curl.py                        # Biceps curl rep, drift & swing detector
│   ├── shoulder.py                           # Shoulder press rep & arch detector
│   └── lunges.py                             # Lunge rep & balance detector
├── ml_models/                                # Place pose_landmarker_full.task here
├── services/
│   ├── auth/login_wall.py                    # Username login gate
│   ├── coaching/                             # LLMCoach (Groq), TextToSpeech (gTTS), VoicePipeline
│   ├── config/workout_config.py              # Exercise options, pose connections, prompts
│   ├── persistence/exercise_repository.py    # SQLite repository (users & exercises)
│   ├── state/session_defaults.py             # Streamlit session state defaults
│   ├── tracking/metrics.py                   # Real-time metric sync & event dispatcher
│   ├── ui/style_loader.py                    # Custom dark UI CSS & WebRTC style injector
│   └── vision/exercise_video_processor.py    # MediaPipe PoseLandmarker video processor
└── static/
    └── style.css                             # Custom dark theme stylesheet
```

---

## 🚀 Getting Started

### 1. Clone the repository & create a virtual environment
```bash
git clone <your-repo-url>
cd "AI Gym Trainer"
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Download the MediaPipe PoseLandmarker model
Download `pose_landmarker_full.task` into `ml_models/`:
- **Windows (PowerShell):**
  ```powershell
  Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task" -OutFile "ml_models/pose_landmarker_full.task"
  ```
- **macOS / Linux:**
  ```bash
  curl -L -o ml_models/pose_landmarker_full.task "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task"
  ```

### 4. Configure environment variables
Create a `.env` file in the root directory and add your Groq API key:
```env
GROQ_API_KEY=your_groq_api_key_here
```

### 5. Run the application
```bash
streamlit run main.py
```

---

## 🗺️ Roadmap (Upcoming v2 — Production SaaS Architecture)

- [ ] **Decoupled Full-Stack Migration:** Move from Streamlit to **Next.js (App Router + TypeScript + Tailwind CSS)** frontend and **FastAPI (REST + WebSockets)** backend
- [ ] **Client-Side Vision:** Run `@mediapipe/tasks-vision` directly in the browser for 60 FPS skeleton overlays and lower server overhead
- [ ] **CV Improvements:** Exponential Moving Average (EMA) angle smoothing and 3D `pose_world_landmarks` support
- [ ] **GenAI Upgrades:** Two-way voice Q&A (`whisper-large-v3`), faster streaming TTS, and structured post-workout AI summaries
- [ ] **Database & SaaS Billing:** Migrate to **PostgreSQL (`pgvector`)** with authentication and subscription tiers
