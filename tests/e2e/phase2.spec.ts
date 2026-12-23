import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Phase 2: plays the Prologue, Quest 1 and Quest 2 like a player, then the
 * daily review on a later day. The answers come from the content files.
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
  type?: string;
  options?: Option[];
  answer?: string[];
  tiles?: string[];
  priceCents?: number;
  pairs?: string[];
}

const root = new URL('../../content/zones/zone1/', import.meta.url);
const read = <T>(file: string): T => JSON.parse(readFileSync(new URL(file, root), 'utf8')) as T;
const steps = new Map<string, Step>();
for (const file of ['p-llegada', 'q1-plaza', 'q2-panaderia']) {
  for (const step of read<{ steps: Step[] }>(`quests/${file}.json`).steps) steps.set(step.id, step);
}
const words = read<{ words: { id: string; es: string; en: string; image?: string }[] }>(
  'words.json',
).words;

const START = '/?renderer=canvas';
const NAME = 'Alex';
const SHOTS = process.env.PHASE2_SHOTS;

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

let summaries = 0;
const shot = new Set<string>();
async function screenshot(page: Page, type: string): Promise<void> {
  if (!SHOTS || shot.has(type)) return;
  shot.add(type);
  await page.waitForTimeout(1200); // the scene change and the panel slide end
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${type}.png` });
}

/** Pays the price: each time the biggest coin that still fits. */
async function payExactly(page: Page, price: number): Promise<void> {
  let rest = price;
  while (rest > 0) {
    const values = await page
      .locator('.coins__wallet .coin:not([disabled])')
      .evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute('data-cents'))));
    const value = values.filter((v) => v <= rest).sort((a, b) => b - a)[0];
    if (value === undefined) throw new Error(`Cannot pay ${rest}`);
    await page.locator(`.coins__wallet .coin[data-cents="${value}"]`).click();
    rest -= value;
  }
  await page.getByRole('button', { name: 'Pay' }).click();
}

/** Does one action. Returns false at the front door. */
async function beat(page: Page): Promise<boolean> {
  const any = page.locator('.door-note, .ticket, .summary, .task, .dock__primary').first();
  await any.waitFor();
  if (await page.locator('.door-note').isVisible()) return false;
  if (await page.locator('.ticket__input').isVisible()) {
    await page.locator('.ticket__input').fill(NAME);
    await page.getByRole('button', { name: 'Next' }).click();
    return true;
  }
  if (await page.locator('.ticket__choice-button').first().isVisible()) {
    await page.locator('.ticket__choice-button[data-value="m"]').click();
    return true;
  }
  if (await page.locator('.summary').isVisible()) {
    await screenshot(page, 'summary');
    summaries += 1;
    await page.getByRole('button', { name: 'Done for today' }).click();
    return true;
  }
  const task = page.locator('.task');
  if (!(await task.isVisible())) {
    await page.locator('.dock__primary').click();
    return true;
  }
  const stepId = (await task.getAttribute('data-step')) ?? '';
  const type = (await task.getAttribute('data-task-type')) ?? '';
  const phase = await task.getAttribute('data-phase');
  const step = steps.get(stepId);

  if (phase === 'feedback') {
    await page.locator('.task__continue').click();
    return true;
  }
  if (phase === 'meet') {
    await page.locator('.object-chip:not([data-met])').first().click();
    await page.getByRole('button', { name: 'Got it' }).click();
    return true;
  }
  await screenshot(page, type);

  const answerBox = page.getByLabel('Your answer');
  switch (type) {
    case 'name_object': {
      const src = (await page.locator('.text-answer__object img').getAttribute('src')) ?? '';
      const word = words.find((w) => w.image && src.endsWith(w.image));
      await answerBox.fill(word?.es ?? '');
      await answerBox.press('Enter');
      return true;
    }
    case 'build_sentence': {
      const answer = step?.answer?.[0] ?? '';
      let rest = answer;
      while (rest.length > 0) {
        const tiles = page.locator('.tile:not([data-used])');
        const texts = await tiles.allTextContents();
        const next = texts.find((t) => rest.startsWith(t));
        if (!next) throw new Error(`No tile for "${rest}"`);
        await tiles
          .filter({ hasText: new RegExp(`^${escape(next)}$`) })
          .first()
          .click();
        rest = rest.slice(next.length).trimStart();
      }
      await page.getByRole('button', { name: 'Check' }).click();
      return true;
    }
    case 'pay_coins':
      await payExactly(page, step?.priceCents ?? 0);
      return true;
    case 'match_pairs': {
      const left = page.locator('.pair[data-side="es"]:not([data-matched])');
      const wordId = await left.first().getAttribute('data-word-id');
      await left.first().click();
      await page.locator(`.pair[data-side="partner"][data-word-id="${wordId}"]`).click();
      return true;
    }
    case 'say_repeat':
    case 'fill_gap':
    case 'listen_type': {
      let answer = step?.answer?.[0] ?? '';
      if (answer === '{playerName}') answer = NAME;
      if (!step) {
        // Daily review: the word comes from the English meaning or the hidden prompt.
        const meaningLine = page.locator('.text-answer__meaning');
        const meaning =
          (await meaningLine.count()) > 0 ? ((await meaningLine.textContent()) ?? '') : '';
        const en = meaning.replace(/^In English:\s*/, '').trim();
        const byMeaning = words.find((w) => w.en === en);
        if (byMeaning) {
          answer = byMeaning.es;
        } else {
          // A listening task: ask for the answer (hint, hint, show), then copy it.
          const copyLine = page.locator('.text-answer__copy strong');
          for (let i = 0; i < 4 && (await copyLine.count()) === 0; i += 1) {
            const show = page.getByRole('button', { name: 'Show the answer' });
            if (await show.isVisible()) await show.click();
            else await page.getByRole('button', { name: 'Hint' }).click();
          }
          answer = (await page.locator('.text-answer__copy strong').textContent()) ?? '';
        }
      }
      await answerBox.fill(answer);
      await answerBox.press('Enter');
      return true;
    }
    default: {
      const option = step?.options?.find((o) => o.correct);
      if (!option) throw new Error(`No correct option in ${stepId}`);
      if (option.image) {
        await page.locator(`.option__button:has(img[alt="${option.en ?? ''}"])`).click();
      } else {
        const label = (option.es ?? option.en ?? '').replace(/\{g:([^|]*)\|[^}]*\}/g, '$1');
        await page
          .locator('.option__button')
          .filter({
            has: page.locator('.option__text', { hasText: new RegExp(`^${escape(label)}$`) }),
          })
          .click();
      }
      return true;
    }
  }
}

async function playToDoor(page: Page, limit = 200): Promise<void> {
  for (let i = 0; i < limit; i += 1) {
    if (!(await beat(page))) return;
  }
  throw new Error('The quest did not end');
}

test('Prologue, Quest 1, Quest 2, then the daily review on a later day', async ({ page }) => {
  test.setTimeout(process.env.CI ? 480_000 : 180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install({ time: new Date('2026-12-01T09:00:00Z') });
  await page.goto(START);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();

  await page.getByRole('button', { name: 'Start' }).first().click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('En la plaza');
  await screenshot(page, 'home');

  await page.locator('.door__go', { hasText: 'Start' }).click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('La panadería');

  await page.locator('.door__go', { hasText: 'Start' }).click();
  await playToDoor(page);
  await expect(page.locator('.door-note')).toContainText('The kitchen is open.');

  // Three days later: words are due. The home offers the review first.
  await page.waitForTimeout(500);
  await page.clock.fastForward(72 * 60 * 60 * 1000);
  await page.reload();
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  const review = page.getByTestId('start-review');
  await expect(review).toBeVisible();
  await screenshot(page, 'home-review');
  await review.click();
  summaries = 0;
  await playToDoor(page);
  // The review ends with its own summary, then back home.
  expect(summaries).toBe(1);
  await expect(page.locator('.door-note')).toBeVisible();
  expect(errors).toEqual([]);
});
