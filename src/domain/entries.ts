import { findExercise } from './exercise.ts';
import type { AppData, TapEntry } from './types.ts';

export function logTap(
  data: AppData,
  exerciseId: string,
  entryId: string,
  loggedAt: Date,
): AppData {
  const exercise = findExercise(data, exerciseId);
  if (!exercise) {
    return data;
  }

  const entry: TapEntry = {
    id: entryId,
    exerciseId,
    amount: exercise.increment,
    loggedAt: loggedAt.toISOString(),
  };

  return { ...data, entries: [...data.entries, entry] };
}

export function undoEntry(data: AppData, entryId: string): AppData {
  return {
    ...data,
    entries: data.entries.filter((entry) => entry.id !== entryId),
  };
}

export function latestEntry(data: AppData): TapEntry | undefined {
  return data.entries.at(-1);
}

export function latestEntryForExercise(
  data: AppData,
  exerciseId: string,
): TapEntry | undefined {
  for (let index = data.entries.length - 1; index >= 0; index -= 1) {
    const entry = data.entries[index];
    if (entry?.exerciseId === exerciseId) {
      return entry;
    }
  }
  return undefined;
}
