import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installVoice, screenshot, START, waitForSavedSetting } from './player';

/** The time that is left today and this week, on the home screen and in the stats. */

const MINUTE = 60_000;
/** A Wednesday, at noon. */
const NOW = new Date(2027, 0, 6, 12).getTime();

/** `minutes`: the work of Monday, Tuesday and today. */
function save(minutes: number[], from: string | undefined) {
  const iso = (time: number) => new Date(time).toISOString();
  const at = iso(NOW);
  const visits = minutes.flatMap((total, i) => {
    const day = new Date(2027, 0, 4 + i, 8).getTime();
    // A visit counts 20 minutes at most.
    return Array.from({ length: total / 10 }, (_, n) => ({
      id: `s-${i}-${n}`,
      startedAt: iso(day + n * 11 * MINUTE),
      endedAt: iso(day + (n * 11 + 10) * MINUTE),
      newWords: 1,
      reviewedWords: 5,
      accuracy: 1,
    }));
  });
  return {
    version: 1,
    exportedAt: at,
    profile: {
      playerName: 'Alex',
      addressForm: 'f',
      updatedAt: at,
      settings: {
        ...{ newWordsPerDay: 15, englishHints: 'onRequest', audioRate: 1, captions: 'afterAnswer' },
        ...{ reducedMotion: false, highContrast: false, textSize: 'standard' },
        // 550 days for 550 hours: 60 minutes a day.
        fluency: { goal: 'B2', minutesADay: 15, finishBy: '2028-07-07', from },
      },
    },
    wordProgress: [],
    reviewLog: [],
    questProgress: ['p-llegada', 'q1-plaza', 'q2-panaderia', 'q3-llave'].map((id) => ({
      questId: `z1.${id}`,
      status: 'completed',
      bestAccuracy: 0.95,
      completedAt: at,
      updatedAt: at,
    })),
    collectibles: [],
    sessions: visits,
  };
}

test('the home shows the time left, and extra work puts the player ahead', async ({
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
  const load = async (name: string, minutes: number[], from?: string) => {
    const file = testInfo.outputPath(`${name}.json`);
    writeFileSync(file, JSON.stringify(save(minutes, from)));
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByTestId('import-save').setInputFiles(file);
    await expect(page.getByText('The save file is loaded.')).toBeVisible();
    await page.keyboard.press('Escape');
  };
  const goal = page.getByTestId('open-goal');

  // On time: 2 full days, and 20 minutes today.
  await load('on-time', [60, 60, 20], '2026-12-01');
  await expect(goal).toContainText('Today40 min left');
  await expect(goal).toContainText('This week4h 40m left');
  // The card is not in front of the name of a place.
  const card = (await page.locator('.door-note').boundingBox())!;
  for (const name of await page.locator('.place__label').all()) {
    const box = await name.boundingBox();
    if (!box || testInfo.project.name === 'phone') continue; // the map scrolls on a phone
    const over =
      box.x < card.x + card.width && box.x + box.width > card.x && box.y + box.height > card.y;
    expect(over, (await name.textContent()) ?? '').toBe(false);
  }
  await screenshot(page, 'goal-home');
  await goal.click();
  const block = page.getByTestId('goal-week');
  await expect(block).toContainText('Left today40 min');
  await expect(block).toContainText('Left this week4h 40m');
  await expect(block).toContainText('This week: time2h 20m of 7h');
  await screenshot(page, 'goal-stats');
  await page.keyboard.press('Escape');

  // Ahead: 90 minutes on two days.
  await load('ahead', [90, 90, 20], '2026-12-01');
  await expect(goal).toContainText('Today20 min ahead');
  await expect(goal).toContainText('3h 40m left');
  await screenshot(page, 'goal-ahead');
  await goal.click();
  await expect(block).toContainText('You are 20 min ahead.');
  await page.keyboard.press('Escape');

  // A finish date from before the weeks existed: the first week starts today.
  // 548 days are left: 61 minutes a day, for 5 days, and 20 minutes are done.
  await load('old', [0, 0, 20]);
  await expect(goal).toContainText('This week4h 45m left');
  await waitForSavedSetting(page, 'fluency', { from: '2027-01-06' });
  expect(errors).toEqual([]);
});
