import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { beat, coreWordIds, playToDoor, screenshot, START } from './player';

/**
 * Zone 3 (Toledo). A save file puts the player at the end of Zones 1 and 2
 * with their core words Known. Then the player travels on El Mapa and plays
 * all of Zone 3. Instructions are in Spanish, with the English on a tap.
 */
const zoneQuests = (zone: number) =>
  (
    JSON.parse(
      readFileSync(new URL(`../../content/zones/zone${zone}/zone.json`, import.meta.url), 'utf8'),
    ) as { quests: { id: string; kind: string }[] }
  ).quests.filter((q) => q.kind !== 'culture');

interface SaveFile {
  wordProgress: {
    wordId: string;
    dueAt: string;
    stability: number;
    fsrsState: Record<string, unknown>;
  }[];
  questProgress: Record<string, unknown>[];
}

test('travel to Toledo and play Zone 3 to the lost manuscript', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 900_000 : 420_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  // Download a real save, then mark Zones 1 and 2 done and their core words Known.
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const save = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as SaveFile;
  const template = save.wordProgress[0]!;
  const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
  save.wordProgress = [...coreWordIds(1), ...coreWordIds(2)].map((wordId) => ({
    ...template,
    wordId,
    stability: 10,
    dueAt: due,
    fsrsState: { ...template.fsrsState, stability: 10, due },
  }));
  const now = new Date().toISOString();
  save.questProgress = [...zoneQuests(1), ...zoneQuests(2)].map((q) => ({
    questId: q.id,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: now,
    updatedAt: now,
  }));
  const file = testInfo.outputPath('zone2-done.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('book-map').click();
  await expect(page.getByTestId('regions')).toContainText('Toledo');
  await page
    .getByTestId('regions')
    .getByRole('button', { name: /Toledo/ })
    .click();
  await expect(page.getByTestId('time-travel')).toBeHidden({ timeout: 10_000 });

  // Quest 1: the first task instruction is in Spanish. A tap shows the English.
  await expect(page.locator('.door-note')).toContainText('La ciudad de las tres culturas');
  await page.locator('.door__go', { hasText: 'Start' }).click();
  const row = page.locator('.task__instruction-row');
  for (let i = 0; i < 40 && !(await row.isVisible()); i += 1) await beat(page);
  await expect(row.locator('.task__instruction').first()).toHaveAttribute('lang', 'es');
  await row.getByRole('button', { name: 'Show in English' }).click();
  await expect(row.locator('.task__instruction--en')).toBeVisible();
  await screenshot(page, 'zone3-instruction');
  await playToDoor(page, 300);

  const quests = [
    'El mercado de Zocodover',
    'Gente de Toledo',
    'Así era Toledo',
    'Lo que vendrá',
    'La noche del molino',
    'El manuscrito perdido',
  ];
  for (const title of quests) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    await playToDoor(page, 300);
  }
  await expect(page.locator('.door-note')).toContainText('You did all there is for now.');

  // The gallery has lessons 7–8, the museum the new cards.
  await page.getByTestId('book-map').click();
  await page.getByRole('tab', { name: 'Gallery' }).click();
  await expect(page.locator('[data-quest="z3.c7-greco"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.locator('[data-tool-card="imperfecto"]')).toBeVisible();
  await expect(page.locator('[data-tool-card="futuro"]')).toBeVisible();
  await expect(page.locator('[data-postcard="z3.postcard-toledo"]')).toBeVisible();
  expect(errors).toEqual([]);
});
