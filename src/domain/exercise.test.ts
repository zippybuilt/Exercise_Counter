import { describe, expect, it } from 'vitest';
import {
  addExercise,
  deleteExercise,
  emptyAppData,
  moveExercise,
  reorderExercises,
  updateExercise,
  validateExerciseInput,
} from './exercise.ts';
import { logTap } from './entries.ts';

describe('exercise configuration', () => {
  it('requires a name and a positive increment, and allows decimals', () => {
    expect(
      validateExerciseInput({ name: '  ', increment: '20', unit: 'reps' }).ok,
    ).toBe(false);
    expect(
      validateExerciseInput({ name: 'Pushups', increment: '0', unit: '' }).ok,
    ).toBe(false);
    expect(
      validateExerciseInput({ name: 'Pushups', increment: '-2', unit: '' }).ok,
    ).toBe(false);

    const valid = validateExerciseInput({
      name: '  Plank ',
      increment: '1.5',
      unit: ' min ',
    });
    expect(valid).toEqual({
      ok: true,
      value: { name: 'Plank', increment: 1.5, unit: 'min' },
    });
  });

  it('adds, edits, reorders, and deletes exercises', () => {
    let data = emptyAppData();
    data = addExercise(
      data,
      { name: 'Pushups', increment: 20, unit: 'reps' },
      'push',
    );
    data = addExercise(
      data,
      { name: 'Squats', increment: 15, unit: 'reps' },
      'squat',
    );
    data = addExercise(
      data,
      { name: 'Plank', increment: 1, unit: 'min' },
      'plank',
    );

    data = updateExercise(data, 'squat', {
      name: 'Air squats',
      increment: 25,
      unit: 'reps',
    });
    expect(data.exercises[1]).toMatchObject({
      name: 'Air squats',
      increment: 25,
    });

    data = moveExercise(data, 'plank', 'up');
    expect(data.exercises.map((exercise) => exercise.id)).toEqual([
      'push',
      'plank',
      'squat',
    ]);

    data = reorderExercises(data, 0, 2);
    expect(data.exercises.map((exercise) => exercise.id)).toEqual([
      'plank',
      'squat',
      'push',
    ]);

    data = logTap(data, 'push', 'entry-1', new Date(2026, 11, 26, 9));
    data = deleteExercise(data, 'push');
    expect(data.exercises.map((exercise) => exercise.id)).toEqual([
      'plank',
      'squat',
    ]);
    expect(data.entries).toEqual([]);
  });

  it('does not rewrite previously logged amounts when the increment changes', () => {
    let data = addExercise(
      emptyAppData(),
      { name: 'Pushups', increment: 20, unit: 'reps' },
      'push',
    );
    data = logTap(data, 'push', 'entry-1', new Date(2026, 11, 26, 9));
    data = updateExercise(data, 'push', {
      name: 'Pushups',
      increment: 10,
      unit: 'reps',
    });
    data = logTap(data, 'push', 'entry-2', new Date(2026, 11, 26, 10));

    expect(data.entries.map((entry) => entry.amount)).toEqual([20, 10]);
  });
});
