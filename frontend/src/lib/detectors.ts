import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { ExerciseMetrics, ExerciseType } from "@/types/workout";

export const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [24, 26],
  [25, 27],
  [26, 28],
  [27, 29],
  [28, 30],
  [29, 31],
  [30, 32],
  [27, 31],
  [28, 32],
];

const MIN_VISIBILITY = 0.7;

function vis(lm?: NormalizedLandmark): number {
  return lm?.visibility ?? 1.0;
}

function calculateAngle(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const ax = a.x - b.x;
  const ay = a.y - b.y;
  const cx = c.x - b.x;
  const cy = c.y - b.y;
  const dot = ax * cx + ay * cy;
  const magA = Math.hypot(ax, ay);
  const magC = Math.hypot(cx, cy);
  if (magA * magC === 0) return 0;
  const cosAngle = Math.max(-1, Math.min(1, dot / (magA * magC)));
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

export class ExerciseTracker {
  private reps = 0;
  private stage: "up" | "down" | null = null;
  private smoothedPrimaryAngle: number | null = null;
  private smoothedSecondaryAngle: number | null = null;
  private readonly emaAlpha = 0.45;

  reset(): void {
    this.reps = 0;
    this.stage = null;
    this.smoothedPrimaryAngle = null;
    this.smoothedSecondaryAngle = null;
  }

  private smoothPrimary(raw: number): number {
    if (this.smoothedPrimaryAngle === null) {
      this.smoothedPrimaryAngle = raw;
    } else {
      this.smoothedPrimaryAngle =
        this.emaAlpha * raw + (1 - this.emaAlpha) * this.smoothedPrimaryAngle;
    }
    return this.smoothedPrimaryAngle;
  }

  private smoothSecondary(raw: number): number {
    if (this.smoothedSecondaryAngle === null) {
      this.smoothedSecondaryAngle = raw;
    } else {
      this.smoothedSecondaryAngle =
        this.emaAlpha * raw + (1 - this.emaAlpha) * this.smoothedSecondaryAngle;
    }
    return this.smoothedSecondaryAngle;
  }

  process(
    exercise: ExerciseType,
    landmarks: NormalizedLandmark[]
  ): ExerciseMetrics {
    switch (exercise) {
      case "Squats":
        return this.processSquat(landmarks);
      case "Push-ups":
        return this.processPushup(landmarks);
      case "Biceps Curls (Dumbbell)":
        return this.processCurl(landmarks);
      case "Shoulder Press":
        return this.processShoulderPress(landmarks);
      case "Lunges":
        return this.processLunges(landmarks);
    }
  }

  private processSquat(lm: NormalizedLandmark[]): ExerciseMetrics {
    const leftKnee = calculateAngle(lm[23], lm[25], lm[27]);
    const rightKnee = calculateAngle(lm[24], lm[26], lm[28]);
    const useLeft = vis(lm[25]) >= vis(lm[26]);

    const rawKnee = useLeft ? leftKnee : rightKnee;
    const [hipIdx, kneeIdx, ankleIdx, shoulderIdx] = useLeft
      ? [23, 25, 27, 11]
      : [24, 26, 28, 12];

    const kneeAngle = this.smoothPrimary(rawKnee);
    const backAngle = this.smoothSecondary(
      calculateAngle(lm[shoulderIdx], lm[hipIdx], lm[kneeIdx])
    );

    const visible =
      vis(lm[hipIdx]) >= MIN_VISIBILITY &&
      vis(lm[kneeIdx]) >= MIN_VISIBILITY &&
      vis(lm[ankleIdx]) >= MIN_VISIBILITY;

    if (visible) {
      if (kneeAngle < 100) this.stage = "down";
      if (kneeAngle >= 160 && this.stage === "down") {
        this.stage = "up";
        this.reps += 1;
      }
    }

    let depthStatus = "N/A";
    if (this.stage === "down") {
      depthStatus = kneeAngle <= 100 ? "GOOD DEPTH" : "TOO HIGH";
    } else if (this.stage === "up") {
      depthStatus = "STANDING";
    }

    return {
      reps: this.reps,
      pose_detected: true,
      knee_angle: Math.round(kneeAngle),
      back_angle: Math.round(backAngle),
      depth_status: depthStatus,
    };
  }

  private processPushup(lm: NormalizedLandmark[]): ExerciseMetrics {
    const useLeft = vis(lm[13]) >= vis(lm[14]);
    const [shoulderIdx, elbowIdx, wristIdx, hipIdx, ankleIdx] = useLeft
      ? [11, 13, 15, 23, 27]
      : [12, 14, 16, 24, 28];

    const elbowAngle = this.smoothPrimary(
      calculateAngle(lm[shoulderIdx], lm[elbowIdx], lm[wristIdx])
    );
    const bodyAngle = this.smoothSecondary(
      calculateAngle(lm[shoulderIdx], lm[hipIdx], lm[ankleIdx])
    );

    const expectedHipY = (lm[shoulderIdx].y + lm[ankleIdx].y) / 2;
    const hipDeviation = lm[hipIdx].y - expectedHipY;

    const visible =
      vis(lm[shoulderIdx]) > MIN_VISIBILITY &&
      vis(lm[elbowIdx]) > MIN_VISIBILITY &&
      vis(lm[wristIdx]) > MIN_VISIBILITY &&
      vis(lm[hipIdx]) > MIN_VISIBILITY;

    if (visible) {
      if (elbowAngle < 90) this.stage = "down";
      if (elbowAngle > 160 && this.stage === "down") {
        this.stage = "up";
        this.reps += 1;
      }
    }

    const bodyAlignment =
      bodyAngle > 160 ? "Straight" : bodyAngle > 140 ? "Slight Bend" : "Poor Form";

    const hipStatus =
      Math.abs(hipDeviation) <= 0.08
        ? "LEVEL"
        : hipDeviation > 0.08
          ? "SAGGING"
          : "PIKED UP";

    return {
      reps: this.reps,
      pose_detected: true,
      elbow_angle: Math.round(elbowAngle),
      body_alignment: bodyAlignment,
      hip_status: hipStatus,
    };
  }

  private processCurl(lm: NormalizedLandmark[]): ExerciseMetrics {
    const useLeft = vis(lm[13]) >= vis(lm[14]);
    const [shoulderIdx, elbowIdx, wristIdx] = useLeft
      ? [11, 13, 15]
      : [12, 14, 16];

    const elbowAngle = this.smoothPrimary(
      calculateAngle(lm[shoulderIdx], lm[elbowIdx], lm[wristIdx])
    );

    const visible =
      vis(lm[shoulderIdx]) > MIN_VISIBILITY &&
      vis(lm[elbowIdx]) > MIN_VISIBILITY &&
      vis(lm[wristIdx]) > MIN_VISIBILITY;

    if (visible) {
      if (elbowAngle < 50) this.stage = "up";
      if (elbowAngle > 160 && this.stage === "up") {
        this.stage = "down";
        this.reps += 1;
      }
    }

    const elbowDrift = Math.abs(lm[elbowIdx].x - lm[shoulderIdx].x);
    const shoulderStatus = elbowDrift <= 0.06 ? "STABLE" : "ELBOW DRIFTING";

    const shoulderMidX = (lm[11].x + lm[12].x) / 2;
    const shoulderMidY = (lm[11].y + lm[12].y) / 2;
    const hipMidX = (lm[23].x + lm[24].x) / 2;
    const hipMidY = (lm[23].y + lm[24].y) / 2;
    const dx = shoulderMidX - hipMidX;
    const dy = shoulderMidY - hipMidY;
    const torsoAngleFromVertical =
      dy !== 0 ? (Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI : 0;

    const swingStatus = torsoAngleFromVertical <= 15 ? "NO SWING" : "SWINGING";

    return {
      reps: this.reps,
      pose_detected: true,
      elbow_angle: Math.round(elbowAngle),
      shoulder_status: shoulderStatus,
      swing_status: swingStatus,
    };
  }

  private processShoulderPress(lm: NormalizedLandmark[]): ExerciseMetrics {
    const useLeft = vis(lm[13]) >= vis(lm[14]);
    const [shoulderIdx, elbowIdx, wristIdx, hipIdx, kneeIdx] = useLeft
      ? [11, 13, 15, 23, 25]
      : [12, 14, 16, 24, 26];

    const elbowAngle = this.smoothPrimary(
      calculateAngle(lm[shoulderIdx], lm[elbowIdx], lm[wristIdx])
    );

    const visible =
      vis(lm[shoulderIdx]) > MIN_VISIBILITY &&
      vis(lm[elbowIdx]) > MIN_VISIBILITY &&
      vis(lm[wristIdx]) > MIN_VISIBILITY;

    if (visible) {
      if (elbowAngle > 160) this.stage = "up";
      if (elbowAngle < 90 && this.stage === "up") {
        this.stage = "down";
        this.reps += 1;
      }
    }

    let extensionStatus = "START POSITION";
    if (elbowAngle >= 160) extensionStatus = "FULL EXTENSION";
    else if (elbowAngle >= 130) extensionStatus = "NEARLY EXTENDED";
    else if (elbowAngle >= 90) extensionStatus = "PRESSING";

    const backAngle = this.smoothSecondary(
      calculateAngle(lm[shoulderIdx], lm[hipIdx], lm[kneeIdx])
    );
    const backArchStatus =
      backAngle >= 160
        ? "Neutral"
        : backAngle >= 140
          ? "Slight Arch"
          : "Excessive Arch";

    return {
      reps: this.reps,
      pose_detected: true,
      elbow_angle: Math.round(elbowAngle),
      extension_status: extensionStatus,
      back_arch_status: backArchStatus,
    };
  }

  private processLunges(lm: NormalizedLandmark[]): ExerciseMetrics {
    const leftKneeAngle = calculateAngle(lm[23], lm[25], lm[27]);
    const rightKneeAngle = calculateAngle(lm[24], lm[26], lm[28]);
    const useLeft = leftKneeAngle <= rightKneeAngle;

    const rawFrontKnee = useLeft ? leftKneeAngle : rightKneeAngle;
    const [frontHipIdx, frontKneeIdx, frontAnkleIdx, shoulderIdx] = useLeft
      ? [23, 25, 27, 11]
      : [24, 26, 28, 12];

    const frontKneeAngle = this.smoothPrimary(rawFrontKnee);
    const visible =
      vis(lm[frontHipIdx]) > MIN_VISIBILITY &&
      vis(lm[frontKneeIdx]) > MIN_VISIBILITY &&
      vis(lm[frontAnkleIdx]) > MIN_VISIBILITY;

    if (visible) {
      if (frontKneeAngle < 100) this.stage = "down";
      if (frontKneeAngle > 160 && this.stage === "down") {
        this.stage = "up";
        this.reps += 1;
      }
    }

    const torsoAngle = this.smoothSecondary(
      calculateAngle(lm[shoulderIdx], lm[frontHipIdx], lm[frontKneeIdx])
    );
    const shoulderMidX = (lm[11].x + lm[12].x) / 2;
    const hipMidX = (lm[23].x + lm[24].x) / 2;
    const balanceStatus =
      Math.abs(shoulderMidX - hipMidX) <= 0.1 ? "BALANCED" : "OFF BALANCE";

    return {
      reps: this.reps,
      pose_detected: true,
      front_knee_angle: Math.round(frontKneeAngle),
      torso_angle: Math.round(torsoAngle),
      balance_status: balanceStatus,
    };
  }
}
