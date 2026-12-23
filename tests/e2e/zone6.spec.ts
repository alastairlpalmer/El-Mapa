import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { beat, coreWordIds, playToDoor, screenshot, START } from './player';

/**
 * Zone 6 (El Mundo Hoy). A save file puts the player at the end of Zones 1–5
 * with their core words Known. Then the player travels on El Mapa and plays
 * all of Zone 6. Instructions are in Spanish, with the English on a tap.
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

test('travel to the World Today and play Zone 6 to the live show', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 900_000 : 420_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  // Download a real save, then mark Zones 1–5 done and their core words Known.
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const save = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as SaveFile;
  const template = save.wordProgress[0]!;
  const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
  save.wordProgress = [
    ...coreWordIds(1),
    ...coreWordIds(2),
    ...coreWordIds(3),
    ...coreWordIds(4),
    ...coreWordIds(5),
  ].map((wordId) => ({
    ...template,
    wordId,
    stability: 10,
    dueAt: due,
    fsrsState: { ...template.fsrsState, stability: 10, due },
  }));
  const now = new Date().toISOString();
  save.questProgress = [
    ...zoneQuests(1),
    ...zoneQuests(2),
    ...zoneQuests(3),
    ...zoneQuests(4),
    ...zoneQuests(5),
  ].map((q) => ({
    questId: q.id,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: now,
    updatedAt: now,
  }));
  const file = testInfo.outputPath('zone5-done.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('book-map').click();
  await expect(page.getByTestId('regions')).toContainText('El Mundo Hoy');
  await page
    .getByTestId('regions')
    .getByRole('button', { name: /El Mundo Hoy/ })
    .click();
  await expect(page.getByTestId('time-travel')).toBeHidden({ timeout: 10_000 });

  // Quest 1: the first task instruction is in Spanish. A tap shows the English.
  await expect(page.locator('.door-note')).toContainText('Radio Tiempo');
  await page.locator('.door__go', { hasText: 'Start' }).click();
  const row = page.locator('.task__instruction-row');
  for (let i = 0; i < 40 && !(await row.isVisible()); i += 1) await beat(page);
  await expect(row.locator('.task__instruction').first()).toHaveAttribute('lang', 'es');
  await row.getByRole('button', { name: 'Show in English' }).click();
  await expect(row.locator('.task__instruction--en')).toBeVisible();
  await screenshot(page, 'zone6-instruction');
  await playToDoor(page, 300);

  const quests = [
    '¿Tú o usted?',
    'Las noticias del día',
    'El Si',
    'El debate',
    'Un mensaje del Caribe',
    'En directo',
  ];
  for (const title of quests) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    await playToDoor(page, 300);
  }
  await expect(page.locator('.door-note')).toContainText('You did all there is for now.');

  // The gallery has lessons 12–14, the museum the new cards.
  await page.getByTestId('book-map').click();
  await page.getByRole('tab', { name: 'Gallery' }).click();
  await expect(page.locator('[data-quest="z6.c13-guernica"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.locator('[data-tool-card="si-clausulas"]')).toBeVisible();
  await expect(page.locator('[data-tool-card="estilo-indirecto"]')).toBeVisible();
  await expect(page.locator('[data-postcard="z6.postcard-uvas"]')).toBeVisible();
  expect(errors).toEqual([]);
});
