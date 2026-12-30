import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('logs taps, switches timeframes, undoes, and manages exercises', async ({
  page,
}) => {
  await expect(page.getByTestId('empty-state')).toBeVisible();

  await page.getByTestId('empty-add-exercise').click();
  await page.getByTestId('exercise-name-input').fill('Pushups');
  await page.getByTestId('exercise-increment-input').fill('20');
  await page.getByTestId('exercise-unit-input').fill('reps');
  await page.getByTestId('exercise-form-submit').click();
  await page.getByTestId('config-done').click();

  const tapButton = page.locator('[data-testid^="exercise-tap-"]', {
    hasText: 'Pushups',
  });
  const total = page.locator('[data-testid^="exercise-total-"]').first();
  await tapButton.click();
  await tapButton.click();
  await expect(total).toHaveText('40 reps');

  await page.getByTestId('timeframe-week').click();
  await expect(page.getByText('this week')).toBeVisible();
  await expect(total).toHaveText('40 reps');

  await page.getByTestId('undo-toast-button').click();
  await expect(total).toHaveText('20 reps');

  await page.getByTestId('open-config').click();
  await page.getByTestId('config-add-exercise').click();
  await page.getByTestId('exercise-name-input').fill('Squats');
  await page.getByTestId('exercise-increment-input').fill('15');
  await page.getByTestId('exercise-unit-input').fill('reps');
  await page.getByTestId('exercise-form-submit').click();
  await page.getByLabel('Move Squats up').click();
  await page.getByTestId('config-done').click();

  const names = page.locator('[data-testid^="exercise-name-"]');
  await expect(names.nth(0)).toHaveText('Squats');
  await expect(names.nth(1)).toHaveText('Pushups');
});

test('optional starter set is added only when requested', async ({ page }) => {
  await page.getByTestId('use-starter-set').click();
  await expect(page.getByText('Pushups')).toBeVisible();
  await expect(page.getByText('+20 reps').first()).toBeVisible();
});

test('keeps long exercise rows inside a 390px mobile viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const longNames = [
    'Bench Press',
    'Romanian Deadlift',
    'Romanian Deadlift With Extra Long Name!!',
  ];

  for (const name of longNames) {
    await page.getByTestId('open-config').click();
    const addButton = page.getByTestId('config-add-exercise');
    if (await addButton.isVisible()) {
      await addButton.click();
    }
    await page.getByTestId('exercise-name-input').fill(name);
    await page.getByTestId('exercise-increment-input').fill('12');
    await page.getByTestId('exercise-unit-input').fill('reps');
    await page.getByTestId('exercise-form-submit').click();
    await page.getByTestId('config-done').click();
  }

  await expect(page.getByText('Bench Press', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Romanian Deadlift', { exact: true }),
  ).toBeVisible();

  const overflow = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  const rows = page.locator('[data-testid="exercise-list"] > li');
  await expect(rows).toHaveCount(3);

  for (let index = 0; index < 3; index += 1) {
    const row = rows.nth(index);
    const tap = row.locator('[data-testid^="exercise-tap-"]');
    const total = row.locator('[data-testid^="exercise-total-"]');
    const queue = row.locator('[data-testid^="exercise-queue-"]');
    const undo = row.locator('[data-testid^="exercise-undo-"]');

    await tap.click();
    await expect(undo).toBeEnabled();

    for (const control of [tap, total, queue, undo]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    }
  }
});

test('randomizer setup, go, queue, log, undo, and stop', async ({ page }) => {
  await page.getByTestId('use-starter-set').click();
  await page.getByTestId('randomizer-setup').click();
  await page.getByTestId('randomizer-hours-input').fill('4');
  await page.getByTestId('randomizer-minutes-input').fill('0');
  await page.getByTestId('randomizer-setup-save').click();
  await expect(page.getByText('Every 4 hours')).toBeVisible();

  await page.getByTestId('randomizer-go').click();
  await expect(page.getByTestId('randomizer-stop')).toBeVisible();

  const queued = page.locator('[data-queued="true"]');
  await expect(queued).toHaveCount(1);
  await expect(queued).toHaveText('1');

  const queueTestId = await queued.getAttribute('data-testid');
  expect(queueTestId).toBeTruthy();
  const exerciseId = queueTestId!.replace('exercise-queue-', '');
  await page.getByTestId(`exercise-tap-${exerciseId}`).click();
  await expect(page.getByTestId(`exercise-queue-${exerciseId}`)).toHaveText(
    '0',
  );

  await page.getByTestId('undo-toast-button').click();
  await expect(page.getByTestId(`exercise-queue-${exerciseId}`)).toHaveText(
    '1',
  );

  await page.getByTestId('randomizer-stop').click();
  await expect(page.getByTestId('randomizer-go')).toBeVisible();
  await expect(page.getByTestId(`exercise-queue-${exerciseId}`)).toHaveText(
    '1',
  );
});

test('shows a red queue box on a 390px screen without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('randomizer-go').click();
  await expect(page.getByText('Pushups')).toBeVisible();

  const queued = page.locator('[data-queued="true"]');
  await expect(queued).toHaveCount(1);
  await expect(queued).toHaveClass(/bg-red-600/);

  const overflow = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  const box = await queued.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);

  await page.getByTestId('randomizer-setup').click();
  await expect(page.getByTestId('randomizer-setup-screen')).toBeVisible();
  const setupOverflow = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(setupOverflow.scrollWidth).toBeLessThanOrEqual(
    setupOverflow.innerWidth,
  );

  const minutes = page.getByTestId('randomizer-minutes-input');
  const minutesBox = await minutes.boundingBox();
  expect(minutesBox).not.toBeNull();
  expect(minutesBox!.x + minutesBox!.width).toBeLessThanOrEqual(390);
});
