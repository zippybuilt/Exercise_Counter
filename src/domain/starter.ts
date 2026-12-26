import type { ExerciseInput } from './types.ts';

export const STARTER_EXERCISES: readonly ExerciseInput[] = [
  { name: 'Pushups', increment: 20, unit: 'reps' },
  { name: 'Squats', increment: 20, unit: 'reps' },
  { name: 'Sit-ups', increment: 20, unit: 'reps' },
  { name: 'Plank', increment: 1, unit: 'min' },
  { name: 'Walking', increment: 10, unit: 'min' },
];
