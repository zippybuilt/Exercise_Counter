import { useMemo, useState } from 'react';
import { findExercise } from '../domain/exercise.ts';
import { queueCount } from '../domain/randomizer.ts';
import { systemClock, type Clock } from '../platform/clock.ts';
import { createId, type IdFactory } from '../platform/id.ts';
import {
  getBrowserStorage,
  type KeyValueStore,
} from '../platform/storage-port.ts';
import { ConfigPanel } from './config-panel.tsx';
import { EmptyState } from './empty-state.tsx';
import { ExerciseButton } from './exercise-button.tsx';
import { RandomizerBar } from './randomizer-bar.tsx';
import { RandomizerSetup } from './randomizer-setup.tsx';
import { TimeframeSwitcher } from './timeframe-switcher.tsx';
import { UndoToast } from './undo-toast.tsx';
import { useExerciseApp } from '../app/use-exercise-app.ts';

export type AppProps = {
  store?: KeyValueStore;
  clock?: Clock;
  createId?: IdFactory;
  rng?: () => number;
};

const browserStorage = getBrowserStorage();
const defaultRng = () => Math.random();

export function App({
  store = browserStorage.store,
  clock = systemClock,
  createId: createIdProp = createId,
  rng = defaultRng,
}: AppProps) {
  const app = useExerciseApp({
    store,
    clock,
    createId: createIdProp,
    rng,
  });
  const [view, setView] = useState<'home' | 'config' | 'randomizer'>('home');
  const [startConfigWithForm, setStartConfigWithForm] = useState(false);

  const undoUnit = useMemo(() => {
    if (!app.undoNotice) {
      return null;
    }
    return (
      findExercise(app.data, app.undoNotice.entry.exerciseId)?.unit ?? null
    );
  }, [app.data, app.undoNotice]);

  return (
    <div className="min-h-dvh bg-[#f3efe6] text-stone-900">
      <main className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-5 px-4 py-6 pb-36">
        {view === 'home' ? (
          <>
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-[0.18em] text-teal-800 uppercase">
                  Exercise Counter
                </p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                  Log a set
                </h1>
              </div>
              <button
                type="button"
                data-testid="open-config"
                className="min-h-11 shrink-0 rounded-2xl border border-stone-300 bg-[#fffdf8] px-4 font-semibold text-stone-800"
                onClick={() => {
                  setStartConfigWithForm(false);
                  setView('config');
                }}
              >
                Manage
              </button>
            </header>

            <RandomizerBar
              randomizer={app.data.randomizer}
              now={app.now}
              onGo={app.startRandomizerSession}
              onStop={app.stopRandomizerSession}
              onSetup={() => setView('randomizer')}
            />

            <TimeframeSwitcher
              value={app.timeframe}
              onChange={app.setTimeframe}
            />

            {app.saveError ? (
              <p className="rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-950">
                {app.saveError}
              </p>
            ) : null}

            {!browserStorage.isPersistent && store === browserStorage.store ? (
              <p className="rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-950">
                This browser blocked local storage, so counts will not persist
                after reload.
              </p>
            ) : null}

            {app.data.exercises.length === 0 ? (
              <EmptyState
                onAdd={() => {
                  setStartConfigWithForm(true);
                  setView('config');
                }}
                onUseStarterSet={app.addStarterExercises}
              />
            ) : (
              <ul className="grid min-w-0 gap-3" data-testid="exercise-list">
                {app.data.exercises.map((exercise) => (
                  <li key={exercise.id} className="min-w-0">
                    <ExerciseButton
                      exercise={exercise}
                      total={app.totals[exercise.id] ?? 0}
                      queued={queueCount(app.data, exercise.id)}
                      timeframe={app.timeframe}
                      canUndo={app.canUndoExercise(exercise.id)}
                      onTap={() => app.tapExercise(exercise.id)}
                      onUndo={() => app.undoLatestForExercise(exercise.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}

        {view === 'config' ? (
          <ConfigPanel
            exercises={app.data.exercises}
            startWithForm={startConfigWithForm}
            onAdd={(values) => {
              const result = app.createExercise(values);
              return result.ok ? null : result.error;
            }}
            onEdit={(exerciseId, values) => {
              const result = app.editExercise(exerciseId, values);
              return result.ok ? null : result.error;
            }}
            onDelete={app.removeExercise}
            onMove={app.reorderExercise}
            onDone={() => setView('home')}
          />
        ) : null}

        {view === 'randomizer' ? (
          <RandomizerSetup
            intervalMs={app.data.randomizer.intervalMs}
            onSave={app.saveRandomizerInterval}
            onDone={() => setView('home')}
          />
        ) : null}
      </main>

      {app.undoNotice && view === 'home' ? (
        <UndoToast
          notice={app.undoNotice}
          unit={undoUnit}
          onUndo={app.undoLatestTap}
        />
      ) : null}
    </div>
  );
}
