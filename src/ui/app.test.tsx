import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../data/storage.ts';
import { createMemoryStorage } from '../platform/storage-port.ts';
import { App } from './app.tsx';

function renderApp(
  now = new Date(2026, 11, 26, 12),
  rng: () => number = () => 0,
) {
  const store = createMemoryStorage();
  let nextId = 1;
  const view = render(
    <App
      store={store}
      clock={{ now: () => now }}
      createId={() => `id-${nextId++}`}
      rng={rng}
    />,
  );
  return { store, view, user: userEvent.setup() };
}

async function addPushups(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId('empty-add-exercise'));
  await user.type(screen.getByTestId('exercise-name-input'), 'Pushups');
  await user.type(screen.getByTestId('exercise-increment-input'), '20');
  await user.type(screen.getByTestId('exercise-unit-input'), 'reps');
  await user.click(screen.getByTestId('exercise-form-submit'));
  await user.click(screen.getByTestId('config-done'));
}

describe('exercise counter app', () => {
  it('starts empty and does not write starter data until requested', () => {
    const { store } = renderApp();
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    expect(store.getItem(STORAGE_KEY)).toBeNull();
  });

  it('adds an exercise, logs taps, and updates timeframe totals', async () => {
    const { user } = renderApp();
    await addPushups(user);

    await user.click(screen.getByTestId('exercise-tap-id-1'));
    await user.click(screen.getByTestId('exercise-tap-id-1'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '40 reps',
    );

    await user.click(screen.getByTestId('timeframe-week'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '40 reps',
    );
    expect(screen.getByText('this week')).toBeInTheDocument();
  });

  it('undoes the latest tap from the toast and from the exercise row', async () => {
    const { user } = renderApp();
    await addPushups(user);

    await user.click(screen.getByTestId('exercise-tap-id-1'));
    expect(screen.getByTestId('undo-toast')).toBeInTheDocument();
    await user.click(screen.getByTestId('undo-toast-button'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '0 reps',
    );

    await user.click(screen.getByTestId('exercise-tap-id-1'));
    await user.click(screen.getByTestId('exercise-undo-id-1'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '0 reps',
    );
  });

  it('loads the optional starter set only after the user asks for it', async () => {
    const { user, store } = renderApp();
    await user.click(screen.getByTestId('use-starter-set'));
    expect(screen.getByText('Pushups')).toBeInTheDocument();
    expect(screen.getByText('Walking')).toBeInTheDocument();
    expect(store.getItem(STORAGE_KEY)).toContain('Pushups');
  });

  it('edits, reorders, and deletes exercises from the manage view', async () => {
    const { user } = renderApp();
    await user.click(screen.getByTestId('use-starter-set'));
    await user.click(screen.getByTestId('open-config'));

    await user.click(screen.getByTestId('edit-exercise-id-1'));
    const increment = screen.getByTestId('exercise-increment-input');
    await user.clear(increment);
    await user.type(increment, '10');
    await user.click(screen.getByTestId('exercise-form-submit'));

    await user.click(screen.getByLabelText('Move Squats up'));
    await user.click(screen.getByTestId('delete-exercise-id-5'));
    await user.click(screen.getByTestId('confirm-delete-id-5'));
    await user.click(screen.getByTestId('config-done'));

    const rows = screen.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Squats');
    expect(screen.getByText('+10 reps')).toBeInTheDocument();
    expect(screen.queryByText('Walking')).not.toBeInTheDocument();
  });

  it('persists taps in storage and restores them on reload', async () => {
    const store = createMemoryStorage();
    let nextId = 1;
    const clock = { now: () => new Date(2026, 11, 26, 12) };
    const createId = () => `id-${nextId++}`;
    const user = userEvent.setup();

    const first = render(
      <App store={store} clock={clock} createId={createId} />,
    );
    await addPushups(user);
    await user.click(screen.getByTestId('exercise-tap-id-1'));
    first.unmount();

    render(<App store={store} clock={clock} createId={createId} />);
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '20 reps',
    );
  });

  it('loads starter exercises on Go when the list is empty and queues the first pick', async () => {
    const { user } = renderApp();
    await user.click(screen.getByTestId('randomizer-go'));
    expect(screen.getByText('Pushups')).toBeInTheDocument();
    expect(screen.getByTestId('exercise-queue-id-1')).toHaveTextContent('1');
    expect(screen.getByTestId('exercise-queue-id-1')).toHaveAttribute(
      'data-queued',
      'true',
    );
    expect(screen.getByTestId('randomizer-stop')).toBeInTheDocument();
  });

  it('reduces a queue on tap and restores it when that tap is undone', async () => {
    const { user } = renderApp();
    await addPushups(user);
    await user.click(screen.getByTestId('randomizer-go'));
    expect(screen.getByTestId('exercise-queue-id-1')).toHaveTextContent('1');

    await user.click(screen.getByTestId('exercise-tap-id-1'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '20 reps',
    );
    expect(screen.getByTestId('exercise-queue-id-1')).toHaveTextContent('0');

    await user.click(screen.getByTestId('undo-toast-button'));
    expect(screen.getByTestId('exercise-total-id-1')).toHaveTextContent(
      '0 reps',
    );
    expect(screen.getByTestId('exercise-queue-id-1')).toHaveTextContent('1');
  });

  it('saves a randomizer interval from the setup screen', async () => {
    const { user } = renderApp();
    await user.click(screen.getByTestId('randomizer-setup'));
    await user.clear(screen.getByTestId('randomizer-hours-input'));
    await user.type(screen.getByTestId('randomizer-hours-input'), '4');
    await user.clear(screen.getByTestId('randomizer-minutes-input'));
    await user.type(screen.getByTestId('randomizer-minutes-input'), '0');
    await user.click(screen.getByTestId('randomizer-setup-save'));
    expect(screen.getByText('Every 4 hours')).toBeInTheDocument();
  });

  it('migrates saved v1 exercises and history on first load', () => {
    const store = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        exercises: [
          { id: 'push', name: 'Pushups', increment: 20, unit: 'reps' },
        ],
        entries: [
          {
            id: 'entry-1',
            exerciseId: 'push',
            amount: 20,
            loggedAt: new Date(2026, 11, 26, 9).toISOString(),
          },
        ],
      }),
    });

    render(
      <App
        store={store}
        clock={{ now: () => new Date(2026, 11, 26, 12) }}
        createId={() => 'id-new'}
        rng={() => 0}
      />,
    );

    expect(screen.getByText('Pushups')).toBeInTheDocument();
    expect(screen.getByTestId('exercise-total-push')).toHaveTextContent(
      '20 reps',
    );
    expect(store.getItem(STORAGE_KEY)).toContain('"version":2');
  });
});
