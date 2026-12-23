import { expect, test } from '@playwright/test';
import { playToDoor, screenshot, START } from './player';

/**
 * Phase 4: writing feedback with the stand-in model (the e2e build sets
 * VITE_AI_FEEDBACK=stand-in, so no API key and no network are used).
 * Plays to the end of Quest 4, then gets feedback on a journal page and a
 * reply to a letter.
 */
test('journal feedback and a letter reply', async ({ page }) => {
  test.setTimeout(process.env.CI ? 600_000 : 240_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);
  for (const title of ['En la plaza', 'La panadería', 'La llave de Rosa', 'La familia de Lucía']) {
    await expect(page.locator('.door-note')).toContainText(title);
    await page.locator('.door__go', { hasText: 'Start' }).click();
    await playToDoor(page, 300);
  }

  await page.getByTestId('book-journal').click();
  const familyPage = page.locator('.journal-page[data-page="mi-familia"]');
  // Test text only: the stand-in fixes the first capital and the full stop.
  await familyPage.locator('textarea').fill('tengo un hermano');
  await expect(familyPage.getByRole('button', { name: 'Get feedback' })).toBeDisabled();
  await familyPage.getByRole('button', { name: 'Save the page' }).click();
  await familyPage.getByRole('button', { name: 'Get feedback' }).click();
  const feedback = familyPage.getByTestId('writing-feedback');
  await expect(feedback.getByTestId('feedback-corrected')).toHaveText('Tengo un hermano.');
  await expect(feedback).toContainText('Tip:');
  await screenshot(page, 'journal-feedback');

  // A change makes the feedback old.
  await familyPage.locator('textarea').fill('tengo un hermano alto');
  await expect(feedback).toContainText('You changed the text');

  // A letter to Lucía. She writes back.
  const letter = page.locator('.journal-page[data-letter="carta-lucia"]');
  await expect(letter).toBeVisible();
  await expect(page.locator('.journal-page[data-letter="carta-rosa-pueblo"]')).toHaveCount(0);
  await letter.locator('textarea').fill('Hola, Lucía: tengo un hermano');
  await letter.getByRole('button', { name: 'Send the letter' }).click();
  const reply = letter.getByTestId('letter-reply');
  await expect(reply).toContainText('Lucía writes back');
  await screenshot(page, 'letter-reply');
  await page.keyboard.press('Escape');

  // Both stay after a reload.
  await page.waitForTimeout(500);
  await page.reload();
  await page.getByTestId('book-journal').click();
  await expect(
    page.locator('.journal-page[data-page="mi-familia"]').getByTestId('feedback-corrected'),
  ).toHaveText('Tengo un hermano.');
  await expect(page.getByTestId('letter-reply')).toBeVisible();
  expect(errors).toEqual([]);
});
