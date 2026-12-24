import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { coreWordIds, playToDoor, START } from './player';

/** The home screen always offers the next step as its main button. */
interface SaveFile {
  wordProgress: { stability: number; fsrsState: Record<string, unknown> }[];
  questProgress: Record<string, unknown>[];
}

const mainQuests = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
  ) as { quests: { id: string; kind: string }[] }
).quests
  .filter((q) => q.kind !== 'culture' && q.kind !== 'side')
  .map((q) => q.id);

test('the home screen shows the next step in each part of a region', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 300_000 : 150_000);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  const note = page.locator('.door-note');
  await expect(note).toContainText('In the plaza · about 10 minutes');

  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const text = readFileSync((await (await download).path())!, 'utf8');
  await page.keyboard.press('Escape');

  const load = async (name: string, quests: string[], stability: number) => {
    const save = JSON.parse(text) as SaveFile;
    const template = save.wordProgress[0]!;
    const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const now = new Date().toISOString();
    save.wordProgress = coreWordIds(1).map((wordId) => ({
      ...template,
      wordId,
      stability,
      dueAt: due,
      fsrsState: { ...template.fsrsState, stability, due },
    }));
    save.questProgress = quests.map((questId) => ({
      questId,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    }));
    const file = testInfo.outputPath(`${name}.json`);
    writeFileSync(file, JSON.stringify(save));
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByTestId('import-save').setInputFiles(file);
    await expect(page.getByText('The save file is loaded.')).toBeVisible();
    await page.keyboard.press('Escape');
  };

  // In the middle: the open lessons have a number, and a locked one says what opens it.
  await load('middle', mainQuests.slice(0, 6), 10);
  await expect(page.getByTestId('book-gallery')).toContainText('2');
  await page.getByTestId('book-gallery').click();
  await expect(page.locator('[data-quest="z1.c3-jota"]')).toContainText('Opens after');
  await page.keyboard.press('Escape');

  // The story is finished, but too few words are Known.
  await load('few-words', mainQuests, 1);
  await expect(note).toContainText('The next region opens when you know 80% of the words here.');

  // The next region is open: the main button goes to the map, and the region is first.
  await load('open', mainQuests, 10);
  await page.locator('.door__go', { hasText: 'Open the map' }).click();
  await expect(page.getByRole('button', { name: /^Travel to/ })).toBeInViewport();
});
