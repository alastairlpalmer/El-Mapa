import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { questSaved, skipArrival } from './player';

/**
 * Plays the Prologue from the front door to the summary, like a player.
 * The correct answers come from the content files, never from the screen.
 * In the middle the page reloads: the quest must continue where it stopped.
 */

interface Option {
  es?: string;
  en?: string;
  image?: string;
  correct: boolean;
}
interface Step {
  id: string;
  kind: string;
  options?: Option[];
  answer?: string[];
}

const root = new URL('../../content/zones/zone1/', import.meta.url);
const quest = JSON.parse(readFileSync(new URL('quests/p-llegada.json', root), 'utf8')) as {
  steps: Step[];
};
const words = (
  JSON.parse(readFileSync(new URL('words.json', root), 'utf8')) as {
    words: { id: string; es: string; image?: string }[];
  }
).words;
const steps = new Map(quest.steps.map((s) => [s.id, s]));

/** The simple renderer: WebGL with no GPU is too slow for a long test. */
const START = '/?renderer=canvas';

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Does one action on the screen. Returns false at the front door. */
async function playOneBeat(page: Page, name: string): Promise<boolean> {
  const any = page
    .locator('.arrival, .door-note, .ticket, .character, .summary, .task, .dock__primary')
    .first();
  await any.waitFor();
  if (await page.locator('.arrival').isVisible()) {
    await skipArrival(page);
    return true;
  }
  if (await page.locator('.door-note').isVisible()) return false;

  if (await page.locator('.ticket__input').isVisible()) {
    await page.locator('.ticket__input').fill(name);
    await page.getByRole('button', { name: 'Next' }).click();
    return true;
  }
  if (await page.locator('.ticket__choice-button').first().isVisible()) {
    await page.locator('.ticket__choice-button[data-value="f"]').click();
    return true;
  }
  if (await page.locator('.character').isVisible()) {
    await page.getByRole('button', { name: 'Go to Villaluz' }).click();
    return true;
  }
  if (await page.locator('.summary').isVisible()) {
    await page.getByRole('button', { name: 'Back to the village' }).click();
    return true;
  }

  const task = page.locator('.task');
  if (!(await task.isVisible())) {
    await page.locator('.dock__primary').click();
    return true;
  }
  const stepId = (await task.getAttribute('data-step')) ?? '';
  const type = await task.getAttribute('data-task-type');
  const phase = await task.getAttribute('data-phase');
  const step = steps.get(stepId);
  if (!step) throw new Error(`Unknown step ${stepId}`);

  if (phase === 'feedback') {
    await page.locator('.task__continue').click();
    return true;
  }
  if (phase === 'meet') {
    await page.locator('.object-chip:not([data-met])').first().click();
    await page.getByRole('button', { name: 'Got it' }).click();
    return true;
  }
  if (type === 'name_object') {
    const src = (await page.locator('.text-answer__object img').getAttribute('src')) ?? '';
    const word = words.find((w) => w.image && src.endsWith(w.image));
    if (!word) throw new Error(`No word for ${src}`);
    await page.getByLabel('Your answer').fill(word.es);
    await page.getByLabel('Your answer').press('Enter');
    return true;
  }
  if (type === 'say_repeat') {
    await page.getByLabel('Your answer').fill(step.answer?.[0] ?? '');
    await page.getByLabel('Your answer').press('Enter');
    return true;
  }
  const option = step.options?.find((o) => o.correct);
  if (!option) throw new Error(`No correct option in ${stepId}`);
  if (option.image) {
    await page.locator(`.option__button:has(img[alt="${option.en ?? ''}"])`).click();
  } else {
    const label = option.es ?? option.en ?? '';
    await page
      .locator('.option__button')
      .filter({ has: page.locator('.option__text', { hasText: new RegExp(`^${escape(label)}$`) }) })
      .click();
  }
  return true;
}

test('the Prologue plays to the end, and a reload keeps the place', async ({ page }) => {
  test.setTimeout(process.env.CI ? 180_000 : 60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();

  // Play to the letter.
  for (let i = 0; i < 40 && !(await page.locator('.letter').isVisible()); i += 1) {
    await playOneBeat(page, 'Alex');
  }
  await expect(page.getByRole('article', { name: 'Letter from Rosa' })).toContainText('Alex');

  // Reload: the front door offers to continue, and the quest opens at the letter.
  await page.waitForTimeout(500); // the save queue writes to IndexedDB
  await page.reload();
  await expect(page.locator('.door-note')).toContainText('Continue');
  await page.getByRole('button', { name: 'Continue' }).first().click();
  await expect(page.getByRole('article', { name: 'Letter from Rosa' })).toBeVisible();

  // Play to the summary.
  for (let i = 0; i < 120 && !(await page.locator('.summary').isVisible()); i += 1) {
    await playOneBeat(page, 'Alex');
  }
  const summary = page.locator('.summary');
  await expect(summary).toContainText('18 new words');
  await expect(summary).toContainText('Villaluz is on the map');
  await page.getByRole('button', { name: 'Back to the village' }).click();

  // Home: La Casa offers the next quest. The progress stays after a reload.
  await expect(page.locator('.door-note')).toContainText('En la plaza');
  await questSaved(page);
  await page.reload();
  await expect(page.locator('.door-note')).toContainText('En la plaza');
  expect(errors).toEqual([]);
});

test('a wrong choice gives a hint and a tried mark, with kind words', async ({ page }) => {
  await page.goto(START);
  await page.getByRole('button', { name: 'Start' }).first().click();
  await skipArrival(page);
  await page.locator('.ticket__input').fill('Alex');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.locator('.ticket__choice-button[data-value="m"]').click();
  await page.getByRole('button', { name: 'Go to Villaluz' }).click();
  await page.locator('.dock__primary').click(); // narration

  // Step 1: choose the wrong bubble.
  const wrong = steps.get('z1.p.s1')?.options?.find((o) => !o.correct)?.es ?? '';
  await page
    .locator('.option__button')
    .filter({ has: page.locator('.option__text', { hasText: new RegExp(`^${escape(wrong)}$`) }) })
    .click();
  const banner = page.locator('.banner');
  await expect(banner).toHaveAttribute('data-feedback', /not_yet|only_one_left/);
  await expect(page.locator('.option[data-state="tried"]')).toHaveCount(1);
  await expect(page.locator('.banner')).not.toContainText(/wrong|incorrect/i);
});
