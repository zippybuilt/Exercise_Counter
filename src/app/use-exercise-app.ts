import { useCallback, useEffect, useMemo, useState } from 'react';
import { readAppData, saveAppData } from '../data/storage.ts';
import {
  latestEntry,
  latestEntryForExercise,
  logTap,
  undoEntry,
} from '../domain/entries.ts';
import {
  addExercise,
  deleteExercise,
  moveExercise,
  updateExercise,
  validateExerciseInput,
} from '../domain/exercise.ts';
import {
  reduceQueueForTap,
  restoreQueueForUndo,
  setRandomizerInterval,
  startRandomizer,
  stopRandomizer,
  syncRandomizer,
  type Rng,
} from '../domain/randomizer.ts';
import { STARTER_EXERCISES } from '../domain/starter.ts';
import { totalsByExercise } from '../domain/totals.ts';
import type {
  AppData,
  ExerciseInput,
  TapEntry,
  Timeframe,
} from '../domain/types.ts';
import type { Clock } from '../platform/clock.ts';
import type { IdFactory } from '../platform/id.ts';
import type { KeyValueStore } from '../platform/storage-port.ts';

export type UndoNotice = {
  entry: TapEntry;
  exerciseName: string;
};

type UseExerciseAppOptions = {
  store: KeyValueStore;
  clock: Clock;
  createId: IdFactory;
  rng: Rng;
};

function hydrateAppData(store: KeyValueStore, clock: Clock, rng: Rng): AppData {
  const loaded = readAppData(store);
  const synced = syncRandomizer(loaded.data, clock.now(), rng);
  if (loaded.valid && (loaded.migratedFromV1 || synced !== loaded.data)) {
    saveAppData(store, synced);
  }
  return synced;
}

export function useExerciseApp({
  store,
  clock,
  createId,
  rng,
}: UseExerciseAppOptions) {
  const [data, setData] = useState<AppData>(() =>
    hydrateAppData(store, clock, rng),
  );
  const [timeframe, setTimeframe] = useState<Timeframe>('day');
  const [now, setNow] = useState(() => clock.now());
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const persist = useCallback(
    (next: AppData) => {
      setData(next);
      const saved = saveAppData(store, next);
      setSaveError(
        saved ? null : 'Could not save to this device. Changes may be lost.',
      );
    },
    [store],
  );

  const syncToNow = useCallback(() => {
    const current = clock.now();
    setNow(current);
    setData((previous) => {
      const synced = syncRandomizer(previous, current, rng);
      if (synced !== previous) {
        const saved = saveAppData(store, synced);
        setSaveError(
          saved ? null : 'Could not save to this device. Changes may be lost.',
        );
      }
      return synced;
    });
  }, [clock, rng, store]);

  useEffect(() => {
    const intervalId = window.setInterval(syncToNow, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncToNow();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [syncToNow]);

  useEffect(() => {
    const nextEventMs = nextRandomizerEventMs(data, now);
    if (nextEventMs === null) {
      return;
    }
    const delay = Math.max(0, nextEventMs - clock.now().getTime());
    const timeoutId = window.setTimeout(syncToNow, delay);
    return () => window.clearTimeout(timeoutId);
  }, [clock, data, now, syncToNow]);

  useEffect(() => {
    if (!undoNotice) {
      return;
    }
    const timeoutId = window.setTimeout(() => setUndoNotice(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [undoNotice]);

  const totals = useMemo(
    () => totalsByExercise(data, timeframe, now),
    [data, timeframe, now],
  );

  const tapExercise = useCallback(
    (exerciseId: string) => {
      const exercise = data.exercises.find((item) => item.id === exerciseId);
      if (!exercise) {
        return;
      }
      const entryId = createId();
      const loggedAt = clock.now();
      const logged = logTap(data, exerciseId, entryId, loggedAt);
      persist(reduceQueueForTap(logged, exerciseId, entryId));
      const entry = latestEntry(logged);
      if (entry) {
        setUndoNotice({ entry, exerciseName: exercise.name });
      }
      setNow(loggedAt);
    },
    [clock, createId, data, persist],
  );

  const undoLatestTap = useCallback(() => {
    if (!undoNotice) {
      return;
    }
    const undone = undoEntry(data, undoNotice.entry.id);
    persist(restoreQueueForUndo(undone, undoNotice.entry.id, clock.now()));
    setUndoNotice(null);
  }, [clock, data, persist, undoNotice]);

  const undoLatestForExercise = useCallback(
    (exerciseId: string) => {
      const entry = latestEntryForExercise(data, exerciseId);
      if (!entry) {
        return;
      }
      const undone = undoEntry(data, entry.id);
      persist(restoreQueueForUndo(undone, entry.id, clock.now()));
      if (undoNotice?.entry.id === entry.id) {
        setUndoNotice(null);
      }
    },
    [clock, data, persist, undoNotice],
  );

  const createExercise = useCallback(
    (input: { name: string; increment: string; unit: string }) => {
      const validated = validateExerciseInput(input);
      if (!validated.ok) {
        return validated;
      }
      persist(addExercise(data, validated.value, createId()));
      return validated;
    },
    [createId, data, persist],
  );

  const editExercise = useCallback(
    (
      exerciseId: string,
      input: { name: string; increment: string; unit: string },
    ) => {
      const validated = validateExerciseInput(input);
      if (!validated.ok) {
        return validated;
      }
      persist(updateExercise(data, exerciseId, validated.value));
      return validated;
    },
    [data, persist],
  );

  const removeExercise = useCallback(
    (exerciseId: string) => {
      persist(deleteExercise(data, exerciseId));
      if (undoNotice?.entry.exerciseId === exerciseId) {
        setUndoNotice(null);
      }
    },
    [data, persist, undoNotice],
  );

  const reorderExercise = useCallback(
    (exerciseId: string, direction: 'up' | 'down') => {
      persist(moveExercise(data, exerciseId, direction));
    },
    [data, persist],
  );

  const addStarterExercises = useCallback(() => {
    if (data.exercises.length > 0) {
      return;
    }
    persist(withStarterExercises(data, createId));
  }, [createId, data, persist]);

  const startRandomizerSession = useCallback(() => {
    const startedAt = clock.now();
    let next =
      data.exercises.length === 0 ? withStarterExercises(data, createId) : data;
    next = startRandomizer(next, startedAt, rng);
    persist(next);
    setNow(startedAt);
  }, [clock, createId, data, persist, rng]);

  const stopRandomizerSession = useCallback(() => {
    persist(stopRandomizer(data));
  }, [data, persist]);

  const saveRandomizerInterval = useCallback(
    (intervalMs: number) => {
      persist(setRandomizerInterval(data, intervalMs, clock.now(), rng));
    },
    [clock, data, persist, rng],
  );

  const canUndoExercise = useCallback(
    (exerciseId: string) => Boolean(latestEntryForExercise(data, exerciseId)),
    [data],
  );

  return {
    data,
    timeframe,
    setTimeframe,
    totals,
    now,
    undoNotice,
    saveError,
    tapExercise,
    undoLatestTap,
    undoLatestForExercise,
    createExercise,
    editExercise,
    removeExercise,
    reorderExercise,
    addStarterExercises,
    startRandomizerSession,
    stopRandomizerSession,
    saveRandomizerInterval,
    canUndoExercise,
  };
}

export type ExerciseFormValues = {
  name: string;
  increment: string;
  unit: string;
};

export function toFormValues(input: ExerciseInput): ExerciseFormValues {
  return {
    name: input.name,
    increment: String(input.increment),
    unit: input.unit ?? '',
  };
}

function withStarterExercises(data: AppData, createId: IdFactory): AppData {
  let next = data;
  for (const starter of STARTER_EXERCISES) {
    next = addExercise(next, starter, createId());
  }
  return next;
}

function nextRandomizerEventMs(data: AppData, now: Date): number | null {
  if (data.randomizer.running && data.randomizer.nextPickAt) {
    const nextPickMs = Date.parse(data.randomizer.nextPickAt);
    if (!Number.isNaN(nextPickMs)) {
      return nextPickMs;
    }
  }

  if (data.randomizer.queuesDate) {
    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    ).getTime();
    const hasQueue = Object.values(data.randomizer.queues).some(
      (count) => count > 0,
    );
    if (data.randomizer.running || hasQueue) {
      return midnight;
    }
  }

  return null;
}
