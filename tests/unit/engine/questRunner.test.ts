import { describe, expect, it } from 'vitest';
import type { Letter, Quest, Step, Task, Word } from '@/content/schema';
import type { CheckAnswer } from '@/engine/contracts';
import type {
  QuestAction,
  QuestContext,
  QuestEvent,
  QuestRunState,
  QuestView,
  TaskView,
} from '@/engine/questRunner';
import {
  cleanPlayerName,
  createQuestRun,
  currentView,
  questReducer,
  questSignature,
  resumeQuestRun,
  supportMode,
} from '@/engine/questRunner';

// ---------------------------------------------------------------------------
// Test data only ("uno", "dos"). Real game text lives in content/.
// ---------------------------------------------------------------------------

function word(slug: string, es: string, extra: Partial<Word> = {}): Word {
  return {
    id: `z1.${slug}`,
    es,
    en: `en-${slug}`,
    partOfSpeech: 'other',
    zone: 1,
    tags: [],
    core: true,
    ...extra,
  };
}
const noun = (slug: string, es: string): Word =>
  word(slug, es, { partOfSpeech: 'noun', gender: 'f', image: `art/objects/${slug}.svg` });

const WORDS = [
  word('uno', 'uno'),
  word('dos', 'dos'),
  word('tres', 'tres'),
  word('gracias', 'gracias'),
  word('adios', 'adiós'),
  noun('la-mesa', 'la mesa'),
  noun('la-silla', 'la silla'),
  noun('la-lampara', 'la lámpara'),
];
const W = Object.fromEntries(WORDS.map((w) => [w.id.slice(3), w.id])) as Record<string, string>;
const id = (slug: string): string => W[slug] ?? `z1.${slug}`;

const LETTER: Letter = {
  review: 'not_reviewed',
  id: 'z1.letter-test',
  zone: 1,
  from: 'rosa',
  title: { en: 'Test letter' },
  lines: [
    { es: 'Hola, {g:querido|querida} {playerName}:', en: 'Hello, dear {playerName}:' },
    { es: 'Uno, dos.', en: 'One, two.' },
    { es: 'Tres.', en: 'Three.' },
  ],
  glosses: [
    { text: 'Uno', en: 'one', word: id('uno') },
    { text: 'dos', en: 'two', word: id('dos') },
    { text: 'Tres', en: 'three', word: id('tres') },
  ],
};

/** A small checker: exact, missing accent (note), one wrong letter (almost), wrong. */
const fakeCheck: CheckAnswer = (input, accepted) => {
  const norm = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[¿?¡!.,;:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const plain = (s: string): string =>
    norm(s)
      .normalize('NFD')
      .replace(/[\u0300-\u0301]/g, '')
      .normalize('NFC');
  const near = (a: string, b: string): boolean =>
    a.length === b.length && a.length >= 5 && [...a].filter((ch, i) => ch !== b[i]).length === 1;
  const given = norm(input);
  for (const answer of accepted)
    if (norm(answer) === given) return { verdict: 'correct', expected: answer };
  for (const answer of accepted) {
    if (plain(answer) === plain(given))
      return { verdict: 'correct_with_note', note: 'missing_accent', expected: answer };
    if (norm(answer).split(' ').slice(1).join(' ') === given) {
      return { verdict: 'correct_with_note', note: 'missing_article', expected: answer };
    }
  }
  for (const answer of accepted)
    if (near(norm(answer), given)) return { verdict: 'almost', expected: answer };
  return { verdict: 'wrong', expected: accepted[0] ?? '' };
};

let stepNumber = 0;
function quest(steps: Step[], extra: Partial<Quest> = {}): Quest {
  return {
    review: 'not_reviewed',
    id: 'z1.q1-test',
    zone: 1,
    title: { es: 'Prueba', en: 'Test' },
    place: 'casa',
    requires: [],
    newWords: steps.flatMap((s) => s.introduces ?? []),
    steps,
    passAccuracy: 0.7,
    rewards: [{ kind: 'map_piece', regionId: 'villaluz' }],
    ...extra,
  };
}
const sid = (n: number | string): string => `z1.q1.s${n}`;
const nextId = (): string => sid((stepNumber += 1));

function context(q: Quest, extra: Partial<QuestContext> = {}): QuestContext {
  return {
    quest: q,
    words: new Map(WORDS.map((w) => [w.id, w])),
    letters: new Map([[LETTER.id, LETTER]]),
    checkAnswer: fakeCheck,
    ...extra,
  };
}

// --- step builders ----------------------------------------------------------

const nameObject = (slug: string, extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'name_object',
    word: id(slug),
    objectId: `hall.${slug.replace(/^la-/, '')}`,
    words: [id(slug)],
    ...extra,
  }) as Step;

const sayRepeat = (extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'say_repeat',
    prompt: { speaker: 'javi', es: 'Uno para {playerName}.', en: 'One for {playerName}.' },
    say: { es: 'Gracias.', en: 'Thank you.' },
    answer: ['Gracias.', 'Muchas gracias.'],
    words: [id('gracias')],
    hint: 'Thank him.',
    ...extra,
  }) as Step;

const fillGap = (extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'fill_gap',
    text: 'Uno, ___, tres.',
    en: 'One, two, three.',
    answer: ['dos'],
    words: [id('dos')],
    ...extra,
  }) as Step;

const dialogue = (extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'dialogue_choice',
    prompt: { speaker: 'javi', es: '¡Adiós, {playerName}!', en: 'Goodbye, {playerName}!' },
    options: [
      { es: '¡Adiós!', en: 'Goodbye!', correct: true },
      { es: 'Gracias.', en: 'Thank you.', correct: false },
    ],
    words: [id('adios')],
    hint: 'He is leaving.',
    ...extra,
  }) as Step;

const fourOptions = [
  { es: 'Gracias.', correct: false },
  { es: 'Uno, dos.', correct: false },
  { es: '¡Adiós!', correct: true },
  { es: 'Dos, tres.', correct: false },
];

const listen = (extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'listen_choose',
    prompt: { speaker: 'radio', es: 'Uno.', en: 'One.', audioOnly: true },
    options: [
      { image: 'art/objects/uno.svg', en: 'one thing', correct: true },
      { image: 'art/objects/dos.svg', en: 'two things', correct: false },
      { image: 'art/objects/tres.svg', en: 'three things', correct: false },
    ],
    words: [id('uno')],
    ...extra,
  }) as Step;

const readChoose = (extra: Partial<Task> = {}): Step =>
  ({
    kind: 'task',
    id: nextId(),
    type: 'read_choose',
    letter: LETTER.id,
    question: { en: 'What does {playerName} count?' },
    options: [
      { en: 'To three', correct: true },
      { en: 'To ten', correct: false },
    ],
    words: [id('uno'), id('dos')],
    ...extra,
  }) as Step;

const narration = (extra: Partial<Step> = {}): Step =>
  ({ kind: 'narration', id: nextId(), en: 'You arrive, {playerName}.', ...extra }) as Step;
const summary = (): Step => ({ kind: 'summary', id: nextId(), en: '{newWordCount} new words.' });

// --- driver -----------------------------------------------------------------

interface Game {
  ctx: QuestContext;
  state: QuestRunState;
  events: QuestEvent[];
  send(action: QuestAction): QuestEvent[];
  view(): QuestView;
  task(): TaskView;
  ignored: string | undefined;
}

function start(
  q: Quest,
  extra: Partial<QuestContext> = {},
  options = { playerName: 'Alex', addressForm: 'f' as const, seed: 3 },
): Game {
  const ctx = context(q, extra);
  const first = createQuestRun(ctx, options);
  const game: Game = {
    ctx,
    state: first.state,
    events: [...first.events],
    ignored: undefined,
    send(action) {
      const before = JSON.stringify(game.state);
      const result = questReducer(game.state, action, ctx);
      expect(JSON.stringify(game.state)).toBe(before); // the reducer never changes its input
      game.ignored = result.ignored;
      if (result.ignored !== undefined) {
        expect(result.state).toBe(game.state);
        expect(result.events).toEqual([]);
      }
      // The state must survive a save and a load.
      game.state = JSON.parse(JSON.stringify(result.state)) as QuestRunState;
      expect(currentView(game.state, ctx)).toEqual(currentView(result.state, ctx));
      game.events.push(...result.events);
      return result.events;
    },
    view: () => currentView(game.state, ctx),
    task() {
      const view = game.view();
      if (view.kind !== 'task') throw new Error(`expected a task view, got ${view.kind}`);
      return view;
    },
  };
  return game;
}

const ofType = <T extends QuestEvent['type']>(
  events: QuestEvent[],
  type: T,
): Extract<QuestEvent, { type: T }>[] =>
  events.filter((e): e is Extract<QuestEvent, { type: T }> => e.type === type);

function correctOption(view: TaskView, game: Game): string {
  const step = game.ctx.quest.steps[view.stepIndex];
  if (step?.kind !== 'task' || !('options' in step)) throw new Error('no options');
  return `o${step.options.findIndex((o) => o.correct)}`;
}
function wrongOption(view: TaskView, game: Game): string {
  if (view.response.mode !== 'options') throw new Error('no options');
  const right = correctOption(view, game);
  const option = view.response.options.find((o) => o.state === 'active' && o.id !== right);
  if (!option) throw new Error('no wrong option left');
  return option.id;
}

// ---------------------------------------------------------------------------

describe('name_object', () => {
  it('presents the word card, then asks for the name', () => {
    const game = start(quest([nameObject('la-mesa', { introduces: [id('la-mesa')] }), summary()]));
    let view = game.task();
    expect(view.phase).toBe('meet');
    expect(view.newWords.map((c) => [c.wordId, c.met, c.objectId])).toEqual([
      [id('la-mesa'), false, 'hall.mesa'],
    ]);
    expect(ofType(game.events, 'word_introduced')).toEqual([]);

    game.send({ type: 'continue' });
    expect(game.ignored).toBe('cards_not_all_met');
    game.send({ type: 'submit', text: 'la mesa' });
    expect(game.ignored).toBe('not_waiting_for_an_answer');

    expect(game.send({ type: 'meet_word', wordId: id('la-mesa') })).toEqual([
      { type: 'word_introduced', wordId: id('la-mesa') },
    ]);
    game.send({ type: 'meet_word', wordId: id('la-mesa') });
    expect(game.ignored).toBe('card_already_met');
    game.send({ type: 'continue' });

    view = game.task();
    expect(view.phase).toBe('answer');
    expect(view.response.mode === 'text' && view.response.object).toMatchObject({
      objectId: 'hall.mesa',
      image: 'art/objects/la-mesa.svg',
      audioAllowed: false,
      status: 'current',
    });
    expect(view.english.visible).toBe(false); // think first, also at a first meeting
    expect(JSON.stringify(view)).not.toContain('la mesa'); // the answer is not in the view
    expect(view.newWords).toEqual([]); // the label closes while the player names the object

    const events = game.send({ type: 'submit', text: 'La mesa' });
    expect(ofType(events, 'word_reviewed')).toEqual([
      {
        type: 'word_reviewed',
        wordId: id('la-mesa'),
        taskType: 'name_object',
        rating: 'good',
        correct: true,
        stepId: view.stepId,
      },
    ]);
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: true,
      tries: 1,
      supportUsed: [],
      inputMode: 'typed',
      rating: 'good',
      counted: true,
    });
    view = game.task();
    expect(view.phase).toBe('feedback');
    expect(view.canContinue).toBe(true);
    expect(view.feedback).toMatchObject({ kind: 'correct', answer: 'la mesa', speak: 'la mesa' });
    expect(view.objects[0]?.status).toBe('named');
  });

  it('walks the support ladder: hint, more support, answer shown, copy', () => {
    const game = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    expect(game.task().phase).toBe('answer');
    expect(game.task().hint).toMatchObject({ level: 0, next: 'hint', firstLetters: null });
    expect(game.task().english.visible).toBe(false);

    game.send({ type: 'submit', text: '   ' });
    expect(game.ignored).toBe('empty_answer');

    game.send({ type: 'submit', text: 'zzz' });
    let view = game.task();
    expect(view.feedback?.kind).toBe('not_yet');
    expect(view.hint).toMatchObject({ level: 1, firstLetters: 'la m', shape: null, answer: null });
    expect(view.english.visible).toBe(false);

    const second = game.send({ type: 'submit', text: 'zzz' });
    expect(second).toEqual([{ type: 'audio_cue', what: 'prompt', rate: 'slow' }]);
    view = game.task();
    expect(view.hint).toMatchObject({
      level: 2,
      shape: 'l_ m___',
      answer: null,
      next: 'show_answer',
    });
    expect(view.english.visible).toBe(true);
    expect(view.response.mode === 'text' && view.response.object?.audioAllowed).toBe(true);

    const third = game.send({ type: 'submit', text: 'zzz' });
    expect(third).toEqual([{ type: 'audio_cue', what: 'answer', rate: 'normal' }]);
    view = game.task();
    expect(view.phase).toBe('copy');
    expect(view.feedback).toMatchObject({ kind: 'answer_shown', answer: 'la mesa' });
    expect(view.hint).toMatchObject({ level: 3, answer: 'la mesa', next: null });

    // The copy cannot fail: a wrong copy changes nothing.
    game.send({ type: 'submit', text: 'zzz' });
    expect(game.task().phase).toBe('copy');
    expect(game.task().feedback?.kind).toBe('answer_shown');

    const done = game.send({ type: 'submit', text: 'la mesa' });
    expect(ofType(done, 'word_reviewed')[0]).toMatchObject({ rating: 'again', correct: false });
    expect(ofType(done, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: false,
      tries: 4,
      supportUsed: ['hint1', 'hint2', 'answer_shown'],
      rating: 'again',
    });
    expect(game.task().feedback).toMatchObject({ kind: 'correct', afterAnswerShown: true });
  });

  it('rates try 2 as hard and try 3 as again', () => {
    const two = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    two.send({ type: 'submit', text: 'zzz' });
    expect(ofType(two.send({ type: 'submit', text: 'la mesa' }), 'word_reviewed')[0]?.rating).toBe(
      'hard',
    );

    const three = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    three.send({ type: 'submit', text: 'zzz' });
    three.send({ type: 'submit', text: 'zzz' });
    const events = three.send({ type: 'submit', text: 'la mesa' });
    expect(ofType(events, 'word_reviewed')[0]?.rating).toBe('again');
    expect(ofType(events, 'task_completed')[0]?.tries).toBe(3);
  });

  it('gives the first "almost" free and counts the second', () => {
    const game = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    game.send({ type: 'submit', text: 'la masa' });
    let view = game.task();
    expect(view.feedback).toMatchObject({ kind: 'almost', answer: null });
    expect(view.hint.level).toBe(0);
    expect(game.state.beat).toMatchObject({ wrongTries: 0, almostUsed: true });

    game.send({ type: 'submit', text: 'la masa' });
    view = game.task();
    expect(view.feedback?.kind).toBe('almost');
    expect(view.hint.level).toBe(1);
    expect(game.state.beat).toMatchObject({ wrongTries: 1 });

    // Free almost, then correct: it counts as correct on the first try.
    const free = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    free.send({ type: 'submit', text: 'la masa' });
    const events = free.send({ type: 'submit', text: 'la mesa' });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({ rating: 'good', correct: true });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({ firstTryCorrect: true, tries: 1 });
  });

  it('accepts a missing accent or article with a note, and it is not a mistake', () => {
    const accent = start(quest([nameObject('la-lampara'), summary()]), {
      knownWordIds: new Set([id('la-lampara')]),
    });
    const events = accent.send({ type: 'submit', text: 'la lampara' });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({ rating: 'good', correct: true });
    expect(accent.task().feedback).toMatchObject({
      kind: 'correct_with_note',
      note: 'missing_accent',
      answer: 'la lámpara',
    });

    const article = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    article.send({ type: 'submit', text: 'mesa' });
    expect(article.task().feedback).toMatchObject({
      kind: 'correct_with_note',
      note: 'missing_article',
      answer: 'la mesa',
    });
    expect(article.task().result).toEqual({ firstTryCorrect: true, tries: 1 });
  });

  it('hints on request: level 1, level 2, then "show the answer"', () => {
    const game = start(quest([nameObject('la-mesa', { hint: 'Look at the hall.' }), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    game.send({ type: 'request_hint' });
    expect(game.task().hint).toMatchObject({
      level: 1,
      text: 'Look at the hall.',
      firstLetters: null,
      next: 'hint',
    });
    expect(game.send({ type: 'request_hint' })).toEqual([
      { type: 'audio_cue', what: 'prompt', rate: 'slow' },
    ]);
    expect(game.task().hint).toMatchObject({ level: 2, shape: 'l_ m___', next: 'show_answer' });
    game.send({ type: 'request_hint' });
    expect(game.ignored).toBe('use_show_answer');
    game.send({ type: 'show_answer' });
    expect(game.task().phase).toBe('copy');
    const events = game.send({ type: 'submit', text: 'la mesa' });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: false,
      rating: 'again',
      tries: 1,
    });

    const one = start(quest([nameObject('la-mesa'), summary()]), {
      knownWordIds: new Set([id('la-mesa')]),
    });
    one.send({ type: 'request_hint' });
    const hard = one.send({ type: 'submit', text: 'la mesa' });
    expect(ofType(hard, 'word_reviewed')[0]).toMatchObject({ rating: 'hard', correct: true });
  });

  it('lets the player name the objects of a group in any order', () => {
    const steps = [
      nameObject('la-mesa', {
        id: sid('7.1'),
        introduces: [id('la-mesa'), id('la-silla'), id('la-lampara')],
      }),
      nameObject('la-silla', { id: sid('7.2') }),
      nameObject('la-lampara', { id: sid('7.3') }),
      nameObject('la-mesa', { id: sid('8'), objectId: 'hall.otra' }),
      summary(),
    ];
    const game = start(quest(steps));
    let view = game.task();
    expect(view.phase).toBe('meet');
    expect(view.newWords.map((c) => c.objectId)).toEqual([
      'hall.mesa',
      'hall.silla',
      'hall.lampara',
    ]);
    for (const card of view.newWords) game.send({ type: 'meet_word', wordId: card.wordId });
    game.send({ type: 'continue' });

    view = game.task();
    expect(view.objects.map((o) => [o.objectId, o.status])).toEqual([
      ['hall.mesa', 'current'],
      ['hall.silla', 'waiting'],
      ['hall.lampara', 'waiting'],
    ]);
    game.send({ type: 'select_object', objectId: 'hall.otra' }); // a different plan step: not in the group
    expect(game.ignored).toBe('object_not_waiting');

    const events = game.send({ type: 'select_object', objectId: 'hall.lampara' });
    expect(ofType(events, 'step_changed')[0]).toMatchObject({ stepId: sid('7.3') });
    view = game.task();
    expect(view.phase).toBe('answer');
    expect(view.stepId).toBe(sid('7.3'));
    game.send({ type: 'submit', text: 'la lámpara' });
    expect(game.task().objects.map((o) => o.status)).toEqual(['waiting', 'waiting', 'named']);
    game.send({ type: 'continue' });

    // The next two come in the order that is left; no second meet phase.
    expect(game.task().stepId).toBe(sid('7.2'));
    game.send({ type: 'submit', text: 'zzz' });
    game.send({ type: 'select_object', objectId: 'hall.mesa' });
    expect(game.ignored).toBe('task_already_started');
    game.send({ type: 'submit', text: 'la silla' });
    game.send({ type: 'continue' });
    expect(game.task()).toMatchObject({ stepId: sid('7.1'), phase: 'answer' });
    game.send({ type: 'submit', text: 'la mesa' });
    game.send({ type: 'continue' });
    expect(game.task().stepId).toBe(sid('8'));
    expect(game.task().objects).toHaveLength(1);
    expect(game.view()).toMatchObject({ progress: { stops: 3, done: 1, current: 1 } });
    expect(ofType(game.events, 'word_introduced')).toHaveLength(3);
  });
});

describe('say_repeat', () => {
  it('shows the model, checks the typed line and accepts an alternative', () => {
    const game = start(quest([sayRepeat({ introduces: [id('gracias')] }), summary()]));
    let view = game.task();
    expect(view.prompt).toMatchObject({
      speaker: 'javi',
      es: 'Uno para Alex.',
      en: null,
      textHidden: false,
    });
    expect(view.response).toMatchObject({
      mode: 'text',
      accentBar: true,
      model: { es: 'Gracias.', en: null, speak: 'Gracias.', hideOnInput: false },
    });
    expect(view.newWords.map((c) => c.wordId)).toEqual([id('gracias')]);
    expect(ofType(game.events, 'word_introduced')).toEqual([
      { type: 'word_introduced', wordId: id('gracias') },
    ]);

    const events = game.send({ type: 'submit', text: 'muchas gracias' });
    // First meeting with the model in view: a card, but no rating.
    expect(ofType(events, 'word_reviewed')).toEqual([]);
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: true,
      rating: 'good',
    });
    view = game.task();
    expect(view.feedback).toMatchObject({
      kind: 'correct',
      answer: 'Muchas gracias.',
      model: 'Gracias.',
    });
  });

  it('hides the model on later meetings until a hint, and rates the word', () => {
    const game = start(quest([sayRepeat(), summary()]), { knownWordIds: new Set([id('gracias')]) });
    let view = game.task();
    expect(view.response.mode === 'text' && view.response.model).toMatchObject({
      hideOnInput: true,
      en: null,
    });
    expect(view.prompt?.en).toBeNull();
    game.send({ type: 'submit', text: 'zzz' });
    view = game.task();
    expect(view.hint).toMatchObject({ level: 1, text: 'Thank him.', firstLetters: null });
    expect(view.response.mode === 'text' && view.response.model?.hideOnInput).toBe(false);
    const events = game.send({ type: 'submit', text: 'gracias' });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({
      wordId: id('gracias'),
      rating: 'hard',
      correct: false,
    });
  });

  it('does not count speech that was not caught as a wrong try', () => {
    const game = start(quest([sayRepeat(), summary()]), { knownWordIds: new Set([id('gracias')]) });
    game.send({ type: 'submit', text: 'zzz', mode: 'speech' });
    expect(game.task().feedback?.kind).toBe('not_caught');
    expect(game.task().response).toMatchObject({ typedInputForced: false });
    game.send({ type: 'speech_not_caught' });
    expect(game.task().response).toMatchObject({ typedInputForced: true });
    expect(game.task().hint.level).toBe(0);
    const events = game.send({ type: 'submit', text: 'gracias', mode: 'speech' });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: true,
      inputMode: 'spoken',
      rating: 'good',
    });
  });
});

describe('fill_gap', () => {
  it('gives the sentence around the gap and speaks the full sentence', () => {
    const game = start(quest([fillGap(), summary()]), { knownWordIds: new Set([id('dos')]) });
    const view = game.task();
    expect(view.response).toMatchObject({
      mode: 'text',
      accentBar: true,
      gap: { before: 'Uno, ', after: ', tres.', width: 6 },
      model: null,
      object: null,
    });
    game.send({ type: 'submit', text: 'zzz' });
    expect(game.task().hint).toMatchObject({ level: 1, firstLetters: 'd' });
    game.send({ type: 'submit', text: 'dos' });
    expect(game.task().feedback).toMatchObject({
      kind: 'correct',
      answer: 'dos',
      speak: 'Uno, dos, tres.',
    });
  });

  it('accepts any text for the name gap, with no checker and no accent bar', () => {
    const step = fillGap({
      text: 'Uno: ___.',
      answer: ['{playerName}'],
      words: [id('uno')],
    } as Partial<Task>);
    const game = start(quest([step, summary()]), {
      knownWordIds: new Set([id('uno')]),
      checkAnswer: () => {
        throw new Error('the checker must not be used');
      },
    });
    expect(game.task().response).toMatchObject({ accentBar: false, gap: { width: 6 } });
    expect(game.task().hint.next).toBe('hint');
    game.send({ type: 'show_answer' });
    expect(game.ignored).toBe('no_answer_to_show');
    const events = game.send({ type: 'submit', text: '  Sam  ' });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({
      wordId: id('uno'),
      rating: 'good',
      correct: true,
    });
    expect(game.task().feedback).toMatchObject({ answer: 'Sam', speak: 'Uno: Sam.', model: null });
    expect(game.state.playerName).toBe('Alex'); // the saved name does not change
  });
});

describe('dialogue_choice', () => {
  it('hides the English at a first meeting, completes on the right choice, then shows the English', () => {
    const game = start(quest([dialogue({ introduces: [id('adios')] }), summary()]));
    let view = game.task();
    expect(view.prompt).toMatchObject({
      es: '¡Adiós, Alex!',
      en: null,
      speak: '¡Adiós, Alex!',
    });
    expect(view.response.mode).toBe('options');
    if (view.response.mode !== 'options') return;
    expect(view.response.options.map((o) => o.text?.lang)).toEqual(['es', 'es']);
    expect(view.response.options.every((o) => o.gloss === null && o.state === 'active')).toBe(true);
    expect(view.response.onlyOptionId).toBeNull();

    game.send({ type: 'submit', text: 'adiós' });
    expect(game.ignored).toBe('not_a_typed_task');
    game.send({ type: 'choose', optionId: 'o9' });
    expect(game.ignored).toBe('unknown_option');

    const events = game.send({ type: 'choose', optionId: correctOption(view, game) });
    expect(ofType(events, 'word_reviewed')).toEqual([]); // first meeting
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: true,
      inputMode: 'tap',
      tries: 1,
    });
    view = game.task();
    expect(view.feedback).toMatchObject({ kind: 'correct', answer: '¡Adiós!', speak: '¡Adiós!' });
    expect(view.prompt?.en).toBe('Goodbye, Alex!');
    expect(view.english.visible).toBe(true);
    expect(
      view.response.mode === 'options' &&
        view.response.options.filter((o) => o.state === 'correct'),
    ).toHaveLength(1);
  });

  it('two options: a wrong choice leaves one, and the words get "again"', () => {
    const game = start(quest([dialogue(), summary()]), { knownWordIds: new Set([id('adios')]) });
    let view = game.task();
    expect(
      view.response.mode === 'options' && view.response.options.every((o) => o.gloss === null),
    ).toBe(true);
    const wrong = wrongOption(view, game);
    game.send({ type: 'choose', optionId: wrong });
    view = game.task();
    expect(view.feedback).toMatchObject({ kind: 'only_one_left', optionId: wrong, answer: null });
    expect(view.hint).toMatchObject({ level: 1, text: 'He is leaving.' });
    expect(view.response).toMatchObject({ onlyOptionId: correctOption(view, game) });
    expect(
      view.response.mode === 'options' && view.response.options.find((o) => o.id === wrong)?.state,
    ).toBe('tried');
    game.send({ type: 'choose', optionId: wrong });
    expect(game.ignored).toBe('option_not_active');

    const events = game.send({ type: 'choose', optionId: correctOption(view, game) });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({
      wordId: id('adios'),
      rating: 'again',
      correct: false,
    });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({ tries: 2, supportUsed: ['hint1'] });
  });

  it('four options: the second wrong choice shows English and takes one more option away', () => {
    const game = start(quest([dialogue({ options: fourOptions } as Partial<Task>), summary()]), {
      knownWordIds: new Set([id('adios')]),
    });
    game.send({ type: 'choose', optionId: wrongOption(game.task(), game) });
    let view = game.task();
    expect(view.feedback?.kind).toBe('not_yet');
    expect(view.english.visible).toBe(false);
    expect(
      view.response.mode === 'options' && view.response.options.filter((o) => o.state === 'active'),
    ).toHaveLength(3);

    game.send({ type: 'choose', optionId: wrongOption(view, game) });
    view = game.task();
    expect(view.english.visible).toBe(true);
    expect(view.prompt?.en).toBe('Goodbye, Alex!');
    expect(view.hint.level).toBe(2);
    if (view.response.mode !== 'options') return;
    expect(view.response.options.map((o) => o.state).sort()).toEqual([
      'active',
      'eliminated',
      'tried',
      'tried',
    ]);
    expect(view.feedback?.kind).toBe('only_one_left');
    expect(view.response.onlyOptionId).toBe('o2');
    const events = game.send({ type: 'choose', optionId: 'o2' });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      tries: 3,
      rating: 'again',
      supportUsed: ['hint1', 'hint2'],
    });
  });

  it('English on request is support: the rating is hard', () => {
    const game = start(quest([dialogue(), summary()]), { knownWordIds: new Set([id('adios')]) });
    expect(game.task().english.visible).toBe(false);
    game.send({ type: 'toggle_english' });
    expect(game.task().english.visible).toBe(true);
    expect(game.task().prompt?.en).toBe('Goodbye, Alex!');
    game.send({ type: 'toggle_english' });
    expect(game.task().english.visible).toBe(false);
    const events = game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({ rating: 'hard', correct: true });
    expect(ofType(events, 'task_completed')[0]?.supportUsed).toEqual(['english']);
  });

  it('"show the answer" leaves only the correct option', () => {
    const game = start(quest([dialogue({ options: fourOptions } as Partial<Task>), summary()]), {
      knownWordIds: new Set([id('adios')]),
    });
    game.send({ type: 'show_answer' });
    const view = game.task();
    expect(view.response).toMatchObject({ onlyOptionId: 'o2' });
    expect(view.feedback?.kind).toBe('only_one_left');
    const events = game.send({ type: 'choose', optionId: 'o2' });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: false,
      rating: 'again',
    });
  });

  it('keeps the option order after a save and a load, and changes it with the seed', () => {
    const q = quest([dialogue({ options: fourOptions } as Partial<Task>), summary()]);
    const order = (seed: number): string => {
      const game = start(q, {}, { playerName: 'Alex', addressForm: 'f', seed });
      const first = game.task().response;
      const again = (
        currentView(JSON.parse(JSON.stringify(game.state)) as QuestRunState, game.ctx) as TaskView
      ).response;
      expect(again).toEqual(first);
      return first.mode === 'options' ? first.options.map((o) => o.id).join() : '';
    };
    expect(order(5)).toBe(order(5));
    expect(new Set(Array.from({ length: 20 }, (_, seed) => order(seed))).size).toBeGreaterThan(2);
  });
});

describe('listen_choose', () => {
  it('shows the word card first, then hides the text and the English until the answer', () => {
    const game = start(quest([listen({ introduces: [id('uno')] }), summary()]));
    let view = game.task();
    expect(view.phase).toBe('meet');
    expect(view.prompt?.es).toBeNull();
    expect(view.newWords.map((c) => [c.wordId, c.met])).toEqual([[id('uno'), false]]);
    expect(ofType(game.events, 'word_introduced')).toEqual([]);
    expect(ofType(game.send({ type: 'continue' }), 'word_introduced')).toEqual([
      { type: 'word_introduced', wordId: id('uno') },
    ]);
    view = game.task();
    expect(view.phase).toBe('answer');
    expect(view.prompt).toMatchObject({
      es: null,
      en: null,
      textHidden: true,
      speak: 'Uno.',
      tokens: [],
    });
    expect(view.english.visible).toBe(false); // the English would give the answer
    if (view.response.mode !== 'options') throw new Error('options expected');
    expect(
      view.response.options.every((o) => o.text === null && o.image !== null && o.alt !== null),
    ).toBe(true);

    const wrong = wrongOption(view, game);
    expect(game.send({ type: 'choose', optionId: wrong })).toEqual([
      { type: 'audio_cue', what: 'prompt', rate: 'normal' },
    ]);
    expect(game.task().prompt?.es).toBeNull();

    const events = game.send({ type: 'choose', optionId: correctOption(view, game) });
    expect(ofType(events, 'word_introduced')).toEqual([]);
    expect(ofType(events, 'word_reviewed')).toEqual([]);
    view = game.task();
    expect(view.prompt).toMatchObject({ es: 'Uno.', textHidden: false });
    expect(view.newWords.map((c) => c.wordId)).toEqual([id('uno')]);
    expect(view.english.visible).toBe(true);
  });

  it('shows the cards after the answer when the options are only sounds (the vowels)', () => {
    const options = ['a', 'e', 'i'].map((es) => ({ es, correct: es === 'i' }));
    const game = start(
      quest([listen({ options, introduces: [id('uno')] } as Partial<Task>), summary()]),
    );
    expect(game.task().phase).toBe('answer');
    expect(game.task().newWords).toEqual([]);
  });

  it('shows the meaning after the answer, also for a word that is not new', () => {
    const game = start(quest([listen(), summary()]), { knownWordIds: new Set([id('uno')]) });
    expect(game.task().prompt?.en).toBeNull();
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(game.task().prompt?.en).toBe('One.');
  });

  it('shows the text from the start with "always show captions" and records it', () => {
    const game = start(quest([listen(), summary()]), {
      knownWordIds: new Set([id('uno')]),
      settings: { captions: 'always' },
    });
    const view = game.task();
    expect(view.prompt).toMatchObject({ es: 'Uno.', textHidden: false });
    const events = game.send({ type: 'choose', optionId: correctOption(view, game) });
    expect(ofType(events, 'task_completed')[0]?.supportUsed).toEqual(['captioned']);
    expect(ofType(events, 'word_reviewed')[0]).toMatchObject({ wordId: id('uno'), rating: 'good' });
  });

  it('keeps short labels (vowels) in the content order and walks the 5-option ladder', () => {
    const options = ['a', 'e', 'i', 'o', 'u'].map((es) => ({ es, correct: es === 'i' }));
    const game = start(quest([listen({ options } as Partial<Task>), summary()]), {
      knownWordIds: new Set([id('uno')]),
    });
    const labels = (): string[] => {
      const r = game.task().response;
      return r.mode === 'options' ? r.options.map((o) => `${o.text?.value}:${o.state}`) : [];
    };
    expect(labels()).toEqual(['a:active', 'e:active', 'i:active', 'o:active', 'u:active']);
    game.send({ type: 'choose', optionId: 'o0' });
    game.send({ type: 'choose', optionId: 'o1' });
    expect(labels()).toEqual(['a:tried', 'e:tried', 'i:active', 'o:eliminated', 'u:active']);
    expect(game.task().feedback?.kind).toBe('not_yet');
    game.send({ type: 'choose', optionId: 'o4' });
    expect(game.task().feedback?.kind).toBe('only_one_left');
    const events = game.send({ type: 'choose', optionId: 'o2' });
    expect(ofType(events, 'task_completed')[0]).toMatchObject({ tries: 4, rating: 'again' });
    expect(labels()).toEqual(['a:tried', 'e:tried', 'i:correct', 'o:eliminated', 'u:tried']);
  });
});

describe('letter and read_choose', () => {
  const steps = (): Step[] => [
    {
      kind: 'letter',
      id: nextId(),
      letter: LETTER.id,
      introduces: [id('uno'), id('dos'), id('tres')],
    },
    readChoose(),
    summary(),
  ];

  it('shows the letter line by line and introduces each word with its line', () => {
    const game = start(quest(steps()));
    let view = game.view();
    if (view.kind !== 'letter') throw new Error('letter expected');
    expect(view.letter.lines.map((l) => l.es)).toEqual(['Hola, querida Alex:']);
    expect(view.letter.totalLines).toBe(3);
    expect(view.isLastLine).toBe(false);
    expect(ofType(game.events, 'word_introduced')).toEqual([]);

    expect(game.send({ type: 'continue' })).toEqual([
      { type: 'word_introduced', wordId: id('uno') },
      { type: 'word_introduced', wordId: id('dos') },
    ]);
    view = game.view();
    if (view.kind !== 'letter') throw new Error('letter expected');
    expect(view.lineIndex).toBe(1);
    expect(view.newWords.map((c) => c.wordId)).toEqual([id('uno'), id('dos')]);
    expect(view.letter.lines[1]?.newWordIds).toEqual([id('uno'), id('dos')]);

    // A tap on a word that is new on this step is a first meeting, not a lookup.
    game.send({ type: 'lookup', wordId: id('uno') });
    expect(game.ignored).toBe('first_meeting');

    expect(game.send({ type: 'continue' })).toEqual([
      { type: 'word_introduced', wordId: id('tres') },
    ]);
    view = game.view();
    expect(view.kind === 'letter' && view.isLastLine).toBe(true);
    const events = game.send({ type: 'continue' });
    expect(ofType(events, 'step_changed')[0]).toMatchObject({ kind: 'task' });
  });

  it('read_choose: the full letter stays in view; lookups are recorded one time and rate that word hard', () => {
    const game = start(quest(steps()));
    game.send({ type: 'continue' });
    game.send({ type: 'continue' });
    game.send({ type: 'continue' });
    const view = game.task();
    expect(view.taskType).toBe('read_choose');
    expect(view.letter?.lines).toHaveLength(3);
    expect(view.letter?.lines[0]?.en).toBeNull();
    expect(view.prompt).toBeNull();
    expect(view.response).toMatchObject({
      mode: 'options',
      question: { en: 'What does Alex count?', es: null },
    });
    if (view.response.mode !== 'options') return;
    expect(view.response.options.map((o) => o.text?.lang)).toEqual(['en', 'en']);

    expect(game.send({ type: 'lookup', wordId: id('uno') })).toEqual([
      { type: 'word_lookup', wordId: id('uno') },
    ]);
    game.send({ type: 'lookup', wordId: id('uno') });
    expect(game.ignored).toBe('lookup_already_counted');
    game.send({ type: 'lookup', wordId: 'z1.nada' });
    expect(game.ignored).toBe('unknown_word');

    const events = game.send({ type: 'choose', optionId: correctOption(view, game) });
    expect(ofType(events, 'word_reviewed').map((e) => [e.wordId, e.rating, e.correct])).toEqual([
      [id('uno'), 'hard', true],
      [id('dos'), 'good', true],
    ]);
  });

  it('a tap on a word that the player never met is its first meeting (D8)', () => {
    const game = start(quest([readChoose(), summary()]), { knownWordIds: new Set([id('uno')]) });
    expect(game.send({ type: 'lookup', wordId: id('dos') })).toEqual([
      { type: 'word_introduced', wordId: id('dos') },
    ]);
    game.send({ type: 'lookup', wordId: id('dos') });
    expect(game.ignored).toBe('first_meeting');
    const events = game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(ofType(events, 'word_reviewed').map((e) => e.wordId)).toEqual([id('uno')]);
  });
});

describe('settings steps', () => {
  const steps = (): Step[] => [
    { kind: 'setting', id: nextId(), setting: 'playerName', en: 'What is your name?' },
    {
      kind: 'setting',
      id: nextId(),
      setting: 'addressForm',
      en: 'How should characters talk to you?',
      options: [
        { value: 'm', examples: ['querido'] },
        { value: 'f', examples: ['querida'] },
      ],
    },
    narration(),
    {
      kind: 'line',
      id: nextId(),
      speaker: 'tomas',
      es: '{g:Bienvenido|Bienvenida}, {playerName}.',
      en: 'Welcome, {playerName}.',
      introduces: [id('uno')],
    },
    { kind: 'note', id: nextId(), en: 'A note.', toolCard: 'tu-usted' },
    { kind: 'letter', id: nextId(), letter: LETTER.id },
    summary(),
  ];

  it('asks for the name and the form of address, then renders the templates with them', () => {
    const game = start(quest(steps()), {}, {
      playerName: null,
      addressForm: null,
      seed: 1,
    } as never);
    let view = game.view();
    expect(view).toMatchObject({
      kind: 'setting',
      setting: 'playerName',
      question: 'What is your name?',
      maxLength: 40,
    });

    game.send({ type: 'continue' });
    expect(game.ignored).toBe('setting_needs_an_answer');
    game.send({ type: 'answer_setting', setting: 'playerName', value: '   ' });
    expect(game.ignored).toBe('invalid_player_name');
    game.send({ type: 'answer_setting', setting: 'playerName', value: 'x'.repeat(41) });
    expect(game.ignored).toBe('invalid_player_name');
    game.send({ type: 'answer_setting', setting: 'addressForm', value: 'f' });
    expect(game.ignored).toBe('not_this_setting');

    expect(
      game.send({ type: 'answer_setting', setting: 'playerName', value: '  Мария  ' })[0],
    ).toEqual({
      type: 'setting_changed',
      setting: 'playerName',
      value: 'Мария',
    });
    view = game.view();
    expect(view).toMatchObject({ kind: 'setting', setting: 'addressForm' });
    expect(view.kind === 'setting' && view.options).toEqual([
      { value: 'm', examples: ['querido'] },
      { value: 'f', examples: ['querida'] },
    ]);
    game.send({ type: 'answer_setting', setting: 'addressForm', value: 'x' });
    expect(game.ignored).toBe('invalid_address_form');
    expect(game.send({ type: 'answer_setting', setting: 'addressForm', value: 'f' })[0]).toEqual({
      type: 'setting_changed',
      setting: 'addressForm',
      value: 'f',
    });

    expect(game.view()).toMatchObject({ kind: 'narration', en: 'You arrive, Мария.' });
    game.send({ type: 'continue' });
    view = game.view();
    expect(view).toMatchObject({
      kind: 'line',
      line: {
        speaker: 'tomas',
        es: 'Bienvenida, Мария.',
        en: null,
        speak: 'Bienvenida, Мария.',
      },
      english: { visible: false },
    });
    expect(view.kind === 'line' && view.newWords.map((c) => c.wordId)).toEqual([id('uno')]);
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({ kind: 'note', toolCard: 'tu-usted' });
    game.send({ type: 'continue' });
    view = game.view();
    expect(view.kind === 'letter' && view.letter.lines[0]?.es).toBe('Hola, querida Мария:');
  });

  it('renders the masculine form for "m"', () => {
    const game = start(quest(steps()), {}, {
      playerName: null,
      addressForm: null,
      seed: 1,
    } as never);
    game.send({ type: 'answer_setting', setting: 'playerName', value: 'Sam' });
    game.send({ type: 'answer_setting', setting: 'addressForm', value: 'm' });
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({ kind: 'line', line: { es: 'Bienvenido, Sam.' } });
  });

  it('skips a setting step when the profile has the value', () => {
    const game = start(quest(steps()), {}, { playerName: ' Alex ', addressForm: 'f', seed: 1 });
    expect(game.view().kind).toBe('narration');
    expect(game.state.playerName).toBe('Alex');
    expect(ofType(game.events, 'setting_changed')).toEqual([]);
    const half = start(quest(steps()), {}, {
      playerName: 'Alex',
      addressForm: null,
      seed: 1,
    } as never);
    expect(half.view()).toMatchObject({ kind: 'setting', setting: 'addressForm' });
  });

  it('cleans player names', () => {
    expect(cleanPlayerName('  Ana   María ')).toBe('Ana María');
    expect(cleanPlayerName('')).toBeNull();
    expect(cleanPlayerName('李')).toBe('李');
    expect(cleanPlayerName('é'.repeat(40))).toHaveLength(40);
  });
});

describe('English line, scene and progress', () => {
  it('shows the English after the answer, also when the player closed it before', () => {
    const game = start(quest([dialogue(), summary()]), { knownWordIds: new Set([id('adios')]) });
    game.send({ type: 'toggle_english' });
    game.send({ type: 'toggle_english' });
    expect(game.task().english.visible).toBe(false);
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(game.task().english.visible).toBe(true);
    game.send({ type: 'toggle_english' });
    expect(game.task().english.visible).toBe(false);
  });

  it('shows English always with the setting, and lets the player hide it', () => {
    const game = start(quest([dialogue(), summary()]), {
      knownWordIds: new Set([id('adios')]),
      settings: { englishHints: 'always' },
    });
    expect(game.task().english.visible).toBe(true);
    game.send({ type: 'toggle_english' });
    expect(game.task().english.visible).toBe(false);
    const events = game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(ofType(events, 'task_completed')[0]?.supportUsed).toEqual([]);
  });

  it('gives the last scene that a step set, and the ink path stops', () => {
    const steps = [
      narration({ id: sid('0.1'), scene: 'casa.outside' }),
      dialogue({ id: sid('1') }),
      listen({ id: sid('2.1'), scene: 'casa.hall' }),
      listen({ id: sid('2.2') }),
      { kind: 'summary', id: sid('3'), en: 'Done.' } as Step,
    ];
    const game = start(quest(steps), { knownWordIds: new Set(WORDS.map((w) => w.id)) });
    expect(game.view()).toMatchObject({
      sceneId: 'casa.outside',
      progress: { stops: 3, done: 0, current: null },
    });
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({
      sceneId: 'casa.outside',
      progress: { stops: 3, done: 0, current: 0 },
    });
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    expect(game.view()).toMatchObject({ progress: { done: 0, current: 0 } }); // ink fills after "Continue"
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({ sceneId: 'casa.hall', progress: { done: 1, current: 1 } });
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({ progress: { done: 1, current: 1 } }); // two rounds, one stop
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    game.send({ type: 'continue' });
    expect(game.view()).toMatchObject({
      kind: 'summary',
      sceneId: 'casa.hall',
      progress: { done: 2, current: 2 },
    });
  });
});

describe('unsupported task types', () => {
  const later: Step[] = [
    {
      kind: 'task',
      id: sid('2'),
      type: 'read_find',
      text: { es: 'Uno.', en: 'One.' },
      target: 'hall.mesa',
      words: [],
    },
    { kind: 'task', id: sid('6'), type: 'free_write', words: [] },
  ];

  it('gives a clear "unsupported" view for the 2 later types, and continue passes them', () => {
    const game = start(
      quest([...later, dialogue({ id: sid('7') }), { kind: 'summary', id: sid('8'), en: 'Done.' }]),
      {
        knownWordIds: new Set(WORDS.map((w) => w.id)),
      },
    );
    for (const step of later) {
      const view = game.view();
      expect(view).toMatchObject({
        kind: 'unsupported',
        taskType: step.kind === 'task' ? step.type : '',
        reason: 'unsupported_task_type',
        stepId: step.id,
      });
      game.send({ type: 'submit', text: 'uno' });
      expect(game.ignored).toBe('not_a_typed_task');
      game.send({ type: 'choose', optionId: 'o0' });
      expect(game.ignored).toBe('not_a_choice_task');
      game.send({ type: 'request_hint' });
      expect(game.ignored).toBe('no_hint_now');
      const events = game.send({ type: 'continue' });
      expect(ofType(events, 'task_skipped')).toEqual([
        { type: 'task_skipped', stepId: step.id, taskType: step.kind === 'task' ? step.type : '' },
      ]);
    }
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    const events = game.send({ type: 'continue' });
    // Only the playable task counts.
    expect(ofType(events, 'quest_completed')[0]).toMatchObject({ accuracy: 1, passed: true });
    expect(ofType(game.events, 'word_reviewed')).toHaveLength(1);
  });

  it('reports a name_object whose word is not in the content', () => {
    const game = start(quest([nameObject('nada'), summary()]));
    expect(game.view()).toMatchObject({
      kind: 'unsupported',
      taskType: 'name_object',
      reason: 'missing_content',
    });
    game.send({ type: 'continue' });
    expect(game.view().kind).toBe('summary');
  });
});

describe('quest end: accuracy, repeats and the summary', () => {
  const known = { knownWordIds: new Set(WORDS.map((w) => w.id)) };
  const answerRight = (game: Game): QuestEvent[] => {
    const view = game.task();
    const events =
      view.response.mode === 'options'
        ? game.send({ type: 'choose', optionId: correctOption(view, game) })
        : game.send({ type: 'submit', text: view.taskType === 'name_object' ? 'la mesa' : 'dos' });
    return [...events, ...game.send({ type: 'continue' })];
  };
  const fourTasks = (): Step[] => [
    dialogue(),
    fillGap(),
    nameObject('la-mesa'),
    dialogue(),
    summary(),
  ];

  it('all correct: accuracy 1, no repeats, rewards, summary text', () => {
    const game = start(quest(fourTasks()), known);
    for (let i = 0; i < 4; i += 1) answerRight(game);
    const done = ofType(game.events, 'quest_completed');
    expect(done).toEqual([
      {
        type: 'quest_completed',
        questId: 'z1.q1-test',
        accuracy: 1,
        passed: true,
        noMistakes: true,
        rewards: [{ kind: 'map_piece', regionId: 'villaluz' }],
        newWords: [],
        reviewedWords: [id('adios'), id('dos'), id('la-mesa')],
        repeatedTasks: 0,
      },
    ]);
    const view = game.view();
    expect(view).toMatchObject({
      kind: 'summary',
      en: '0 new words.',
      reviewedWordIds: done[0]?.reviewedWords,
    });
    expect(ofType(game.events, 'quest_finished')).toEqual([]);
    expect(game.send({ type: 'continue' })).toEqual([
      { type: 'quest_finished', questId: 'z1.q1-test' },
    ]);
    expect(game.view()).toEqual({ kind: 'finished', questId: 'z1.q1-test' });
    game.send({ type: 'continue' });
    expect(game.ignored).toBe('quest_finished');
  });

  it('counts answers in a row, and one mistake takes the gold seal away', () => {
    const game = start(quest(fourTasks()), known);
    answerRight(game);
    expect(game.task().progress.run).toBe(1);
    answerRight(game);
    expect(game.task().progress.run).toBe(2);
    game.send({ type: 'submit', text: 'cinco' });
    game.send({ type: 'submit', text: 'la mesa' });
    expect(game.task().progress.run).toBe(0);
    game.send({ type: 'continue' });
    while (game.view().kind === 'task') answerRight(game);
    expect(game.view()).toMatchObject({ kind: 'summary', noMistakes: false });
  });

  it('a task rated "again" comes back one time before the summary, with a new rating', () => {
    const game = start(quest(fourTasks()), known);
    const first = game.task();
    game.send({ type: 'choose', optionId: wrongOption(first, game) });
    game.send({ type: 'choose', optionId: correctOption(first, game) });
    game.send({ type: 'continue' });
    answerRight(game);
    answerRight(game);
    const events = answerRight(game);
    // 3 of 4 = 75%: passed, so the come-back has no extra support.
    expect(ofType(events, 'step_changed')[0]).toMatchObject({
      stepId: first.stepId,
      pass: 'again',
    });
    expect(ofType(events, 'quest_completed')).toEqual([]);
    const again = game.task();
    expect(again).toMatchObject({
      pass: 'again',
      supportMode: 'normal',
      hint: { level: 0 },
      progress: { current: null, done: 4 },
    });

    const repeat = answerRight(game);
    expect(ofType(repeat, 'word_reviewed')[0]).toMatchObject({
      wordId: id('adios'),
      rating: 'good',
      correct: true,
    });
    expect(ofType(repeat, 'task_completed')[0]).toMatchObject({ pass: 'again', counted: false });
    expect(ofType(repeat, 'quest_completed')[0]).toMatchObject({
      accuracy: 0.75,
      passed: true,
      repeatedTasks: 1,
    });
    expect(game.view().kind).toBe('summary');
  });

  it('a typed task that was correct on try 2 does not come back when the quest passed', () => {
    const game = start(quest(fourTasks()), known);
    answerRight(game);
    game.send({ type: 'submit', text: 'zzz' });
    answerRight(game);
    answerRight(game);
    const events = answerRight(game);
    expect(ofType(events, 'quest_completed')[0]).toMatchObject({
      accuracy: 0.75,
      passed: true,
      repeatedTasks: 0,
    });
  });

  it('below the pass accuracy: every missed task comes back with support, then the quest completes (D9)', () => {
    const game = start(quest(fourTasks()), known);
    // Task 1: wrong choice (again). Task 2: correct on try 2 (hard). Tasks 3 and 4: correct.
    const first = game.task();
    game.send({ type: 'choose', optionId: wrongOption(first, game) });
    answerRight(game);
    game.send({ type: 'submit', text: 'zzz' });
    answerRight(game);
    answerRight(game);
    const events = answerRight(game);
    expect(ofType(events, 'quest_completed')).toEqual([]);

    let view = game.task();
    expect(view).toMatchObject({
      pass: 'again',
      supportMode: 'more',
      slowFirstPlay: true,
      hint: { level: 1 },
    });
    expect(view.english.visible).toBe(false);
    const one = answerRight(game);
    expect(ofType(one, 'word_reviewed')[0]).toMatchObject({ rating: 'hard', correct: true }); // hint in view
    view = game.task();
    expect(view).toMatchObject({
      pass: 'again',
      taskType: 'fill_gap',
      hint: { level: 1, firstLetters: 'd' },
    });
    const two = answerRight(game);
    expect(ofType(two, 'quest_completed')[0]).toMatchObject({
      accuracy: 0.5,
      passed: false,
      repeatedTasks: 2,
    });
    expect(game.view().kind).toBe('summary');
    expect(game.state.outcome).toEqual({ accuracy: 0.5, passed: false });
  });

  it('counts only the check tasks when the quest has them', () => {
    const steps = [dialogue(), fillGap({ check: true }), summary()];
    const game = start(quest(steps), known);
    const first = game.task();
    game.send({ type: 'choose', optionId: wrongOption(first, game) });
    answerRight(game);
    expect(ofType(game.events, 'task_completed')[0]).toMatchObject({ counted: false });
    answerRight(game);
    answerRight(game); // the come-back of task 1
    expect(ofType(game.events, 'quest_completed')[0]).toMatchObject({
      accuracy: 1,
      passed: true,
      repeatedTasks: 1,
    });
  });

  it('completes a quest with no summary step at the end of the last step', () => {
    const game = start(quest([dialogue()]), known);
    const events = answerRight(game);
    expect(events.map((e) => e.type).slice(-2)).toEqual(['quest_completed', 'quest_finished']);
    expect(game.view().kind).toBe('finished');
  });

  it('adapts the support to the accuracy so far', () => {
    const steps = [dialogue(), dialogue(), dialogue(), dialogue(), dialogue(), summary()];
    const good = start(quest(steps), known);
    expect(supportMode(good.state)).toBe('normal');
    answerRight(good);
    answerRight(good);
    expect(good.task().supportMode).toBe('normal'); // too early to say
    answerRight(good);
    expect(good.task().supportMode).toBe('less');

    const weak = start(quest(steps), known);
    for (let i = 0; i < 3; i += 1) {
      weak.send({ type: 'choose', optionId: wrongOption(weak.task(), weak) });
      answerRight(weak);
    }
    const view = weak.task();
    expect(view).toMatchObject({
      pass: 'first',
      supportMode: 'more',
      slowFirstPlay: true,
      hint: { level: 1, text: 'He is leaving.' },
    });
    expect(view.english.visible).toBe(false);
    const events = answerRight(weak);
    expect(ofType(events, 'task_completed')[0]).toMatchObject({
      firstTryCorrect: true,
      supportUsed: ['hint1'],
      rating: 'hard',
    });
  });

  it('does not introduce known words again and lists them as reviewed', () => {
    const steps = [
      nameObject('la-mesa', { introduces: [id('la-mesa')] }),
      nameObject('la-silla', { introduces: [id('la-silla')] }),
      summary(),
    ];
    const game = start(quest(steps), { knownWordIds: new Set([id('la-mesa')]) });
    expect(game.task().phase).toBe('answer'); // no card: the word is known
    game.send({ type: 'submit', text: 'la mesa' });
    game.send({ type: 'continue' });
    expect(game.task().phase).toBe('meet');
    game.send({ type: 'meet_word', wordId: id('la-silla') });
    game.send({ type: 'continue' });
    game.send({ type: 'submit', text: 'la silla' });
    const events = game.send({ type: 'continue' });
    expect(ofType(events, 'quest_completed')[0]).toMatchObject({
      newWords: [id('la-silla')],
      reviewedWords: [id('la-mesa')],
    });
    expect(game.view()).toMatchObject({ kind: 'summary', en: '1 new words.' });
  });
});

describe('resume', () => {
  const known = { knownWordIds: new Set(WORDS.map((w) => w.id)) };
  const steps = (): Step[] => [
    dialogue({ id: sid('1') }),
    nameObject('la-mesa', { id: sid('2') }),
    fillGap({ id: sid('3') }),
    { kind: 'summary', id: sid('4'), en: 'Done.' },
  ];

  it('continues from a saved state, and an unfinished task starts again', () => {
    const q = quest(steps());
    const game = start(q, known);
    game.send({ type: 'choose', optionId: correctOption(game.task(), game) });
    game.send({ type: 'continue' });
    game.send({ type: 'submit', text: 'zzz' });
    game.send({ type: 'toggle_english' });
    expect(game.state.beat).toMatchObject({ wrongTries: 1, hintLevel: 1 });

    const saved = JSON.parse(JSON.stringify(game.state)) as unknown;
    const resumed = resumeQuestRun(saved, game.ctx);
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(resumed.state.beat).toMatchObject({
      phase: 'answer',
      wrongTries: 0,
      hintLevel: 0,
      support: [],
      englishOn: null,
    });
    expect(resumed.state.pos).toBe(game.state.pos);
    expect(resumed.state.results).toEqual(game.state.results);

    let state = resumed.state;
    const events: QuestEvent[] = [];
    for (const action of [
      { type: 'submit', text: 'la mesa' },
      { type: 'continue' },
      { type: 'submit', text: 'dos' },
      { type: 'continue' },
    ] satisfies QuestAction[]) {
      const result = questReducer(state, action, game.ctx);
      state = result.state;
      events.push(...result.events);
    }
    expect(ofType(events, 'task_completed').map((e) => e.firstTryCorrect)).toEqual([true, true]);
    expect(ofType(events, 'quest_completed')[0]).toMatchObject({ accuracy: 1, passed: true });
  });

  it('keeps a finished task (feedback phase) and a done meet phase as they are', () => {
    const q = quest([
      nameObject('la-mesa', { id: sid('1'), introduces: [id('la-mesa')] }),
      { kind: 'summary', id: sid('2'), en: 'Done.' },
    ]);
    const game = start(q);
    game.send({ type: 'meet_word', wordId: id('la-mesa') });
    game.send({ type: 'continue' });
    game.send({ type: 'submit', text: 'zzz' });
    let resumed = resumeQuestRun(JSON.parse(JSON.stringify(game.state)), game.ctx);
    expect(resumed.ok && resumed.state.beat).toMatchObject({
      phase: 'answer',
      wrongTries: 0,
      met: [id('la-mesa')],
    });

    game.send({ type: 'submit', text: 'la mesa' });
    resumed = resumeQuestRun(JSON.parse(JSON.stringify(game.state)), game.ctx);
    expect(resumed.ok && resumed.state).toEqual(game.state);
  });

  it('detects a quest whose steps changed, and accepts a text fix', () => {
    const q = quest(steps());
    const game = start(q, known);
    const saved = JSON.parse(JSON.stringify(game.state)) as unknown;

    const fewer = quest(steps().slice(1));
    expect(resumeQuestRun(saved, context(fewer, known))).toEqual({
      ok: false,
      reason: 'content_changed',
    });

    const renamed = quest(steps().map((s, i) => (i === 1 ? { ...s, id: sid('2.1') } : s)));
    expect(resumeQuestRun(saved, context(renamed, known))).toEqual({
      ok: false,
      reason: 'content_changed',
    });

    const otherType = quest(steps().map((s, i) => (i === 2 ? sayRepeat({ id: sid('3') }) : s)));
    expect(resumeQuestRun(saved, context(otherType, known))).toEqual({
      ok: false,
      reason: 'content_changed',
    });
    expect(questSignature(otherType)).not.toBe(questSignature(q));

    const textFix = quest(
      steps().map((s, i) => (i === 0 ? { ...s, hint: 'A better hint.' } : s)) as Step[],
    );
    expect(questSignature(textFix)).toBe(questSignature(q));
    expect(resumeQuestRun(saved, context(textFix, known)).ok).toBe(true);
  });

  it('rejects other quests, other versions and broken data', () => {
    const q = quest(steps());
    const game = start(q, known);
    const saved = JSON.parse(JSON.stringify(game.state)) as Record<string, unknown>;
    expect(resumeQuestRun(saved, context(quest(steps(), { id: 'z1.q2-otro' }), known))).toEqual({
      ok: false,
      reason: 'other_quest',
    });
    expect(resumeQuestRun({ ...saved, version: 99 }, game.ctx)).toEqual({
      ok: false,
      reason: 'version',
    });
    expect(resumeQuestRun(null, game.ctx)).toEqual({ ok: false, reason: 'invalid' });
    expect(resumeQuestRun('x', game.ctx)).toEqual({ ok: false, reason: 'invalid' });
    expect(resumeQuestRun({ ...saved, pos: 99 }, game.ctx)).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(resumeQuestRun({ ...saved, plan: [{ step: 42, pass: 'first' }] }, game.ctx)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});

describe('instruction language (zone "instructions")', () => {
  const step = () =>
    listen({ instruction: 'Listen. Tap it.', instructionEs: 'Escucha. Tócalo.' } as Partial<Task>);

  it('shows English by default, and the Spanish line is not used', () => {
    const view = start(quest([step(), summary()])).task();
    expect(view.instruction).toBe('Listen. Tap it.');
    expect(view.instructionEn).toBeNull();
  });

  it('"es_on_tap" shows Spanish, with the English for a tap', () => {
    const view = start(quest([step(), summary()]), { instructionMode: 'es_on_tap' }).task();
    expect(view.instruction).toBe('Escucha. Tócalo.');
    expect(view.instructionEn).toBe('Listen. Tap it.');
  });

  it('"es" shows Spanish only', () => {
    const view = start(quest([step(), summary()]), { instructionMode: 'es' }).task();
    expect(view.instruction).toBe('Escucha. Tócalo.');
    expect(view.instructionEn).toBeNull();
  });

  it('falls back to English when a task has no Spanish line', () => {
    const view = start(quest([listen({ instruction: 'Listen.' } as Partial<Task>), summary()]), {
      instructionMode: 'es',
    }).task();
    expect(view.instruction).toBe('Listen.');
    expect(view.instructionEn).toBeNull();
  });
});
