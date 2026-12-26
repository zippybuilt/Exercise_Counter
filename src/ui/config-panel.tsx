import { useState } from 'react';
import { formatIncrementLabel } from '../domain/format.ts';
import type { Exercise } from '../domain/types.ts';
import { ExerciseForm } from './exercise-form.tsx';
import {
  toFormValues,
  type ExerciseFormValues,
} from '../app/use-exercise-app.ts';

type ConfigPanelProps = {
  exercises: Exercise[];
  startWithForm?: boolean;
  onAdd: (values: ExerciseFormValues) => string | null;
  onEdit: (exerciseId: string, values: ExerciseFormValues) => string | null;
  onDelete: (exerciseId: string) => void;
  onMove: (exerciseId: string, direction: 'up' | 'down') => void;
  onDone: () => void;
};

export function ConfigPanel({
  exercises,
  startWithForm = false,
  onAdd,
  onEdit,
  onDelete,
  onMove,
  onDone,
}: ConfigPanelProps) {
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>(
    startWithForm || exercises.length === 0 ? 'add' : 'list',
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const editingExercise = exercises.find(
    (exercise) => exercise.id === editingId,
  );

  return (
    <section className="grid gap-4" data-testid="config-panel">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          Exercises
        </h1>
        <button
          type="button"
          data-testid="config-done"
          className="min-h-11 rounded-2xl bg-stone-900 px-4 font-semibold text-stone-50"
          onClick={onDone}
        >
          Done
        </button>
      </div>

      {mode === 'add' ? (
        <ExerciseForm
          title="Add exercise"
          submitLabel="Save exercise"
          initialValues={{ name: '', increment: '', unit: '' }}
          onSubmit={(values) => {
            const error = onAdd(values);
            if (!error) {
              setMode('list');
            }
            return error;
          }}
          onCancel={() => setMode(exercises.length === 0 ? 'add' : 'list')}
        />
      ) : null}

      {mode === 'edit' && editingExercise ? (
        <ExerciseForm
          title={`Edit ${editingExercise.name}`}
          submitLabel="Save changes"
          initialValues={toFormValues(editingExercise)}
          onSubmit={(values) => {
            const error = onEdit(editingExercise.id, values);
            if (!error) {
              setMode('list');
              setEditingId(null);
            }
            return error;
          }}
          onCancel={() => {
            setMode('list');
            setEditingId(null);
          }}
        />
      ) : null}

      {mode === 'list' ? (
        <>
          <button
            type="button"
            data-testid="config-add-exercise"
            className="min-h-12 rounded-2xl bg-teal-800 px-4 font-semibold text-teal-50 hover:bg-teal-900"
            onClick={() => setMode('add')}
          >
            Add exercise
          </button>
          <ul className="grid gap-3">
            {exercises.map((exercise, index) => (
              <li
                key={exercise.id}
                className="rounded-3xl border border-stone-200 bg-[#fffdf8] p-4 shadow-sm"
                data-testid={`config-exercise-${exercise.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xl font-semibold text-stone-900">
                      {exercise.name}
                    </p>
                    <p className="mt-1 text-teal-800">
                      {formatIncrementLabel(exercise.increment, exercise.unit)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="min-h-10 rounded-xl border border-stone-300 px-3 text-sm font-semibold disabled:text-stone-300"
                      onClick={() => onMove(exercise.id, 'up')}
                      disabled={index === 0}
                      aria-label={`Move ${exercise.name} up`}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="min-h-10 rounded-xl border border-stone-300 px-3 text-sm font-semibold disabled:text-stone-300"
                      onClick={() => onMove(exercise.id, 'down')}
                      disabled={index === exercises.length - 1}
                      aria-label={`Move ${exercise.name} down`}
                    >
                      Down
                    </button>
                  </div>
                </div>
                {pendingDeleteId === exercise.id ? (
                  <div className="mt-3 rounded-2xl bg-orange-50 p-3">
                    <p className="text-sm text-orange-950">
                      Delete {exercise.name} and its logged history?
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        data-testid={`confirm-delete-${exercise.id}`}
                        className="min-h-10 rounded-xl bg-orange-800 px-3 text-sm font-semibold text-white"
                        onClick={() => {
                          onDelete(exercise.id);
                          setPendingDeleteId(null);
                        }}
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        className="min-h-10 rounded-xl border border-stone-300 px-3 text-sm font-semibold"
                        onClick={() => setPendingDeleteId(null)}
                      >
                        Keep
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      data-testid={`edit-exercise-${exercise.id}`}
                      className="min-h-10 rounded-xl border border-stone-300 px-3 text-sm font-semibold"
                      onClick={() => {
                        setEditingId(exercise.id);
                        setMode('edit');
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      data-testid={`delete-exercise-${exercise.id}`}
                      className="min-h-10 rounded-xl border border-orange-200 px-3 text-sm font-semibold text-orange-900"
                      onClick={() => setPendingDeleteId(exercise.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
