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
});
