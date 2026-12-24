import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { coreWordIds, playToDoor, screenshot, START } from './player';

/**
 * Phase 5: Zone 2 (El Camino). A save file puts the player at the end of
 * Zone 1 with the core words Known. Then the player travels on El Mapa
 * (time-travel effect) and plays all of Zone 2 to Santiago.
 */
const zone1 = JSON.parse(
  readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
) as { quests: { id: string; kind: string }[] };

interface SaveFile {
  wordProgress: {
    wordId: string;
    dueAt: string;
    stability: number;
    fsrsState: Record<string, unknown>;
  }[];
  questProgress: Record<string, unknown>[];
}

test('travel to El Camino and play Zone 2 to Santiago', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 900_000 : 420_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  // Download a real save, then mark Zone 1 done and its core words Known.
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const save = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as SaveFile;
  const template = save.wordProgress[0]!;
  const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
  save.wordProgress = coreWordIds(1).map((wordId) => ({
    ...template,
    wordId,
    stability: 10,
    dueAt: due,
    fsrsState: { ...template.fsrsState, stability: 10, due },
  }));
  const now = new Date().toISOString();
  save.questProgress = zone1.quests
    .filter((q) => q.kind !== 'culture')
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

  // Rosa's map shows the new region. Travel.
  await expect(page.getByTestId('new-region')).toContainText('El Camino');
  await page.locator('.door__go', { hasText: 'Open the map' }).click();
  const travel = page.getByRole('button', { name: 'Travel to El Camino' });
  // The way on is in view at once, not below the list of quests.
  await expect(travel).toBeInViewport();
  await travel.click();
  await expect(page.getByTestId('time-travel')).toBeVisible();
  await screenshot(page, 'time-travel');
  await expect(page.getByTestId('time-travel')).toBeHidden({ timeout: 10_000 });

  const quests = [
    'La primera etapa',
    'Las flechas amarillas',
    '¿Qué tiempo hace?',
    'Me duele el pie',
    'El plan de mañana',
    'El peregrino de 1211',
    'Santiago',
  ];
  for (const title of quests) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    if (title === 'El peregrino de 1211') {
      await page.waitForTimeout(1500);
      await screenshot(page, 'zone2-1211');
    }
    await playToDoor(page, 300);
  }
  await expect(page.locator('.door-note')).toContainText('You did all there is for now.');

  // The map shows Zone 2, the gallery has lessons 4–6, the museum the new cards.
  await page.getByTestId('book-map').click();
  await expect(page.getByTestId('map-pieces')).toContainText('6 of 6');
  await expect(page.getByTestId('regions')).toContainText('Villaluz');
  await screenshot(page, 'book-map-zone2');
  await page.getByRole('tab', { name: 'Gallery' }).click();
  await expect(page.locator('[data-quest="z2.c4-picasso"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.locator('[data-tool-card="preterito"]')).toBeVisible();
  await expect(page.locator('[data-postcard="z2.postcard-santiago"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Journal' }).click();
  await expect(page.locator('.journal-page[data-page="ayer"]')).toBeVisible();
  expect(errors).toEqual([]);
});
