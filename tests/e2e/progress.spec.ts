import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { beat, installVoice, screenshot, START, waitForSavedSetting } from './player';

/** XP and levels: the first level after the first quest, and a save from before the levels. */

test('the first quest gives XP, level 2 and the lights', async ({ page }) => {
  test.setTimeout(process.env.CI ? 300_000 : 120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  const summary = page.locator('.summary');
  for (let i = 0; i < 200 && !(await summary.isVisible()); i += 1) await beat(page);

  const gained = page.getByTestId('xp-gained');
  await expect(gained).toContainText('Quest 100');
  await expect(gained).toHaveAttribute('data-level', '2');
  await expect(page.getByTestId('level-up')).toContainText('las luces');
  await screenshot(page, 'xp-summary');
  await page.getByRole('button', { name: 'Back to the village' }).click();

  const level = page.getByTestId('open-level');
  await expect(level).toHaveAttribute('data-level', '2');
  await expect(level).toContainText('New');
  await screenshot(page, 'xp-home');
  await page.getByTestId('open-hall').click();
  await expect(page.locator('[data-object-id="home.lights"]')).toBeAttached();
  expect(errors).toEqual([]);
});

test('a save from before the levels keeps its progress and gets its rewards', async ({
  page,
}, testInfo) => {
  test.setTimeout(process.env.CI ? 120_000 : 60_000);
  page.on('dialog', (dialog) => void dialog.accept());
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const at = '2026-12-23T10:00:00.000Z';
  const quests = ['p-llegada', 'q1-plaza', 'q2-panaderia', 'q3-llave'];
  const file = testInfo.outputPath('old.json');
  writeFileSync(
    file,
    JSON.stringify({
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
          // A look with no hat: hats came with the levels.
          character: {
            ...{ skin: 's4', hair: 'curly', hairColour: 'black', beard: 'none', glasses: 'none' },
            ...{ outfit: 'dress', outfitColour: 'plum', keepsake: 'none' },
          },
        },
      },
      wordProgress: [],
      reviewLog: [],
      questProgress: quests.map((id) => ({
        questId: `z1.${id}`,
        status: 'completed',
        bestAccuracy: 0.95,
        completedAt: at,
        updatedAt: at,
      })),
      collectibles: [],
      sessions: [],
    }),
  );
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  // 4 quests with a star: 500 XP is level 4, with the cat and the cap.
  const open = page.getByTestId('open-level');
  await expect(open).toHaveAttribute('data-level', '4');
  await page.getByTestId('open-hall').click();
  const cat = page.locator('[data-object-id="home.cat"]');
  await expect(cat).toBeAttached();
  await page.waitForTimeout(1000);
  await cat.click();
  await expect(page.locator('.home-says')).toContainText('El gato');

  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Your level' });
  await screenshot(page, 'level-page');
  const cap = dialog.locator('[data-reward="hat.cap"]');
  await cap.click();
  await expect(cap).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('status')).toContainText('Llevo una gorra.');
  await expect(dialog.locator('[data-reward="hat.beret"]')).toBeDisabled();
  await dialog.locator('[data-reward="home.cat"]').click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(cat).toBeHidden();
  await expect(open).not.toContainText('New');

  await waitForSavedSetting(page, 'levels', { seen: 4, hidden: ['cat'] });
  await waitForSavedSetting(page, 'character', { hat: 'cap', outfit: 'dress', hair: 'curly' });
  await page.reload();
  await expect(open).toHaveAttribute('data-level', '4');
  await page.getByTestId('open-hall').click();
  await expect(page.locator('[data-object-id="home.lights"]')).toBeAttached();
  await expect(cat).toBeHidden();
  await page.getByTestId('hall-character').click();
  await expect(page.locator('.character__stage')).toHaveAttribute('data-look', /\.cap\./);
});
