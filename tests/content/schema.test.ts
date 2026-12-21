// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  EnglishTextSchema,
  GrammarFileSchema,
  ID_PATTERNS,
  LetterIdSchema,
  PostcardSchema,
  QuestIdSchema,
  QuestSchema,
  SpanishTextSchema,
  StepIdSchema,
  StepSchema,
  TASK_TYPES,
  WordIdSchema,
  WordSchema,
  ZoneFileSchema,
  isCultureQuestId,
  stepPrefixForQuest,
  zoneOfId,
} from '../../src/content/schema';
import { renderEnglish, renderSpanish, templateErrors } from '../../src/content/template';
import { grammar, quest, zoneFile } from './fixtures';

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

function omit<T extends object>(value: T, key: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([k]) => k !== key));
}

describe('id patterns', () => {
  it.each(['z1.la-mesa', 'z1.si', 'z12.uno-2'])('accepts word id %s', (id) => {
    expect(ok(WordIdSchema, id)).toBe(true);
  });
  it.each([
    'la-mesa',
    'z1.La-Mesa',
    'z1.la_mesa',
    'z1.lámpara',
    'z0.mesa',
    'z1.',
    'z1.la--mesa',
    'z1.mesa-',
  ])('rejects word id %s', (id) => {
    expect(ok(WordIdSchema, id)).toBe(false);
  });

  it.each(['z1.p-llegada', 'z1.q1-plaza', 'z1.q12-x', 'z1.boss-fiesta', 'z1.c1-meninas'])(
    'accepts quest id %s',
    (id) => {
      expect(ok(QuestIdSchema, id)).toBe(true);
    },
  );
  it.each([
    'z1.plaza',
    'z1.q-plaza',
    'z1.q0-plaza',
    'q1-plaza',
    'z1.q1',
    'z1.x1-plaza',
    'z1.q1-Plaza',
  ])('rejects quest id %s', (id) => {
    expect(ok(QuestIdSchema, id)).toBe(false);
  });

  it.each(['z1.p.s1', 'z1.p.s0.2', 'z1.q1.s8.3', 'z1.boss.s10'])('accepts step id %s', (id) => {
    expect(ok(StepIdSchema, id)).toBe(true);
  });
  it.each(['z1.p-llegada.s1', 'z1.p.1', 'z1.p.s1.0', 'z1.p.s1a', 'z1.q.s1', 'p.s1'])(
    'rejects step id %s',
    (id) => {
      expect(ok(StepIdSchema, id)).toBe(false);
    },
  );

  it('checks letter ids and asset paths', () => {
    expect(ok(LetterIdSchema, 'z1.letter-rosa-01')).toBe(true);
    expect(ok(LetterIdSchema, 'z1.rosa-01')).toBe(false);
    expect(ID_PATTERNS.imagePath.test('art/objects/mesa.svg')).toBe(true);
    expect(ID_PATTERNS.imagePath.test('/art/objects/mesa.svg')).toBe(false);
    expect(ID_PATTERNS.imagePath.test('art/objects/lámpara.svg')).toBe(false);
    expect(ID_PATTERNS.audioPath.test('audio/z1/la-mesa.mp3')).toBe(true);
  });

  it('derives zone, step prefix and culture from ids', () => {
    expect(zoneOfId('z1.la-mesa')).toBe(1);
    expect(zoneOfId('la-mesa')).toBeUndefined();
    expect(stepPrefixForQuest('z1.q1-plaza')).toBe('z1.q1.');
    expect(stepPrefixForQuest('z1.p-llegada')).toBe('z1.p.');
    expect(isCultureQuestId('z1.c1-meninas')).toBe(true);
    expect(isCultureQuestId('z1.q1-plaza')).toBe(false);
  });
});

describe('placeholders', () => {
  it.each(['{playerName}', 'a {g:uno|una} b', '{g:uno|una} {playerName}:', 'no placeholders'])(
    'accepts Spanish text: %s',
    (text) => {
      expect(templateErrors(text, 'es')).toEqual([]);
      expect(ok(SpanishTextSchema, text)).toBe(true);
    },
  );
  it.each([
    '{name}',
    '{playername}',
    '{g:uno}',
    '{g:uno|una|unos}',
    '{g:|una}',
    '{g:uno|}',
    '{playerName',
    'playerName}',
    '{{playerName}}',
    '{newWordCount}',
    '{ playerName }',
  ])('rejects Spanish text: %s', (text) => {
    expect(templateErrors(text, 'es').length).toBeGreaterThan(0);
    expect(ok(SpanishTextSchema, text)).toBe(false);
  });

  it('English text allows {playerName} and {newWordCount} only', () => {
    expect(ok(EnglishTextSchema, '{newWordCount} new words, {playerName}.')).toBe(true);
    expect(ok(EnglishTextSchema, '{g:dear|dear}')).toBe(false);
    expect(ok(EnglishTextSchema, '{count}')).toBe(false);
  });

  it('renders placeholders', () => {
    const text = '{g:uno|una} {playerName}';
    expect(renderSpanish(text, { playerName: 'Sam', addressForm: 'm' })).toBe('uno Sam');
    expect(renderSpanish(text, { playerName: 'Sam', addressForm: 'f' })).toBe('una Sam');
    expect(renderEnglish('{newWordCount} words', { newWordCount: 18 })).toBe('18 words');
  });
});

describe('Spanish text rules', () => {
  it('needs paired question and exclamation marks', () => {
    expect(ok(SpanishTextSchema, '¿uno?')).toBe(true);
    expect(ok(SpanishTextSchema, 'uno?')).toBe(false);
    expect(ok(SpanishTextSchema, '¡uno')).toBe(false);
  });
  it('rejects empty text, outer spaces and decomposed accents', () => {
    expect(ok(SpanishTextSchema, '')).toBe(false);
    expect(ok(SpanishTextSchema, ' uno')).toBe(false);
    expect(ok(SpanishTextSchema, 'si\u0301')).toBe(false);
    expect(ok(SpanishTextSchema, 's\u00ed')).toBe(true);
  });
});

describe('word schema', () => {
  const base = { id: 'z1.uno', es: 'uno', en: 'one', partOfSpeech: 'number', zone: 1, tags: [] };
  it('accepts a word and sets core to true', () => {
    expect(WordSchema.parse(base).core).toBe(true);
  });
  it('needs a gender for nouns', () => {
    expect(ok(WordSchema, { ...base, partOfSpeech: 'noun' })).toBe(false);
    expect(ok(WordSchema, { ...base, partOfSpeech: 'noun', gender: 'm' })).toBe(true);
  });
  it('rejects unknown keys', () => {
    expect(ok(WordSchema, { ...base, colour: 'red' })).toBe(false);
  });
});

describe('step schema', () => {
  const line = { speaker: 'ana', es: 'uno', en: 'one' };
  const task = { kind: 'task', id: 'z1.q1.s1', words: ['z1.uno'] };
  const options = [
    { es: 'uno', correct: true },
    { es: 'dos', correct: false },
  ];

  /** One valid example for each of the 12 task types. */
  const validTasks: Record<(typeof TASK_TYPES)[number], Record<string, unknown>> = {
    name_object: { word: 'z1.uno', objectId: 'hall.mesa' },
    listen_choose: { prompt: { ...line, audioOnly: true }, options },
    listen_type: { prompt: { ...line, audioOnly: true }, answer: ['uno'] },
    read_choose: {
      prompt: line,
      question: { en: 'Which?' },
      options: [
        { en: 'A', correct: true },
        { en: 'B', correct: false },
      ],
    },
    read_find: { text: { es: 'uno', en: 'one' }, target: 'hall.mesa' },
    say_repeat: { say: { es: 'uno', en: 'one' }, answer: ['uno'] },
    dialogue_choice: { prompt: line, options },
    fill_gap: { text: 'uno ___ tres', en: 'one two three', answer: ['dos'] },
    build_sentence: { tiles: ['uno', 'dos'], answer: ['uno dos'], en: 'one two' },
    match_pairs: { matchWith: 'en', pairs: ['z1.uno', 'z1.dos'] },
    pay_coins: { prompt: line, priceCents: 150 },
    free_write: { instruction: 'Write one line.' },
  };

  it.each(TASK_TYPES)('accepts a valid %s task', (type) => {
    const result = StepSchema.safeParse({ ...task, type, ...validTasks[type] });
    expect(result.success ? [] : result.error.issues).toEqual([]);
  });

  it.each([
    ['name_object', 'objectId'],
    ['name_object', 'word'],
    ['listen_choose', 'options'],
    ['listen_choose', 'prompt'],
    ['listen_type', 'answer'],
    ['read_choose', 'question'],
    ['read_find', 'target'],
    ['say_repeat', 'say'],
    ['say_repeat', 'answer'],
    ['dialogue_choice', 'prompt'],
    ['fill_gap', 'answer'],
    ['build_sentence', 'tiles'],
    ['build_sentence', 'answer'],
    ['match_pairs', 'pairs'],
    ['pay_coins', 'priceCents'],
  ] as const)('%s needs "%s"', (type, field) => {
    const value: Record<string, unknown> = { ...task, type, ...validTasks[type] };
    delete value[field];
    expect(ok(StepSchema, value)).toBe(false);
  });

  it('rejects fields that belong to another task type', () => {
    expect(
      ok(StepSchema, {
        ...task,
        type: 'name_object',
        ...validTasks.name_object,
        tiles: ['a', 'b'],
      }),
    ).toBe(false);
  });

  it('rejects an unknown task type and an unknown step kind', () => {
    expect(ok(StepSchema, { ...task, type: 'quiz' })).toBe(false);
    expect(ok(StepSchema, { kind: 'cutscene', id: 'z1.q1.s1' })).toBe(false);
  });

  it('read_choose needs a prompt or a letter', () => {
    const rest = omit(validTasks.read_choose, 'prompt');
    expect(ok(StepSchema, { ...task, type: 'read_choose', ...rest })).toBe(false);
    expect(
      ok(StepSchema, { ...task, type: 'read_choose', ...rest, letter: 'z1.letter-rosa-01' }),
    ).toBe(true);
  });

  it('dialogue_choice options need Spanish text; fewer than 2 options is an error', () => {
    expect(
      ok(StepSchema, {
        ...task,
        type: 'dialogue_choice',
        prompt: line,
        options: [
          { en: 'A', correct: true },
          { en: 'B', correct: false },
        ],
      }),
    ).toBe(false);
    expect(
      ok(StepSchema, { ...task, type: 'dialogue_choice', prompt: line, options: [options[0]] }),
    ).toBe(false);
  });

  it('a picture option needs an English description', () => {
    const picture = { image: 'art/objects/mesa.svg', correct: true };
    const make = (first: unknown) => ({
      ...task,
      type: 'listen_choose',
      prompt: line,
      options: [first, options[1]],
    });
    expect(ok(StepSchema, make(picture))).toBe(false);
    expect(ok(StepSchema, make({ ...picture, en: 'a table' }))).toBe(true);
  });

  it('fill_gap text needs exactly one gap', () => {
    const make = (text: string) => ({ ...task, type: 'fill_gap', ...validTasks.fill_gap, text });
    expect(ok(StepSchema, make('uno dos'))).toBe(false);
    expect(ok(StepSchema, make('___ dos ___'))).toBe(false);
    expect(ok(StepSchema, make('uno ___'))).toBe(true);
  });

  it('accepts the other step kinds', () => {
    expect(ok(StepSchema, { kind: 'line', id: 'z1.q1.s1', ...line, audioOnly: true })).toBe(true);
    expect(ok(StepSchema, { kind: 'narration', id: 'z1.q1.s1', en: 'You arrive.' })).toBe(true);
    expect(
      ok(StepSchema, { kind: 'note', id: 'z1.q1.s6', en: 'A note.', toolCard: 'tu-usted' }),
    ).toBe(true);
    expect(ok(StepSchema, { kind: 'letter', id: 'z1.q1.s1', letter: 'z1.letter-rosa-01' })).toBe(
      true,
    );
    expect(
      ok(StepSchema, { kind: 'summary', id: 'z1.q1.s9', en: '{newWordCount} new words.' }),
    ).toBe(true);
    expect(
      ok(StepSchema, { kind: 'setting', id: 'z1.q1.s0', setting: 'playerName', en: 'Name?' }),
    ).toBe(true);
  });

  it('the addressForm setting needs the options m and f', () => {
    const base = { kind: 'setting', id: 'z1.p.s0.2', setting: 'addressForm', en: 'How?' };
    const m = { value: 'm', examples: ['uno'] };
    const f = { value: 'f', examples: ['una'] };
    expect(ok(StepSchema, base)).toBe(false);
    expect(ok(StepSchema, { ...base, options: [m, m] })).toBe(false);
    expect(ok(StepSchema, { ...base, options: [m, f] })).toBe(true);
  });

  it('rejects a bad placeholder inside a line', () => {
    expect(ok(StepSchema, { kind: 'line', id: 'z1.q1.s1', ...line, es: 'uno {name}' })).toBe(false);
  });
});

describe('file schemas', () => {
  it('every file needs a review status', () => {
    const questNoReview = omit(quest(), 'review');
    const zoneNoReview = omit(zoneFile(), 'review');
    const grammarNoReview = omit(grammar(), 'review');
    expect(ok(QuestSchema, quest())).toBe(true);
    expect(ok(QuestSchema, questNoReview)).toBe(false);
    expect(ok(ZoneFileSchema, zoneFile())).toBe(true);
    expect(ok(ZoneFileSchema, zoneNoReview)).toBe(false);
    expect(ok(GrammarFileSchema, grammar())).toBe(true);
    expect(ok(GrammarFileSchema, grammarNoReview)).toBe(false);
    expect(ok(QuestSchema, { ...quest(), review: 'checked' })).toBe(false);
  });

  it('culture needs a rights value and at least one source URL', () => {
    const culture = {
      person: 'Test Person',
      rights: 'public_domain',
      sources: ['https://example.org/a'],
    };
    expect(ok(QuestSchema, { ...quest(), culture })).toBe(true);
    expect(ok(QuestSchema, { ...quest(), culture: { ...culture, sources: [] } })).toBe(false);
    expect(ok(QuestSchema, { ...quest(), culture: { ...culture, sources: ['not a url'] } })).toBe(
      false,
    );
    expect(
      ok(QuestSchema, { ...quest(), culture: { person: 'Test Person', sources: culture.sources } }),
    ).toBe(false);
    expect(ok(QuestSchema, { ...quest(), culture: { ...culture, rights: 'free' } })).toBe(false);
  });

  it('passAccuracy is a share between 0 and 1', () => {
    expect(ok(QuestSchema, { ...quest(), passAccuracy: 70 })).toBe(false);
  });

  it('a ready tool card needs a summary and 3 examples', () => {
    const card = {
      id: 'gender',
      title: { en: 'Gender' },
      power: 'la-voz',
      zone: 1,
      status: 'ready',
    };
    const example = { es: 'uno', en: 'one' };
    expect(ok(GrammarFileSchema, grammar({ toolCards: [card as never] }))).toBe(false);
    expect(
      ok(GrammarFileSchema, {
        ...grammar(),
        toolCards: [{ ...card, summary: 'A rule.', examples: [example, example, example] }],
      }),
    ).toBe(true);
  });

  it('a postcard needs a source', () => {
    const postcard = {
      review: 'not_reviewed',
      id: 'z1.postcard-plaza',
      zone: 1,
      title: { es: 'uno', en: 'One' },
      fact: { en: 'A fact.' },
      sources: ['https://example.org/a'],
    };
    expect(ok(PostcardSchema, postcard)).toBe(true);
    expect(ok(PostcardSchema, { ...postcard, sources: [] })).toBe(false);
  });
});
