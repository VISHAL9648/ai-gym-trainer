"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { useQueryClient } from "@tanstack/react-query";
import { Video, VideoOff, Volume2 } from "lucide-react";
import { ExerciseTracker, POSE_CONNECTIONS } from "@/lib/detectors";
import { getCoachWsUrl, logWorkoutSession } from "@/lib/api";
import { useAppDispatch, useAppSelector } from "@/store";
import { setCoachFeedback, updateMetrics } from "@/store/workoutSlice";
import type { ExerciseMetrics } from "@/types/workout";

export function WorkoutCamera() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const {
    user,
    exerciseType,
    targetSets,
    repsPerSet,
    workoutStarted,
    voiceCoachEnabled,
  } = useAppSelector((s) => s.workout);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const trackerRef = useRef<ExerciseTracker>(new ExerciseTracker());
  const wsRef = useRef<WebSocket | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const lastDispatchedAtRef = useRef<number>(0);
  const lastWsFormCheckRef = useRef<number>(0);
  const savedSetsRef = useRef<number>(0);
  const setStartedAtRef = useRef<number>(Date.now());
  const workoutCompletedSentRef = useRef<boolean>(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [poseStatus, setPoseStatus] = useState<boolean>(false);

  // Play base64 audio from WebSocket without interrupting ongoing speech unnecessarily
  const playAudioBase64 = (b64?: string | null) => {
    if (!b64) return;
    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(`data:audio/mp3;base64,${b64}`);
      audioRef.current = audio;
      audio.play().catch(() => {
        // Browser autoplay might block if user hasn't interacted yet
      });
    } catch {
      // Ignore audio decode errors
    }
  };

  // Manage WebSocket connection while workoutStarted is true
  useEffect(() => {
    if (!workoutStarted) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    trackerRef.current.reset();
    savedSetsRef.current = 0;
    setStartedAtRef.current = Date.now();
    workoutCompletedSentRef.current = false;

    const ws = new WebSocket(getCoachWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (voiceCoachEnabled) {
        ws.send(
          JSON.stringify({
            event: "workout_started",
            exercise: exerciseType,
            metrics: {},
          })
        );
      }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "coach_feedback") {
          dispatch(
            setCoachFeedback({
              event: msg.event,
              text: msg.text,
              latencyMs: msg.latency_ms ?? 0,
            })
          );
          if (voiceCoachEnabled && msg.audio_base64) {
            playAudioBase64(msg.audio_base64);
          }
        }
      } catch {
        // Ignore malformed messages
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [workoutStarted, exerciseType, voiceCoachEnabled, dispatch]);

  // Initialize MediaPipe PoseLandmarker + Webcam + 60 FPS Canvas Loop
  useEffect(() => {
    if (!workoutStarted) {
      setCameraReady(false);
      return;
    }

    let animationFrameId = 0;
    let stream: MediaStream | null = null;
    let cancelled = false;

    const drawSkeleton = (
      ctx: CanvasRenderingContext2D,
      landmarks: NormalizedLandmark[],
      width: number,
      height: number
    ) => {
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#10B981";
      for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
        const p1 = landmarks[startIdx];
        const p2 = landmarks[endIdx];
        if ((p1?.visibility ?? 1) > 0.7 && (p2?.visibility ?? 1) > 0.7) {
          ctx.beginPath();
          ctx.moveTo(p1.x * width, p1.y * height);
          ctx.lineTo(p2.x * width, p2.y * height);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "#4F46E5";
      for (const lm of landmarks) {
        if ((lm.visibility ?? 1) > 0.7) {
          ctx.beginPath();
          ctx.arc(lm.x * width, lm.y * height, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const startCameraAndVision = async () => {
      try {
        setCameraError(null);
        const vision = await FilesetResolver.forVisionTasks("/wasm");
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "/models/pose_landmarker_full.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.7,
          minPosePresenceConfidence: 0.7,
          minTrackingConfidence: 0.7,
        });

        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 960 }, height: { ideal: 540 } },
          audio: false,
        });

        if (cancelled || !videoRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);

        let lastVideoTime = -1;

        const renderLoop = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          const lm = landmarkerRef.current;

          if (video && canvas && lm && video.readyState >= 2) {
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }

            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.save();
              ctx.scale(-1, 1);
              ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
              ctx.restore();

              if (video.currentTime !== lastVideoTime) {
                lastVideoTime = video.currentTime;
                const result = lm.detectForVideo(video, performance.now());

                if (result.landmarks && result.landmarks.length > 0) {
                  // Mirror x coordinates so overlay aligns with mirrored video
                  const mirrored = result.landmarks[0].map((pt) => ({
                    ...pt,
                    x: 1 - pt.x,
                  }));

                  drawSkeleton(ctx, mirrored, canvas.width, canvas.height);
                  const metrics = trackerRef.current.process(exerciseType, mirrored);
                  setPoseStatus(true);
                  handleMetricsTick(metrics);
                } else {
                  setPoseStatus(false);
                  handleMetricsTick({ reps: 0, pose_detected: false });
                }
              }
            }
          }

          animationFrameId = requestAnimationFrame(renderLoop);
        };

        animationFrameId = requestAnimationFrame(renderLoop);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to initialize camera or PoseLandmarker.";
        setCameraError(message);
      }
    };

    const handleMetricsTick = (metrics: ExerciseMetrics) => {
      const now = Date.now();
      // Throttle Redux dispatches (~6 updates/sec) so React UI stays smooth
      if (now - lastDispatchedAtRef.current >= 160) {
        lastDispatchedAtRef.current = now;
        if (metrics.pose_detected) {
          dispatch(updateMetrics(metrics));
        }
      }

      if (!metrics.pose_detected) return;

      // Persist completed sets to FastAPI + PostgreSQL/SQLite
      if (repsPerSet > 0 && targetSets > 0) {
        const setsDone = Math.floor(metrics.reps / repsPerSet);
        if (setsDone > savedSetsRef.current) {
          const newlyCompleted = setsDone - savedSetsRef.current;
          const elapsedSec = (now - setStartedAtRef.current) / 1000;
          savedSetsRef.current = setsDone;
          setStartedAtRef.current = now;

          if (user) {
            logWorkoutSession({
              user_id: user.id,
              exercise_name: exerciseType,
              target_sets: targetSets,
              reps_per_set: repsPerSet,
              total_reps: newlyCompleted * repsPerSet,
              sets_completed: newlyCompleted,
              duration_sec: elapsedSec,
            })
              .then(() => {
                queryClient.invalidateQueries({ queryKey: ["workouts", user.id] });
              })
              .catch(() => {});
          }

          if (voiceCoachEnabled && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                event: "set_completed",
                exercise: exerciseType,
                metrics,
              })
            );
          }
        }

        if (setsDone >= targetSets && !workoutCompletedSentRef.current) {
          workoutCompletedSentRef.current = true;
          if (voiceCoachEnabled && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                event: "workout_completed",
                exercise: exerciseType,
                metrics,
              })
            );
          }
        }
      }

      // Send ongoing form check at most every 2s over WebSocket (backend handles 15s/30s LLM cooldown)
      if (
        voiceCoachEnabled &&
        wsRef.current?.readyState === WebSocket.OPEN &&
        now - lastWsFormCheckRef.current >= 2000
      ) {
        lastWsFormCheckRef.current = now;
        wsRef.current.send(
          JSON.stringify({
            event: "ongoing_form_check",
            exercise: exerciseType,
            metrics,
          })
        );
      }
    };

    startCameraAndVision();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [workoutStarted, exerciseType, targetSets, repsPerSet, voiceCoachEnabled, user, dispatch, queryClient]);

  if (!workoutStarted) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-gradient-to-br from-white to-indigo-50/70 px-8 py-16 text-center shadow-sm">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
          <Video className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900">
          Set Your Workout Plan to Begin
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Choose your exercise, sets, and reps on the left panel, then click{" "}
          <span className="font-semibold text-indigo-600">Start Workout</span> to launch
          60 FPS browser pose tracking and Suvi AI voice coaching.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg">
      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas ref={canvasRef} className="block aspect-video w-full object-cover" />

      <div className="absolute left-4 top-4 flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
            poseStatus
              ? "bg-emerald-500/90 text-white"
              : "bg-amber-500/90 text-white"
          }`}
        >
          {poseStatus ? "Pose Locked" : "Step Into Frame"}
        </span>
        {voiceCoachEnabled && (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
            <Volume2 className="h-3.5 w-3.5" /> Voice On
          </span>
        )}
      </div>

      {!cameraReady && !cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-sm font-medium text-white">
          Initializing MediaPipe PoseLandmarker & Camera...
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 p-6 text-center text-white">
          <VideoOff className="mb-2 h-8 w-8 text-rose-400" />
          <p className="text-sm font-semibold text-rose-200">{cameraError}</p>
        </div>
      )}
    </div>
  );
}
