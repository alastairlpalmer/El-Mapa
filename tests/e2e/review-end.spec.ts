import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { beat, installVoice, START } from './player';

/** The end of the daily review: each sentence asks for another kind of work. */
const QUESTS = [
  'p-llegada',
  'q1-plaza',
  'q2-panaderia',
  'q3-llave',
  'q4-familia',
  'q5-mercado',
  'q6-reloj',
  'q7-carta',
];

function save() {
  const now = new Date().toISOString();
  const seen = new Date(Date.now() - 3 * 864e5).toISOString();
  const ids = QUESTS.flatMap((slug) => {
    const url = new URL(`../../content/zones/zone1/quests/${slug}.json`, import.meta.url);
    return (JSON.parse(readFileSync(url, 'utf8')) as { newWords: string[] }).newWords;
  });
  return {
    version: 1,
    exportedAt: now,
    profile: null,
    // Two words are due. The others are known, so the round is short.
    wordProgress: ids.map((wordId, i) => {
      const due = i < 2 ? now : new Date(Date.now() + 30 * 864e5).toISOString();
      return {
        wordId,
        fsrsState: { due, reps: 1, state: 2, stability: 9, difficulty: 5, last_review: seen },
        dueAt: due,
        stability: 9,
        lookups: 0,
        updatedAt: seen,
      };
    }),
    reviewLog: [],
    questProgress: QUESTS.map((slug) => ({
      questId: `z1.${slug}`,
      status: 'completed',
      bestAccuracy: 1,
      completedAt: now,
      updatedAt: now,
    })),
    collectibles: [],
    sessions: [],
  };
}

test('the end of the review changes the kind of work, and the next round the sentences', async ({
  page,
}, info) => {
  test.setTimeout(process.env.CI ? 300_000 : 120_000);
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  page.on('dialog', (dialog) => void dialog.accept());
  const file = info.outputPath('save.json');
  writeFileSync(file, JSON.stringify(save()));
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('start-review').click();

  const asked = new Map<string, string>();
  const task = page.locator('.task');
  for (let i = 0; i < 80; i += 1) {
    await page.locator('.task, .summary').first().waitFor();
    if (await page.locator('.summary').isVisible()) break;
    const step = (await task.getAttribute('data-step')) ?? '';
    if ((await task.getAttribute('data-phase')) === 'answer' && !asked.has(step)) {
      const instruction = (await page.locator('.task__instruction').textContent()) ?? '';
      asked.set(step, instruction.split('“')[0] ?? '');
    }
    await beat(page);
  }
  await expect(page.locator('.summary')).toBeVisible();
  // Two words, three sentences and two chats.
  const end = [...asked.values()].slice(-5);
  expect(asked.size).toBe(7);
  expect(new Set(end).size).toBeGreaterThanOrEqual(3);
  expect(end.some((text) => text.startsWith('Listen, then build'))).toBe(true);

  // The game remembers the sentences, so that the next round uses other ones.
  const recent = await page.evaluate(() => localStorage.getItem('el-mapa.review-recent'));
  expect(JSON.parse(recent ?? '[]')).toHaveLength(5);
});
