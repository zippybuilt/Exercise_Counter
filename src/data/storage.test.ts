import { describe, expect, it } from 'vitest';
import { addExercise, emptyAppData } from '../domain/exercise.ts';
import { createMemoryStorage } from '../platform/storage-port.ts';
import { loadAppData, saveAppData, STORAGE_KEY } from './storage.ts';

describe('localStorage persistence', () => {
  it('returns empty data when storage is missing', () => {
    const store = createMemoryStorage();
    expect(loadAppData(store)).toEqual(emptyAppData());
  });

  it('round-trips exercises and tap history', () => {
    const store = createMemoryStorage();
    const data = addExercise(
      emptyAppData(),
      { name: 'Pushups', increment: 20, unit: 'reps' },
      'push',
    );
    data.entries.push({
      id: 'entry-1',
      exerciseId: 'push',
      amount: 20,
      loggedAt: '2026-12-26T14:00:00.000Z',
    });

    expect(saveAppData(store, data)).toBe(true);
    expect(loadAppData(store)).toEqual(data);
  });

  it('falls back to empty data when stored JSON is malformed', () => {
    const store = createMemoryStorage({ [STORAGE_KEY]: '{not json' });
    expect(loadAppData(store)).toEqual(emptyAppData());
  });

  it('falls back to empty data when the schema is invalid', () => {
    const store = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        exercises: [{ id: 'push', name: 'Pushups' }],
        entries: [],
      }),
    });
    expect(loadAppData(store)).toEqual(emptyAppData());
  });

  it('falls back to empty data when the schema version is unknown', () => {
    const store = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 99,
        exercises: [],
        entries: [],
      }),
    });
    expect(loadAppData(store)).toEqual(emptyAppData());
  });

  it('migrates schema v1 exercises and history without dropping saved data', () => {
    const store = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        exercises: [
          { id: 'push', name: 'Pushups', increment: 20, unit: 'reps' },
          { id: 'sit', name: 'Sit-ups', increment: 15, unit: 'reps' },
        ],
        entries: [
          {
            id: 'entry-1',
            exerciseId: 'push',
            amount: 20,
            loggedAt: '2026-12-26T14:00:00.000Z',
          },
          {
            id: 'entry-2',
            exerciseId: 'sit',
            amount: 15,
            loggedAt: '2026-12-26T15:00:00.000Z',
          },
        ],
      }),
    });

    const loaded = loadAppData(store);
    expect(loaded.version).toBe(2);
    expect(loaded.exercises).toEqual([
      { id: 'push', name: 'Pushups', increment: 20, unit: 'reps' },
      { id: 'sit', name: 'Sit-ups', increment: 15, unit: 'reps' },
    ]);
    expect(loaded.entries).toHaveLength(2);
    expect(loaded.entries[0]?.amount).toBe(20);
    expect(loaded.randomizer.running).toBe(false);
    expect(loaded.randomizer.queues).toEqual({});
  });
});
