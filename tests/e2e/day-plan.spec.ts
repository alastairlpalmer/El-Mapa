import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installVoice, screenshot, START, waitForSavedSetting } from './player';

/** The four blocks of today, the stop for new words, and the time outside the app. */

const NOW = new Date(2027, 0, 6, 12).getTime();
const iso = (time: number) => new Date(time).toISOString();
const DAY = 24 * 60 * 60_000;

/** `waiting`: words to review now. `met`: new words of today. */
function save(waiting: number, met: number) {
  const at = iso(NOW);
  const ids = ['la-mesa', 'la-puerta', 'el-libro', 'la-casa', 'el-mapa', 'la-silla'];
  return {
    version: 1,
    exportedAt: at,
    profile: {
      playerName: 'Alex',
      addressForm: 'm',
      updatedAt: at,
      settings: {
        ...{ newWordsPerDay: 15, englishHints: 'onRequest', audioRate: 1, captions: 'afterAnswer' },
        ...{ reducedMotion: false, highContrast: false, textSize: 'standard' },
        // 275 days for 550 hours: 2 hours a day.
        fluency: { goal: 'B2', minutesADay: 15, finishBy: '2027-10-08', from: '2027-01-06' },
      },
    },
    wordProgress: ids.slice(0, waiting).map((id) => ({
      wordId: `z1.${id}`,
      fsrsState: {
        due: iso(NOW - DAY),
        stability: 3,
        difficulty: 5,
        reps: 2,
        state: 2,
        last_review: iso(NOW - 4 * DAY),
      },
      dueAt: iso(NOW - DAY),
      stability: 3,
      lookups: 0,
      updatedAt: iso(NOW - 4 * DAY),
    })),
    reviewLog: [],
    questProgress: ['p-llegada', 'q1-plaza', 'q2-panaderia', 'q3-llave'].map((id) => ({
      questId: `z1.${id}`,
      status: 'completed',
      bestAccuracy: 0.95,
      completedAt: at,
      updatedAt: at,
    })),
    collectibles: [],
    sessions: [
      {
        id: 'today',
        startedAt: iso(NOW - 60 * 60_000),
        endedAt: iso(NOW - 50 * 60_000),
        newWords: met,
        reviewedWords: 0,
        accuracy: 1,
      },
    ],
  };
}

test('the home shows the four blocks, and time outside the app fills one', async ({
  page,
}, testInfo) => {
  test.setTimeout(process.env.CI ? 120_000 : 60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());
  await page.clock.setFixedTime(NOW);
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const file = testInfo.outputPath('day.json');
  writeFileSync(file, JSON.stringify(save(6, 16)));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  const block = (kind: string) => page.getByTestId('day-blocks').locator(`[data-kind=${kind}]`);
  const start = page.getByTestId('start-block');
  // Quests that are complete with words that the player never met add words to the review.
  await expect(start).toHaveAttribute('data-kind', 'review');
  await expect(block('review')).toHaveAttribute('data-next', 'true');
  await expect(page.getByTestId('stop-new')).toBeVisible();
  await expect(block('new')).toContainText('Later');
  await expect(start).toBeInViewport();
  const card = (await page.locator('.door-note').boundingBox())!;
  if (testInfo.project.name !== 'phone') {
    for (const name of await page.locator('.place__label').all()) {
      const box = await name.boundingBox();
      if (!box) continue;
      const over =
        box.x < card.x + card.width && box.x + box.width > card.x && box.y + box.height > card.y;
      expect(over, (await name.textContent()) ?? '').toBe(false);
    }
  }
  await screenshot(page, 'day-plan');

  // A lesson of 30 minutes outside the app.
  const listen = (await block('listen').textContent())!;
  await page.getByTestId('open-outside').click();
  const dialog = page.getByTestId('outside');
  await dialog.getByText('30', { exact: true }).click();
  await dialog.getByTestId('add-outside').click();
  await expect(dialog.getByRole('listitem')).toContainText('Listen or read · 30 min');
  await screenshot(page, 'day-outside');
  await page.keyboard.press('Escape');
  await expect(block('listen')).not.toHaveText(listen);
  await waitForSavedSetting(page, 'study', {});

  // A mistake can go away.
  await page.getByTestId('open-outside').click();
  await dialog.getByRole('button', { name: 'Remove' }).click();
  await expect(dialog.getByRole('listitem')).toHaveText('Nothing yet.');
  await page.keyboard.press('Escape');
  await expect(block('listen')).toHaveText(listen);

  // The button starts the block.
  await start.click();
  await expect(page.locator('.screen--village')).toHaveCount(0);
  expect(errors).toEqual([]);
});
