import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  CoachFeedback,
  ExerciseMetrics,
  ExerciseType,
  UserProfile,
} from "@/types/workout";

export interface WorkoutState {
  user: UserProfile | null;
  exerciseType: ExerciseType;
  targetSets: number;
  repsPerSet: number;
  workoutStarted: boolean;
  voiceCoachEnabled: boolean;
  totalReps: number;
  currentSetReps: number;
  setsCompleted: number;
  workoutCompleted: boolean;
  metrics: ExerciseMetrics;
  coachFeedback: CoachFeedback | null;
}

const initialState: WorkoutState = {
  user: null,
  exerciseType: "Squats",
  targetSets: 3,
  repsPerSet: 10,
  workoutStarted: false,
  voiceCoachEnabled: true,
  totalReps: 0,
  currentSetReps: 0,
  setsCompleted: 0,
  workoutCompleted: false,
  metrics: {
    reps: 0,
    pose_detected: false,
    knee_angle: 0,
    back_angle: 0,
    depth_status: "N/A",
    elbow_angle: 0,
    body_alignment: "N/A",
    hip_status: "N/A",
    shoulder_status: "N/A",
    swing_status: "N/A",
    extension_status: "N/A",
    back_arch_status: "N/A",
    front_knee_angle: 0,
    torso_angle: 0,
    balance_status: "N/A",
  },
  coachFeedback: null,
};

const workoutSlice = createSlice({
  name: "workout",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<UserProfile | null>) {
      state.user = action.payload;
    },
    setPlan(
      state,
      action: PayloadAction<{
        exerciseType: ExerciseType;
        targetSets: number;
        repsPerSet: number;
      }>
    ) {
      state.exerciseType = action.payload.exerciseType;
      state.targetSets = action.payload.targetSets;
      state.repsPerSet = action.payload.repsPerSet;
    },
    setVoiceCoachEnabled(state, action: PayloadAction<boolean>) {
      state.voiceCoachEnabled = action.payload;
    },
    startWorkout(state) {
      state.workoutStarted = true;
      state.totalReps = 0;
      state.currentSetReps = 0;
      state.setsCompleted = 0;
      state.workoutCompleted = false;
      state.coachFeedback = null;
      state.metrics = { ...initialState.metrics };
    },
    endWorkout(state) {
      state.workoutStarted = false;
    },
    updateMetrics(state, action: PayloadAction<ExerciseMetrics>) {
      const m = action.payload;
      state.metrics = { ...state.metrics, ...m };
      const reps = m.reps ?? 0;
      state.totalReps = reps;

      if (state.repsPerSet > 0 && state.targetSets > 0) {
        state.setsCompleted = Math.floor(reps / state.repsPerSet);
        state.currentSetReps = reps % state.repsPerSet;
        state.workoutCompleted = state.setsCompleted >= state.targetSets;
      } else {
        state.setsCompleted = 0;
        state.currentSetReps = reps;
        state.workoutCompleted = false;
      }
    },
    setCoachFeedback(state, action: PayloadAction<CoachFeedback | null>) {
      state.coachFeedback = action.payload;
    },
  },
});

export const {
  setUser,
  setPlan,
  setVoiceCoachEnabled,
  startWorkout,
  endWorkout,
  updateMetrics,
  setCoachFeedback,
} = workoutSlice.actions;

export default workoutSlice.reducer;
