import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { screenshot, START, waitForSavedSetting } from './player';

/**
 * Conversations: meet a random person, reply by tap and by keyboard, make one mistake, and
 * reach the end. After the four talks that are open, a known talk comes back from memory.
 */
interface Reply {
  es: string;
  to?: string;
  odd?: boolean;
}
interface Chat {
  id: string;
  who: string;
  after: string;
  turns: { id: string; replies: Reply[] }[];
}
const { chats } = JSON.parse(
  readFileSync(new URL('../../content/talk/talk.json', import.meta.url), 'utf8'),
) as { chats: Chat[] };
const DONE = ['z1.p-llegada', 'z1.q1-plaza', 'z1.q2-panaderia'];
const open = chats.filter((c) => DONE.includes(c.after));

let talkId = '';
const talk = (page: Page) => page.getByTestId('talk');

async function turnNow(page: Page) {
  const chat = chats.find((c) => c.id === talkId)!;
  const id = await talk(page).getAttribute('data-turn');
  return chat.turns.find((t) => t.id === id)!;
}

async function readTalk(page: Page): Promise<void> {
  await expect(talk(page)).toBeVisible();
  talkId = (await talk(page).getAttribute('data-chat')) ?? '';
}

async function type(page: Page, text: string): Promise<void> {
  const button = page.getByTestId('talk-type');
  if (await button.isVisible()) await button.click();
  await page.getByRole('textbox').fill(text);
  await page.getByRole('button', { name: 'Reply', exact: true }).click();
}

/** Takes the first reply that fits in every turn, until the end. */
async function finish(page: Page, by: 'tap' | 'type'): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    const turn = await turnNow(page);
    const reply = turn.replies.find((r) => !r.odd)!;
    if (by === 'tap') await page.getByRole('button', { name: reply.es, exact: true }).click();
    else await type(page, reply.es);
    if (!reply.to) break;
    await expect(talk(page)).toHaveAttribute('data-turn', reply.to);
  }
  await expect(page.getByTestId('talk-end')).toBeVisible();
}

test('meet people, reply, and say a known talk from memory', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  page.on('dialog', (dialog) => void dialog.accept());
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await expect(page.getByTestId('open-talk')).toBeHidden();

  const now = new Date().toISOString();
  const file = testInfo.outputPath('bakery-done.json');
  writeFileSync(
    file,
    JSON.stringify({
      version: 1,
      exportedAt: now,
      profile: null,
      wordProgress: [],
      reviewLog: [],
      questProgress: DONE.map((questId) => ({
        questId,
        status: 'completed',
        bestAccuracy: 1,
        completedAt: now,
        updatedAt: now,
      })),
      collectibles: [],
      sessions: [],
    }),
  );
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('open-talk').click();
  await expect(page.locator('[data-zone="1"]')).toContainText(`0 of ${open.length} talks`);
  await screenshot(page, 'talk-lobby');
  await page.locator('[data-zone="1"]').click();
  await readTalk(page);

  // A reply that does not fit, and a typed reply that is no reply: the talk stays where it is.
  const start = await turnNow(page);
  await screenshot(page, 'talk-start');
  const odd = start.replies.find((r) => r.odd)!;
  await page.getByRole('button', { name: odd.es, exact: true }).click();
  await expect(page.locator('.talk__note')).toContainText('does not fit');
  await screenshot(page, 'talk-odd');
  await type(page, 'xyz');
  await expect(page.locator('.talk__note').last()).toContainText('Not one of the replies');
  await expect(talk(page)).toHaveAttribute('data-turn', start.id);
  await finish(page, 'type');
  await screenshot(page, 'talk-end');

  // The other people. Never the same person two times in a row.
  const met = [talkId];
  while (met.length < open.length) {
    const before = chats.find((c) => c.id === talkId)!.who;
    await page.getByTestId('talk-next').click();
    await readTalk(page);
    expect(chats.find((c) => c.id === talkId)!.who).not.toBe(before);
    if (met.includes(talkId)) break;
    await finish(page, 'tap');
    met.push(talkId);
  }

  // Every talk is known when the loop is at its end: the replies are now in English.
  if (met.length === open.length) {
    await page.getByTestId('talk-next').click();
    await readTalk(page);
  }
  await expect(talk(page)).toHaveAttribute('data-memory', 'true');
  await page.getByRole('button', { name: 'Show the Spanish' }).click();
  await screenshot(page, 'talk-memory');
  await finish(page, 'type');

  await waitForSavedSetting(page, 'talk', { talks: met.length + 1 });
  await page.getByRole('button', { name: 'Back to the village' }).click();
  await expect(page.locator('.door-note')).toBeVisible();
  expect(errors).toEqual([]);
});
