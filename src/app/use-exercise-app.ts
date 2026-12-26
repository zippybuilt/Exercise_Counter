import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadAppData, saveAppData } from '../data/storage.ts';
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
};

export function useExerciseApp({
  store,
  clock,
  createId,
}: UseExerciseAppOptions) {
  const [data, setData] = useState<AppData>(() => loadAppData(store));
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

  useEffect(() => {
    const refreshNow = () => setNow(clock.now());
    const intervalId = window.setInterval(refreshNow, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshNow();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [clock]);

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
      const next = logTap(data, exerciseId, entryId, loggedAt);
      persist(next);
      const entry = latestEntry(next);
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
    persist(undoEntry(data, undoNotice.entry.id));
    setUndoNotice(null);
  }, [data, persist, undoNotice]);

  const undoLatestForExercise = useCallback(
    (exerciseId: string) => {
      const entry = latestEntryForExercise(data, exerciseId);
      if (!entry) {
        return;
      }
      persist(undoEntry(data, entry.id));
      if (undoNotice?.entry.id === entry.id) {
        setUndoNotice(null);
      }
    },
    [data, persist, undoNotice],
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
    let next = data;
    for (const starter of STARTER_EXERCISES) {
      next = addExercise(next, starter, createId());
    }
    persist(next);
  }, [createId, data, persist]);

  const canUndoExercise = useCallback(
    (exerciseId: string) => Boolean(latestEntryForExercise(data, exerciseId)),
    [data],
  );

  return {
    data,
    timeframe,
    setTimeframe,
    totals,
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
