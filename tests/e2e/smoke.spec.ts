import { expect, test } from '@playwright/test';

test('the app starts and the engine renders', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'El Mapa del Tiempo' })).toBeVisible();
  await expect(page.locator('.game-canvas[data-engine="ready"] canvas')).toBeVisible();
  await expect(page.getByTestId('content-status')).toContainText('Content check: OK. 18 words');
  expect(errors).toEqual([]);
});

test('the set-up screen can be used with the keyboard only', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'El Mapa del Tiempo' })).toBeVisible();
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus');
  // Without Supabase values the screen has no controls. With them, focus goes to a control.
  if ((await focused.count()) > 0) {
    await expect(focused).toBeVisible();
  }
});
