import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { installVoice, screenshot, START } from './player';

/**
 * Touch the things at home, and visit a finished place. Free play: the player sees and hears
 * Spanish, and nothing in the save changes.
 */
interface Quest {
  steps: {
    kind: string;
    speaker?: string;
    es?: string;
    prompt?: { speaker: string; es: string };
  }[];
}
const zone = new URL('../../content/zones/zone1/', import.meta.url);
const read = <T>(file: string) => JSON.parse(readFileSync(new URL(file, zone), 'utf8')) as T;
const words = read<{ words: { id: string; es: string; en: string }[] }>('words.json').words;
const wordOf = (id: string) => words.find((w) => w.id === id)!;
const plaza = read<Quest>('quests/q1-plaza.json');
const linesOfTomas = plaza.steps.flatMap((s) =>
  s.kind === 'line' && s.speaker === 'tomas'
    ? [s.es ?? '']
    : s.prompt?.speaker === 'tomas'
      ? [s.prompt.es]
      : [],
);
/** `{g:man|woman}` can be one of two words. */
const bothForms = linesOfTomas.flatMap((l) =>
  ['$1', '$2'].map((form) => l.replace(/\{g:([^|]*)\|([^}]*)\}/g, form)),
);

async function loadSave(page: Page, file: string): Promise<void> {
  const now = new Date().toISOString();
  const due = new Date(Date.now() + 5 * 864e5).toISOString();
  const save = {
    version: 1,
    exportedAt: now,
    profile: null,
    // The player has met the table and the door, but not the chair.
    wordProgress: ['z1.la-mesa', 'z1.la-puerta', 'z1.la-ventana'].map((wordId) => ({
      wordId,
      fsrsState: { due, reps: 2, state: 2, stability: 10, difficulty: 5, last_review: now },
      dueAt: due,
      stability: 10,
      lookups: 0,
      updatedAt: now,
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
  writeFileSync(file, JSON.stringify(save));
  await installVoice(page);
  await page.goto(`${START}&hour=14&date=2026-12-24`);
  await expect(page.locator('.game-canvas[data-engine="ready"]')).toBeVisible();
  page.on('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('import-save').setInputFiles(file);
  await expect(page.getByText('The save file is loaded.')).toBeVisible();
  await page.keyboard.press('Escape');
}

const lastSpoken = (page: Page) =>
  page.evaluate(() => (window as unknown as { lastSpoken?: string }).lastSpoken);

test('touch a thing at home, and visit the plaza', async ({ page }, info) => {
  await loadSave(page, info.outputPath('save.json'));
  await expect(page.locator('.game-canvas')).toHaveAttribute('data-scene', 'casa.hall');

  // Home: the hall of the house on the map.
  await page.getByTestId('open-hall').click();
  // The word, then the English. A thing that the player has not met says nothing.
  const word = wordOf('z1.la-puerta');
  const door = page.locator('[data-object-id="hall.puerta"]');
  await expect(door).toHaveText(word.es);
  await expect(page.locator('[data-object-id="hall.silla"]')).toHaveCount(0);
  await door.click({ position: { x: 12, y: 40 } });
  const label = page.getByTestId('world-word');
  await expect(label).toHaveText(word.es);
  await expect.poll(() => lastSpoken(page)).toBe(word.es);
  await door.click({ position: { x: 12, y: 40 } });
  await expect(label).toContainText(word.en);
  await screenshot(page, 'home-things');
  await page.keyboard.press('Escape');
  await expect(label).toHaveCount(0);

  await page.getByTestId('leave-hall').click();

  // The map: a finished stop has "Visit".
  await page.getByTestId('book-map').click();
  await screenshot(page, 'map-visit');
  await page.locator('[data-quest="z1.q1-plaza"]').getByTestId('visit').click();
  await expect(page.getByTestId('visit-screen')).toHaveAttribute('data-scene', 'plaza.main');
  if (info.project.name === 'phone') {
    // Don Tomás is in view at the start. The player can look away and back.
    await page.getByRole('button', { name: 'Look left' }).click();
    await page.getByRole('button', { name: 'Look left' }).click();
    await expect(page.locator('[data-object-id="tomas"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Look right' }).click();
    await page.getByRole('button', { name: 'Look right' }).click();
  }

  // Don Tomás says a line of his quest, and then a different one.
  await page.locator('[data-object-id="tomas"]').click();
  const line = page.getByTestId('world-line').locator('[lang="es"]');
  const first = (await line.textContent()) ?? '';
  expect(bothForms).toContain(first);
  await page.getByRole('button', { name: 'Another line' }).click();
  await expect(line).not.toHaveText(first);
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('.world-label__en')).toBeVisible();
  await screenshot(page, 'visit-plaza');

  // Back to the map page, and home.
  await page.getByTestId('visit-back').click();
  await expect(page.locator('.map-stops').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('village')).toBeVisible();
});
