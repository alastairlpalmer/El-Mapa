import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { playToDoor, screenshot, START } from './player';

/**
 * Favours (side quests). A save file puts the player at the end of Zone 1.
 * The map page lists the favours of Villaluz. The player plays one to the end,
 * and the finished stops offer "Play again".
 */
const zone1 = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
  ) as { quests: { id: string; kind: string }[] }
).quests;

test('the map page lists the favours, and the player finishes one', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 600_000 : 240_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const save = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as {
    questProgress: Record<string, unknown>[];
  };
  const now = new Date().toISOString();
  save.questProgress = zone1
    .filter((q) => q.kind !== 'culture' && q.kind !== 'side')
    .map((q) => ({
      questId: q.id,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    }));
  const file = testInfo.outputPath('zone1-done.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('book-map').click();
  const favours = page.locator('.map-favours');
  await expect(favours).toBeVisible();
  await expect(favours.locator('[data-quest="z1.f1-recado"]')).toHaveAttribute(
    'data-status',
    'open',
  );
  await expect(favours.locator('[data-quest="z1.f2-perro"]')).toHaveAttribute(
    'data-status',
    'open',
  );
  await expect(
    page
      .locator('.map-stops [data-quest="z1.q1-plaza"]')
      .getByRole('button', { name: 'Play again' }),
  ).toBeVisible();
  await screenshot(page, 'favours-map');

  await favours.locator('[data-quest="z1.f2-perro"]').getByRole('button', { name: 'Play' }).click();
  await playToDoor(page, 200);

  await page.getByTestId('book-map').click();
  await expect(page.locator('.map-favours [data-quest="z1.f2-perro"]')).toHaveAttribute(
    'data-status',
    'done',
  );
  expect(errors).toEqual([]);
});
