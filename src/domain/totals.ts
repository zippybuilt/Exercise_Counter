import { isInstantInTimeframe } from './timeframe.ts';
import type { AppData, Timeframe } from './types.ts';

export function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function totalForExercise(
  data: AppData,
  exerciseId: string,
  timeframe: Timeframe,
  now: Date,
): number {
  let total = 0;
  for (const entry of data.entries) {
    if (entry.exerciseId !== exerciseId) {
      continue;
    }
    if (!isInstantInTimeframe(entry.loggedAt, timeframe, now)) {
      continue;
    }
    total += entry.amount;
  }
  return roundAmount(total);
}

export function totalsByExercise(
  data: AppData,
  timeframe: Timeframe,
  now: Date,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const exercise of data.exercises) {
    totals[exercise.id] = 0;
  }
  for (const entry of data.entries) {
    if (!(entry.exerciseId in totals)) {
      continue;
    }
    if (!isInstantInTimeframe(entry.loggedAt, timeframe, now)) {
      continue;
    }
    totals[entry.exerciseId] = roundAmount(
      (totals[entry.exerciseId] ?? 0) + entry.amount,
    );
  }
  return totals;
}
