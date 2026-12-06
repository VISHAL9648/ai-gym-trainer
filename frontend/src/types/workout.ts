export type ExerciseType =
  | "Squats"
  | "Push-ups"
  | "Biceps Curls (Dumbbell)"
  | "Shoulder Press"
  | "Lunges";

export const EXERCISE_OPTIONS: ExerciseType[] = [
  "Squats",
  "Push-ups",
  "Biceps Curls (Dumbbell)",
  "Shoulder Press",
  "Lunges",
];

export interface UserProfile {
  id: number;
  username: string;
  plan_tier: string;
  created_at: string;
}

export interface WorkoutSessionRecord {
  id: number;
  user_id: number;
  exercise_name: string;
  target_sets: number;
  reps_per_set: number;
  total_reps: number;
  sets_completed: number;
  duration_sec: number;
  ai_summary: string | null;
  created_at: string;
}

export interface ExerciseMetrics {
  reps: number;
  pose_detected: boolean;
  knee_angle?: number;
  back_angle?: number;
  depth_status?: string;
  elbow_angle?: number;
  body_alignment?: string;
  hip_status?: string;
  shoulder_status?: string;
  swing_status?: string;
  extension_status?: string;
  back_arch_status?: string;
  front_knee_angle?: number;
  torso_angle?: number;
  balance_status?: string;
}

export interface CoachFeedback {
  event: string;
  text: string;
  latencyMs: number;
}
