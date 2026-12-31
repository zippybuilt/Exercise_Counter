import { emptyRandomizer, removeExerciseFromRandomizer } from './randomizer.ts';
import {
  STORAGE_SCHEMA_VERSION,
  type AppData,
  type Exercise,
  type ExerciseInput,
} from './types.ts';

export const MAX_EXERCISE_NAME_LENGTH = 40;
export const MAX_EXERCISE_UNIT_LENGTH = 12;

export type ExerciseValidationResult =
  { ok: true; value: ExerciseInput } | { ok: false; error: string };

export function emptyAppData(): AppData {
  return {
    version: STORAGE_SCHEMA_VERSION,
    exercises: [],
    entries: [],
    randomizer: emptyRandomizer(),
  };
}

export function validateExerciseInput(input: {
  name: string;
  increment: string | number;
  unit: string;
}): ExerciseValidationResult {
  const name = input.name.trim();
  if (name.length === 0) {
    return { ok: false, error: 'Enter an exercise name.' };
  }
  if (name.length > MAX_EXERCISE_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_EXERCISE_NAME_LENGTH} characters or fewer.`,
    };
  }

  const increment =
    typeof input.increment === 'number'
      ? input.increment
      : Number(input.increment.trim());
  if (!Number.isFinite(increment) || increment <= 0) {
    return { ok: false, error: 'Increment must be a positive number.' };
  }

  const unit = input.unit.trim();
  if (unit.length > MAX_EXERCISE_UNIT_LENGTH) {
    return {
      ok: false,
      error: `Unit must be ${MAX_EXERCISE_UNIT_LENGTH} characters or fewer.`,
    };
  }

  return {
    ok: true,
    value: {
      name,
      increment,
      unit: unit.length === 0 ? null : unit,
    },
  };
}

export function addExercise(
  data: AppData,
  input: ExerciseInput,
  id: string,
): AppData {
  const exercise: Exercise = { id, ...input };
  return { ...data, exercises: [...data.exercises, exercise] };
}

export function updateExercise(
  data: AppData,
  exerciseId: string,
  input: ExerciseInput,
): AppData {
  return {
    ...data,
    exercises: data.exercises.map((exercise) =>
      exercise.id === exerciseId ? { ...exercise, ...input } : exercise,
    ),
  };
}

export function deleteExercise(data: AppData, exerciseId: string): AppData {
  const withoutExercise: AppData = {
    ...data,
    exercises: data.exercises.filter((exercise) => exercise.id !== exerciseId),
    entries: data.entries.filter((entry) => entry.exerciseId !== exerciseId),
  };
  return removeExerciseFromRandomizer(withoutExercise, exerciseId);
}

export function moveExercise(
  data: AppData,
  exerciseId: string,
  direction: 'up' | 'down',
): AppData {
  const index = data.exercises.findIndex(
    (exercise) => exercise.id === exerciseId,
  );
  if (index < 0) {
    return data;
  }
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  return reorderExercises(data, index, targetIndex);
}

export function reorderExercises(
  data: AppData,
  fromIndex: number,
  toIndex: number,
): AppData {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= data.exercises.length ||
    toIndex >= data.exercises.length ||
    fromIndex === toIndex
  ) {
    return data;
  }

  const exercises = [...data.exercises];
  const [moved] = exercises.splice(fromIndex, 1);
  if (!moved) {
    return data;
  }
  exercises.splice(toIndex, 0, moved);
  return { ...data, exercises };
}

export function findExercise(
  data: AppData,
  exerciseId: string,
): Exercise | undefined {
  return data.exercises.find((exercise) => exercise.id === exerciseId);
}
