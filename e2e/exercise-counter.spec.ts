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
    const undo = row.locator('[data-testid^="exercise-undo-"]');

    await tap.click();
    await expect(undo).toBeEnabled();

    for (const control of [tap, total, undo]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    }
  }
});
