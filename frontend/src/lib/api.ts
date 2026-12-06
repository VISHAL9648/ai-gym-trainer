import { UserProfile, WorkoutSessionRecord } from "@/types/workout";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function getCoachWsUrl(): string {
  const wsBase = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
  return `${wsBase}/ws/coach`;
}

export async function loginUser(username: string): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });
  if (!res.ok) {
    throw new Error("Failed to sign in");
  }
  return res.json();
}

export async function logWorkoutSession(payload: {
  user_id: number;
  exercise_name: string;
  target_sets: number;
  reps_per_set: number;
  total_reps: number;
  sets_completed: number;
  duration_sec: number;
}): Promise<WorkoutSessionRecord> {
  const res = await fetch(`${API_BASE}/api/workouts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Failed to save workout session");
  }
  return res.json();
}

export async function fetchUserWorkouts(
  userId: number
): Promise<WorkoutSessionRecord[]> {
  const res = await fetch(`${API_BASE}/api/workouts/${userId}`);
  if (!res.ok) {
    throw new Error("Failed to load workout history");
  }
  return res.json();
}

export async function requestWorkoutSummary(
  sessionId: number
): Promise<WorkoutSessionRecord> {
  const res = await fetch(`${API_BASE}/api/workouts/${sessionId}/summary`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error("Failed to generate AI summary");
  }
  return res.json();
}
