import { describe, expect, it } from 'vitest';
import type { Quest, Step, Word } from '@/content/schema';
import type { CheckAnswer } from '@/engine/contracts';
import type {
  QuestAction,
  QuestContext,
  QuestEvent,
  QuestRunState,
  TaskView,
} from '@/engine/questRunner';
import { createQuestRun, currentView, questReducer } from '@/engine/questRunner';
import {
  coinsFor,
  fromWallet,
  joinTiles,
  matchRating,
  modelTileIds,
  tileOrder,
  walletOf,
} from '@/engine/tasks';

// Test data only. Real game text lives in content/.
const word = (slug: string, es: string, image?: string): Word => ({
  id: `z1.${slug}`,
  es,
  en: `en-${slug}`,
  partOfSpeech: 'other',
  zone: 1,
  tags: [],
  core: true,
  ...(image ? { image } : {}),
});
const WORDS = [
  word('pan', 'el pan', 'art/objects/pan.svg'),
  word('leche', 'la leche', 'art/objects/leche.svg'),
  word('queso', 'el queso', 'art/objects/queso.svg'),
  word('uno', 'uno'),
  word('quiero', 'quiero'),
];

const exact: CheckAnswer = (input, accepted) => {
  const norm = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[¿?¡!.,]/g, '')
      .trim();
  const hit = accepted.find((a) => norm(a) === norm(input));
  return hit
    ? { verdict: 'correct', expected: hit }
    : { verdict: 'wrong', expected: accepted[0] ?? '' };
};

function quest(steps: Step[]): Quest {
  return {
    review: 'not_reviewed',
    id: 'z1.q2-test',
    zone: 1,
    title: { es: 'Prueba', en: 'Test' },
    place: 'panaderia',
    requires: [],
    newWords: [],
    steps: [...steps, { kind: 'summary', id: 'z1.q2.s9', en: 'Done.' } as Step],
    passAccuracy: 0.7,
    rewards: [],
  };
}
const ctxOf = (q: Quest): QuestContext => ({
  quest: q,
  words: new Map(WORDS.map((w) => [w.id, w])),
  letters: new Map(),
  checkAnswer: exact,
  knownWordIds: new Set(WORDS.map((w) => w.id)),
});

const buildSentence: Step = {
  kind: 'task',
  id: 'z1.q2.s1',
  type: 'build_sentence',
  tiles: ['Quiero', 'pan,', 'por', 'favor.', 'leche'],
  answer: ['Quiero pan, por favor.'],
  en: 'I want bread, please.',
  words: ['z1.quiero', 'z1.pan'],
} as Step;
const listenType: Step = {
  kind: 'task',
  id: 'z1.q2.s2',
  type: 'listen_type',
  prompt: { speaker: 'carmen', es: 'Uno.', en: 'One.', audioOnly: true },
  answer: ['uno'],
  words: ['z1.uno'],
} as Step;
const payCoins: Step = {
  kind: 'task',
  id: 'z1.q2.s3',
  type: 'pay_coins',
  prompt: {
    speaker: 'carmen',
    es: 'Un euro con cincuenta.',
    en: 'One euro fifty.',
    audioOnly: true,
  },
  priceCents: 150,
  words: ['z1.uno'],
} as Step;
const matchPairs: Step = {
  kind: 'task',
  id: 'z1.q2.s4',
  type: 'match_pairs',
  matchWith: 'image',
  pairs: ['z1.pan', 'z1.leche', 'z1.queso'],
  words: [],
} as Step;

function play(steps: Step[]) {
  const ctx = ctxOf(quest(steps));
  const started = createQuestRun(ctx, { playerName: 'Ana', addressForm: 'f', seed: 7 });
  let state = started.state;
  const all: QuestEvent[] = [...started.events];
  const act = (action: QuestAction): { state: QuestRunState; ignored?: string } => {
    const r = questReducer(state, action, ctx);
    state = r.state;
    all.push(...r.events);
    return r;
  };
  const view = (): TaskView => currentView(state, ctx) as TaskView;
  return {
    act,
    view,
    events: all,
    get state() {
      return state;
    },
  };
}

const reviewed = (events: QuestEvent[]) =>
  events.filter(
    (e): e is Extract<QuestEvent, { type: 'word_reviewed' }> => e.type === 'word_reviewed',
  );

describe('build_sentence', () => {
  it('shows shuffled tiles, never in the correct order, and accepts the sentence', () => {
    const run = play([buildSentence]);
    const view = run.view();
    expect(view.kind).toBe('task');
    if (view.response.mode !== 'tiles') throw new Error('tiles expected');
    const texts = view.response.tiles.map((t) => t.text);
    expect(texts).toHaveLength(5);
    expect(joinTiles(texts)).not.toBe('Quiero pan, por favor.');
    run.act({ type: 'submit', text: joinTiles(['Quiero', 'pan,', 'por', 'favor.']) });
    expect(run.view().phase).toBe('feedback');
    expect(reviewed(run.events).map((e) => e.rating)).toEqual(['good', 'good']);
  });

  it('shows the model tiles after three wrong tries', () => {
    const run = play([buildSentence]);
    for (let i = 0; i < 3; i += 1) run.act({ type: 'submit', text: 'pan quiero' });
    const view = run.view();
    if (view.response.mode !== 'tiles') throw new Error('tiles expected');
    expect(view.phase).toBe('copy');
    const ids = view.response.modelTileIds ?? [];
    expect(
      ids.map(
        (tileId) =>
          view.response.mode === 'tiles' && view.response.tiles.find((t) => t.id === tileId)?.text,
      ),
    ).toEqual(['Quiero', 'pan,', 'por', 'favor.']);
  });

  it('joins tiles with one space and no space before punctuation', () => {
    expect(joinTiles(['¿Cuánto', 'cuesta', '?'])).toBe('¿Cuánto cuesta?');
    expect(modelTileIds(buildSentence as never, 'Quiero pan, por favor.')).toEqual([
      't0',
      't1',
      't2',
      't3',
    ]);
    expect(modelTileIds(buildSentence as never, 'Quiero agua.')).toBeNull();
    const order = tileOrder(buildSentence as never, 'a');
    expect(order).toEqual(tileOrder(buildSentence as never, 'a'));
  });
});

describe('listen_type', () => {
  it('hides the text until the answer, then rates the word', () => {
    const run = play([listenType]);
    expect(run.view().prompt?.es).toBeNull();
    expect(run.view().response.mode).toBe('text');
    run.act({ type: 'submit', text: 'Uno' });
    expect(run.view().phase).toBe('feedback');
    expect(run.view().prompt?.es).toBe('Uno.');
    expect(reviewed(run.events)[0]?.rating).toBe('good');
  });

  it('repeats the answer in the voice of the person who said it', () => {
    const run = play([listenType]);
    run.act({ type: 'submit', text: 'Uno' });
    expect(run.view().feedback?.speak).toBeTruthy();
    expect(run.view().feedback?.speaker).toBe(run.view().prompt?.speaker);
  });
});

describe('pay_coins', () => {
  it('accepts the exact price from the wallet', () => {
    const run = play([payCoins]);
    const view = run.view();
    if (view.response.mode !== 'coins') throw new Error('coins expected');
    expect(view.response.priceVisible).toBe(false);
    expect(run.act({ type: 'pay', coins: [100, 50] }).ignored).toBeUndefined();
    expect(run.view().phase).toBe('feedback');
    expect(reviewed(run.events)[0]?.rating).toBe('good');
  });

  it('counts a wrong amount, shows the price at level 2 and the coins at level 3', () => {
    const run = play([payCoins]);
    run.act({ type: 'pay', coins: [100] });
    let view = run.view();
    if (view.response.mode !== 'coins') throw new Error('coins expected');
    expect(view.feedback?.kind).toBe('not_yet');
    expect(view.response.lastPaid).toBe(100);
    run.act({ type: 'pay', coins: [200] });
    view = run.view();
    if (view.response.mode !== 'coins') throw new Error('coins expected');
    expect(view.response.priceVisible).toBe(true);
    run.act({ type: 'pay', coins: [50] });
    view = run.view();
    if (view.response.mode !== 'coins') throw new Error('coins expected');
    expect(view.phase).toBe('copy');
    expect(view.response.suggested).toEqual([100, 50]);
    run.act({ type: 'pay', coins: [100, 50] });
    expect(run.view().phase).toBe('feedback');
    expect(reviewed(run.events)[0]?.rating).toBe('again');
  });

  it('refuses coins that are not in the wallet', () => {
    const run = play([payCoins]);
    expect(run.act({ type: 'pay', coins: [5000] }).ignored).toBe('coins_not_in_wallet');
    expect(run.act({ type: 'pay', coins: [] }).ignored).toBe('empty_answer');
  });

  it('finds the fewest coins, or none', () => {
    expect(coinsFor(150, walletOf(payCoins as never))).toEqual([100, 50]);
    expect(coinsFor(3, [2, 2])).toBeNull();
    expect(coinsFor(4, [2, 2])).toEqual([2, 2]);
    expect(fromWallet([2, 2], [2])).toBe(false);
  });
});

describe('match_pairs', () => {
  it('rates each word: wrong matches make that word harder', () => {
    const run = play([matchPairs]);
    const view = run.view();
    if (view.response.mode !== 'pairs') throw new Error('pairs expected');
    expect(view.response.left.map((l) => l.wordId).sort()).toEqual([
      'z1.leche',
      'z1.pan',
      'z1.queso',
    ]);
    run.act({ type: 'match', wordId: 'z1.pan', withWordId: 'z1.leche' });
    const after = run.view();
    if (after.response.mode !== 'pairs') throw new Error('pairs expected');
    expect(after.response.lastWrong).toEqual({ wordId: 'z1.pan', withWordId: 'z1.leche' });
    run.act({ type: 'match', wordId: 'z1.pan', withWordId: 'z1.pan' });
    expect(run.act({ type: 'match', wordId: 'z1.pan', withWordId: 'z1.pan' }).ignored).toBe(
      'already_matched',
    );
    run.act({ type: 'match', wordId: 'z1.leche', withWordId: 'z1.leche' });
    run.act({ type: 'match', wordId: 'z1.queso', withWordId: 'z1.queso' });
    expect(run.view().phase).toBe('feedback');
    const ratings = Object.fromEntries(reviewed(run.events).map((e) => [e.wordId, e.rating]));
    expect(ratings).toEqual({ 'z1.pan': 'hard', 'z1.leche': 'hard', 'z1.queso': 'good' });
  });

  it('show the answer: the words left are "again"', () => {
    const run = play([matchPairs]);
    run.act({ type: 'match', wordId: 'z1.pan', withWordId: 'z1.pan' });
    run.act({ type: 'request_hint' });
    run.act({ type: 'show_answer' });
    expect(run.view().phase).toBe('feedback');
    const ratings = Object.fromEntries(reviewed(run.events).map((e) => [e.wordId, e.rating]));
    expect(ratings['z1.pan']).toBe('hard');
    expect(ratings['z1.leche']).toBe('again');
  });

  it('matchRating follows the table', () => {
    expect(matchRating(0, false, false)).toBe('good');
    expect(matchRating(0, false, true)).toBe('hard');
    expect(matchRating(1, false, false)).toBe('hard');
    expect(matchRating(2, false, false)).toBe('again');
    expect(matchRating(0, true, false)).toBe('again');
  });
});
