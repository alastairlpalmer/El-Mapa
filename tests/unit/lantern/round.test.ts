import { describe, expect, it } from 'vitest';
import type { Word } from '@/content/schema';
import { createProgress } from '@/learner/srs';
import {
  createRound,
  currentWord,
  LIGHTS,
  roundReducer,
  savedRating,
  gap,
  ROOM,
  scatter,
  TARGETS,
  type PickInput,
  type Round,
} from '@/lantern/round';

const NOW = new Date('2026-12-23T20:00:00Z');
const word = (n: number, image = true): Word => ({
  id: `z1.w${n}`,
  es: `la cosa ${n}`,
  en: `thing ${n}`,
  gender: 'f',
  partOfSpeech: 'noun',
  zone: 1,
  tags: [],
  core: true,
  ...(image ? { image: `art/objects/w${n}.webp` } : {}),
});
function input(count: number, extra: Partial<PickInput> = {}): PickInput {
  const words = Array.from({ length: count }, (_, i) => word(i + 1));
  return {
    words: new Map(words.map((w) => [w.id, w])),
    progress: words.map((w, i) => ({ ...createProgress(w.id, NOW), stability: i })),
    leaveOut: { tags: [], words: [] },
    neverTogether: [],
    now: NOW,
    seed: 1,
    ...extra,
  };
}
const start = (count = 9): Round => createRound(input(count))!;
function findAll(round: Round): Round {
  let r = round;
  while (r.phase === 'find') r = roundReducer(r, { type: 'touch', wordId: currentWord(r)! });
  return r;
}

describe('the words of a walk', () => {
  it('needs 4 words with a picture', () => {
    expect(createRound(input(3))).toBeNull();
    expect(createRound(input(4))?.targets).toHaveLength(4);
    expect(createRound(input(9))?.things).toHaveLength(8);
  });

  it('uses only words that the player met and that have a picture', () => {
    const base = input(9);
    const words = new Map(base.words);
    words.set('z1.w1', word(1, false));
    words.set('z1.w99', word(99));
    const round = createRound({ ...base, words })!;
    expect(round.things).not.toContain('z1.w1');
    expect(round.things).not.toContain('z1.w99');
  });

  it('leaves out words that are not things', () => {
    const base = input(12);
    const words = new Map(base.words);
    words.set('z1.w1', { ...word(1), tags: ['numbers'] });
    const leaveOut = { tags: ['numbers'], words: ['z1.w2'] };
    for (let seed = 0; seed < 30; seed += 1) {
      const round = createRound({ ...base, words, leaveOut, seed })!;
      expect(round.things).not.toContain('z1.w1');
      expect(round.things).not.toContain('z1.w2');
    }
  });

  it('takes words of the same zone first', () => {
    const base = input(40);
    const words = new Map(base.words);
    const local = ['z1.w30', 'z1.w31', 'z1.w32', 'z1.w33', 'z1.w34', 'z1.w35'];
    for (const id of local) words.set(id, { ...words.get(id)!, zone: 2 });
    const round = createRound({ ...base, words, zone: 2 })!;
    // Three of the words to find are from the place too. The others are the weakest of all.
    expect(round.targets.filter((id) => local.includes(id))).toHaveLength(3);
    expect(round.things.filter((id) => local.includes(id)).sort()).toEqual(local);
  });

  it('takes the words that need practice most', () => {
    const round = createRound(input(40))!;
    for (const id of round.targets) expect(Number(id.slice(4))).toBeLessThanOrEqual(9);
  });

  it('never puts two words of one group in the dark together', () => {
    const group = ['z1.w1', 'z1.w2', 'z1.w3'];
    for (let seed = 0; seed < 30; seed += 1) {
      const round = createRound(input(12, { neverTogether: [group], seed }))!;
      expect(round.things.filter((id) => group.includes(id)).length).toBeLessThanOrEqual(1);
      expect(round.targets).toHaveLength(TARGETS);
    }
  });
});

describe('find', () => {
  it('a first touch gives more lights than a later one', () => {
    const r = start();
    const target = currentWord(r)!;
    const other = r.things.find((id) => id !== target)!;
    expect(roundReducer(r, { type: 'touch', wordId: target }).lights).toBe(LIGHTS.find);
    const missed = roundReducer(r, { type: 'touch', wordId: other });
    expect(missed).toMatchObject({ lights: 0, wrong: other, tries: 1 });
    expect(roundReducer(missed, { type: 'touch', wordId: target }).lights).toBe(LIGHTS.findLater);
  });

  it('then each found word is named, and the last one found is not first', () => {
    const r = findAll(start());
    expect(r.phase).toBe('name');
    expect([...r.queue].sort()).toEqual([...r.targets].sort());
    expect(r.queue[0]).not.toBe(r.found.at(-1));
    expect(r.results).toEqual([]);
  });
});

describe('name', () => {
  it('all correct: every light burns, one rating for each word', () => {
    let r = findAll(start());
    while (r.phase === 'name') r = roundReducer(r, { type: 'name', verdict: 'correct' });
    expect(r.phase).toBe('end');
    expect(r.lights).toBe(TARGETS * (LIGHTS.find + LIGHTS.name));
    expect(r.results.map((x) => x.rating)).toEqual(Array(TARGETS).fill('good'));
  });

  it('after two wrong names the answer shows, and the word comes back one time', () => {
    let r = findAll(start());
    const word1 = currentWord(r)!;
    r = roundReducer(r, { type: 'name', verdict: 'almost' });
    expect(r.part).toBe('ask');
    r = roundReducer(r, { type: 'name', verdict: 'wrong' });
    expect(r.part).toBe('shown');
    expect(currentWord(r)).toBe(word1);
    r = roundReducer(r, { type: 'continue' });
    expect(r.queue.at(-1)).toBe(word1);
    while (currentWord(r) !== word1) r = roundReducer(r, { type: 'name', verdict: 'correct' });
    r = roundReducer(r, { type: 'help' });
    r = roundReducer(r, { type: 'continue' });
    expect(r.phase).toBe('end');
    expect(r.results.filter((x) => x.wordId === word1)).toEqual([
      { wordId: word1, rating: 'again' },
    ]);
  });

  it('a second try is a "hard" rating with fewer lights', () => {
    let r = findAll(start());
    const before = r.lights;
    r = roundReducer(r, { type: 'name', verdict: 'wrong' });
    r = roundReducer(r, { type: 'name', verdict: 'correct_with_note' });
    expect(r.lights - before).toBe(LIGHTS.nameHelped);
    expect(r.results[0]?.rating).toBe('hard');
  });
});

it('a strong word never gets more than "hard" from a walk', () => {
  const p = createProgress('z1.w1', NOW);
  expect(savedRating('good', { ...p, stability: 12 })).toBe('hard');
  expect(savedRating('good', { ...p, stability: 12 }, false)).toBe('good');
  expect(savedRating('good', { ...p, stability: 0.5 })).toBe('good');
  expect(savedRating('again', { ...p, stability: 12 })).toBe('again');
});

it('things in the background are not hidden again', () => {
  const round = createRound(input(9, { painted: ['z1.w1', 'z1.w2'] }))!;
  expect(round.things).toHaveLength(7);
  expect(round.things).not.toContain('z1.w1');
});

it('scattered things are inside the area, and not on each other or on a painted thing', () => {
  const painted = { x: 100, y: 80, width: 180, height: 120 };
  for (const area of [
    { width: 412, height: 600 },
    { width: 1280, height: 560 },
  ]) {
    for (let seed = 0; seed < 20; seed += 1) {
      const boxes = scatter(5, 80, area, [painted], seed);
      expect(boxes).toHaveLength(5);
      const all = [painted, ...boxes];
      for (const [i, a] of all.entries()) {
        expect(a.x + a.width).toBeLessThanOrEqual(area.width);
        expect(a.y + a.height).toBeLessThanOrEqual(area.height);
        for (const b of all.slice(i + 1)) expect(gap(a, b)).toBeGreaterThanOrEqual(ROOM);
      }
    }
  }
});
