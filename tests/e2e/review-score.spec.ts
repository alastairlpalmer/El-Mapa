import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { loadContent } from '../../src/content/load';
import { beat, installVoice, screenshot, START } from './player';

/** The daily review has a speed clock, a score at its end, and a graph on the stats page. */

const DAY = 86_400_000;
const words = loadContent()
  .bundle.zones.flatMap((z) => z.words?.data.words ?? [])
  .slice(0, 8);

function save() {
  const iso = (time: number) => new Date(time).toISOString();
  const now = Date.now();
  const seen = iso(now - 3 * DAY);
  // 12 rounds that slowly get better. The best is 800.
  const rounds = Array.from({ length: 12 }, (_, i) => ({
    at: iso(now - (13 - i) * DAY),
    score: [420, 455, 430, 510, 540, 520, 610, 600, 655, 700, 800, 760][i],
    accuracy: 0.55 + i * 0.03,
    speed: 0.2 + i * 0.04,
    seconds: 9 - i * 0.3,
    streak: 3 + i,
    answers: 17,
  }));
  return {
    version: 1,
    exportedAt: iso(now),
    profile: {
      playerName: 'Alex',
      addressForm: 'm',
      updatedAt: iso(now),
      settings: {
        newWordsPerDay: 15,
        englishHints: 'onRequest',
        audioRate: 1,
        captions: 'afterAnswer',
        reducedMotion: false,
        highContrast: false,
        textSize: 'standard',
        reviewScores: { best: 800, rounds },
      },
    },
    wordProgress: words.map((w) => ({
      wordId: w.id,
      fsrsState: { due: seen, reps: 3, state: 2, stability: 9, difficulty: 5, last_review: seen },
      dueAt: seen,
      stability: 9,
      lookups: 0,
      updatedAt: seen,
    })),
    reviewLog: [],
    questProgress: ['p-llegada', 'q1-plaza', 'q2-panaderia', 'q3-llave'].map((id) => ({
      questId: `z1.${id}`,
      status: 'completed',
      bestAccuracy: 0.95,
      completedAt: seen,
      updatedAt: seen,
    })),
    collectibles: [],
    sessions: [],
  };
}

test('a daily review ends with a score, and the stats page has the graph', async ({
  page,
}, testInfo) => {
  test.setTimeout(process.env.CI ? 240_000 : 90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => void dialog.accept());
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const file = testInfo.outputPath('scores.json');
  writeFileSync(file, JSON.stringify(save()));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('start-review').click();
  const clock = page.getByTestId('speed-clock');
  // The round can start with first meetings of new words. They have no clock.
  await expect(async () => {
    if ((await clock.getAttribute('data-running')) !== 'true') await beat(page);
    await expect(clock).toHaveAttribute('data-running', 'true', { timeout: 500 });
  }).toPass();
  await screenshot(page, 'score-clock');
  await beat(page);
  await expect(clock).toContainText('of 100 points');
  await screenshot(page, 'score-points');
  while (!(await page.locator('.summary').isVisible())) await beat(page);

  const score = page.getByTestId('round-score');
  await expect(score).toContainText('Accuracy');
  await expect(score).toContainText('from last time');
  await expect(score.locator('.line-chart')).toContainText('Your last 10 rounds');
  const value = Number(
    await page
      .getByTestId('round-score-value')
      .textContent()
      .then((t) => t?.replace(',', '')),
  );
  expect(value).toBeGreaterThan(0);
  expect(value).toBeLessThanOrEqual(1000);
  await expect(page.getByTestId('round-record')).toHaveCount(value > 800 ? 1 : 0);
  await screenshot(page, 'score-end');
  await page.getByRole('button', { name: 'Back to the village' }).click();

  await page.getByTestId('book-stats').click();
  const history = page.getByTestId('score-history');
  await history.scrollIntoViewIfNeeded();
  await expect(history.locator('.line-chart')).toHaveCount(2);
  // The arrow keys read each round. The newest round is the last one.
  const plot = history.locator('.line-chart__plot').first();
  await plot.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(history.getByRole('status')).toContainText('760');
  await page.keyboard.press('ArrowRight');
  await expect(history.getByRole('status')).toContainText(value.toLocaleString('en-GB'));
  await plot.blur();
  await screenshot(page, 'score-history');
  await history.getByText('Show the numbers').click();
  await expect(history.locator('tbody tr')).toHaveCount(13);
  const wide = await page.locator('.book__page').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(wide).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('the speed clock can be hidden', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One screen size is enough.');
  page.on('dialog', (dialog) => void dialog.accept());
  await installVoice(page);
  await page.addInitScript(() => localStorage.setItem('el-mapa.speed-clock', 'off'));
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const file = testInfo.outputPath('scores.json');
  writeFileSync(file, JSON.stringify(save()));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('start-review').click();
  await expect(page.locator('.task')).toBeVisible();
  await expect(page.getByTestId('speed-clock')).toHaveCount(0);
});
