import { describe, expect, it } from 'vitest';
import {
  latestEntry,
  latestEntryForExercise,
  logTap,
  undoEntry,
} from './entries.ts';
import { addExercise, emptyAppData } from './exercise.ts';
import { totalForExercise } from './totals.ts';

describe('tap logging and undo', () => {
  it('logs the current increment and can undo the latest entry', () => {
    let data = addExercise(
      emptyAppData(),
      { name: 'Pushups', increment: 20, unit: 'reps' },
      'push',
    );
    data = logTap(data, 'push', 'a', new Date(2026, 11, 26, 9));
    data = logTap(data, 'push', 'b', new Date(2026, 11, 26, 10));

    expect(
      totalForExercise(data, 'push', 'day', new Date(2026, 11, 26, 12)),
    ).toBe(40);
    expect(latestEntry(data)?.id).toBe('b');

    data = undoEntry(data, 'b');
    expect(
      totalForExercise(data, 'push', 'day', new Date(2026, 11, 26, 12)),
    ).toBe(20);
    expect(latestEntryForExercise(data, 'push')?.id).toBe('a');
  });

  it('ignores taps for unknown exercises', () => {
    const data = logTap(
      emptyAppData(),
      'missing',
      'a',
      new Date(2026, 11, 26, 9),
    );
    expect(data.entries).toEqual([]);
  });
});
