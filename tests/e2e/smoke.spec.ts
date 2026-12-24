import { expect, test } from '@playwright/test';

test('the app starts at the front door and the engine renders', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'El Mapa del Tiempo' })).toBeVisible();
  await expect(page.locator('.game-canvas[data-engine="ready"] canvas')).toBeVisible();
  // The door in the scene is a "Start" button too, and it comes first in the page. The panel's button has the focus.
  await expect(page.locator('.scene-hotspot[data-object-id="outside.puerta"]')).toBeVisible();
  await expect(page.locator('.door__go', { hasText: 'Start' })).toBeFocused();
  expect(errors).toEqual([]);
});

test('the settings panel opens, shows the size of the game, and closes with Escape', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to the game' })).toBeFocused();
  await expect(page.getByTestId('content-status')).toContainText(
    /\d+ words and \d+ quests in the game\./,
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('a comfort setting changes the page at once', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page
    .getByRole('group', { name: 'High contrast' })
    .getByRole('button', { name: 'On' })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await page
    .getByRole('group', { name: 'Text size' })
    .getByRole('button', { name: 'Large' })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
});
