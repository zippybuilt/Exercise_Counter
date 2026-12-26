import { useState, type FormEvent } from 'react';
import type { ExerciseFormValues } from '../app/use-exercise-app.ts';

type ExerciseFormProps = {
  title: string;
  submitLabel: string;
  initialValues: ExerciseFormValues;
  onSubmit: (values: ExerciseFormValues) => string | null;
  onCancel: () => void;
};

const EMPTY_VALUES: ExerciseFormValues = {
  name: '',
  increment: '',
  unit: '',
};

export function ExerciseForm({
  title,
  submitLabel,
  initialValues,
  onSubmit,
  onCancel,
}: ExerciseFormProps) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const message = onSubmit(values);
    if (message) {
      setError(message);
      return;
    }
    setValues(EMPTY_VALUES);
    setError(null);
  };

  return (
    <form
      className="rounded-3xl border border-stone-200 bg-[#fffdf8] p-5 shadow-sm"
      onSubmit={handleSubmit}
      data-testid="exercise-form"
    >
      <h2 className="text-xl font-semibold text-stone-900">{title}</h2>
      <div className="mt-4 grid gap-3">
        <label className="grid gap-1 text-sm font-medium text-stone-700">
          Name
          <input
            data-testid="exercise-name-input"
            className="min-h-12 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"
            value={values.name}
            onChange={(event) =>
              setValues((current) => ({ ...current, name: event.target.value }))
            }
            autoComplete="off"
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-stone-700">
          Increment
          <input
            data-testid="exercise-increment-input"
            className="min-h-12 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"
            value={values.increment}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                increment: event.target.value,
              }))
            }
            inputMode="decimal"
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-stone-700">
          Unit <span className="font-normal text-stone-500">(optional)</span>
          <input
            data-testid="exercise-unit-input"
            className="min-h-12 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"
            value={values.unit}
            onChange={(event) =>
              setValues((current) => ({ ...current, unit: event.target.value }))
            }
            placeholder="reps, min, sec"
            autoComplete="off"
          />
        </label>
      </div>
      {error ? (
        <p className="mt-3 text-sm font-medium text-orange-800" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          data-testid="exercise-form-submit"
          className="min-h-12 flex-1 rounded-2xl bg-teal-800 px-4 font-semibold text-teal-50 hover:bg-teal-900"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          className="min-h-12 rounded-2xl border border-stone-300 px-4 font-semibold text-stone-700 hover:bg-stone-50"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
