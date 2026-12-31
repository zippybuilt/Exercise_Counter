import { startOfLocalDay } from './timeframe.ts';
import type { AppData, RandomizerState } from './types.ts';

export const MIN_INTERVAL_MS = 60_000;
export const MAX_INTERVAL_MS = 24 * 60 * 60_000;
export const DEFAULT_INTERVAL_MS = 60 * 60_000;
export const MAX_CONSECUTIVE_PICKS = 3;

export type Rng = () => number;

export type IntervalParts = {
  hours: number;
  minutes: number;
};

export function emptyRandomizer(): RandomizerState {
  return {
    intervalMs: DEFAULT_INTERVAL_MS,
    running: false,
    sessionDate: null,
    queuesDate: null,
    lastPickAt: null,
    nextPickAt: null,
    queues: {},
    recentPicks: [],
    queueReductions: {},
  };
}

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function nextLocalMidnight(date: Date): Date {
  const start = startOfLocalDay(date);
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
}

export function isValidIntervalMs(intervalMs: number): boolean {
  return (
    Number.isInteger(intervalMs) &&
    intervalMs >= MIN_INTERVAL_MS &&
    intervalMs <= MAX_INTERVAL_MS
  );
}

export function intervalMsFromParts(parts: IntervalParts): number | null {
  if (
    !Number.isInteger(parts.hours) ||
    !Number.isInteger(parts.minutes) ||
    parts.hours < 0 ||
    parts.minutes < 0 ||
    parts.minutes > 59
  ) {
    return null;
  }
  const intervalMs = (parts.hours * 60 + parts.minutes) * 60_000;
  return isValidIntervalMs(intervalMs) ? intervalMs : null;
}

export function intervalPartsFromMs(intervalMs: number): IntervalParts {
  const totalMinutes = Math.round(intervalMs / 60_000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function queueCount(data: AppData, exerciseId: string): number {
  return data.randomizer.queues[exerciseId] ?? 0;
}

export function isMidnightStopMarker(
  nextPickAt: string | null,
  now: Date,
): boolean {
  if (!nextPickAt) {
    return false;
  }
  return Date.parse(nextPickAt) >= nextLocalMidnight(now).getTime();
}

export function pickExerciseId(
  exerciseIds: readonly string[],
  recentPicks: readonly string[],
  rng: Rng,
): string | null {
  if (exerciseIds.length === 0) {
    return null;
  }
  if (exerciseIds.length === 1) {
    return exerciseIds[0] ?? null;
  }

  let pool = [...exerciseIds];
  if (recentPicks.length >= MAX_CONSECUTIVE_PICKS) {
    const lastThree = recentPicks.slice(-MAX_CONSECUTIVE_PICKS);
    const repeated = lastThree[0];
    if (repeated && lastThree.every((exerciseId) => exerciseId === repeated)) {
      const filtered = exerciseIds.filter(
        (exerciseId) => exerciseId !== repeated,
      );
      if (filtered.length > 0) {
        pool = filtered;
      }
    }
  }

  const roll = rng();
  const unit = Number.isFinite(roll)
    ? Math.min(Math.max(roll, 0), 0.999999999)
    : 0;
  const index = Math.floor(unit * pool.length);
  return pool[index] ?? pool[0] ?? null;
}

export function syncRandomizer(data: AppData, now: Date, rng: Rng): AppData {
  const today = localDateKey(now);
  let next = data;

  if (next.randomizer.queuesDate && next.randomizer.queuesDate !== today) {
    return resetForNewDay(next, today);
  }

  if (!next.randomizer.queuesDate) {
    next = withRandomizer(next, { queuesDate: today });
  }

  if (!next.randomizer.running) {
    return next === data &&
      next.randomizer.queuesDate === data.randomizer.queuesDate
      ? data
      : next;
  }

  const midnightMs = nextLocalMidnight(now).getTime();
  let guard = 0;
  while (
    next.randomizer.running &&
    next.randomizer.nextPickAt &&
    guard < 10_000
  ) {
    guard += 1;
    const dueMs = Date.parse(next.randomizer.nextPickAt);
    if (Number.isNaN(dueMs)) {
      next = stopRandomizer(next);
      break;
    }
    if (dueMs >= midnightMs) {
      if (now.getTime() >= midnightMs) {
        return resetForNewDay(next, localDateKey(now));
      }
      break;
    }
    if (dueMs > now.getTime()) {
      break;
    }
    next = applyScheduledPick(next, new Date(dueMs), rng);
  }

  return next;
}

export function startRandomizer(data: AppData, now: Date, rng: Rng): AppData {
  let next = syncRandomizer(data, now, rng);
  if (next.randomizer.running || next.exercises.length === 0) {
    return next;
  }

  next = withRandomizer(next, {
    running: true,
    sessionDate: localDateKey(now),
    queuesDate: localDateKey(now),
  });
  next = applyPick(next, rng);
  return withRandomizer(next, {
    lastPickAt: now.toISOString(),
    nextPickAt: scheduleNextPickAt(now, next.randomizer.intervalMs),
  });
}

export function stopRandomizer(data: AppData): AppData {
  if (!data.randomizer.running && data.randomizer.nextPickAt === null) {
    return data;
  }
  return withRandomizer(data, {
    running: false,
    sessionDate: null,
    nextPickAt: null,
  });
}

export function setRandomizerInterval(
  data: AppData,
  intervalMs: number,
  now: Date,
  rng: Rng,
): AppData {
  if (
    !isValidIntervalMs(intervalMs) ||
    intervalMs === data.randomizer.intervalMs
  ) {
    return data;
  }

  if (!data.randomizer.running) {
    return withRandomizer(data, { intervalMs });
  }

  const caughtUp = syncRandomizer(data, now, rng);
  if (!caughtUp.randomizer.running) {
    return withRandomizer(caughtUp, { intervalMs });
  }

  return withRandomizer(caughtUp, {
    intervalMs,
    nextPickAt: scheduleNextPickAt(now, intervalMs),
  });
}

export function reduceQueueForTap(
  data: AppData,
  exerciseId: string,
  entryId: string,
): AppData {
  const count = queueCount(data, exerciseId);
  if (count <= 0) {
    return data;
  }
  return withRandomizer(data, {
    queues: { ...data.randomizer.queues, [exerciseId]: count - 1 },
    queueReductions: {
      ...data.randomizer.queueReductions,
      [entryId]: exerciseId,
    },
  });
}

export function restoreQueueForUndo(
  data: AppData,
  entryId: string,
  now: Date,
): AppData {
  const exerciseId = data.randomizer.queueReductions[entryId];
  if (!exerciseId) {
    return data;
  }

  const remainingReductions = Object.fromEntries(
    Object.entries(data.randomizer.queueReductions).filter(
      ([reducedEntryId]) => reducedEntryId !== entryId,
    ),
  );
  const exerciseExists = data.exercises.some(
    (exercise) => exercise.id === exerciseId,
  );
  const sameDay = data.randomizer.queuesDate === localDateKey(now);

  if (!exerciseExists || !sameDay) {
    return withRandomizer(data, { queueReductions: remainingReductions });
  }

  return withRandomizer(data, {
    queues: {
      ...data.randomizer.queues,
      [exerciseId]: queueCount(data, exerciseId) + 1,
    },
    queueReductions: remainingReductions,
  });
}

export function removeExerciseFromRandomizer(
  data: AppData,
  exerciseId: string,
): AppData {
  const queues = Object.fromEntries(
    Object.entries(data.randomizer.queues).filter(
      ([queuedExerciseId]) => queuedExerciseId !== exerciseId,
    ),
  );
  const queueReductions = Object.fromEntries(
    Object.entries(data.randomizer.queueReductions).filter(
      ([, reducedExerciseId]) => reducedExerciseId !== exerciseId,
    ),
  );
  const recentPicks = data.randomizer.recentPicks.filter(
    (pickedId) => pickedId !== exerciseId,
  );
  const next = withRandomizer(data, { queues, queueReductions, recentPicks });
  if (next.exercises.length === 0 && next.randomizer.running) {
    return stopRandomizer(next);
  }
  return next;
}

function applyScheduledPick(data: AppData, pickedAt: Date, rng: Rng): AppData {
  const picked = applyPick(data, rng);
  return withRandomizer(picked, {
    lastPickAt: pickedAt.toISOString(),
    nextPickAt: scheduleNextPickAt(pickedAt, picked.randomizer.intervalMs),
  });
}

function applyPick(data: AppData, rng: Rng): AppData {
  const exerciseIds = data.exercises.map((exercise) => exercise.id);
  const pickedId = pickExerciseId(
    exerciseIds,
    data.randomizer.recentPicks,
    rng,
  );
  if (!pickedId) {
    return stopRandomizer(data);
  }

  return withRandomizer(data, {
    queues: {
      ...data.randomizer.queues,
      [pickedId]: queueCount(data, pickedId) + 1,
    },
    recentPicks: [...data.randomizer.recentPicks, pickedId].slice(
      -MAX_CONSECUTIVE_PICKS,
    ),
  });
}

function scheduleNextPickAt(pickedAt: Date, intervalMs: number): string {
  const midnightMs = nextLocalMidnight(pickedAt).getTime();
  const candidateMs = pickedAt.getTime() + intervalMs;
  if (candidateMs >= midnightMs) {
    return new Date(midnightMs).toISOString();
  }
  return new Date(candidateMs).toISOString();
}

function resetForNewDay(data: AppData, today: string): AppData {
  return withRandomizer(data, {
    running: false,
    sessionDate: null,
    queuesDate: today,
    lastPickAt: null,
    nextPickAt: null,
    queues: {},
    recentPicks: [],
    queueReductions: {},
  });
}

function withRandomizer(
  data: AppData,
  patch: Partial<RandomizerState>,
): AppData {
  return {
    ...data,
    randomizer: {
      ...data.randomizer,
      ...patch,
    },
  };
}
