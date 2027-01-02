import { test } from '@playwright/test';
import { expect, type Page } from '@playwright/test';
import { loadContent } from '../../src/content/load';

/**
 * Plays quests like a player, one action at a time. The answers come from the
 * content files, never from the screen. Used by the Phase 2 and Phase 3 tests.
 */

/**
 * Waits until a finished quest is saved. The last write of a quest removes the place to continue.
 * A fixed wait is too short on a slow machine: then a reload goes back into the quest.
 */
export async function questSaved(page: Page): Promise<void> {
  const openRun = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('el-mapa');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('The save did not open'));
      });
      const rows = await new Promise<{ settings?: { resume?: unknown } }[]>((resolve, reject) => {
        const request = db.transaction('profile').objectStore('profile').getAll();
        request.onsuccess = () => resolve(request.result as { settings?: { resume?: unknown } }[]);
        request.onerror = () => reject(new Error('The save did not load'));
      });
      db.close();
      return rows.length !== 1 || Boolean(rows[0]?.settings?.resume);
    });
  await expect.poll(openRun).toBe(false);
}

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
  en?: string;
  options?: Option[];
  answer?: string[];
  tiles?: string[];
  priceCents?: number;
  pairs?: string[];
  prompt?: { es: string };
}

// The real loader: word packs become quests only when the content is loaded.
const content = loadContent();
const steps = new Map<string, Step>();
const words: { id: string; es: string; en: string; image?: string; core?: boolean }[] = [];
for (const zone of content.bundle.zones) {
  for (const quest of zone.quests) {
    for (const step of quest.data.steps as unknown as Step[]) steps.set(step.id, step);
  }
  words.push(...(zone.words?.data.words ?? []));
}

/** Word ids of one zone's core words (for test saves). */
export function coreWordIds(zone: number): string[] {
  return words.filter((w) => w.id.startsWith(`z${zone}.`) && w.core !== false).map((w) => w.id);
}

export const START = '/?renderer=canvas';
const NAME = 'Alex';
const SHOTS = process.env.E2E_SHOTS;

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The test player is a man: `{g:man|woman}` becomes the first word. */
function forPlayer(text: string): string {
  return text.replace(/\{g:([^|]*)\|[^}]*\}/g, '$1');
}

/** Summaries seen since the last reset. */
export const counters = { summaries: 0 };
const shot = new Set<string>();
export async function screenshot(page: Page, type: string): Promise<void> {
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

/**
 * A daily review builds its tasks in the game, so their ids are not in the content.
 * This finds the same task by its English sentence, or the word by the text on screen
 * (the test browser has no Spanish voice, so the game shows the text).
 */
async function reviewStep(page: Page, type: string): Promise<Step | undefined> {
  if (type === 'listen_choose') {
    const text = page.locator('.prompt__es [lang="es"]').first();
    if (!(await text.isVisible())) {
      await page.locator('.dock .prompt [data-audio="normal"]').click();
      await page.waitForTimeout(50);
    }
    const es = (await text.isVisible())
      ? ((await text.textContent()) ?? '').trim()
      : await page.evaluate(() =>
          String((window as unknown as Record<string, unknown>).lastSpoken),
        );
    const word = words.find((w) => w.es === es);
    if (!word) throw new Error(`No word for "${es}"`);
    const pictures = (await page.locator('.option__button img').count()) > 0;
    const option = { en: word.en, correct: true, ...(pictures ? { image: word.image ?? '' } : {}) };
    return { id: '', kind: 'task', type, options: [option] };
  }
  if (type === 'dialogue_choice') {
    // A line of a talk plays again: the same options as in its quest.
    const texts = await page.locator('.option__text').allTextContents();
    return [...steps.values()].find(
      (s) =>
        s.type === type &&
        s.options?.length === texts.length &&
        s.options.every((o) => texts.includes(forPlayer(o.es ?? ''))),
    );
  }
  const instruction = (await page.locator('.task__instruction').textContent()) ?? '';
  if (type === 'build_sentence' && instruction.startsWith('Listen')) {
    // A sentence from its sound: the silent test voice keeps the text.
    await page.locator('.dock .prompt [data-audio="normal"]').click();
    await page.waitForTimeout(50);
    const es = await page.evaluate(() =>
      String((window as unknown as Record<string, unknown>).lastSpoken),
    );
    return { id: '', kind: 'task', type, answer: [es] };
  }
  const en = /“(.*)”/.exec(instruction)?.[1];
  if (en === undefined) return undefined;
  const same = [...steps.values()].find((s) => s.type === type && s.en === en);
  if (same || type !== 'build_sentence') return same;
  // The review replays a line of a talk: the player builds the reply that was a choice.
  const reply = [...steps.values()]
    .flatMap((s) => s.options ?? [])
    .find((o) => o.correct && o.en === en && o.es);
  return reply ? { id: '', kind: 'task', type, answer: [reply.es ?? ''] } : undefined;
}

/**
 * The test browser has no voice. This gives it a silent Spanish voice that "speaks" at
 * once and keeps the last text, so that listening tasks work as on a real device.
 */
export async function installVoice(page: Page): Promise<void> {
  // No voice files here: the game then uses the silent voice, and the test can read the text.
  await page.route(/\/audio\/(voice\/.*\.mp3|vb\/.*|voice-index\.json)$/, (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    class Utterance extends EventTarget {
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(public text: string) {
        super();
      }
    }
    const engine = Object.assign(new EventTarget(), {
      getVoices: () => [{ lang: 'es-ES', name: 'Test', localService: true, default: true }],
      cancel: () => undefined,
      speak: (u: Utterance) => {
        w.lastSpoken = u.text;
        queueMicrotask(() => {
          u.dispatchEvent(new Event('start'));
          u.dispatchEvent(new Event('end'));
        });
      },
    });
    Object.defineProperty(window, 'speechSynthesis', { value: engine });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
  });
}

/** The arrival plays one time, for a new player, after the start button. */
export async function skipArrival(page: Page): Promise<void> {
  await page.locator('.arrival').getByRole('button', { name: 'Skip' }).click();
}

/** Does one action. Returns false at the front door. */
export async function beat(page: Page): Promise<boolean> {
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
    await page.locator('.ticket__input').fill(NAME);
    await page.getByRole('button', { name: 'Next' }).click();
    return true;
  }
  if (await page.locator('.ticket__choice-button').first().isVisible()) {
    await page.locator('.ticket__choice-button[data-value="m"]').click();
    return true;
  }
  if (await page.locator('.character').isVisible()) {
    await screenshot(page, 'first-character');
    await page.getByRole('button', { name: 'Go to Villaluz' }).click();
    return true;
  }
  if (await page.locator('.summary').isVisible()) {
    await screenshot(page, 'summary');
    counters.summaries += 1;
    await page.getByRole('button', { name: 'Back to the village' }).click();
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

  if (phase === 'feedback') {
    await page.locator('.task__continue').click();
    return true;
  }
  if (phase === 'meet') {
    const ready = page.getByRole('button', { name: 'Ready' });
    if (await ready.isVisible()) {
      await screenshot(page, 'new-words');
      await ready.click();
      return true;
    }
    await page.locator('.object-chip:not([data-met])').first().click();
    await page.getByRole('button', { name: 'Got it' }).click();
    return true;
  }
  await screenshot(page, type);

  // Only now: a new word in the review has no question yet.
  const step = steps.get(stepId) ?? (await reviewStep(page, type));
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
      const answer = forPlayer(step?.answer?.[0] ?? '');
      let rest = answer;
      while (rest.length > 0) {
        const tiles = page.locator('.tile:not([data-used])');
        const texts = await tiles.allTextContents();
        const next = texts.find((t) => rest === t || rest.startsWith(`${t} `));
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
      // A challenge (Desafío) turns a listening choice into a dictation of its prompt.
      let answer = forPlayer(
        step?.answer?.[0] ?? (type === 'listen_type' ? step?.prompt?.es : '') ?? '',
      );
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
        const label = forPlayer(option.es ?? option.en ?? '');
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

export async function playToDoor(page: Page, limit = 200): Promise<void> {
  for (let i = 0; i < limit; i += 1) {
    if (!(await beat(page))) return;
  }
  throw new Error('The quest did not end');
}

/** Waits until the save queue has written the end of the quest to IndexedDB. */
export async function waitForQuestSaved(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<unknown>((resolve, reject) => {
            const open = indexedDB.open('el-mapa');
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
              const db = open.result;
              const row = db.transaction('profile').objectStore('profile').get('me');
              row.onerror = () => reject(row.error);
              row.onsuccess = () => {
                db.close();
                resolve((row.result as { settings: { resume?: unknown } }).settings.resume ?? null);
              };
            };
          }),
      ),
    )
    .toBeNull();
}

/**
 * Waits until the saved profile on the device has this setting.
 *
 * The app saves in a queue. On a slow machine the queue can be some tenths of a second
 * behind, and a test can reload sooner than any player. Use this before `page.reload()`.
 */
export async function waitForSavedSetting(
  page: Page,
  key: string,
  value: Record<string, unknown>,
): Promise<void> {
  const read = () =>
    page.evaluate(async (name) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('el-mapa');
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      try {
        return await new Promise<unknown>((resolve, reject) => {
          const get = db.transaction('profile').objectStore('profile').get('me');
          get.onsuccess = () => resolve(get.result?.settings?.[name] ?? null);
          get.onerror = () => reject(get.error);
        });
      } finally {
        db.close();
      }
    }, key);
  await expect.poll(read).toMatchObject(value);
}
