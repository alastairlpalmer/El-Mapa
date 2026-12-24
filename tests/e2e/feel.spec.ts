import { expect, test } from '@playwright/test';
import { beat, playToDoor, START } from './player';

/** The feel of a quest: the title card, answers in a row, the gold seal and the next chapter. */
test('a quest with no mistakes gets a gold seal, and the next chapter opens', async ({ page }) => {
  test.setTimeout(process.env.CI ? 300_000 : 150_000);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);

  await page.locator('.door__go').first().click();
  await expect(page.getByTestId('chapter')).toContainText('Chapter 2 of');
  let longest = 0;
  for (let i = 0; i < 200 && !(await page.locator('.summary').isVisible()); i += 1) {
    const run = page.locator('.banner__run');
    if (await run.isVisible()) longest = Number(await run.getAttribute('data-run'));
    await beat(page);
  }
  expect(longest).toBeGreaterThan(5);
  await expect(page.getByTestId('gold-seal')).toBeVisible();

  await page.locator('.summary__next').click();
  await expect(page.getByTestId('chapter')).toContainText('Chapter 3 of');
  await expect(page.locator('.dock')).toBeVisible();

  // The seal is on the map.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Front door' }).click();
  await page.getByTestId('book-map').click();
  await expect(page.locator('[data-quest="z1.q1-plaza"] [data-won]')).toBeVisible();
});

test('quick pace goes on after an easy right choice', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('el-mapa.quick-pace', 'on'));
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  // The second vowel: a choice with no new word.
  const task = page.locator('.task');
  for (let i = 0; i < 80; i += 1) {
    if ((await page.locator('.options--vowels').isVisible()) && i > 0) {
      const phase = await task.getAttribute('data-phase');
      const cards = await page.locator('.task__cards').count();
      if (phase === 'feedback' && cards === 0) break;
    }
    await beat(page);
  }
  const step = await task.getAttribute('data-step');
  // Nobody selects "Next sound".
  await expect(task).not.toHaveAttribute('data-step', step ?? '');
});
