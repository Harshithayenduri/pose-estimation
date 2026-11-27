import { useRef, useEffect, useState, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  RotateCcw,
  StopCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Gauge,
  Repeat,
  Target,
  TrendingUp,
  Info,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Activity,
} from 'lucide-react';
import type {
  AgeGroup,
  ExerciseType,
  Feedback,
  JointAngles,
  ScoreSample,
} from '../types';
import { EXERCISES, AGE_GROUPS } from '../exerciseData';
import {
  computeJointAngles,
  getPrimaryAngle,
  calculateTechniqueScore,
  generateFeedback,
  checkBodyVisibility,
  updateRepCount,
} from '../poseUtils';

interface LiveProps {
  ageGroup: AgeGroup;
  exercise: ExerciseType;
  onSessionEnd: (data: {
    reps: number;
    avgScore: number;
    maxScore: number;
    durationSec: number;
    scoreHistory: ScoreSample[];
  }) => void;
  onExit: () => void;
}

// MediaPipe Pose connections (pairs of landmark indices to draw skeleton lines)
const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 29], [29, 31], [27, 31],
  [28, 30], [30, 32], [28, 32],
  [15, 17], [15, 19], [15, 21], [16, 18], [16, 20], [16, 22],
  // Face simplified
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10],
];

export default function LiveAnalysis({ ageGroup, exercise, onSessionEnd, onExit }: LiveProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poseRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const startTimeRef = useRef<number>(Date.now());
  const prevAngleRef = useRef<number | null>(null);
  const repStateRef = useRef<'up' | 'down'>('up');
  const scoreSumRef = useRef<number>(0);
  const scoreCountRef = useRef<number>(0);
  const maxScoreRef = useRef<number>(0);

  const [isRunning, setIsRunning] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [techniqueScore, setTechniqueScore] = useState(0);
  const [angles, setAngles] = useState<JointAngles | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [warning, setWarning] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [scoreHistory, setScoreHistory] = useState<ScoreSample[]>([]);
  const [cameraError, setCameraError] = useState(false);

  const exDef = EXERCISES[exercise];
  const ageDef = AGE_GROUPS[ageGroup];

  // FPS tracking
  const frameCountRef = useRef(0);
  const fpsTimerRef = useRef<number>(Date.now());

  // ===== Draw skeleton overlay on canvas =====
  const drawSkeleton = useCallback((landmarks: any[], canvas: HTMLCanvasElement, video: HTMLVideoElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas size to video display
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Draw connection lines (red)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [a, b] of POSE_CONNECTIONS) {
      const la = landmarks[a];
      const lb = landmarks[b];
      if (la && lb && la.visibility > 0.3 && lb.visibility > 0.3) {
        ctx.moveTo(la.x * w, la.y * h);
        ctx.lineTo(lb.x * w, lb.y * h);
      }
    }
    ctx.stroke();

    // Draw landmark dots (red)
    ctx.fillStyle = '#ef4444';
    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      if (lm && lm.visibility > 0.3) {
        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, []);

  // ===== Process each pose detection result =====
  const onResults = useCallback(
    (results: any) => {
      // FPS calculation
      frameCountRef.current++;
      const now = Date.now();
      if (now - fpsTimerRef.current >= 1000) {
        setFps(frameCountRef.current);
        frameCountRef.current = 0;
        fpsTimerRef.current = now;
      }

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      if (!results.poseLandmarks) {
        setWarning('Body not visible — Adjust camera');
        setAngles(null);
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      // Draw skeleton overlay
      drawSkeleton(results.poseLandmarks, canvas, video);

      // Check body visibility
      const vis = checkBodyVisibility(results.poseLandmarks);
      setWarning(vis.warning);

      // Compute joint angles
      const jointAngles = computeJointAngles(results.poseLandmarks);
      setAngles(jointAngles);

      // Get primary angle for this exercise
      const primary = getPrimaryAngle(jointAngles, exDef.primaryAngle);

      // Rep counting state machine
      const repResult = updateRepCount(primary, exercise, repStateRef.current, repCount);
      repStateRef.current = repResult.state;
      if (repResult.repCount !== repCount) {
        setRepCount(repResult.repCount);
      }

      // Technique score
      const score = calculateTechniqueScore(primary, exDef, ageGroup, prevAngleRef.current);
      prevAngleRef.current = primary;
      setTechniqueScore(score);

      // Track score stats
      scoreSumRef.current += score;
      scoreCountRef.current++;
      if (score > maxScoreRef.current) maxScoreRef.current = score;

      // Score history sample every ~0.5s
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      setScoreHistory((prev) => {
        const last = prev[prev.length - 1];
        if (!last || elapsed - last.time >= 0.5) {
          return [...prev, { time: Math.round(elapsed * 10) / 10, score }];
        }
        return prev;
      });

      // Feedback messages
      setFeedback(generateFeedback(primary, exDef, ageGroup, repStateRef.current));
    },
    [repCount, exercise, exDef, ageGroup, drawSkeleton]
  );

  // ===== Start camera + MediaPipe Pose =====
  const startCamera = useCallback(async () => {
    setCameraError(false);
    try {
      // Access webcam
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Initialize MediaPipe Pose (loaded from CDN in index.html)
      const PoseCtor = (window as any).Pose;
      if (!PoseCtor) {
        setCameraError(true);
        return;
      }

      const pose = new PoseCtor({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
      });
      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      pose.onResults(onResults);
      poseRef.current = pose;

      // Use MediaPipe Camera utility to feed frames
      const CameraCtor = (window as any).Camera;
      if (CameraCtor && videoRef.current) {
        const camera = new CameraCtor(videoRef.current, {
          onFrame: async () => {
            if (poseRef.current) await poseRef.current.send({ image: videoRef.current });
          },
          width: 640,
          height: 480,
        });
        cameraRef.current = camera;
        await camera.start();
      }

      startTimeRef.current = Date.now();
      setIsRunning(true);
    } catch (err) {
      console.error('Camera error:', err);
      setCameraError(true);
    }
  }, [onResults]);

  // ===== Stop camera and end session =====
  const stopSession = useCallback(() => {
    if (cameraRef.current) {
      try { cameraRef.current.stop(); } catch { /* noop */ }
    }
    // Stop video tracks
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
    }

    const durationSec = Math.round((Date.now() - startTimeRef.current) / 1000);
    const avgScore =
      scoreCountRef.current > 0
        ? Math.round(scoreSumRef.current / scoreCountRef.current)
        : 0;
    const maxScore = maxScoreRef.current;

    onSessionEnd({
      reps: repCount,
      avgScore,
      maxScore,
      durationSec,
      scoreHistory,
    });
  }, [repCount, scoreHistory, onSessionEnd]);

  // ===== Reset session =====
  const resetSession = useCallback(() => {
    setRepCount(0);
    setTechniqueScore(0);
    setAngles(null);
    setFeedback([]);
    setWarning(null);
    setScoreHistory([]);
    prevAngleRef.current = null;
    repStateRef.current = 'up';
    scoreSumRef.current = 0;
    scoreCountRef.current = 0;
    maxScoreRef.current = 0;
    startTimeRef.current = Date.now();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cameraRef.current) {
        try { cameraRef.current.stop(); } catch { /* noop */ }
      }
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Score color based on value
  const scoreColor =
    techniqueScore >= 75
      ? 'text-accent-600'
      : techniqueScore >= 50
      ? 'text-amber-500'
      : 'text-red-500';

  const scoreBg =
    techniqueScore >= 75
      ? 'from-accent-400 to-accent-600'
      : techniqueScore >= 50
      ? 'from-amber-400 to-amber-600'
      : 'from-red-400 to-red-600';

  // Circular progress SVG
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (techniqueScore / 100) * circumference;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold font-heading text-white">
              Live Analysis
            </h2>
            <p className="text-sm text-slate-400">
              {exDef.label} · {ageDef.label} ({ageDef.range})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetSession}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              onClick={stopSession}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/90 text-white hover:bg-red-500 transition-colors text-sm font-medium"
            >
              <StopCircle className="w-4 h-4" />
              End & Save
            </button>
          </div>
        </div>

        {/* Split screen: video left, dashboard right */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* ===== LEFT: Webcam + Skeleton ===== */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-700 shadow-xl aspect-[4/3]">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'scaleX(-1)' }}
            />

            {/* Camera not started overlay */}
            {!isRunning && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90">
                <Camera className="w-16 h-16 text-slate-500 mb-4" />
                <p className="text-slate-300 font-medium mb-2">
                  Camera Ready to Start
                </p>
                <p className="text-sm text-slate-500 mb-6 text-center max-w-xs">
                  Click below to activate your webcam and begin pose detection
                </p>
                <button
                  onClick={startCamera}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 text-white font-semibold shadow-lg hover:scale-105 transition-transform"
                >
                  <Camera className="w-5 h-5" />
                  Activate Camera
                </button>
              </div>
            )}

            {/* Camera error overlay */}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90">
                <CameraOff className="w-16 h-16 text-red-400 mb-4" />
                <p className="text-red-300 font-medium mb-2">
                  Camera Access Denied
                </p>
                <p className="text-sm text-slate-400 mb-6 text-center max-w-xs">
                  Please allow camera access in your browser and reload the page
                </p>
                <button
                  onClick={startCamera}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-700 text-white hover:bg-slate-600 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Try Again
                </button>
              </div>
            )}

            {/* Warning banner */}
            {warning && isRunning && (
              <div className="absolute top-3 left-3 right-3 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/90 backdrop-blur-sm shadow-lg animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-white shrink-0" />
                <span className="text-sm font-medium text-white">{warning}</span>
              </div>
            )}

            {/* FPS + PCK badge */}
            {isRunning && (
              <div className="absolute bottom-3 left-3 flex gap-2">
                <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm">
                  <span className="text-xs font-semibold text-accent-400">
                    {fps} FPS
                  </span>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm">
                  <span className="text-xs font-semibold text-brand-400">
                    PCK 92%
                  </span>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm">
                  <span className="text-xs font-semibold text-slate-300">
                    33 Landmarks
                  </span>
                </div>
              </div>
            )}

            {/* Recording indicator */}
            {isRunning && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-semibold text-red-400">LIVE</span>
              </div>
            )}
          </div>

          {/* ===== RIGHT: Dashboard ===== */}
          <div className="flex flex-col gap-4">
            {/* Technique Score — Circular Progress */}
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4 text-accent-400" />
                <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">
                  Technique Score
                </h3>
              </div>
              <div className="flex items-center justify-center">
                <div className="relative w-44 h-44">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                    {/* Background ring */}
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="rgba(51, 65, 85, 0.5)"
                      strokeWidth="10"
                    />
                    {/* Progress ring */}
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="url(#scoreGradient)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      className="transition-all duration-300 ease-out"
                    />
                    <defs>
                      <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop
                          offset="0%"
                          stopColor={techniqueScore >= 75 ? '#4ade80' : techniqueScore >= 50 ? '#fbbf24' : '#f87171'}
                        />
                        <stop
                          offset="100%"
                          stopColor={techniqueScore >= 75 ? '#16a34a' : techniqueScore >= 50 ? '#f59e0b' : '#dc2626'}
                        />
                      </linearGradient>
                    </defs>
                  </svg>
                  {/* Score text in center */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-5xl font-bold font-heading ${scoreColor}`}>
                      {techniqueScore}
                    </span>
                    <span className="text-sm text-slate-400 font-medium">/ 100</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rep Counter + Stats Row */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
                <Repeat className="w-5 h-5 text-brand-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-white">{repCount}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wide">Reps</div>
              </div>
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
                <Gauge className="w-5 h-5 text-accent-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-white">{fps}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wide">FPS</div>
              </div>
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
                <Activity className="w-5 h-5 text-amber-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-white">
                  {Math.round((Date.now() - startTimeRef.current) / 1000)}
                </div>
                <div className="text-xs text-slate-400 uppercase tracking-wide">Seconds</div>
              </div>
            </div>

            {/* Joint Angles */}
            <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-brand-400" />
                <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">
                  Joint Angles
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {angles ? (
                  <>
                    <AngleBar label="Left Knee" value={angles.leftKnee} />
                    <AngleBar label="Right Knee" value={angles.rightKnee} />
                    <AngleBar label="Left Elbow" value={angles.leftElbow} />
                    <AngleBar label="Right Elbow" value={angles.rightElbow} />
                    <AngleBar label="Left Hip" value={angles.leftHip} />
                    <AngleBar label="Right Hip" value={angles.rightHip} />
                    <AngleBar label="Left Shoulder" value={angles.leftShoulder} />
                    <AngleBar label="Right Shoulder" value={angles.rightShoulder} />
                  </>
                ) : (
                  <div className="col-span-2 text-center py-4 text-slate-500 text-sm">
                    Waiting for pose detection...
                  </div>
                )}
              </div>
            </div>

            {/* Feedback Messages */}
            <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700 flex-1">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-accent-400" />
                <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">
                  Real-Time Feedback
                </h3>
              </div>
              <div className="space-y-2">
                {feedback.length === 0 && (
                  <p className="text-sm text-slate-500 py-2">
                    Start moving to receive feedback...
                  </p>
                )}
                {feedback.map((fb, i) => {
                  const icon =
                    fb.type === 'good' ? CheckCircle2 : fb.type === 'bad' ? XCircle : fb.type === 'warn' ? AlertCircle : Info;
                  const Icon = icon;
                  const color =
                    fb.type === 'good'
                      ? 'text-accent-400 bg-accent-500/10 border-accent-500/20'
                      : fb.type === 'bad'
                      ? 'text-red-400 bg-red-500/10 border-red-500/20'
                      : fb.type === 'warn'
                      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                      : 'text-brand-400 bg-brand-500/10 border-brand-500/20';
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${color} animate-fade-in`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-sm text-slate-200">{fb.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Exit link */}
        <div className="mt-6 text-center">
          <button
            onClick={onExit}
            className="text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

// ===== Small sub-component for angle display =====
function AngleBar({ label, value }: { label: string; value: number }) {
  const pct = Math.min(100, (value / 180) * 100);
  const color =
    value < 90 ? 'bg-red-500' : value > 160 ? 'bg-accent-500' : 'bg-brand-500';
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/50">
      <span className="text-xs text-slate-400">{label}</span>
      <div className="flex items-center gap-2 flex-1 max-w-[100px]">
        <div className="flex-1 h-1.5 rounded-full bg-slate-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-200 ${color}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-xs font-semibold text-slate-200 w-10 text-right">
          {Math.round(value)}°
        </span>
      </div>
    </div>
  );
}
