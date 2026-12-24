import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { coreWordIds, installVoice, playToDoor, START } from './player';

/** The arrival, the story page, the museum and the journey (game design review 25-29). */

const zone1 = JSON.parse(
  readFileSync(new URL('../../content/zones/zone1/zone.json', import.meta.url), 'utf8'),
) as { quests: { id: string; kind: string }[] };

async function start(page: Page): Promise<void> {
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
}

/** Plays the Prologue, then marks all of Region 1 as done with its words known. */
async function finishRegionOne(page: Page, info: TestInfo): Promise<void> {
  page.on('dialog', (dialog) => void dialog.accept());
  await start(page);
  await playToDoor(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a save file' }).click();
  const save = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as {
    wordProgress: { fsrsState: object }[];
    questProgress: object[];
  };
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
    .filter((q) => q.kind !== 'culture' && q.kind !== 'side')
    .map((q) => ({
      questId: q.id,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    }));
  const file = info.outputPath('region-1.json');
  writeFileSync(file, JSON.stringify(save));
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');
}

test('the arrival plays one time, and the keyboard can skip it', async ({ page }) => {
  await start(page);
  const arrival = page.getByTestId('arrival');
  await expect(arrival.getByRole('button', { name: 'Skip' })).toBeVisible();
  const first = await arrival.getByRole('status').textContent();
  await arrival.click({ position: { x: 100, y: 100 } });
  await expect(arrival.getByRole('status')).not.toHaveText(first ?? '');
  await arrival.getByRole('button', { name: 'Skip' }).focus();
  await page.keyboard.press('Enter');
  await expect(arrival).toBeHidden();
  await expect(page.locator('.ticket__input')).toBeFocused();

  await page.waitForTimeout(500); // the save queue writes to IndexedDB
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).first().click();
  await expect(page.locator('.ticket__input')).toBeVisible();
  await expect(arrival).toBeHidden();
});

test('the arrival ends by itself, with still pictures for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page);
  await expect(page.getByTestId('arrival')).toBeVisible();
  const moving = await page
    .locator('.still')
    .evaluateAll((all) => all.filter((el) => getComputedStyle(el).animationName !== 'none').length);
  expect(moving).toBe(0);
  await expect(page.locator('.ticket__input')).toBeFocused({ timeout: 22_000 });
});

test('the book keeps the story, and the journey fills the screen', async ({ page }, info) => {
  test.setTimeout(process.env.CI ? 240_000 : 90_000);
  await installVoice(page);
  await finishRegionOne(page, info);

  // Story: finished chapters, one closed line, and the letters.
  await page.getByTestId('book-story').click();
  const book = page.getByRole('dialog', { name: 'Story' });
  await expect(book.locator('.story-part')).toHaveCount(9);
  await expect(book.getByTestId('story-next')).toHaveText('The next page is empty.');
  const chapter = book.locator('[data-quest="z1.p-llegada"]');
  await chapter.getByRole('button', { name: 'Read the letter from Rosa' }).click();
  const letter = chapter.getByRole('article');
  await expect(letter).toContainText('Alex');
  await expect(letter.locator('.letter__en')).toHaveCount(0);
  await chapter.getByRole('button', { name: 'English' }).click();
  await expect(letter.locator('.letter__en').first()).toBeVisible();
  await letter.locator('.letter__controls [data-audio="normal"]').click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { lastSpoken?: string }).lastSpoken))
    .toBeTruthy();

  // Museum: closed frames, with the quest and without the picture.
  await page.getByRole('tab', { name: 'Museum' }).click();
  await expect(page.getByTestId('closed-postcards').locator('li').first()).toContainText(
    'Waits in',
  );
  await expect(page.getByTestId('closed-postcards').locator('img')).toHaveCount(0);

  // The journey: all of the screen. Escape skips it, and does not stop it.
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.getByRole('button', { name: 'Travel to El Camino' }).click();
  const journey = page.getByTestId('time-travel');
  await expect(journey.getByRole('button', { name: 'Skip' })).toBeFocused();
  expect(await journey.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  await page.keyboard.press('Escape');
  await expect(journey).toBeHidden();
  await expect(page.locator('.book')).toBeHidden();
  await expect(page.locator('.door-note')).toContainText('La primera etapa');
  // The page works again, and the focus is not lost.
  expect(await page.evaluate(() => document.getElementById('root')?.inert)).toBe(false);
  await expect(page.getByTestId('book-story')).toBeFocused();
});
