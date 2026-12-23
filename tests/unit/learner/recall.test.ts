import { describe, expect, it } from 'vitest';
import type { Quest, Step, Word } from '@/content/schema';
import { countedStepIds } from '@/engine/tasks';
import { producedWordIds, RECALL_MAX_WORDS, recallWordIds, withRecall } from '@/learner/recall';

// Test data only.
const word = (slug: string, partOfSpeech: Word['partOfSpeech'] = 'noun'): Word => ({
  id: `z1.${slug}`,
  es: `la ${slug}`,
  en: `en-${slug}`,
  partOfSpeech,
  zone: 1,
  tags: [],
  core: true,
});
const SLUGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const WORDS = new Map(SLUGS.map((slug) => [`z1.${slug}`, word(slug)] as const));
const IDS = [...WORDS.keys()];

let n = 0;
const step = (data: Record<string, unknown>): Step =>
  ({ kind: 'task', id: `z1.t.s${(n += 1)}`, ...data }) as unknown as Step;
const listen = (id: string, check = false): Step =>
  step({
    type: 'listen_choose',
    prompt: { speaker: 'x', es: 'x', en: 'x' },
    options: [
      { en: 'x', correct: true },
      { en: 'y', correct: false },
    ],
    words: [id],
    ...(check ? { check } : {}),
  });
const gap = (answer: string, ids: string[]): Step =>
  step({ type: 'fill_gap', text: 'Hay ___.', en: 'x', answer: [answer], words: ids });
const summary = { kind: 'summary', id: 'z1.t.s99', en: 'Done.' } as Step;

const quest = (steps: Step[], newWords: string[] = IDS): Quest => ({
  review: 'not_reviewed',
  id: 'z1.t',
  zone: 1,
  title: { es: 't', en: 't' },
  place: 'plaza',
  requires: [],
  newWords,
  steps: [...steps, summary],
  passAccuracy: 0.7,
  rewards: [],
});

describe('the words of the recall round', () => {
  it('a word that a gap or a sentence asks for is not asked again', () => {
    const q = quest([gap('la a', ['z1.a', 'z1.b']), listen('z1.c', true)]);
    // `b` is only near the gap: the player did not write it.
    expect([...producedWordIds(q, WORDS)]).toEqual(['z1.a']);
    expect(recallWordIds(q, WORDS)).not.toContain('z1.a');
    expect(recallWordIds(q, WORDS)).toContain('z1.b');
  });

  it('takes the words with the least practice, in the order of the quest', () => {
    const q = quest([listen('z1.a', true), listen('z1.c')]);
    expect(recallWordIds(q, WORDS)).toEqual(['z1.b', 'z1.d', 'z1.e', 'z1.f', 'z1.g', 'z1.h']);
    expect(recallWordIds(q, WORDS)).toHaveLength(RECALL_MAX_WORDS);
  });

  it('small words give way to other words', () => {
    const words = new Map(WORDS).set('z1.a', word('a', 'other'));
    expect(recallWordIds(quest([]), words)).not.toContain('z1.a');
  });
});

describe('the quest with its recall round', () => {
  it('the round is before the summary and does not count for the pass accuracy', () => {
    const q = quest([listen('z1.a', true)], ['z1.a', 'z1.b']);
    const full = withRecall(q, WORDS);
    expect(full.steps.map((s) => s.id)).toEqual([
      q.steps[0]?.id,
      'z1.t.s900.1',
      'z1.t.s900.2',
      'z1.t.s99',
    ]);
    expect(full.steps[1]).toMatchObject({ type: 'fill_gap', en: 'en-a', answer: ['la a'] });
    expect(countedStepIds(full.steps)).toEqual(countedStepIds(q.steps));
    expect(withRecall(q, WORDS)).toEqual(full);
  });

  it('a quest with no final check, or with nothing to recall, stays the same', () => {
    const noCheck = quest([listen('z1.a')], ['z1.a']);
    expect(withRecall(noCheck, WORDS)).toBe(noCheck);
    const allWritten = quest([{ ...gap('la a', ['z1.a']), check: true } as Step], ['z1.a']);
    expect(withRecall(allWritten, WORDS)).toBe(allWritten);
  });
});
