"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  Bot,
  Dumbbell,
  LogOut,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { WorkoutCamera } from "@/components/WorkoutCamera";
import {
  fetchUserWorkouts,
  loginUser,
  requestWorkoutSummary,
} from "@/lib/api";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  endWorkout,
  setPlan,
  setUser,
  setVoiceCoachEnabled,
  startWorkout,
} from "@/store/workoutSlice";
import { EXERCISE_OPTIONS, ExerciseType } from "@/types/workout";

function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="text-base font-semibold text-indigo-600">{value}</span>
    </div>
  );
}

export default function CoachPage() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const {
    user,
    exerciseType,
    targetSets,
    repsPerSet,
    workoutStarted,
    voiceCoachEnabled,
    totalReps,
    currentSetReps,
    setsCompleted,
    metrics,
    coachFeedback,
  } = useAppSelector((s) => s.workout);

  const [usernameInput, setUsernameInput] = useState("");
  const [planExercise, setPlanExercise] = useState<ExerciseType>(exerciseType);
  const [planSets, setPlanSets] = useState<number>(targetSets);
  const [planReps, setPlanReps] = useState<number>(repsPerSet);

  const loginMutation = useMutation({
    mutationFn: (name: string) => loginUser(name),
    onSuccess: (profile) => {
      dispatch(setUser(profile));
    },
  });

  const historyQuery = useQuery({
    queryKey: ["workouts", user?.id],
    queryFn: () => fetchUserWorkouts(user!.id),
    enabled: Boolean(user?.id),
  });

  const summaryMutation = useMutation({
    mutationFn: (sessionId: number) => requestWorkoutSummary(sessionId),
    onSuccess: () => {
      if (user?.id) {
        queryClient.invalidateQueries({ queryKey: ["workouts", user.id] });
      }
    },
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = usernameInput.trim();
    if (!trimmed) return;
    loginMutation.mutate(trimmed);
  };

  const handleStartWorkout = () => {
    dispatch(
      setPlan({
        exerciseType: planExercise,
        targetSets: planSets,
        repsPerSet: planReps,
      })
    );
    dispatch(startWorkout());
  };

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Suvi AI Home
          </Link>
        </div>
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-indigo-950/5">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25">
              <Dumbbell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Suvi AI
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Real-Time AI Gym Trainer
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="e.g. vishal_sharma"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                required
              />
            </div>

            {loginMutation.isError && (
              <p className="text-xs font-medium text-rose-600">
                Backend API unavailable. Ensure FastAPI is running on port 8000.
              </p>
            )}

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:opacity-60"
            >
              {loginMutation.isPending ? "Starting Session..." : "Start Session"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700"
              title="Back to Home"
            >
              <Dumbbell className="h-5 w-5" />
            </Link>
            <div>
              <Link href="/" className="text-lg font-bold text-slate-900 hover:text-indigo-600">
                Suvi AI
              </Link>
              <span className="ml-2 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-600">
                {user.plan_tier}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(setVoiceCoachEnabled(!voiceCoachEnabled))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                voiceCoachEnabled
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {voiceCoachEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" /> AI Voice On
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" /> AI Voice Off
                </>
              )}
            </button>

            <span className="hidden text-sm font-medium text-slate-600 sm:inline">
              @{user.username}
            </span>

            <button
              type="button"
              onClick={() => {
                dispatch(endWorkout());
                dispatch(setUser(null));
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" /> Workout Plan
            </h2>

            {!workoutStarted ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Exercise
                  </label>
                  <select
                    value={planExercise}
                    onChange={(e) => setPlanExercise(e.target.value as ExerciseType)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  >
                    {EXERCISE_OPTIONS.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Target Sets
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={planSets}
                      onChange={(e) => setPlanSets(Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Reps / Set
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={planReps}
                      onChange={(e) => setPlanReps(Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartWorkout}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700"
                >
                  <Play className="h-4 w-4" /> Start Workout
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm font-medium text-indigo-900">
                  {exerciseType} — {targetSets} Sets / {repsPerSet} Reps
                </div>
                <button
                  type="button"
                  onClick={() => dispatch(endWorkout())}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
                >
                  <Square className="h-4 w-4" /> End Workout
                </button>
              </div>
            )}
          </div>

          {workoutStarted && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Live Progress
                </h3>
                <div className="space-y-2.5">
                  <MetricCard label="Total Reps" value={totalReps} />
                  <MetricCard
                    label="Current Set Reps"
                    value={`${currentSetReps} / ${repsPerSet}`}
                  />
                  <MetricCard
                    label="Sets Completed"
                    value={`${setsCompleted} / ${targetSets}`}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Form Telemetry
                </h3>
                <div className="space-y-2.5">
                  {exerciseType === "Squats" && (
                    <>
                      <MetricCard label="Knee Angle" value={`${metrics.knee_angle ?? 0}°`} />
                      <MetricCard label="Back Angle" value={`${metrics.back_angle ?? 0}°`} />
                      <MetricCard label="Depth Status" value={metrics.depth_status ?? "N/A"} />
                    </>
                  )}
                  {exerciseType === "Push-ups" && (
                    <>
                      <MetricCard label="Elbow Angle" value={`${metrics.elbow_angle ?? 0}°`} />
                      <MetricCard label="Alignment" value={metrics.body_alignment ?? "N/A"} />
                      <MetricCard label="Hip Position" value={metrics.hip_status ?? "N/A"} />
                    </>
                  )}
                  {exerciseType === "Biceps Curls (Dumbbell)" && (
                    <>
                      <MetricCard label="Elbow Angle" value={`${metrics.elbow_angle ?? 0}°`} />
                      <MetricCard label="Shoulder" value={metrics.shoulder_status ?? "N/A"} />
                      <MetricCard label="Swing" value={metrics.swing_status ?? "N/A"} />
                    </>
                  )}
                  {exerciseType === "Shoulder Press" && (
                    <>
                      <MetricCard label="Elbow Angle" value={`${metrics.elbow_angle ?? 0}°`} />
                      <MetricCard label="Extension" value={metrics.extension_status ?? "N/A"} />
                      <MetricCard label="Back Arch" value={metrics.back_arch_status ?? "N/A"} />
                    </>
                  )}
                  {exerciseType === "Lunges" && (
                    <>
                      <MetricCard label="Front Knee" value={`${metrics.front_knee_angle ?? 0}°`} />
                      <MetricCard label="Torso Angle" value={`${metrics.torso_angle ?? 0}°`} />
                      <MetricCard label="Balance" value={metrics.balance_status ?? "N/A"} />
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </aside>

        <section className="space-y-6 lg:col-span-8">
          {coachFeedback && (
            <div className="flex items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-950 shadow-sm">
              <div className="flex items-start gap-3">
                <Bot className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Suvi AI Coach
                  </p>
                  <p className="mt-0.5 text-sm font-medium">{coachFeedback.text}</p>
                </div>
              </div>
              {coachFeedback.latencyMs > 0 && (
                <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-700 shadow-xs">
                  {coachFeedback.latencyMs} ms
                </span>
              )}
            </div>
          )}

          <WorkoutCamera />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Workout History
            </h2>

            {historyQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading history...</p>
            ) : !historyQuery.data || historyQuery.data.length === 0 ? (
              <p className="text-sm text-slate-500">
                No sets logged yet. Complete a set to see your progress here.
              </p>
            ) : (
              <div className="space-y-3">
                {historyQuery.data.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {row.exercise_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {row.total_reps} reps • {row.sets_completed} sets •{" "}
                          {Math.round(row.duration_sec)}s •{" "}
                          {new Date(row.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      {!row.ai_summary && (
                        <button
                          type="button"
                          onClick={() => summaryMutation.mutate(row.id)}
                          disabled={summaryMutation.isPending}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> AI Summary
                        </button>
                      )}
                    </div>

                    {row.ai_summary && (
                      <p className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                        {row.ai_summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
