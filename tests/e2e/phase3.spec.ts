import { expect, test } from '@playwright/test';
import { playToDoor, screenshot, START } from './player';

/**
 * Phase 3: plays all of Zone 1, from the Prologue to La Fiesta del Pueblo,
 * then checks Rosa's book (map, gallery, museum, journal, stats) and the save file.
 */
test('all of Zone 1, then the book and the save file', async ({ page }) => {
  test.setTimeout(process.env.CI ? 900_000 : 400_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  // This browser has no Spanish voice, but the game has voice files: the home shows no warning.
  await expect(page.getByTestId('no-voice')).toHaveCount(0);

  const quests = [
    'En la plaza',
    'La panadería',
    'La llave de Rosa',
    'La familia de Lucía',
    'El mercado',
    'El reloj de la plaza',
    'Una carta para Rosa',
    'La Fiesta del Pueblo',
  ];
  for (const title of quests) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    await playToDoor(page, 300);
  }
  await expect(page.locator('.door-note')).toContainText('You did all there is for now.');

  // El Mapa: all pieces, the boss done, the path to Zone 2 waits for the words.
  await page.getByTestId('book-map').click();
  const book = page.getByRole('dialog');
  await expect(book.getByTestId('map-pieces')).toContainText('7 of 7');
  await expect(book.locator('[data-quest="z1.boss-fiesta"]')).toHaveAttribute(
    'data-status',
    'done',
  );
  await expect(book.locator('.book__checks li').nth(0)).toHaveAttribute('data-ok', 'true');
  await expect(book.locator('.book__checks li').nth(1)).toHaveAttribute('data-ok', 'false');
  await expect(book.locator('.book__checks li').nth(2)).toHaveAttribute('data-ok', 'true');
  await screenshot(page, 'book-map');

  // La Galería: play the first culture lesson.
  await book.getByRole('tab', { name: 'Gallery' }).click();
  await book.locator('[data-quest="z1.c1-meninas"]').getByRole('button', { name: 'Play' }).click();
  await playToDoor(page);
  await page.getByTestId('book-gallery').click();
  await expect(page.getByRole('dialog').locator('[data-quest="z1.c1-meninas"]')).toHaveAttribute(
    'data-status',
    'done',
  );

  // El Museo: four postcards and two tool cards.
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.locator('.postcard')).toHaveCount(4);
  await expect(page.locator('.tool-card')).toHaveCount(2);
  await screenshot(page, 'book-museum');

  // The journal: write a page; it stays after a reload.
  await page.getByRole('tab', { name: 'Journal' }).click();
  const familyPage = page.locator('.journal-page[data-page="mi-familia"]');
  await familyPage.locator('textarea').fill('Tengo un hermano.');
  await familyPage.getByRole('button', { name: 'Save the page' }).click();
  await expect(familyPage.getByRole('status')).toHaveText('Saved.');
  await screenshot(page, 'book-journal');

  // Stats.
  await page.getByRole('tab', { name: 'Stats' }).click();
  await expect(page.getByTestId('days-played')).toContainText('Days in Villaluz: 1');
  await screenshot(page, 'book-stats');
  await page.keyboard.press('Escape');

  await page.waitForTimeout(500);
  await page.reload();
  await page.getByTestId('book-journal').click();
  await expect(page.locator('.journal-page[data-page="mi-familia"] textarea')).toHaveValue(
    'Tengo un hermano.',
  );
  await page.keyboard.press('Escape');

  // Save file: download it from the settings.
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const file = await download;
  const path = await file.path();
  const { readFileSync } = await import('node:fs');
  const save = JSON.parse(readFileSync(path, 'utf8')) as { questProgress: unknown[] };
  expect(save.questProgress.length).toBeGreaterThanOrEqual(10);
  expect(errors).toEqual([]);
});
