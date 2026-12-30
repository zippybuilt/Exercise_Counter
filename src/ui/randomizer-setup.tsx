import { useState, type FormEvent } from 'react';
import {
  intervalMsFromParts,
  intervalPartsFromMs,
  MAX_INTERVAL_MS,
  MIN_INTERVAL_MS,
} from '../domain/randomizer.ts';

type RandomizerSetupProps = {
  intervalMs: number;
  onSave: (intervalMs: number) => void;
  onDone: () => void;
};

export function RandomizerSetup({
  intervalMs,
  onSave,
  onDone,
}: RandomizerSetupProps) {
  const initial = intervalPartsFromMs(intervalMs);
  const [hours, setHours] = useState(String(initial.hours));
  const [minutes, setMinutes] = useState(String(initial.minutes));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = intervalMsFromParts({
      hours: Number(hours),
      minutes: Number(minutes),
    });
    if (parsed === null) {
      setError('Choose an interval from 1 minute up to 24 hours.');
      return;
    }
    onSave(parsed);
    onDone();
  };

  return (
    <section className="grid gap-4" data-testid="randomizer-setup-screen">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          Randomizer
        </h1>
        <button
          type="button"
          data-testid="randomizer-setup-done"
          className="min-h-11 rounded-2xl bg-stone-900 px-4 font-semibold text-stone-50"
          onClick={onDone}
        >
          Done
        </button>
      </div>

      <form
        className="min-w-0 rounded-3xl border border-stone-200 bg-[#fffdf8] p-5 shadow-sm"
        onSubmit={handleSubmit}
      >
        <p className="text-stone-600">
          Pick how often the randomizer should queue one exercise. The interval
          can be anywhere from {MIN_INTERVAL_MS / 60_000} minute to{' '}
          {MAX_INTERVAL_MS / 3_600_000} hours.
        </p>
        <div className="mt-4 grid min-w-0 grid-cols-2 gap-3">
          <label className="grid min-w-0 gap-1 text-sm font-medium text-stone-700">
            Hours
            <input
              data-testid="randomizer-hours-input"
              className="min-h-12 w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"
              value={hours}
              onChange={(event) => setHours(event.target.value)}
              inputMode="numeric"
              required
            />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium text-stone-700">
            Minutes
            <input
              data-testid="randomizer-minutes-input"
              className="min-h-12 w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              inputMode="numeric"
              required
            />
          </label>
        </div>
        {error ? (
          <p className="mt-3 text-sm font-medium text-orange-800" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          data-testid="randomizer-setup-save"
          className="mt-4 min-h-12 w-full rounded-2xl bg-teal-800 px-4 font-semibold text-teal-50 hover:bg-teal-900"
        >
          Save interval
        </button>
      </form>
    </section>
  );
}
