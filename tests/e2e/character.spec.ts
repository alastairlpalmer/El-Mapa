import { expect, test } from '@playwright/test';
import { installVoice, playToDoor, screenshot, skipArrival, START } from './player';

/**
 * The player's character: a new player makes one, sees it at home, changes it, and
 * still has it after a reload.
 */
test('make a character, change it, and keep it', async ({ page }) => {
  test.setTimeout(process.env.CI ? 300_000 : 120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installVoice(page);

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await skipArrival(page);
  await page.locator('.ticket__input').fill('Alex');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.locator('.ticket__choice-button[data-value="f"]').click();

  // A new player makes the character once, before the story starts.
  const screen = page.getByRole('dialog', { name: 'Who is on this journey?' });
  await expect(screen).toBeVisible();
  await screen.getByRole('tab', { name: 'Hair' }).click();
  await screen.locator('[data-part="hair"] [data-option="curly"]').click();
  await expect(screen.locator('.character__says')).toContainText('Tengo el pelo rizado.');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { lastSpoken: string }).lastSpoken))
    .toBe('Tengo el pelo rizado.');
  await screen.getByRole('button', { name: 'Go to Villaluz' }).click();
  await playToDoor(page);

  // At home the character is in the hall and on the "You" button.
  await page.waitForTimeout(1500);
  await screenshot(page, 'home');
  await page.getByTestId('open-character').click();
  const edit = page.getByRole('dialog', { name: 'Your character' });
  await expect(edit.getByLabel('Your name')).toHaveValue('Alex');
  await screenshot(page, 'character-name');

  // The words about the player follow the choice.
  await expect(edit.locator('[data-option="f"]')).toHaveAttribute('aria-pressed', 'true');
  await edit.locator('[data-option="m"]').click();
  await expect(edit.locator('.character__says')).toContainText('Estoy contento.');
  await edit.locator('[data-option="f"]').click();
  await expect(edit.locator('.character__says')).toContainText('Estoy contenta.');
  await edit.getByLabel('Your name').fill('Sam');

  for (const tab of ['Face', 'Hair', 'Clothes', 'Keepsakes']) {
    await edit.getByRole('tab', { name: tab }).click();
    await screenshot(page, `character-${tab.toLowerCase()}`);
    const box = await edit.boundingBox();
    const size = page.viewportSize();
    expect(box && size && box.x >= 0 && box.x + box.width <= size.width).toBe(true);
  }
  // A keepsake comes from a region. No region is finished yet.
  const keepsakes = edit.locator('[data-part="keepsake"] .look-option');
  await expect(keepsakes.first()).toBeEnabled();
  await expect(keepsakes.last()).toBeDisabled();

  // On a phone on its side the options stay in view.
  const upright = page.viewportSize();
  await page.setViewportSize({ width: 740, height: 340 });
  await edit.getByRole('tab', { name: 'Hair' }).click();
  expect((await edit.getByRole('tabpanel').boundingBox())?.height).toBeGreaterThan(150);
  if (upright) await page.setViewportSize(upright);

  await edit.getByRole('tab', { name: 'Clothes' }).click();
  // The cape opens at a high level.
  await expect(edit.locator('[data-part="outfit"] [data-option="cape"]')).toBeDisabled();
  await edit.locator('[data-part="outfit"] [data-option="jacket"]').click();
  const look = await edit.locator('.character__stage').getAttribute('data-look');
  await page.keyboard.press('Escape');
  await expect(edit).toBeHidden();

  await page.waitForTimeout(500);
  await page.reload();
  await page.getByTestId('open-character').click();
  await expect(edit.getByLabel('Your name')).toHaveValue('Sam');
  await expect(edit.locator('.character__stage')).toHaveAttribute('data-look', look ?? '');

  // From the settings, Escape closes only the character screen, and the change stays.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Change your character', exact: true }).click();
  await edit.getByLabel('Your name').fill('Robin');
  await page.keyboard.press('Escape');
  await expect(edit).toBeHidden();
  await expect(page.locator('.player-setting strong')).toHaveText('Robin');
  expect(errors).toEqual([]);
});
