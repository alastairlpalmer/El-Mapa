import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { screenshot, START, waitForSavedSetting } from './player';

/**
 * Rosa's lantern, the night game: finish the Prologue, find 5 words in the dark by
 * touch, name them, see the lights grow and open the first page after two walks.
 */
const words = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/words.json', import.meta.url), 'utf8'),
  ) as { words: { id: string; es: string }[] }
).words;

const WALK = 5;
const FIRST = ['el-cartero', 'la-carta', 'la-casa', 'el-mapa', 'la-puerta', 'la-mesa'];
const LATER = ['la-silla', 'la-lampara', 'la-llave'];

function prologueSave(now: string) {
  return {
    version: 1,
    exportedAt: now,
    profile: null,
    wordProgress: [...FIRST, ...LATER].map((slug) => ({
      wordId: `z1.${slug}`,
      fsrsState:
        slug === 'la-llave'
          ? { due: now, reps: 2, state: 2, stability: 5, difficulty: 5, last_review: now }
          : { due: now, reps: 0, state: 0 },
      dueAt: now,
      stability: slug === 'la-llave' ? 5 : 0,
      lookups: 0,
      updatedAt: now,
    })),
    reviewLog: [],
    questProgress: [
      {
        questId: 'z1.p-llegada',
        status: 'completed',
        bestAccuracy: 1,
        completedAt: now,
        updatedAt: now,
      },
    ],
    collectibles: [],
    sessions: [],
  };
}

async function task(page: Page): Promise<string> {
  return (await page.locator('.night__task').getAttribute('data-word')) ?? '';
}

async function walk(page: Page): Promise<void> {
  const night = page.getByTestId('night-walk');
  await expect(night).toHaveAttribute('data-phase', 'find');
  await screenshot(page, 'lantern-find');
  for (let i = 0; i < WALK; i += 1) {
    const id = await task(page);
    const thing = page.locator(`[data-thing="${id}"]`);
    // The key is a strong word in this save, so a clue replaces its name.
    await expect(page.locator('.night__line')).toContainText(
      id === 'z1.la-llave' ? 'clue' : 'Move the light',
    );
    // The first touch only moves the light, the second one takes the thing.
    await expect(async () => {
      if ((await night.getAttribute('data-phase')) === 'find' && (await task(page)) === id)
        await thing.click({ timeout: 1000 });
      const next = (await night.getAttribute('data-phase')) === 'name' || (await task(page)) !== id;
      expect(next).toBe(true);
    }).toPass({ timeout: 15_000 });
  }
  await expect(night).toHaveAttribute('data-phase', 'name');
  await screenshot(page, 'lantern-name');
  for (let i = 0; i < WALK; i += 1) {
    const id = await task(page);
    const input = page.getByRole('textbox');
    await input.fill(words.find((w) => w.id === id)!.es);
    await input.press('Enter');
    if (i < WALK - 1)
      await expect(page.locator('.night__task')).not.toHaveAttribute('data-word', id);
  }
}

test('walk with the lantern, twice, and read the first page', async ({ page }, testInfo) => {
  page.on('dialog', (dialog) => void dialog.accept());
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await expect(page.getByTestId('open-lantern')).toBeHidden();
  // A save file at the end of the Prologue: only the 9 first words with a picture.
  const now = new Date().toISOString();
  const file = testInfo.outputPath('prologue-done.json');
  writeFileSync(file, JSON.stringify(prologueSave(now)));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await screenshot(page, 'lantern-home');
  await page.getByTestId('open-lantern').click();
  await screenshot(page, 'lantern-lobby');
  await page.locator('[data-place="casa.hall"]').click();
  await walk(page);

  const end = page.getByTestId('lantern-end');
  await expect(end).toContainText('+35 lights');
  await expect(end).toContainText('A new page is open');
  await screenshot(page, 'lantern-end');
  await page.getByRole('button', { name: 'Read the new page' }).click();
  await expect(page.locator('[data-secret="sereno"]')).toContainText('El sereno');
  await screenshot(page, 'lantern-notebook');
  await page.keyboard.press('Escape');

  // The lights are saved.
  await waitForSavedSetting(page, 'lantern', { lights: 35, pagesRead: 1 });
  await page.reload();
  await page.getByTestId('open-lantern').click();
  await expect(page.getByTestId('lantern-lights')).toContainText('35 lights');

  // A wrong thing says its name. Help shows the word. Two wrong names show the answer.
  await page.locator('[data-place="casa.outside"]').click();
  const wanted = await task(page);
  const other = page.locator(`[data-thing]:not([data-thing="${wanted}"])`).first();
  await other.click();
  if ((await other.getAttribute('data-wrong')) === null) await other.click();
  await expect(page.locator('.night__message')).toContainText('This is');
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.locator('.night__row strong')).toBeVisible();
  await page.getByRole('button', { name: 'Leave the walk' }).click();
  await page.getByRole('button', { name: 'Back to the village' }).click();
  await expect(page.locator('.door-note')).toBeVisible();
  expect(errors).toEqual([]);
});
