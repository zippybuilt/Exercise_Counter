import { describe, expect, it } from 'vitest';
import { emptyAppData } from './exercise.ts';
import { totalForExercise, totalsByExercise } from './totals.ts';
import type { AppData } from './types.ts';

function sampleData(): AppData {
  return {
    ...emptyAppData(),
    exercises: [
      { id: 'push', name: 'Pushups', increment: 20, unit: 'reps' },
      { id: 'plank', name: 'Plank', increment: 1.5, unit: 'min' },
    ],
    entries: [
      {
        id: '1',
        exerciseId: 'push',
        amount: 20,
        loggedAt: new Date(2026, 11, 26, 8).toISOString(),
      },
      {
        id: '2',
        exerciseId: 'push',
        amount: 20,
        loggedAt: new Date(2026, 11, 25, 8).toISOString(),
      },
      {
        id: '3',
        exerciseId: 'push',
        amount: 10,
        loggedAt: new Date(2026, 10, 2, 8).toISOString(),
      },
      {
        id: '4',
        exerciseId: 'plank',
        amount: 1.5,
        loggedAt: new Date(2026, 11, 26, 9).toISOString(),
      },
      {
        id: '5',
        exerciseId: 'plank',
        amount: 1.5,
        loggedAt: new Date(2026, 11, 26, 10).toISOString(),
      },
    ],
  };
}

describe('totals', () => {
  const now = new Date(2026, 11, 26, 18);

  it('sums only entries inside the selected timeframe', () => {
    const data = sampleData();
    expect(totalForExercise(data, 'push', 'day', now)).toBe(20);
    expect(totalForExercise(data, 'push', 'week', now)).toBe(40);
    expect(totalForExercise(data, 'push', 'month', now)).toBe(40);
    expect(totalForExercise(data, 'push', 'year', now)).toBe(50);
  });

  it('adds decimal amounts without leftover floating point noise', () => {
    const data = sampleData();
    expect(totalForExercise(data, 'plank', 'day', now)).toBe(3);
  });

  it('returns a total for every configured exercise', () => {
    expect(totalsByExercise(sampleData(), 'day', now)).toEqual({
      push: 20,
      plank: 3,
    });
  });
});
