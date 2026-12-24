import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { beat, coreWordIds, playToDoor, screenshot, START } from './player';

/**
 * Zone 7 (La Otra Cara, Cádiz 1812). A save file puts the player at the end of Zones 1–6
 * with their core words Known. Then the player travels on El Mapa and plays
 * all of Zone 7. Instructions are in Spanish only (no tap for English).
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

test('travel to Cádiz and play Zone 7 to the Constitution', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 900_000 : 420_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  // Download a real save, then mark Zones 1–6 done and their core words Known.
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
    ...coreWordIds(6),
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
    ...zoneQuests(6),
  ].map((q) => ({
    questId: q.id,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: now,
    updatedAt: now,
  }));
  const file = testInfo.outputPath('zone6-done.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('book-map').click();
  await expect(page.getByTestId('regions')).toContainText('La Otra Cara');
  await page
    .getByTestId('regions')
    .getByRole('button', { name: /La Otra Cara/ })
    .click();
  await expect(page.getByTestId('time-travel')).toBeHidden({ timeout: 10_000 });

  // Quest 1: the first task instruction is in Spanish, with no English.
  await expect(page.locator('.door-note')).toContainText('La otra cara del mapa');
  await page.locator('.door__go', { hasText: 'Start' }).click();
  const row = page.locator('.task__instruction-row');
  for (let i = 0; i < 40 && !(await row.isVisible()); i += 1) await beat(page);
  await expect(row.locator('.task__instruction').first()).toHaveAttribute('lang', 'es');
  await expect(row.getByRole('button', { name: 'Show in English' })).toHaveCount(0);
  await screenshot(page, 'zone7-instruction');
  await playToDoor(page, 300);

  const quests = [
    'Como si nada',
    'La imprenta',
    'Lo que pudo haber sido',
    'Por mucho que insista',
    'Con la venia',
    '¡Viva la Pepa!',
  ];
  for (const title of quests) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    await playToDoor(page, 300);
  }
  await expect(page.locator('.door-note')).toContainText('You did all there is for now.');

  // The gallery has lessons 15–16, the museum the new cards.
  await page.getByTestId('book-map').click();
  await page.getByRole('tab', { name: 'Gallery' }).click();
  await expect(page.locator('[data-quest="z7.c16-juramento"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.locator('[data-tool-card="como-si"]')).toBeVisible();
  await expect(page.locator('[data-tool-card="concesivas"]')).toBeVisible();
  await expect(page.locator('[data-postcard="z7.postcard-pepa"]')).toBeVisible();
  expect(errors).toEqual([]);
});
