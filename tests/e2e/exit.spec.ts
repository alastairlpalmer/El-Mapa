import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { loadContent } from '../../src/content/load';
import { beat, installVoice, screenshot, skipArrival, START } from './player';

/** Every place of the village has a way out that the player can see, with no scroll. */

const { zones } = loadContent().bundle;

/** A player at the end of the game: each list has its full length. */
function fullSave() {
  const now = new Date().toISOString();
  return {
    version: 1,
    exportedAt: now,
    profile: null,
    wordProgress: zones
      .flatMap((z) => z.words?.data.words ?? [])
      .map(({ id }) => ({
        wordId: id,
        fsrsState: { due: now, reps: 5, state: 2, stability: 60, difficulty: 5, last_review: now },
        dueAt: now,
        stability: 60,
        lookups: 0,
        updatedAt: now,
      })),
    reviewLog: [],
    questProgress: zones
      .flatMap((z) => z.quests)
      .map((q) => ({
        questId: q.data.id,
        status: 'completed',
        bestAccuracy: 1,
        completedAt: now,
        updatedAt: now,
      })),
    collectibles: [],
    sessions: [],
  };
}

async function open(page: Page): Promise<void> {
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
}

test('each place of the village has a way out in view', async ({ page }, info) => {
  test.setTimeout(process.env.CI ? 300_000 : 120_000);
  page.on('dialog', (dialog) => void dialog.accept());
  await open(page);
  const file = info.outputPath('full.json');
  writeFileSync(file, JSON.stringify(fullSave()));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  const village = page.getByTestId('village');
  const places = await page
    .locator('.place')
    .evaluateAll((all) => all.map((place) => place.getAttribute('data-place') ?? ''));
  expect(places).toHaveLength(14);
  for (const id of places) {
    await test.step(id, async () => {
      await expect(village).toBeVisible();
      const place = page.locator(`[data-place="${id}"]`);
      await expect(place).not.toHaveAttribute('aria-disabled', 'true');
      await place.click();
      const out = page
        .getByRole('button', { name: /^(Back to the village|Close.*)$/ })
        .filter({ visible: true })
        .first();
      await expect(out).toBeVisible();
      await screenshot(page, `exit-${id}`);
      await expect(out).toBeInViewport({ ratio: 1 });
      await out.click();
    });
  }
  await expect(village).toBeVisible();
});

test('leave a quest in the middle, and continue at the same step', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start' }).first().click();
  await skipArrival(page);
  const out = page.getByTestId('leave-quest');
  await expect(out).toHaveText('Back to the front door');
  await screenshot(page, 'exit-ticket');
  const step = page.locator('.screen[data-step]');
  while (!(await step.isVisible())) await beat(page);
  await beat(page);
  const id = (await step.getAttribute('data-step')) ?? '';
  await screenshot(page, 'exit-first-quest');
  await out.click();
  await expect(out).toBeHidden();
  await page.getByRole('button', { name: 'Continue' }).first().click();
  await expect(step).toHaveAttribute('data-step', id);
});
