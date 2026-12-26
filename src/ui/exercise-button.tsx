import { formatIncrementLabel, formatTotalLabel } from '../domain/format.ts';
import type { Exercise, Timeframe } from '../domain/types.ts';

const TIMEFRAME_CAPTIONS: Record<Timeframe, string> = {
  day: 'today',
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

type ExerciseButtonProps = {
  exercise: Exercise;
  total: number;
  timeframe: Timeframe;
  canUndo: boolean;
  onTap: () => void;
  onUndo: () => void;
};

export function ExerciseButton({
  exercise,
  total,
  timeframe,
  canUndo,
  onTap,
  onUndo,
}: ExerciseButtonProps) {
  return (
    <div className="flex overflow-hidden rounded-3xl border border-stone-200 bg-[#fffdf8] shadow-sm">
      <button
        type="button"
        data-testid={`exercise-tap-${exercise.id}`}
        className="flex min-h-24 flex-1 items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-teal-50/60 active:bg-teal-100"
        onClick={onTap}
      >
        <span className="min-w-0">
          <span className="block truncate text-2xl font-semibold tracking-tight text-stone-900">
            {exercise.name}
          </span>
          <span className="mt-1 block text-base font-medium text-teal-800">
            {formatIncrementLabel(exercise.increment, exercise.unit)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span
            className="block text-3xl font-semibold tabular-nums text-stone-900"
            data-testid={`exercise-total-${exercise.id}`}
          >
            {formatTotalLabel(total, exercise.unit)}
          </span>
          <span className="mt-1 block text-sm text-stone-500">
            {TIMEFRAME_CAPTIONS[timeframe]}
          </span>
        </span>
      </button>
      <button
        type="button"
        data-testid={`exercise-undo-${exercise.id}`}
        className="min-w-16 border-l border-stone-200 px-3 text-sm font-semibold text-stone-600 enabled:hover:bg-stone-100 disabled:text-stone-300"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label={`Undo last ${exercise.name} entry`}
      >
        Undo
      </button>
    </div>
  );
}
