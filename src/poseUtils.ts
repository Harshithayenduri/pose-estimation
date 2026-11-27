import type { Landmark, JointAngles, Feedback, AgeGroup, ExerciseDef, ExerciseType } from './types';

// ===== Pose math utilities =====
// All angle calculations use the atan2 method for robust joint angle computation.

/**
 * Calculate the angle (in degrees) at point B formed by points A-B-C.
 * Uses atan2 for accurate angle calculation regardless of orientation.
 *
 *  a = landmark A (e.g. hip)
 *  b = landmark B (e.g. knee) — the joint we're measuring
 *  c = landmark C (e.g. ankle)
 *
 * Returns angle in degrees (0-180).
 */
export function calculateAngle(a: Landmark, b: Landmark, c: Landmark): number {
  // Vectors from B to A, and B to C
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  // atan2 can give > 180, normalize
  if (angle > 180.0) angle = 360.0 - angle;
  return angle;
}

/**
 * Compute all relevant joint angles from the 33 MediaPipe landmarks.
 * MediaPipe pose landmark indices:
 *   11 = left shoulder, 12 = right shoulder
 *   13 = left elbow, 14 = right elbow
 *   15 = left wrist, 16 = right wrist
 *   23 = left hip, 24 = right hip
 *   25 = left knee, 26 = right knee
 *   27 = left ankle, 28 = right ankle
 */
export function computeJointAngles(lm: Landmark[]): JointAngles {
  return {
    leftElbow: calculateAngle(lm[11], lm[13], lm[15]),
    rightElbow: calculateAngle(lm[12], lm[14], lm[16]),
    leftShoulder: calculateAngle(lm[13], lm[11], lm[23]),
    rightShoulder: calculateAngle(lm[14], lm[12], lm[24]),
    leftHip: calculateAngle(lm[11], lm[23], lm[25]),
    rightHip: calculateAngle(lm[12], lm[24], lm[26]),
    leftKnee: calculateAngle(lm[23], lm[25], lm[27]),
    rightKnee: calculateAngle(lm[24], lm[26], lm[28]),
  };
}

/**
 * Get the primary angle for a given exercise.
 * For squats we use the average knee angle, push-ups the elbow, sit-ups the hip, etc.
 */
export function getPrimaryAngle(
  angles: JointAngles,
  primary: ExerciseDef['primaryAngle']
): number {
  switch (primary) {
    case 'knee':
      return (angles.leftKnee + angles.rightKnee) / 2;
    case 'elbow':
      return (angles.leftElbow + angles.rightElbow) / 2;
    case 'hip':
      return (angles.leftHip + angles.rightHip) / 2;
    case 'shoulder':
      return (angles.leftShoulder + angles.rightShoulder) / 2;
    default:
      return 0;
  }
}

/**
 * Technique scoring:
 *   Score = 100 - (angle_error * 0.5 + range_penalty * 0.3 + stability_penalty * 0.2)
 *
 * - angle_error: how far the primary angle is from the ideal midpoint
 * - range_penalty: penalty if angle is outside the age-specific safe range
 * - stability_penalty: penalty if the angle is jittering frame-to-frame
 */
export function calculateTechniqueScore(
  primaryAngle: number,
  exercise: ExerciseDef,
  ageGroup: AgeGroup,
  prevAngle: number | null
): number {
  const rules = exercise.ageRules[ageGroup];
  const idealMid = (exercise.idealMin + exercise.idealMax) / 2;

  // Angle error: distance from ideal midpoint (0-100 scale)
  const angleError = Math.min(100, Math.abs(primaryAngle - idealMid) * 0.8);

  // Range penalty: if outside safe range, heavy penalty
  let rangePenalty = 0;
  if (primaryAngle < rules.minAngle) {
    rangePenalty = Math.min(50, (rules.minAngle - primaryAngle) * 2);
  } else if (primaryAngle > rules.maxAngle) {
    rangePenalty = Math.min(50, (primaryAngle - rules.maxAngle) * 2);
  }

  // Stability penalty: if angle changed too much since last frame
  let stabilityPenalty = 0;
  if (prevAngle !== null) {
    const delta = Math.abs(primaryAngle - prevAngle);
    if (delta > 15) stabilityPenalty = Math.min(30, (delta - 15) * 2);
  }

  const score = 100 - (angleError * 0.5 + rangePenalty * 0.3 + stabilityPenalty * 0.2);
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Generate text feedback based on the current angle and exercise.
 */
export function generateFeedback(
  primaryAngle: number,
  exercise: ExerciseDef,
  ageGroup: AgeGroup,
  repState: 'up' | 'down'
): Feedback[] {
  const feedback: Feedback[] = [];
  const rules = exercise.ageRules[ageGroup];

  // Age-specific safety message
  feedback.push({ text: rules.message, type: 'info' });

  // Exercise-specific form feedback
  switch (exercise.type) {
    case 'squats':
      if (primaryAngle < 90 && repState === 'down') {
        feedback.push({ text: 'Go deeper', type: 'good' });
      } else if (primaryAngle > 160 && repState === 'up') {
        feedback.push({ text: 'Stand up straight', type: 'good' });
      } else if (primaryAngle > 140 && repState === 'down') {
        feedback.push({ text: 'Keep back straight', type: 'warn' });
      }
      break;
    case 'pushups':
      if (primaryAngle < 90 && repState === 'down') {
        feedback.push({ text: 'Good depth', type: 'good' });
      } else if (primaryAngle > 160 && repState === 'down') {
        feedback.push({ text: 'Go lower', type: 'warn' });
      }
      break;
    case 'situps':
      if (primaryAngle < 100 && repState === 'down') {
        feedback.push({ text: 'Crunch more', type: 'good' });
      } else if (primaryAngle > 150 && repState === 'up') {
        feedback.push({ text: 'Lift higher', type: 'warn' });
      }
      break;
    case 'jumpingjacks':
      if (primaryAngle > 120) {
        feedback.push({ text: 'Arms up', type: 'good' });
      } else if (primaryAngle < 60) {
        feedback.push({ text: 'Arms down', type: 'good' });
      }
      break;
  }

  // Range warning
  if (primaryAngle < rules.minAngle) {
    feedback.push({ text: 'Too deep — reduce range', type: 'bad' });
  } else if (primaryAngle > rules.maxAngle) {
    feedback.push({ text: 'Not enough movement', type: 'warn' });
  }

  return feedback;
}

/**
 * Check if the body (or key body parts) is visible in the frame.
 * Returns a status string for the UI.
 */
export function checkBodyVisibility(lm: Landmark[]): {
  visible: boolean;
  legsVisible: boolean;
  warning: string | null;
} {
  // Check overall visibility using key landmarks
  const keyPoints = [0, 11, 12, 23, 24]; // nose, shoulders, hips
  const avgVis =
    keyPoints.reduce((sum, i) => sum + (lm[i]?.visibility ?? 0), 0) /
    keyPoints.length;

  // Check legs
  const legPoints = [25, 26, 27, 28]; // knees, ankles
  const legVis =
    legPoints.reduce((sum, i) => sum + (lm[i]?.visibility ?? 0), 0) /
    legPoints.length;

  if (avgVis < 0.5) {
    return { visible: false, legsVisible: false, warning: 'Body not visible — Adjust camera' };
  }
  if (legVis < 0.4) {
    return { visible: true, legsVisible: false, warning: 'Legs not detected' };
  }
  return { visible: true, legsVisible: true, warning: null };
}

/**
 * Rep counting state machine.
 * For squats/situps: knee/hip angle < threshold = DOWN, > threshold = UP
 * For pushups: elbow angle < threshold = DOWN, > threshold = UP
 * For jumping jacks: shoulder angle > threshold = UP, < threshold = DOWN
 */
export function updateRepCount(
  primaryAngle: number,
  exerciseType: ExerciseType,
  state: 'up' | 'down',
  repCount: number
): { state: 'up' | 'down'; repCount: number } {
  let newState = state;
  let newCount = repCount;

  switch (exerciseType) {
    case 'squats':
    case 'situps':
      // Down when angle < 90, up when angle > 160
      if (primaryAngle < 90) newState = 'down';
      else if (primaryAngle > 160 && state === 'down') {
        newState = 'up';
        newCount++;
      }
      break;
    case 'pushups':
      // Down when elbow < 90, up when elbow > 160
      if (primaryAngle < 90) newState = 'down';
      else if (primaryAngle > 160 && state === 'down') {
        newState = 'up';
        newCount++;
      }
      break;
    case 'jumpingjacks':
      // Up when arms wide (shoulder angle > 120), down when arms close (< 60)
      if (primaryAngle > 120) newState = 'up';
      else if (primaryAngle < 60 && state === 'up') {
        newState = 'down';
        newCount++;
      }
      break;
  }

  return { state: newState, repCount: newCount };
}
