import { describe, expect, it } from 'vitest';
import type { Quest, Step, Word } from '@/content/schema';
import { isPackQuestId, StepSchema } from '@/content/schema';
import {
  baseQuestId,
  buildChallengeQuest,
  CHALLENGE_PASS,
  challengeId,
  challengeStars,
  isChallengeQuest,
} from '@/engine/challenge';
import { createQuestRun, currentView, questReducer, type QuestContext } from '@/engine/questRunner';
import type { QuestEvent } from '@/engine/questRunner';
import { loadContent } from '../../../src/content/load';

// Test data only.
const TEXT = {
  instructions: {
    listen: { en: 'Listen and type.', es: 'Escucha y escribe.' },
    write: { en: 'Write it all.', es: 'Escríbelo todo.' },
  },
  summary: 'Challenge over.',
};
const word = (slug: string): Word => ({
  id: `z1.${slug}`,
  es: `la ${slug}`,
  en: `en-${slug}`,
  partOfSpeech: 'noun',
  zone: 1,
  tags: [],
  core: true,
});
const WORDS = new Map<string, Word>(['a', 'b'].map((s) => [`z1.${s}`, word(s)]));

const STEPS: Step[] = [
  { kind: 'setting', id: 's0', setting: 'playerName', en: 'Your name?' } as Step,
  { kind: 'line', id: 's1', speaker: 'tomas', es: 'Hola.', en: 'Hello.', introduces: ['z1.a'] },
  {
    kind: 'task',
    type: 'build_sentence',
    id: 's2',
    words: ['z1.a'],
    instruction: 'Build: “The a is here.”',
    hint: 'Start with “La”.',
    check: true,
    tiles: ['La', 'a', 'está', 'aquí.'],
    answer: ['La a está aquí.'],
    en: 'The a is here.',
  },
  {
    kind: 'task',
    type: 'listen_choose',
    id: 's3',
    words: ['z1.b'],
    introduces: ['z1.b'],
    prompt: { speaker: 'tomas', es: 'La b, por favor.', en: 'The b, please.', audioOnly: true },
    options: [
      { en: 'The b', correct: true },
      { en: 'The a', correct: false },
      { en: 'Nothing', correct: false },
    ],
  },
  {
    kind: 'task',
    type: 'listen_choose',
    id: 's4',
    words: ['z1.b'],
    prompt: { speaker: 'tomas', es: 'Hola, {playerName}.', en: 'Hi.', audioOnly: true },
    options: [
      { en: 'Hi', correct: true },
      { en: 'Bye', correct: false },
    ],
  },
  {
    kind: 'task',
    type: 'build_sentence',
    id: 's5',
    words: ['z1.a'],
    tiles: ['Soy', '{playerName}.'],
    answer: ['Soy {playerName}.'],
    en: 'I am you.',
  },
  { kind: 'summary', id: 's6', en: 'You learned {newWordCount} words.' },
];
const QUEST: Quest = {
  review: 'not_reviewed',
  id: 'z1.q1-plaza',
  zone: 1,
  title: { es: 'La plaza', en: 'The square' },
  place: 'plaza',
  requires: [],
  newWords: ['z1.a', 'z1.b'],
  steps: STEPS,
  passAccuracy: 0.7,
  rewards: [{ kind: 'map_piece', regionId: 'plaza' }],
};

describe('challenge ids', () => {
  it('marks a challenge and finds the quest behind it', () => {
    const id = challengeId('z1.q1-plaza');
    expect(isChallengeQuest(id)).toBe(true);
    expect(isChallengeQuest('z1.q1-plaza')).toBe(false);
    expect(baseQuestId(id)).toBe('z1.q1-plaza');
    expect(baseQuestId('z1.q1-plaza')).toBe('z1.q1-plaza');
  });
});

describe('stars', () => {
  it.each([
    [1, 3],
    [0.95, 3],
    [0.9, 2],
    [0.85, 2],
    [0.75, 1],
    [0.7, 1],
    [0.69, 0],
    [0, 0],
  ])('%f gives %i stars', (accuracy, stars) => {
    expect(challengeStars(accuracy)).toBe(stars);
  });
});

describe('buildChallengeQuest', () => {
  const c = buildChallengeQuest(QUEST, TEXT);
  const byId = (id: string) => c.steps.find((s) => s.id === id);

  it('gives no rewards, no new words and a higher pass mark', () => {
    expect(c.id).toBe(challengeId(QUEST.id));
    expect(c.rewards).toEqual([]);
    expect(c.newWords).toEqual([]);
    expect(c.passAccuracy).toBe(CHALLENGE_PASS);
    expect(c.title).toEqual(QUEST.title);
  });

  it('leaves out settings and keeps the step ids', () => {
    expect(c.steps.map((s) => s.id)).toEqual(['s1', 's2', 's3', 's4', 's5', 's6']);
  });

  it('removes word cards, hints and check marks', () => {
    for (const step of c.steps) {
      expect(step.introduces).toBeUndefined();
      if (step.kind === 'task') {
        expect(step.hint).toBeUndefined();
        expect(step.check).toBeUndefined();
      }
    }
  });

  it('turns word tiles into a typed sentence', () => {
    expect(byId('s2')).toEqual({
      kind: 'task',
      type: 'fill_gap',
      id: 's2',
      words: ['z1.a'],
      instruction: TEXT.instructions.write.en,
      instructionEs: TEXT.instructions.write.es,
      text: '___',
      en: 'The a is here.',
      answer: ['La a está aquí.'],
    });
  });

  it('turns a short sound-only choice into a dictation', () => {
    expect(byId('s3')).toMatchObject({
      type: 'listen_type',
      answer: ['La b, por favor.'],
      instructionEs: TEXT.instructions.listen.es,
      prompt: { audioOnly: true },
    });
  });

  it('does not change a step with a placeholder', () => {
    expect(byId('s4')).toMatchObject({ type: 'listen_choose' });
    expect(byId('s5')).toMatchObject({ type: 'build_sentence' });
  });

  it('uses the challenge summary', () => {
    expect(byId('s6')).toMatchObject({ kind: 'summary', en: TEXT.summary });
  });

  it('does not change the written quest', () => {
    expect(QUEST.steps[2]).toMatchObject({ type: 'build_sentence', hint: 'Start with “La”.' });
  });
});

describe('in the quest runner', () => {
  it('plays to the end with typed answers', () => {
    const quest = buildChallengeQuest(QUEST, TEXT);
    const ctx: QuestContext = {
      quest,
      words: WORDS,
      letters: new Map(),
      checkAnswer: (input, accepted) =>
        accepted.includes(input)
          ? { verdict: 'correct', expected: input }
          : { verdict: 'wrong', expected: accepted[0] ?? '' },
      knownWordIds: new Set(['z1.a', 'z1.b']),
      instructionMode: 'es',
      settings: { englishHints: 'onRequest', captions: 'afterAnswer' },
    };
    let { state } = createQuestRun(ctx, { playerName: 'Ana', addressForm: 'f' });
    const events: QuestEvent[] = [];
    for (let guard = 0; guard < 60 && !state.finished; guard += 1) {
      const view = currentView(state, ctx);
      const step = view.kind === 'finished' ? undefined : quest.steps[view.stepIndex];
      const answering = view.kind === 'task' && view.phase === 'answer';
      if (answering && step?.kind === 'task' && step.type === 'fill_gap') {
        expect(view.instruction).toBe(TEXT.instructions.write.es);
      }
      const r =
        answering && step?.kind === 'task' && 'options' in step
          ? questReducer(
              state,
              { type: 'choose', optionId: `o${step.options.findIndex((o) => o.correct)}` },
              ctx,
            )
          : answering && step?.kind === 'task' && step.type === 'build_sentence'
            ? questReducer(state, { type: 'submit', text: 'Soy Ana.' }, ctx)
            : answering && step?.kind === 'task' && 'answer' in step
              ? questReducer(state, { type: 'submit', text: step.answer[0] ?? '' }, ctx)
              : questReducer(state, { type: 'continue' }, ctx);
      state = r.state;
      events.push(...r.events);
    }
    expect(state.finished).toBe(true);
    expect(events.find((e) => e.type === 'quest_completed')).toMatchObject({
      accuracy: 1,
      rewards: [],
      newWords: [],
    });
  });
});

describe('with the real content', () => {
  const content = loadContent();
  const quests = content.bundle.zones.flatMap((z) => z.quests.map((q) => q.data));
  const text = content.bundle.challenge?.data;

  it('has the challenge file', () => {
    expect(text).toBeDefined();
  });

  it('builds a valid challenge for every quest', () => {
    expect(quests.length).toBeGreaterThan(40);
    for (const quest of quests) {
      const c = buildChallengeQuest(quest, text!);
      for (const step of c.steps) {
        const parsed = StepSchema.safeParse(step);
        if (!parsed.success) throw new Error(`${quest.id} ${step.id}: ${parsed.error.message}`);
      }
      // Every challenge still asks for something.
      expect(
        c.steps.some((s) => s.kind === 'task'),
        quest.id,
      ).toBe(true);
    }
  });

  it('makes the player type more than the first play', () => {
    // Word packs are mostly typed already: count the story quests.
    const story = quests.filter((q) => !isPackQuestId(q.id));
    const typed = (steps: Step[]) =>
      steps.filter((s) => s.kind === 'task' && ['fill_gap', 'listen_type'].includes(s.type)).length;
    const before = story.reduce((n, q) => n + typed(q.steps), 0);
    const after = story.reduce((n, q) => n + typed(buildChallengeQuest(q, text!).steps), 0);
    expect(after).toBeGreaterThan(before * 1.3);
  });
});
