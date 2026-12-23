import { expect, test } from '@playwright/test';
import { counters, installVoice, playToDoor, screenshot, START, waitForQuestSaved } from './player';

/** Phase 2: the Prologue, Quest 1 and Quest 2, then the daily review on a later day. */
test('Prologue, Quest 1, Quest 2, then the daily review on a later day', async ({ page }) => {
  test.setTimeout(process.env.CI ? 480_000 : 300_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install({ time: new Date('2026-12-01T09:00:00Z') });
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();

  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('En la plaza');
  await screenshot(page, 'home');

  await page.locator('.door__go', { hasText: 'Start' }).click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('La panadería');

  await page.locator('.door__go', { hasText: 'Start' }).click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('The kitchen is open.');

  // No word is due on the same day: the home offers extra practice, not a review.
  await expect(page.getByTestId('start-review')).toBeHidden();
  await expect(page.getByTestId('goal-done')).toBeVisible();
  await expect(page.getByTestId('no-voice')).toBeHidden();
  await expect(page.getByTestId('start-practice')).toBeVisible();

  // Three days later: words are due. The home offers the review first.
  await waitForQuestSaved(page);
  await page.clock.fastForward(72 * 60 * 60 * 1000);
  await page.reload();
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const review = page.getByTestId('start-review');
  await expect(review).toBeVisible();
  await screenshot(page, 'home-review');
  await review.click();
  counters.summaries = 0;
  await playToDoor(page);
  // The review ends with its own summary, then back home.
  expect(counters.summaries).toBe(1);
  await expect(page.locator('.door-note')).toBeVisible();
  // 12 words of one round are done; the next round waits.
  await expect(review).toBeVisible();
  expect(errors).toEqual([]);
});
