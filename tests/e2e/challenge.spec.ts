import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { playToDoor, screenshot, START } from './player';

/**
 * Desafío (challenge replays). A save file puts the player at the end of Zone 1.
 * A finished stop offers a challenge. The player plays it to the end, and the map
 * shows the stars of the result.
 */
const zone1 = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
  ) as { quests: { id: string; kind: string }[] }
).quests;

test('a finished quest can be played again as a challenge', async ({ page }, testInfo) => {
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
  const challenge = page.getByTestId('challenge-z1.q1-plaza');
  await expect(challenge).toBeVisible();
  await expect(challenge).toHaveAttribute('data-stars', '0');
  await screenshot(page, 'challenge-map');

  await challenge.click();
  await playToDoor(page, 200);

  await page.getByTestId('book-map').click();
  await expect(page.getByTestId('challenge-z1.q1-plaza')).toHaveAttribute('data-stars', '3');
  // A challenge is not quest progress: the stop is still done, with no new rewards.
  await expect(page.locator('.map-stops [data-quest="z1.q1-plaza"]')).toHaveAttribute(
    'data-status',
    'done',
  );
  await screenshot(page, 'challenge-stars');
  expect(errors).toEqual([]);
});
