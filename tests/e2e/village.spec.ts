import { expect, test } from '@playwright/test';
import { installVoice, playToDoor, START } from './player';

/** The home page is a map of the village: tap a place, the character walks there, the place opens. */

test('walk to the places of the village', async ({ page }) => {
  test.setTimeout(process.env.CI ? 300_000 : 120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  const village = page.getByTestId('village');
  const walker = page.getByTestId('open-character');
  await expect(village).toBeVisible();
  // The main button has the focus, so Enter starts the best next step.
  await expect(page.locator('.door__go').first()).toBeFocused();

  // An open place: the character walks, the game says the name, and the page opens.
  const start = await walker.boundingBox();
  await page.getByTestId('book-stats').click();
  await expect(page.getByRole('dialog', { name: 'Stats' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { lastSpoken: string }).lastSpoken)).toBe(
    'la torre',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('book-stats')).toBeFocused();
  const end = await walker.boundingBox();
  expect(Math.abs((end?.x ?? 0) - (start?.x ?? 0))).toBeGreaterThan(30);

  // A second tap does not wait for the walk.
  await page.getByTestId('book-museum').dblclick();
  await expect(page.getByRole('dialog', { name: 'Museum' })).toBeVisible();
  await page.keyboard.press('Escape');

  // A closed place says what opens it.
  const post = page.locator('[data-place="post"]');
  await expect(post).toHaveAttribute('aria-disabled', 'true');
  // It is aria-disabled, so Playwright needs `force`. A player can tap it.
  await post.click({ force: true });
  await expect(page.locator('.village__says')).toContainText('Opens after');

  // The house: the hall with the things of the player, and back.
  await page.getByTestId('open-hall').click();
  await expect(village).toBeHidden();
  await page.getByTestId('leave-hall').click();
  await expect(village).toBeVisible();

  // Every place is in reach on a small phone, and nothing goes out at the sides.
  await page.setViewportSize({ width: 360, height: 640 });
  for (const place of await page.locator('.place').all()) {
    await place.scrollIntoViewIfNeeded();
    const box = await place.locator('.place__label').boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 360).toBe(true);
  }
  expect(errors).toEqual([]);
});
