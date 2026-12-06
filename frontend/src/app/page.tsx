import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Check,
  Dumbbell,
  Mail,
  Mic,
  Play,
  ScanLine,
  Sparkles,
  Volume2,
} from "lucide-react";

const EXERCISE_CARDS = [
  {
    title: "Squats",
    metric: "Knee < 100° · Back Angle",
    status: "GOOD DEPTH",
    tilt: "md:-rotate-2",
    accent: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  {
    title: "Push-ups",
    metric: "Elbow < 90° · Hip Level",
    status: "STRAIGHT BODY",
    tilt: "md:-translate-y-3",
    accent: "text-indigo-600 bg-indigo-50 border-indigo-200",
  },
  {
    title: "Biceps Curls",
    metric: "Elbow < 50° · Torso Swing",
    status: "STABLE ELBOW",
    tilt: "md:rotate-2",
    accent: "text-sky-600 bg-sky-50 border-sky-200",
  },
  {
    title: "Shoulder Press",
    metric: "Elbow > 160° · Back Arch",
    status: "FULL EXTENSION",
    tilt: "md:rotate-2",
    accent: "text-violet-600 bg-violet-50 border-violet-200",
  },
  {
    title: "Lunges",
    metric: "Front Knee · Lateral Balance",
    status: "BALANCED",
    tilt: "md:-translate-y-2",
    accent: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  {
    title: "Suvi AI Voice",
    metric: "Groq Llama-3.3 + Edge-TTS",
    status: "LIVE CUES",
    tilt: "md:-rotate-2",
    accent: "text-indigo-600 bg-indigo-50 border-indigo-200",
  },
];

function HudCorners({ color = "border-indigo-500" }: { color?: string }) {
  return (
    <>
      <span className={`pointer-events-none absolute left-2 top-2 h-3 w-3 border-l-2 border-t-2 ${color}`} />
      <span className={`pointer-events-none absolute right-2 top-2 h-3 w-3 border-r-2 border-t-2 ${color}`} />
      <span className={`pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 ${color}`} />
      <span className={`pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b-2 border-r-2 ${color}`} />
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="bg-grid-light relative min-h-screen overflow-x-hidden text-slate-900">
      {/* NAV */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-1.5 font-mono text-sm font-bold tracking-wider text-slate-900">
            <span className="text-indigo-600">(</span>
            <span>SUVI AI</span>
            <span className="text-indigo-600">)</span>
          </Link>

          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 sm:flex">
            <a href="#visuals" className="transition hover:text-indigo-600">
              Gallery
            </a>
            <a href="#demo" className="transition hover:text-indigo-600">
              Demo
            </a>
            <a href="#pricing" className="transition hover:text-indigo-600">
              Pricing
            </a>
            <a href="#contact" className="transition hover:text-indigo-600">
              Contact
            </a>
          </div>

          <Link
            href="/coach"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700"
          >
            Launch Coach <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      {/* HERO */}
      <section id="hero" className="mx-auto max-w-5xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pt-24">
        <div className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-4 py-1.5 text-xs font-semibold tracking-widest text-indigo-700 shadow-xs">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>AI-POWERED · REAL-TIME · GYM COACH</span>
        </div>

        <h1 className="mx-auto max-w-4xl text-5xl font-extrabold tracking-tight text-slate-950 sm:text-7xl">
          <span className="block text-slate-400">REAL-TIME</span>
          <span className="mt-1 block bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
            SUVI AI GYM COACH
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Your form. Analyzed. Corrected.{" "}
          <span className="font-serif text-xl italic text-indigo-700">
            In milliseconds.
          </span>
          <br />
          Computer vision that watches every rep in your browser and tells you
          exactly what to fix.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/coach"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700"
          >
            <span>Try it live</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#demo"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
          >
            <span>WATCH DEMO</span>
            <ArrowDown className="h-4 w-4" />
          </a>
        </div>

        {/* Live metrics strip */}
        <div className="mx-auto mt-14 grid max-w-xl grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white/95 py-5 shadow-sm">
          <div className="px-3">
            <div className="text-2xl font-bold text-slate-900 sm:text-3xl">
              100<span className="text-base font-semibold text-indigo-600">ms</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-500">Avg Latency</div>
          </div>
          <div className="px-3">
            <div className="text-2xl font-bold text-slate-900 sm:text-3xl">
              5<span className="text-base font-semibold text-indigo-600">+</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-500">Exercises</div>
          </div>
          <div className="px-3">
            <div className="text-2xl font-bold text-slate-900 sm:text-3xl">
              60<span className="text-base font-semibold text-indigo-600">FPS</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-500">Browser Pose</div>
          </div>
        </div>
      </section>

      {/* VISUAL / GALLERY SECTION */}
      <section id="visuals" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="text-center">
          <span className="font-mono text-xs font-semibold tracking-widest text-indigo-600">
            {"//"} GALLERY & TRACKING
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Built for{" "}
            <span className="font-serif font-normal italic text-indigo-600">
              real athletes
            </span>
          </h2>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {EXERCISE_CARDS.map((card) => (
            <div
              key={card.title}
              className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-950/5 ${card.tilt}`}
            >
              <HudCorners color="border-indigo-400/70" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-indigo-500/10 to-transparent opacity-0 transition group-hover:opacity-100 animate-scanline" />

              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${card.accent}`}
                >
                  {card.status}
                </span>
              </div>

              {/* Stylized Pose Telemetry Wireframe Preview */}
              <div className="mb-4 flex h-28 items-center justify-center rounded-xl border border-slate-100 bg-slate-50/90">
                <svg
                  viewBox="0 0 120 70"
                  className="h-20 w-32 stroke-emerald-500"
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                >
                  <circle cx="60" cy="14" r="6" className="fill-indigo-600 stroke-none" />
                  <line x1="60" y1="20" x2="60" y2="42" />
                  <line x1="42" y1="28" x2="78" y2="28" />
                  <line x1="42" y1="28" x2="34" y2="42" />
                  <line x1="78" y1="28" x2="86" y2="42" />
                  <line x1="60" y1="42" x2="46" y2="62" />
                  <line x1="60" y1="42" x2="74" y2="62" />
                </svg>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {card.metric}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* DEMO SECTION */}
      <section id="demo" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div className="text-center">
          <span className="font-mono text-xs font-semibold tracking-widest text-indigo-600">
            {"//"} DEMO
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            See it in{" "}
            <span className="font-serif font-normal italic text-indigo-600">
              action
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-slate-600 sm:text-base">
            Watch Suvi AI detect and correct form errors in real time. No extra
            hardware required — just your laptop or phone camera.
          </p>
        </div>

        <div className="relative mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-indigo-950/10">
          <HudCorners color="border-indigo-600" />
          <div className="relative flex aspect-video flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-center text-white">
            <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>LIVE HUD PREVIEW</span>
            </div>

            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600/90 shadow-lg shadow-indigo-600/40">
              <Play className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-xl font-bold sm:text-2xl">
              Interactive 60 FPS Pose Tracking & Voice Coach
            </h3>
            <p className="mt-2 max-w-md text-xs text-slate-300 sm:text-sm">
              MediaPipe runs directly in your browser while FastAPI + Groq stream
              real-time voice corrections over WebSockets.
            </p>
            <Link
              href="/coach"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              Start Live Camera Session <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Feature Callouts */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { icon: ScanLine, label: "Pose Detection" },
            { icon: Volume2, label: "Audio Feedback" },
            { icon: Activity, label: "Rep Counter" },
            { icon: Mic, label: "Works in Real-time" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-xs"
            >
              <Icon className="h-4 w-4 text-indigo-600" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING / SUBSCRIPTION SECTION */}
      <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div className="text-center">
          <span className="font-mono text-xs font-semibold tracking-widest text-indigo-600">
            {"//"} PLANS
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Simple{" "}
            <span className="font-serif font-normal italic text-indigo-600">
              pricing
            </span>
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Free Starter</h3>
            <p className="mt-1 text-sm text-slate-500">
              Browser pose tracking for solo daily workouts.
            </p>
            <div className="mt-5 text-4xl font-extrabold text-slate-950">
              ₹0<span className="text-sm font-medium text-slate-500"> / month</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" /> 60 FPS Pose & Rep Counter
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" /> All 5 Core Exercises
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" /> Basic Workout History
              </li>
            </ul>
            <Link
              href="/coach"
              className="mt-8 block w-full rounded-xl border border-slate-300 bg-white py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              Get Started Free
            </Link>
          </div>

          <div className="relative rounded-2xl border-2 border-indigo-600 bg-white p-8 shadow-lg shadow-indigo-600/10">
            <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
              <Sparkles className="h-3 w-3" /> Most Popular
            </span>
            <h3 className="text-lg font-bold text-slate-900">Suvi Pro</h3>
            <p className="mt-1 text-sm text-slate-500">
              Full Generative AI voice coaching & deep analytics.
            </p>
            <div className="mt-5 text-4xl font-extrabold text-slate-950">
              ₹499<span className="text-sm font-medium text-slate-500"> / month</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-indigo-600" /> Unlimited Groq AI Voice Cues
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-indigo-600" /> AI Post-Workout Summaries
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-indigo-600" /> Priority Low-Latency Edge-TTS
              </li>
            </ul>
            <Link
              href="/coach"
              className="mt-8 block w-full rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              Try Suvi Pro Live
            </Link>
          </div>
        </div>
      </section>

      {/* CONTACT & FOOTER */}
      <section id="contact" className="border-t border-slate-200 bg-white/80 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="font-mono text-xs font-semibold tracking-widest text-indigo-600">
            {"//"} LET&apos;S CONNECT
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Built by a human.{" "}
            <span className="font-serif font-normal italic text-indigo-600">
              Backed by data.
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-600">
            Open to opportunities in AI engineering, AI full-stack, and
            computer vision product roles.
          </p>

          {/* Replace href="#" with your own LinkedIn, GitHub, and Email */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#"
              aria-label="LinkedIn"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
              LinkedIn
            </a>
            <a
              href="#"
              aria-label="GitHub"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              GitHub
            </a>
            <a
              href="mailto:your-email@example.com"
              aria-label="Email"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
            >
              <Mail className="h-4 w-4" /> Email
            </a>
          </div>

          <footer className="mt-12 text-xs text-slate-500">
            © 2026 Suvi AI — Real-Time AI Gym Trainer
          </footer>
        </div>
      </section>
    </div>
  );
}
