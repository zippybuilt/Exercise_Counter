import { formatIntervalLabel } from '../domain/format.ts';
import { isMidnightStopMarker } from '../domain/randomizer.ts';
import type { RandomizerState } from '../domain/types.ts';

type RandomizerBarProps = {
  randomizer: RandomizerState;
  now: Date;
  onGo: () => void;
  onStop: () => void;
  onSetup: () => void;
};

export function RandomizerBar({
  randomizer,
  now,
  onGo,
  onStop,
  onSetup,
}: RandomizerBarProps) {
  const running = randomizer.running;
  const status = running
    ? nextPickLabel(randomizer, now)
    : 'Randomizer stopped';

  return (
    <section
      className="grid min-w-0 gap-3 rounded-3xl border border-stone-200 bg-[#fffdf8] p-4 shadow-sm"
      data-testid="randomizer-bar"
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          data-testid={running ? 'randomizer-stop' : 'randomizer-go'}
          className={`min-h-12 min-w-20 shrink-0 rounded-2xl px-4 font-semibold ${
            running
              ? 'bg-stone-900 text-stone-50'
              : 'bg-teal-800 text-teal-50 hover:bg-teal-900'
          }`}
          onClick={running ? onStop : onGo}
        >
          {running ? 'Stop' : 'Go'}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-stone-800">
            Every {formatIntervalLabel(randomizer.intervalMs)}
          </p>
          <p
            className="truncate text-sm text-stone-500"
            data-testid="randomizer-status"
          >
            {status}
          </p>
        </div>
        <button
          type="button"
          data-testid="randomizer-setup"
          className="min-h-12 shrink-0 rounded-2xl border border-stone-300 px-3 text-sm font-semibold text-stone-800"
          onClick={onSetup}
        >
          Setup
        </button>
      </div>
    </section>
  );
}

function nextPickLabel(randomizer: RandomizerState, now: Date): string {
  if (!randomizer.nextPickAt) {
    return 'Randomizer running';
  }
  if (isMidnightStopMarker(randomizer.nextPickAt, now)) {
    return 'Stops at midnight';
  }
  const next = new Date(randomizer.nextPickAt);
  if (Number.isNaN(next.getTime())) {
    return 'Randomizer running';
  }
  return `Next pick ${next.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}
