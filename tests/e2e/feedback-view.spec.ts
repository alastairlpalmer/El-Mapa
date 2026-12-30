import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { beat, installVoice, screenshot, START } from './player';

/**
 * The answer to "was I right?" is always on the screen: the player never scrolls to it.
 * Plays the Prologue on screens of different sizes and looks at the panel after each answer.
 */
const SCREENS = [
  { name: 'laptop', width: 1280, height: 768 },
  { name: 'small laptop', width: 1280, height: 640 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'small phone', width: 320, height: 568 },
];

const WORDS = (
  JSON.parse(
    readFileSync(new URL('../../content/zones/zone1/words.json', import.meta.url), 'utf8'),
  ) as { words: { id: string; es: string; en: string; image?: string }[] }
).words;

/** A save with twelve weak words that are due: the review asks for their meaning. */
function reviewSave() {
  const now = new Date().toISOString();
  // A word comes back only some hours after the player saw it.
  const seen = new Date(Date.now() - 3 * 864e5).toISOString();
  // Words with no picture: their answers are a list, the tallest kind of choice.
  const plain = WORDS.filter((w) => !w.image);
  return {
    version: 1,
    exportedAt: now,
    profile: null,
    wordProgress: plain.slice(0, 12).map((w) => ({
      wordId: w.id,
      fsrsState: { due: now, reps: 1, state: 2, stability: 1, difficulty: 5, last_review: seen },
      dueAt: now,
      stability: 1,
      lookups: 0,
      updatedAt: seen,
    })),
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
  };
}

/** What is cut off or covered in the panel now. An empty list is good. */
async function hidden(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const dock = document.querySelector('.dock');
    if (!dock) return ['no panel'];
    // The panel and the banner move into place first.
    await Promise.all(
      dock.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined)),
    );
    const problems: string[] = [];
    if (dock.scrollWidth > dock.clientWidth) problems.push('the panel is too wide');
    const parts = ['.banner', '.task__continue', '.option[data-state="correct"]'];
    for (const part of parts) {
      const node = dock.querySelector(part);
      if (!node) continue;
      const box = node.getBoundingClientRect();
      const x = box.left + box.width / 2;
      for (const y of [box.top + 4, box.bottom - 4]) {
        const top = document.elementFromPoint(x, y);
        if (!top || !(node.contains(top) || top.contains(node)) || y > window.innerHeight)
          problems.push(`${part} at ${Math.round(y)}`);
      }
    }
    return problems;
  });
}

/** The Spanish word of the task: the text on the screen, or what the voice says. */
async function promptWord(page: Page): Promise<string> {
  const sound = page.locator('.dock .prompt [data-audio="normal"]');
  if (!(await sound.isVisible())) return '';
  await sound.click();
  await page.waitForTimeout(50);
  const text = page.locator('.prompt__es [lang="es"]').first();
  if (await text.isVisible()) return ((await text.textContent()) ?? '').trim();
  return page.evaluate(() => (window as unknown as { lastSpoken?: string }).lastSpoken ?? '');
}

/** Plays to the end. With `wrongFirst`, it first selects a wrong answer in each choice. */
async function play(page: Page, wrongFirst: boolean): Promise<void> {
  const problems: string[] = [];
  const seen = new Set<string>();
  let last = '';
  let wrongs = 0;
  const look = async (when: string) => {
    for (const problem of await hidden(page)) problems.push(`${when}: ${problem}`);
  };
  for (let i = 0; i < 200; i += 1) {
    const task = page.locator('.task');
    const step = (await task.isVisible()) ? ((await task.getAttribute('data-step')) ?? '') : '';
    const phase = step ? await task.getAttribute('data-phase') : null;
    if (phase === 'feedback') {
      seen.add(step);
      await look(step);
      const shape =
        (await task.locator('.options').count()) > 0
          ? await task.locator('.options').getAttribute('class')
          : 'other';
      await screenshot(
        page,
        `after-${shape?.split('--')[1] ?? 'other'}-${page.viewportSize()?.width}x${page.viewportSize()?.height}`,
      );
    } else if (wrongFirst && phase === 'answer' && step !== last) {
      last = step;
      const es = await promptWord(page);
      const right = WORDS.find((w) => w.es === es)?.en;
      const wrong = page.locator('.option__button').filter({
        hasNotText: right ?? '',
        hasNot: page.getByAltText(right ?? '', { exact: true }),
      });
      if (right && (await wrong.count()) > 0) {
        await wrong.last().click();
        await expect(page.locator('.banner--wrong')).toBeVisible();
        await look(`${step} (wrong)`);
        wrongs += 1;
      }
    }
    if (!(await beat(page))) break;
  }
  expect(seen.size).toBeGreaterThan(5);
  if (wrongFirst) expect(wrongs).toBeGreaterThan(2);
  expect(problems).toEqual([]);
}

for (const { name, width, height } of SCREENS) {
  test(`the feedback is in view after each answer: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'The test sets its own screen sizes.');
    test.setTimeout(process.env.CI ? 300_000 : 120_000);
    await page.setViewportSize({ width, height });
    await installVoice(page);
    await page.goto(START);
    await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
    await page.getByRole('button', { name: 'Start' }).first().click();

    await play(page, false);
  });
}

// The review is longer. It has the tallest choices: four answers in a list.
for (const { name, width, height } of SCREENS.filter((_, i) => i % 3 === 0)) {
  test(`the feedback is in view in the daily review: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'The test sets its own screen sizes.');
    test.setTimeout(process.env.CI ? 300_000 : 120_000);
    await page.setViewportSize({ width, height });
    await installVoice(page);
    await page.goto(START);
    await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
    page.on('dialog', (dialog) => void dialog.accept());
    const file = info.outputPath('save.json');
    writeFileSync(file, JSON.stringify(reviewSave()));
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByTestId('import-save').setInputFiles(file);
    await expect(page.getByText('The save file is loaded.')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByTestId('start-review').click();
    await play(page, true);
  });
}
