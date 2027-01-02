import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { installVoice, screenshot, START, waitForSavedSetting } from './player';

/**
 * The word workshop: find a rule, change English words with it, build longer sentences,
 * and open the next rule. The next round brings back words of the first rule.
 */
interface Answer {
  slug?: string;
  es: string;
}
interface Rule {
  id: string;
  to: string;
  words: Answer[];
  sentences: Answer[];
}
const { rules } = JSON.parse(
  readFileSync(new URL('../../content/workshop/workshop.json', import.meta.url), 'utf8'),
) as { rules: Rule[] };
const answers = new Map(
  rules.flatMap((r) => [
    ...r.words.map((w) => [w.slug!, w.es] as const),
    ...r.sentences.map((s, i) => [`${r.id}:${i}`, s.es] as const),
  ]),
);

const roundOf = (page: Page) => page.getByTestId('workshop-round');

async function findRule(page: Page, rule: Rule): Promise<void> {
  await screenshot(page, 'workshop-find');
  await page.locator(`[data-ending]:not([data-ending="${rule.to}"])`).first().click();
  await expect(page.locator('.workshop__note')).toContainText('Not yet');
  await page.locator(`[data-ending="${rule.to}"]`).click();
  await screenshot(page, 'workshop-found');
  await page.getByRole('button', { name: 'Use the rule' }).click();
}

async function answerAll(page: Page): Promise<string[]> {
  const seen: string[] = [];
  while (await roundOf(page).isVisible()) {
    const key = (await roundOf(page).getAttribute('data-item')) ?? '';
    seen.push(key);
    const input = page.getByRole('textbox');
    await screenshot(page, key.includes(':') ? 'workshop-build' : 'workshop-change');
    if (key.endsWith(':2')) await screenshot(page, 'workshop-long');
    await input.fill(answers.get(key)!);
    await input.press('Enter');
    await expect(roundOf(page)).toHaveAttribute('data-done', 'true');
    await screenshot(page, key.includes(':') ? 'workshop-built' : 'workshop-changed');
    await page.locator('.workshop__next').click();
    await expect(page.locator(`[data-item="${key}"]`)).toHaveCount(0);
  }
  return seen;
}

test('learn two word rules, and get old words back', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  page.on('dialog', (dialog) => void dialog.accept());
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installVoice(page);
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await expect(page.getByTestId('open-workshop')).toBeHidden();
  const now = new Date().toISOString();
  const file = testInfo.outputPath('plaza-done.json');
  writeFileSync(
    file,
    JSON.stringify({
      version: 1,
      exportedAt: now,
      profile: null,
      wordProgress: [],
      reviewLog: [],
      questProgress: ['z1.p-llegada', 'z1.q1-plaza'].map((questId) => ({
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
  await screenshot(page, 'workshop-home');

  await page.getByTestId('open-workshop').click();
  await expect(page.locator('[data-rule]')).toHaveCount(rules.length);
  await expect(page.locator(`[data-rule="${rules[1]!.id}"]`)).toBeDisabled();
  await page.locator(`[data-rule="${rules[0]!.id}"]`).click();
  await findRule(page, rules[0]!);

  // A hint, and an error, still go on.
  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(page.locator('.workshop__hint')).toContainText(rules[0]!.to);
  await page.getByRole('textbox').fill('xyz');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('.workshop__note')).toContainText('Not yet');
  await answerAll(page);
  await expect(page.getByTestId('workshop-end')).toBeVisible();
  await screenshot(page, 'workshop-end');

  await page.getByRole('button', { name: 'Learn the next rule' }).click();
  await findRule(page, rules[1]!);
  const seen = await answerAll(page);
  expect(rules[0]!.words.filter((w) => seen.includes(w.slug!))).toHaveLength(2);

  await waitForSavedSetting(page, 'workshop', { rounds: 2, stars: { [rules[1]!.id]: 3 } });
  await page.reload();
  await page.getByTestId('open-workshop').click();
  await expect(page.getByTestId('workshop-learned')).toContainText('2 of 8');
  await screenshot(page, 'workshop-lobby');
  await page.getByRole('button', { name: 'Back to the village' }).click();
  await expect(page.locator('.door-note')).toBeVisible();
  expect(errors).toEqual([]);
});
