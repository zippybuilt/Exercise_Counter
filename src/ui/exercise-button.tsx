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
  queued: number;
  timeframe: Timeframe;
  canUndo: boolean;
  onTap: () => void;
  onUndo: () => void;
};

export function ExerciseButton({
  exercise,
  total,
  queued,
  timeframe,
  canUndo,
  onTap,
  onUndo,
}: ExerciseButtonProps) {
  const hasQueue = queued > 0;

  return (
    <div className="flex w-full min-w-0 overflow-hidden rounded-3xl border border-stone-200 bg-[#fffdf8] shadow-sm">
      <button
        type="button"
        data-testid={`exercise-tap-${exercise.id}`}
        className="flex min-h-24 min-w-0 flex-1 items-center justify-between gap-2 px-3 py-4 text-left transition hover:bg-teal-50/60 active:bg-teal-100 sm:gap-4 sm:px-5"
        onClick={onTap}
      >
        <span className="min-w-0 flex-1">
          <span
            className="block text-2xl font-semibold tracking-tight break-words text-stone-900 [overflow-wrap:anywhere]"
            data-testid={`exercise-name-${exercise.id}`}
          >
            {exercise.name}
          </span>
          <span className="mt-1 block text-base font-medium text-teal-800">
            {formatIncrementLabel(exercise.increment, exercise.unit)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span
            className="block text-2xl font-semibold tabular-nums text-stone-900 sm:text-3xl"
            data-testid={`exercise-total-${exercise.id}`}
          >
            {formatTotalLabel(total, exercise.unit)}
          </span>
          <span className="mt-1 block text-sm text-stone-500">
            {TIMEFRAME_CAPTIONS[timeframe]}
          </span>
        </span>
      </button>
      <div
        data-testid={`exercise-queue-${exercise.id}`}
        data-queued={hasQueue ? 'true' : 'false'}
        className={`flex min-w-11 shrink-0 items-center justify-center border-l px-2 text-lg font-semibold tabular-nums ${
          hasQueue
            ? 'border-red-700 bg-red-600 text-white'
            : 'border-stone-200 bg-stone-100 text-stone-500'
        }`}
        aria-label={`${exercise.name} queued: ${queued}`}
      >
        {queued}
      </div>
      <button
        type="button"
        data-testid={`exercise-undo-${exercise.id}`}
        className="min-w-14 shrink-0 border-l border-stone-200 px-2 text-sm font-semibold text-stone-600 enabled:hover:bg-stone-100 disabled:text-stone-300 sm:min-w-16 sm:px-3"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label={`Undo last ${exercise.name} entry`}
      >
        Undo
      </button>
    </div>
  );
}
