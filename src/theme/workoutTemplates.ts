import type { MuscleGroup, WorkoutTemplate } from '@/types/system';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Push',
  'Pull',
  'Legs',
  'Core',
  'Cardio',
  'Full Body',
];

/**
 * Common exercise suggestions shown inside the custom template builder
 * so creating your own sessions is fast without forcing default routines.
 */
export const EXERCISE_SUGGESTIONS: Array<{
  name: string;
  muscleGroup: MuscleGroup;
}> = [
  { name: 'Bench Press', muscleGroup: 'Push' },
  { name: 'Overhead Press', muscleGroup: 'Push' },
  { name: 'Incline DB Press', muscleGroup: 'Push' },
  { name: 'Push-Ups', muscleGroup: 'Push' },
  { name: 'Tricep Pushdown', muscleGroup: 'Push' },
  { name: 'Pull-Ups', muscleGroup: 'Pull' },
  { name: 'Lat Pulldown', muscleGroup: 'Pull' },
  { name: 'Barbell Row', muscleGroup: 'Pull' },
  { name: 'Face Pull', muscleGroup: 'Pull' },
  { name: 'Bicep Curl', muscleGroup: 'Pull' },
  { name: 'Back Squat', muscleGroup: 'Legs' },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs' },
  { name: 'Leg Press', muscleGroup: 'Legs' },
  { name: 'Walking Lunges', muscleGroup: 'Legs' },
  { name: 'Calf Raises', muscleGroup: 'Legs' },
  { name: 'Plank Hold', muscleGroup: 'Core' },
  { name: 'Hanging Knee Raise', muscleGroup: 'Core' },
  { name: 'Kettlebell Swing', muscleGroup: 'Full Body' },
  { name: 'Incline Walk', muscleGroup: 'Cardio' },
  { name: 'Running', muscleGroup: 'Cardio' },
];

/** Intentionally empty — users create, select, save & edit their own sessions. */
export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [];

export function computeSessionVolume(session: {
  exercises: Array<{ sets: Array<{ weight: number; reps: number; completed: boolean }> }>;
}): number {
  let total = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.completed && set.weight > 0 && set.reps > 0) {
        total += set.weight * set.reps;
      }
    }
  }
  return Math.round(total);
}

export function countCompletedSets(session: {
  exercises: Array<{ sets: Array<{ completed: boolean }> }>;
}): number {
  let count = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.completed) count += 1;
    }
  }
  return count;
}

export function normalizeExerciseKey(name: string): string {
  return name.trim().toLowerCase();
}
