import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installVoice, screenshot, START, waitForSavedSetting } from './player';

/** The stats page: learning time, effort for each word, and the fluency tracker. */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function save() {
  const now = Date.now();
  const iso = (time: number) => new Date(time).toISOString();
  const at = iso(now);
  // 6 visits of 12 minutes, one each day, and the last one yesterday.
  const visits = [6, 5, 4, 3, 2, 1].map((ago) => now - ago * DAY);
  const words = Array.from({ length: 60 }, (_, i) => `z1.word${i}`);
  return {
    version: 1,
    exportedAt: at,
    profile: {
      playerName: 'Alex',
      addressForm: 'f',
      updatedAt: at,
      settings: {
        newWordsPerDay: 15,
        englishHints: 'onRequest',
        audioRate: 1,
        captions: 'afterAnswer',
        reducedMotion: false,
        highContrast: false,
        textSize: 'standard',
      },
    },
    wordProgress: words.map((wordId) => ({
      wordId,
      fsrsState: { reps: 3, state: 2, stability: 10, difficulty: 5, lapses: 0 },
      dueAt: iso(now + 5 * DAY),
      stability: 10,
      lookups: 0,
      updatedAt: at,
    })),
    // 3 answers for each word, inside the visits.
    reviewLog: words.flatMap((wordId, w) =>
      [0, 1, 2].map((n) => ({
        id: `r-${w}-${n}`,
        wordId,
        taskType: 'name_object',
        rating: 3,
        correct: true,
        reviewedAt: iso(visits[(w + n) % 6]! + (w % 10) * MINUTE),
      })),
    ),
    // The home opens after the first quests.
    questProgress: ['p-llegada', 'q1-plaza', 'q2-panaderia', 'q3-llave'].map((id) => ({
      questId: `z1.${id}`,
      status: 'completed',
      bestAccuracy: 0.95,
      completedAt: at,
      updatedAt: at,
    })),
    collectibles: [],
    sessions: visits.map((start, i) => ({
      id: `s-${i}`,
      startedAt: iso(start),
      endedAt: iso(start + 12 * MINUTE),
      newWords: 10,
      reviewedWords: 10,
      accuracy: 0.9,
    })),
  };
}

test('the stats page shows time, effort and the way to fluent', async ({ page }, testInfo) => {
  test.setTimeout(process.env.CI ? 120_000 : 60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const file = testInfo.outputPath('stats.json');
  writeFileSync(file, JSON.stringify(save()));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('book-stats').click();
  await expect(page.getByTestId('time-spent')).toContainText('1h 12m');
  // 72 minutes and 180 answers, for 60 words.
  await expect(page.getByTestId('word-effort')).toContainText('1.2');
  await expect(page.getByTestId('word-effort')).toContainText('3.0');
  await expect(page.getByTestId('levels').locator('[aria-current]')).toContainText('A1');

  const fluency = page.getByTestId('fluency');
  await expect(fluency).toContainText('60 of 3,250');
  await expect(fluency).toContainText('About 6 years');
  await screenshot(page, 'stats-fluency');
  await fluency.getByRole('radio', { name: '30', exact: true }).check();
  await expect(fluency).toContainText('About 3 years');
  await fluency.getByRole('radio', { name: 'C1 · Advanced' }).check();
  await expect(fluency).toContainText('60 of 3,750');
  await waitForSavedSetting(page, 'fluency', { goal: 'C1', minutesADay: 30 });

  // The timeline: 8 months to B2 gives an amount for each day and each week.
  await fluency.getByRole('radio', { name: 'B2 · Fluent' }).check();
  await fluency.getByRole('radio', { name: 'My finish date' }).check();
  await expect(page.getByTestId('timeline-months')).toHaveText('8 months');
  await expect(fluency.locator('.fluency__headline')).toHaveText(/^2h 1\dm a day$/);
  await expect(fluency).toContainText('This is a lot');
  // The first week starts today, so the work of the days before it does not count.
  const week = page.getByTestId('goal-week');
  await expect(week).toContainText('Left today2h');
  await expect(week).toContainText('Today: time0 min of 2h');
  await expect(week).toContainText('Today: new words0 of');
  await page.locator('.book__page').evaluate((el) => {
    el.scrollTop = 0;
  });
  await screenshot(page, 'stats-timeline');
  for (let i = 0; i < 4; i += 1) {
    await fluency.getByRole('button', { name: 'One month more' }).click();
  }
  await expect(page.getByTestId('timeline-months')).toHaveText('12 months');
  await expect(fluency.locator('.fluency__headline')).toHaveText(/^1h 3\dm a day$/);

  // Nothing is wider than the page.
  const wide = await page.locator('.book__page').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(wide).toBeLessThanOrEqual(0);
  await page.getByTestId('time-spent').scrollIntoViewIfNeeded();
  await page.locator('.book__page').evaluate((el) => {
    el.scrollTop = el.scrollHeight / 2.2;
  });
  await screenshot(page, 'stats-time');

  await page.reload();
  await page.getByTestId('book-stats').click();
  await expect(page.getByTestId('timeline-months')).toHaveText('12 months');
  await fluency.getByRole('radio', { name: 'My minutes a day' }).check();
  await expect(fluency.getByRole('radio', { name: '30', exact: true })).toBeChecked();
  expect(errors).toEqual([]);
});
