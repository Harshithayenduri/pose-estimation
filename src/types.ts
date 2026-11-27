// ===== Type definitions for the Pose Estimation Fitness App =====

export type AgeGroup = 'child' | 'young' | 'adult' | 'senior';

export type ExerciseType = 'squats' | 'pushups' | 'situps' | 'jumpingjacks';

export type Page = 'home' | 'live' | 'results';

// A single MediaPipe pose landmark: x, y (normalized 0-1), z (depth), visibility
export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

// Joint angles computed from landmarks
export interface JointAngles {
  leftHip: number;
  rightHip: number;
  leftKnee: number;
  rightKnee: number;
  leftElbow: number;
  rightElbow: number;
  leftShoulder: number;
  rightShoulder: number;
}

// Real-time feedback message
export interface Feedback {
  text: string;
  type: 'good' | 'warn' | 'bad' | 'info';
}

// One sample of the score-over-time graph
export interface ScoreSample {
  time: number; // seconds since start
  score: number;
}

// A completed session saved to history
export interface SessionRecord {
  id: string;
  exercise: ExerciseType;
  exerciseLabel: string;
  ageGroup: AgeGroup;
  ageGroupLabel: string;
  reps: number;
  avgScore: number;
  maxScore: number;
  durationSec: number;
  date: string; // ISO string
  scoreHistory: ScoreSample[];
}

// Exercise definition stored in localStorage
export interface ExerciseDef {
  type: ExerciseType;
  label: string;
  icon: string; // lucide icon name
  description: string;
  // Which joint angle is the primary metric for rep counting
  primaryAngle: 'knee' | 'elbow' | 'hip' | 'shoulder';
  // Ideal angle range for a "good" rep (degrees)
  idealMin: number;
  idealMax: number;
  // Age-specific thresholds
  ageRules: Record<
    AgeGroup,
    {
      minAngle: number;
      maxAngle: number;
      message: string;
    }
  >;
}
