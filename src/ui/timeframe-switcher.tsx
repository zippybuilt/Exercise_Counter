import { TIMEFRAMES, type Timeframe } from '../domain/types.ts';

const LABELS: Record<Timeframe, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  year: 'Year',
};

type TimeframeSwitcherProps = {
  value: Timeframe;
  onChange: (timeframe: Timeframe) => void;
};

export function TimeframeSwitcher({ value, onChange }: TimeframeSwitcherProps) {
  return (
    <div
      className="grid grid-cols-4 gap-1 rounded-2xl bg-stone-200/80 p-1"
      role="tablist"
      aria-label="Timeframe"
    >
      {TIMEFRAMES.map((timeframe) => {
        const selected = timeframe === value;
        return (
          <button
            key={timeframe}
            type="button"
            role="tab"
            aria-selected={selected}
            data-testid={`timeframe-${timeframe}`}
            className={`min-h-12 rounded-xl text-base font-semibold transition ${
              selected
                ? 'bg-teal-800 text-teal-50 shadow-sm'
                : 'text-stone-700 hover:bg-white/70'
            }`}
            onClick={() => onChange(timeframe)}
          >
            {LABELS[timeframe]}
          </button>
        );
      })}
    </div>
  );
}
