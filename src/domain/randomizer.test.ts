import { describe, expect, it } from 'vitest';
import { logTap, undoEntry } from './entries.ts';
import { addExercise, emptyAppData } from './exercise.ts';
import {
  pickExerciseId,
  queueCount,
  reduceQueueForTap,
  restoreQueueForUndo,
  setRandomizerInterval,
  startRandomizer,
  stopRandomizer,
  syncRandomizer,
} from './randomizer.ts';
import { totalForExercise } from './totals.ts';
import type { AppData } from './types.ts';

function sequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}

function withExercises(
  exercises: Array<{
    id: string;
    name: string;
    increment: number;
    unit: string | null;
  }>,
): AppData {
  let data = emptyAppData();
  for (const exercise of exercises) {
    data = addExercise(
      data,
      {
        name: exercise.name,
        increment: exercise.increment,
        unit: exercise.unit,
      },
      exercise.id,
    );
  }
  return data;
}

const ownerExercises = [
  { id: 'push', name: '30 Pushups', increment: 30, unit: 'reps' },
  { id: 'sit', name: '20 Situps', increment: 20, unit: 'reps' },
  { id: 'super', name: '1 min Superman', increment: 1, unit: 'min' },
];

describe('randomizer picks', () => {
  it('never picks the same exercise more than three times in a row', () => {
    const ids = ['push', 'sit', 'super'];
    expect(pickExerciseId(ids, ['push', 'push', 'push'], () => 0)).toBe('sit');
    expect(pickExerciseId(ids, ['push', 'push'], () => 0)).toBe('push');
  });

  it('ignores the three-in-a-row limit when only one exercise exists', () => {
    expect(pickExerciseId(['push'], ['push', 'push', 'push'], () => 0)).toBe(
      'push',
    );
  });
});

describe('owner randomizer example', () => {
  it('queues the day, logs freely, and stops at midnight without a midnight pick', () => {
    let data = withExercises(ownerExercises);
    data = setRandomizerInterval(
      data,
      4 * 60 * 60_000,
      new Date(2026, 11, 26, 8),
      () => 0,
    );

    const rng = sequenceRng([0, 0, 0.7, 0.4]);
    const eightAm = new Date(2026, 11, 26, 8);
    data = startRandomizer(data, eightAm, rng);
    expect(data.randomizer.running).toBe(true);
    expect(queueCount(data, 'push')).toBe(1);
    expect(queueCount(data, 'sit')).toBe(0);
    expect(queueCount(data, 'super')).toBe(0);

    data = logTap(data, 'push', 'log-8am', eightAm);
    data = reduceQueueForTap(data, 'push', 'log-8am');
    expect(queueCount(data, 'push')).toBe(0);
    expect(totalForExercise(data, 'push', 'day', eightAm)).toBe(30);

    const noon = new Date(2026, 11, 26, 12);
    data = syncRandomizer(data, noon, rng);
    expect(queueCount(data, 'push')).toBe(1);

    const fourPm = new Date(2026, 11, 26, 16);
    data = syncRandomizer(data, fourPm, rng);
    expect(queueCount(data, 'super')).toBe(1);

    const eightPm = new Date(2026, 11, 26, 20);
    data = syncRandomizer(data, eightPm, rng);
    expect(queueCount(data, 'push')).toBe(1);
    expect(queueCount(data, 'sit')).toBe(1);
    expect(queueCount(data, 'super')).toBe(1);
    expect(data.randomizer.running).toBe(true);

    const elevenPm = new Date(2026, 11, 26, 23);
    data = logTap(data, 'push', 'log-push-11', elevenPm);
    data = reduceQueueForTap(data, 'push', 'log-push-11');
    data = logTap(data, 'sit', 'log-sit-11', elevenPm);
    data = reduceQueueForTap(data, 'sit', 'log-sit-11');
    data = logTap(data, 'super', 'log-super-11', elevenPm);
    data = reduceQueueForTap(data, 'super', 'log-super-11');
    expect(queueCount(data, 'push')).toBe(0);
    expect(queueCount(data, 'sit')).toBe(0);
    expect(queueCount(data, 'super')).toBe(0);
    expect(totalForExercise(data, 'push', 'day', elevenPm)).toBe(60);
    expect(totalForExercise(data, 'sit', 'day', elevenPm)).toBe(20);
    expect(totalForExercise(data, 'super', 'day', elevenPm)).toBe(1);

    const midnight = new Date(2026, 11, 27, 0);
    data = syncRandomizer(data, midnight, rng);
    expect(data.randomizer.running).toBe(false);
    expect(queueCount(data, 'push')).toBe(0);
    expect(queueCount(data, 'sit')).toBe(0);
    expect(queueCount(data, 'super')).toBe(0);
    expect(data.randomizer.recentPicks).toEqual([]);
    expect(totalForExercise(data, 'push', 'day', midnight)).toBe(0);
    expect(
      totalForExercise(data, 'push', 'day', new Date(2026, 11, 26, 23, 59)),
    ).toBe(60);

    const afterMidnight = syncRandomizer(
      data,
      new Date(2026, 11, 27, 0, 1),
      rng,
    );
    expect(afterMidnight.randomizer.running).toBe(false);
    expect(queueCount(afterMidnight, 'push')).toBe(0);
  });
});

describe('randomizer schedule and queues', () => {
  it('fills missed picks on the original schedule when the app reopens', () => {
    let data = withExercises(ownerExercises);
    data = setRandomizerInterval(
      data,
      4 * 60 * 60_000,
      new Date(2026, 11, 26, 8),
      () => 0,
    );
    const rng = sequenceRng([0, 0.4, 0.7]);
    data = startRandomizer(data, new Date(2026, 11, 26, 8), rng);
    expect(queueCount(data, 'push')).toBe(1);

    data = syncRandomizer(data, new Date(2026, 11, 26, 17), rng);
    expect(queueCount(data, 'push')).toBe(1);
    expect(queueCount(data, 'sit')).toBe(1);
    expect(queueCount(data, 'super')).toBe(1);
    expect(data.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 26, 20).toISOString(),
    );
  });

  it('clears queues and stops if midnight passed while the app was closed', () => {
    let data = withExercises(ownerExercises);
    data = startRandomizer(data, new Date(2026, 11, 26, 8), () => 0);
    expect(queueCount(data, 'push')).toBe(1);

    data = syncRandomizer(data, new Date(2026, 11, 27, 9), () => 0);
    expect(data.randomizer.running).toBe(false);
    expect(queueCount(data, 'push')).toBe(0);
    expect(data.entries).toEqual([]);
  });

  it('does not pick at midnight even when a pick would land then', () => {
    let data = withExercises(ownerExercises);
    data = setRandomizerInterval(
      data,
      60 * 60_000,
      new Date(2026, 11, 26, 23),
      () => 0,
    );
    data = startRandomizer(data, new Date(2026, 11, 26, 23), () => 0);
    expect(queueCount(data, 'push')).toBe(1);
    expect(data.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 27, 0).toISOString(),
    );

    data = syncRandomizer(data, new Date(2026, 11, 27, 0), () => 0.9);
    expect(data.randomizer.running).toBe(false);
    expect(queueCount(data, 'push')).toBe(0);
    expect(queueCount(data, 'sit')).toBe(0);
    expect(queueCount(data, 'super')).toBe(0);
  });

  it('keeps queues on Stop and starts a new immediate pick on the next Go', () => {
    let data = withExercises(ownerExercises);
    data = startRandomizer(data, new Date(2026, 11, 26, 8), () => 0);
    data = stopRandomizer(data);
    expect(data.randomizer.running).toBe(false);
    expect(queueCount(data, 'push')).toBe(1);

    data = startRandomizer(data, new Date(2026, 11, 26, 9), () => 0.5);
    expect(data.randomizer.running).toBe(true);
    expect(queueCount(data, 'push')).toBe(1);
    expect(queueCount(data, 'sit')).toBe(1);
  });

  it('lets exercises with an empty queue still be logged, and never drops below zero', () => {
    let data = withExercises(ownerExercises);
    data = logTap(data, 'sit', 'free-log', new Date(2026, 11, 26, 10));
    data = reduceQueueForTap(data, 'sit', 'free-log');
    expect(queueCount(data, 'sit')).toBe(0);
    expect(
      totalForExercise(data, 'sit', 'day', new Date(2026, 11, 26, 10)),
    ).toBe(20);
  });

  it('puts a reduced pick back in the queue when that tap is undone', () => {
    let data = withExercises(ownerExercises);
    const now = new Date(2026, 11, 26, 8);
    data = startRandomizer(data, now, () => 0);
    data = logTap(data, 'push', 'queued-log', now);
    data = reduceQueueForTap(data, 'push', 'queued-log');
    expect(queueCount(data, 'push')).toBe(0);

    data = undoEntry(data, 'queued-log');
    data = restoreQueueForUndo(data, 'queued-log', now);
    expect(queueCount(data, 'push')).toBe(1);
    expect(data.entries).toEqual([]);
  });

  it('does not restore a queue pick after midnight has cleared the queues', () => {
    let data = withExercises(ownerExercises);
    const evening = new Date(2026, 11, 26, 20);
    data = startRandomizer(data, evening, () => 0);
    data = logTap(data, 'push', 'queued-log', evening);
    data = reduceQueueForTap(data, 'push', 'queued-log');

    const morning = new Date(2026, 11, 27, 8);
    data = syncRandomizer(data, morning, () => 0);
    data = undoEntry(data, 'queued-log');
    data = restoreQueueForUndo(data, 'queued-log', morning);
    expect(queueCount(data, 'push')).toBe(0);
  });

  it('starts a changed interval from the save time without backfilling elapsed picks', () => {
    let data = withExercises(ownerExercises);
    data = setRandomizerInterval(
      data,
      4 * 60 * 60_000,
      new Date(2026, 11, 26, 8),
      () => 0,
    );
    data = startRandomizer(data, new Date(2026, 11, 26, 8), () => 0);
    expect(queueCount(data, 'push')).toBe(1);
    expect(data.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 26, 12).toISOString(),
    );

    const savedAt = new Date(2026, 11, 26, 9);
    data = setRandomizerInterval(data, 10 * 60_000, savedAt, () => 0.5);
    expect(
      queueCount(data, 'push') +
        queueCount(data, 'sit') +
        queueCount(data, 'super'),
    ).toBe(1);
    expect(data.randomizer.intervalMs).toBe(10 * 60_000);
    expect(data.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 26, 9, 10).toISOString(),
    );

    const unchanged = setRandomizerInterval(
      data,
      10 * 60_000,
      new Date(2026, 11, 26, 9, 5),
      () => 0,
    );
    expect(unchanged).toBe(data);
    expect(unchanged.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 26, 9, 10).toISOString(),
    );
  });

  it('applies picks already due under the old interval before restarting a changed interval', () => {
    let data = withExercises(ownerExercises);
    data = setRandomizerInterval(
      data,
      60 * 60_000,
      new Date(2026, 11, 26, 8),
      () => 0,
    );
    const rng = sequenceRng([0, 0.4, 0.7]);
    data = startRandomizer(data, new Date(2026, 11, 26, 8), rng);
    expect(queueCount(data, 'push')).toBe(1);

    const savedAt = new Date(2026, 11, 26, 10, 30);
    data = setRandomizerInterval(data, 10 * 60_000, savedAt, rng);
    expect(queueCount(data, 'push')).toBe(1);
    expect(queueCount(data, 'sit')).toBe(1);
    expect(queueCount(data, 'super')).toBe(1);
    expect(data.randomizer.nextPickAt).toBe(
      new Date(2026, 11, 26, 10, 40).toISOString(),
    );
  });

  it('resets leftover queues at midnight even if the randomizer was already stopped', () => {
    let data = withExercises(ownerExercises);
    data = startRandomizer(data, new Date(2026, 11, 26, 8), () => 0);
    data = stopRandomizer(data);
    expect(queueCount(data, 'push')).toBe(1);

    data = syncRandomizer(data, new Date(2026, 11, 27, 0), () => 0);
    expect(queueCount(data, 'push')).toBe(0);
    expect(data.randomizer.running).toBe(false);
  });
});
