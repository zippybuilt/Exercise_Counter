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

  const names = page.locator('[data-testid="exercise-list"] span.truncate');
  await expect(names.nth(0)).toHaveText('Squats');
  await expect(names.nth(1)).toHaveText('Pushups');
});

test('optional starter set is added only when requested', async ({ page }) => {
  await page.getByTestId('use-starter-set').click();
  await expect(page.getByText('Pushups')).toBeVisible();
  await expect(page.getByText('+20 reps').first()).toBeVisible();
});
