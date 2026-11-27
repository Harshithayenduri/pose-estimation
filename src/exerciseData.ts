import type { ExerciseDef, ExerciseType, AgeGroup } from './types';

// ===== Exercise database with ideal angles and age-based rules =====
// Stored in localStorage on first load, then read from there.

export const EXERCISES: Record<ExerciseType, ExerciseDef> = {
  squats: {
    type: 'squats',
    label: 'Squats',
    icon: 'Footprints',
    description: 'Lower body strength — knees, hips, and glutes',
    primaryAngle: 'knee',
    idealMin: 70,
    idealMax: 170,
    ageRules: {
      child: { minAngle: 70, maxAngle: 170, message: 'Be careful — flexible joints' },
      young: { minAngle: 80, maxAngle: 175, message: 'Full range — maintain form' },
      adult: { minAngle: 85, maxAngle: 170, message: 'Avoid deep bend' },
      senior: { minAngle: 90, maxAngle: 165, message: 'Safe range only' },
    },
  },
  pushups: {
    type: 'pushups',
    label: 'Push-ups',
    icon: 'Dumbbell',
    description: 'Upper body strength — chest, shoulders, triceps',
    primaryAngle: 'elbow',
    idealMin: 60,
    idealMax: 170,
    ageRules: {
      child: { minAngle: 70, maxAngle: 170, message: 'Be careful — flexible joints' },
      young: { minAngle: 80, maxAngle: 175, message: 'Full range — maintain form' },
      adult: { minAngle: 85, maxAngle: 170, message: 'Avoid deep bend' },
      senior: { minAngle: 90, maxAngle: 165, message: 'Safe range only' },
    },
  },
  situps: {
    type: 'situps',
    label: 'Sit-ups',
    icon: 'Activity',
    description: 'Core strength — abdominal muscles',
    primaryAngle: 'hip',
    idealMin: 60,
    idealMax: 160,
    ageRules: {
      child: { minAngle: 70, maxAngle: 160, message: 'Be careful — flexible joints' },
      young: { minAngle: 80, maxAngle: 165, message: 'Full range — maintain form' },
      adult: { minAngle: 85, maxAngle: 155, message: 'Avoid deep bend' },
      senior: { minAngle: 90, maxAngle: 150, message: 'Safe range only' },
    },
  },
  jumpingjacks: {
    type: 'jumpingjacks',
    label: 'Jumping Jacks',
    icon: 'Zap',
    description: 'Full-body cardio — arms and legs together',
    primaryAngle: 'shoulder',
    idealMin: 30,
    idealMax: 170,
    ageRules: {
      child: { minAngle: 30, maxAngle: 170, message: 'Be careful — flexible joints' },
      young: { minAngle: 40, maxAngle: 175, message: 'Full range — maintain form' },
      adult: { minAngle: 50, maxAngle: 170, message: 'Avoid deep bend' },
      senior: { minAngle: 60, maxAngle: 165, message: 'Safe range only' },
    },
  },
};

export const AGE_GROUPS: Record<
  AgeGroup,
  { label: string; range: string; description: string }
> = {
  child: { label: 'Child', range: '< 18', description: 'Flexible joints, extra care needed' },
  young: { label: 'Young Adult', range: '18-30', description: 'Peak performance range' },
  adult: { label: 'Adult', range: '31-50', description: 'Moderate intensity recommended' },
  senior: { label: 'Senior', range: '> 50', description: 'Safe, controlled movements' },
};

// ===== localStorage helpers =====

const EXERCISE_KEY = 'pefa_exercises';
const SESSION_KEY = 'pefa_sessions';

// Save exercise database to localStorage (called once on app init)
export function initExerciseDB(): void {
  try {
    const existing = localStorage.getItem(EXERCISE_KEY);
    if (!existing) {
      localStorage.setItem(EXERCISE_KEY, JSON.stringify(EXERCISES));
    }
  } catch {
    // localStorage might be unavailable — fail silently
  }
}

// Load exercise database from localStorage
export function getExerciseDB(): Record<ExerciseType, ExerciseDef> {
  try {
    const raw = localStorage.getItem(EXERCISE_KEY);
    if (raw) return JSON.parse(raw) as Record<ExerciseType, ExerciseDef>;
  } catch {
    // fall through
  }
  return EXERCISES;
}

// Save a completed session to history
export function saveSession(record: SessionRecord): void {
  try {
    const sessions = getSessions();
    sessions.push(record);
    // Keep last 50 sessions
    const trimmed = sessions.slice(-50);
    localStorage.setItem(SESSION_KEY, JSON.stringify(trimmed));
  } catch {
    // fail silently
  }
}

// Load all saved sessions
export function getSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as SessionRecord[];
  } catch {
    // fall through
  }
  return [];
}

// Clear all sessions (used by "Clear History" button)
export function clearSessions(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // fail silently
  }
}

// We need to import SessionRecord type
import type { SessionRecord } from './types';
