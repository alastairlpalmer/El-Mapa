import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { coreWordIds, playToDoor, screenshot, START } from './player';

/**
 * El Pozo de los Ecos (dictation). A save file puts the player at the end of Zone 1
 * with its words met. The home screen offers the well. The player hears words and
 * lines, types them, and comes back home.
 */
const zone1 = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
  ) as { quests: { id: string; kind: string }[] }
).quests;

interface SaveFile {
  wordProgress: {
    wordId: string;
    dueAt: string;
    stability: number;
    fsrsState: Record<string, unknown>;
  }[];
  questProgress: Record<string, unknown>[];
}

test('the player plays a round of El Pozo de los Ecos', async ({ page }, testInfo) => {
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
  save.questProgress = zone1
    .filter((q) => q.kind !== 'culture' && q.kind !== 'side')
    .map((q) => ({
      questId: q.id,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    }));
  const file = testInfo.outputPath('zone1-words.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  const well = page.getByTestId('start-echo');
  await expect(well).toBeVisible();
  await screenshot(page, 'echo-home');
  await well.click();
  await expect(page.locator('.task__instruction').first()).toContainText('echo');
  await screenshot(page, 'echo-task');
  await playToDoor(page, 60);
  await expect(page.getByTestId('start-echo')).toBeVisible();
  expect(errors).toEqual([]);
});
