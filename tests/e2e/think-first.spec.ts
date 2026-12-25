import { expect, test } from '@playwright/test';
import { beat, installVoice, START } from './player';

test('the English is hidden until the player asks for it or answers', async ({ page }) => {
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();

  // The first word card: a button in the place of the English.
  const ask = page.locator('.word-card__ask').first();
  for (let i = 0; i < 8 && !(await ask.isVisible()); i += 1) await beat(page);
  await expect(page.locator('.word-card__en')).toHaveCount(0);
  await ask.click();
  await expect(page.locator('.word-card__en').first()).toBeVisible();
  await beat(page);

  // The first task: no English before the answer, all of it after.
  await expect(page.locator('.task[data-phase="answer"]')).toBeVisible();
  await expect(page.locator('.option__gloss')).toHaveCount(0);
  await beat(page);
  await expect(page.locator('.task[data-phase="feedback"]')).toBeVisible();
  await expect(page.locator('.option__gloss').first()).toBeVisible();
});
