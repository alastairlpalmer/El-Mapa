import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { playToDoor, screenshot, START } from './player';

/**
 * Word packs. A save file puts the player at the end of Zone 1. The map lists the
 * packs of Villaluz. The player plays one to the end, and its words are met.
 */
const zone1 = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
  ) as { quests: { id: string; kind: string }[] }
).quests;

test('the map lists word packs, and the player finishes one, and one with a chat', async ({
  page,
}, testInfo) => {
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
  const packs = page.locator('.map-packs');
  await expect(packs).toBeVisible();
  const pack = packs.locator('[data-quest="z1.v1-desayuno"]');
  await expect(pack).toHaveAttribute('data-status', 'open');
  await expect(pack).toContainText('0 of 12 words');
  await screenshot(page, 'packs-map');

  await pack.getByRole('button', { name: 'Play' }).click();
  await playToDoor(page, 300);

  await page.getByTestId('book-map').click();
  const done = page.locator('.map-packs [data-quest="z1.v1-desayuno"]');
  await expect(done).toHaveAttribute('data-status', 'done');
  await expect(done).toContainText('12 of 12 words');

  // A pack with a chat at the end: the player answers the speaker.
  const chat = page.locator('.map-packs [data-quest="z1.v51-esto-y-eso"]');
  await chat.getByRole('button', { name: 'Play' }).click();
  await playToDoor(page, 300);
  await page.getByTestId('book-map').click();
  await expect(chat).toHaveAttribute('data-status', 'done');
  expect(errors).toEqual([]);
});
