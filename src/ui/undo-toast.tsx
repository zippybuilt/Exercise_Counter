import { formatIncrementLabel } from '../domain/format.ts';
import type { UndoNotice } from '../app/use-exercise-app.ts';

type UndoToastProps = {
  notice: UndoNotice;
  unit: string | null;
  onUndo: () => void;
};

export function UndoToast({ notice, unit, onUndo }: UndoToastProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-4 z-20 mx-auto flex w-[min(100%-2rem,32rem)] items-center justify-between gap-3 rounded-2xl bg-stone-900 px-4 py-3 text-stone-50 shadow-lg"
      role="status"
      data-testid="undo-toast"
    >
      <p className="text-sm sm:text-base">
        Logged {formatIncrementLabel(notice.entry.amount, unit)}{' '}
        {notice.exerciseName}
      </p>
      <button
        type="button"
        data-testid="undo-toast-button"
        className="rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
        onClick={onUndo}
      >
        Undo
      </button>
    </div>
  );
}
