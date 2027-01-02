import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { screenshot, START, waitForSavedSetting } from './player';

/**
 * Los recados, the messenger game: hear a message, carry it, give it to the right person
 * and say it. Two rounds with word tiles open the first story. A known message comes back
 * with no tiles, and the player types it.
 */
interface Message {
  id: string;
  es: string;
}
const content = JSON.parse(
  readFileSync(new URL('../../content/messages/messages.json', import.meta.url), 'utf8'),
) as { messages: Message[] };
const textOf = (id: string) => content.messages.find((m) => m.id === id)!.es;

function save(now: string) {
  return {
    version: 1,
    exportedAt: now,
    profile: null,
    wordProgress: [],
    reviewLog: [],
    questProgress: ['z1.p-llegada', 'z1.q1-plaza', 'z1.q2-panaderia'].map((questId) => ({
      questId,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    })),
    collectibles: [],
    sessions: [],
  };
}

const errand = (page: Page) => page.getByTestId('errand');
const messageNow = async (page: Page) => (await errand(page).getAttribute('data-message')) ?? '';

async function collect(page: Page, count: number): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await expect(errand(page)).toHaveAttribute('data-phase', 'collect');
    const id = await messageNow(page);
    await page.locator('.errand .dock__primary').click();
    await expect(page.locator(`[data-message="${id}"][data-phase="collect"]`)).toHaveCount(0);
  }
  await expect(errand(page)).toHaveAttribute('data-phase', 'deliver');
}

async function build(page: Page, sentence: string): Promise<void> {
  for (const word of sentence.replace(/[¿¡.,?!:;]/g, '').split(' ')) {
    const free = page.locator('.tile:not([data-used])');
    const texts = await free.allTextContents();
    await free.nth(texts.findIndex((t) => t.toLowerCase() === word.toLowerCase())).click();
  }
}

/** Says the message with tiles, or types it when it comes from memory. */
async function deliver(page: Page): Promise<string> {
  const id = await messageNow(page);
  // The last message has no choice.
  if ((await errand(page).getAttribute('data-part')) === 'pick')
    await page.locator(`[data-pick="${id}"]`).click();
  await expect(errand(page)).toHaveAttribute('data-part', 'say');
  const input = page.getByRole('textbox');
  if (await input.isVisible()) {
    await screenshot(page, 'messages-memory');
    await input.fill(textOf(id));
  } else await build(page, textOf(id));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(errand(page)).toHaveAttribute('data-part', 'done');
  const result = (await page.locator('[data-result]').getAttribute('data-result')) ?? '';
  await page.locator('.errand .dock__primary').click();
  return result;
}

test('carry messages, open the first story, and say one from memory', async ({
  page,
}, testInfo) => {
  page.on('dialog', (dialog) => void dialog.accept());
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await expect(page.getByTestId('open-messages')).toBeHidden();
  const file = testInfo.outputPath('bakery-done.json');
  writeFileSync(file, JSON.stringify(save(new Date().toISOString())));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  // Round 1: two messages, all with tiles.
  await page.getByTestId('open-messages').click();
  await screenshot(page, 'messages-lobby');
  await page.locator('[data-zone="1"]').click();
  await screenshot(page, 'messages-collect');
  await collect(page, 2);
  await screenshot(page, 'messages-pick');
  expect(await deliver(page)).toBe('clean');
  expect(await deliver(page)).toBe('clean');
  await expect(page.getByTestId('messages-end')).toContainText('+6 stamps');

  // Round 2: three messages. One is known, so it has no tiles and gives more stamps.
  await page.getByRole('button', { name: 'Carry more messages' }).click();
  await page.locator('[data-zone="1"]').click();
  await collect(page, 3);
  const results = [await deliver(page), await deliver(page), await deliver(page)];
  expect(results.sort()).toEqual(['clean', 'clean', 'memory']);
  await expect(page.getByTestId('messages-end')).toContainText('+11 stamps');
  await screenshot(page, 'messages-end');
  await page.getByRole('button', { name: 'Read the new story' }).click();
  await expect(page.locator('[data-story="sello"]')).toContainText('El primer sello');
  await screenshot(page, 'messages-album');
  await page.keyboard.press('Escape');

  // The stamps are saved. The wrong person, help, and two wrong sentences still go on.
  await waitForSavedSetting(page, 'messages', { stamps: 17 });
  await page.reload();
  await page.getByTestId('open-messages').click();
  await expect(page.getByTestId('messages-stamps')).toContainText('17 stamps');
  await page.locator('[data-zone="1"]').click();
  await collect(page, 3);
  const id = await messageNow(page);
  await page.locator(`[data-pick]:not([data-pick="${id}"])`).first().click();
  await expect(page.locator('.errand__note')).toContainText('Not yet');
  await page.locator(`[data-pick="${id}"]`).click();
  const toTiles = page.getByRole('button', { name: 'Use word tiles' });
  if (await toTiles.isVisible()) await toTiles.click();
  await page.locator('.tile').last().click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('.errand__note')).toContainText('Not yet');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('[data-result="shown"]')).toContainText('+1 stamp');
  await page.getByRole('button', { name: 'Stop this round' }).click();
  await page.getByRole('button', { name: 'Back to the village' }).click();
  await expect(page.locator('.door-note')).toBeVisible();
  expect(errors).toEqual([]);
});
