import { describe, expect, it } from 'vitest';
import type { Quest, Step, Word } from '@/content/schema';
import type { Rating, WordProgress } from '@/engine/contracts';
import type { QuestContext, QuestEvent } from '@/engine/questRunner';
import { createQuestRun, currentView, questReducer } from '@/engine/questRunner';
import {
  buildReviewQuest,
  CHOICES,
  isReviewQuest,
  practiceWordIds,
  REVIEW_MAX_WORDS,
  REVIEW_QUEST_ID,
  REVIEW_CHATS,
  REVIEW_SENTENCES,
  type ReviewInput,
  reviewSize,
  reviewWordIds,
  roundSentences,
  unmetWordIds,
} from '@/learner/review';
import { createProgress, reviewProgress } from '@/learner/srs';

// Test data only.
const word = (slug: string, image = true): Word => ({
  id: `z1.${slug}`,
  es: `la ${slug}`,
  en: `en-${slug}`,
  partOfSpeech: 'noun',
  zone: 1,
  tags: [],
  core: true,
  ...(image ? { image: `art/objects/${slug}.svg` } : {}),
});
const WORDS = new Map(
  ['a', 'b', 'c', 'd', 'e', 'f'].map((slug, i) => {
    const w = word(slug, i < 4);
    return [w.id, w] as const;
  }),
);
const IDS = [...WORDS.keys()];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const T0 = new Date(2026, 11, 1, 20, 0); // 20:00 on the player's clock
const LATER = new Date(T0.getTime() + 60 * DAY);
const met = (wordId: string): WordProgress => createProgress(wordId, T0);
/** Rated one day after the first meeting, then each time 10 days later. */
function rated(wordId: string, ...ratings: Rating[]): WordProgress {
  return ratings.reduce(
    (p, rating, i) => reviewProgress(p, rating, new Date(T0.getTime() + (1 + i * 10) * DAY)),
    met(wordId),
  );
}
const strong = (wordId: string): WordProgress => rated(wordId, 'good');

function tasks(quest: Quest | null) {
  return (quest?.steps ?? []).flatMap((s) => (s.kind === 'task' ? [s] : []));
}
const typesOf = (quest: Quest | null, wordId: string): string[] =>
  tasks(quest)
    .filter((t) => t.words.includes(wordId))
    .map((t) => t.type);
const build = (input: Partial<ReviewInput> & Pick<ReviewInput, 'progress'>): Quest | null =>
  buildReviewQuest({ words: WORDS, now: LATER, ...input });

const finished = (steps: Step[], newWords: string[] = []): Quest => ({
  review: 'not_reviewed',
  id: 'z1.q9-test',
  zone: 1,
  title: { es: 'Prueba', en: 'Test' },
  place: 'casa',
  requires: [],
  newWords,
  steps,
  passAccuracy: 0.7,
  rewards: [],
});

describe('which words are due', () => {
  it('is empty when nothing is due', () => {
    const progress = IDS.map(strong);
    const now = new Date(T0.getTime() + 1.1 * DAY);
    expect(build({ progress, now })).toBeNull();
    expect(reviewSize(progress, WORDS, now)).toBe(0);
  });

  it('counts by calendar day: play in the evening, review the next morning', () => {
    const learned = [reviewProgress(met('z1.a'), 'good', T0)];
    const sameEvening = new Date(T0.getTime() + HOUR);
    const nextMorning = new Date(T0.getTime() + 12 * HOUR);
    expect(reviewWordIds(learned, WORDS, sameEvening)).toEqual([]);
    expect(reviewWordIds(learned, WORDS, nextMorning)).toEqual(['z1.a']);
  });

  it('does not bring a word back just after midnight', () => {
    const late = new Date(2026, 11, 1, 23, 30);
    const learned = [reviewProgress(createProgress('z1.a', late), 'good', late)];
    expect(reviewWordIds(learned, WORDS, new Date(late.getTime() + HOUR))).toEqual([]);
  });

  it('words that were met but not rated wait some hours', () => {
    const progress = IDS.map(met);
    expect(reviewSize(progress, WORDS, new Date(T0.getTime() + 60_000))).toBe(0);
    expect(reviewSize(progress, WORDS, new Date(T0.getTime() + DAY))).toBe(WORDS.size);
  });

  it('skips unknown words, limits one round, and says how many wait', () => {
    const many = Array.from({ length: 30 }, (_, i) => word(`w${i}`, false));
    const words = new Map(many.map((w) => [w.id, w]));
    const progress = [...many.map((w) => strong(w.id)), strong('z1.gone')];
    expect(reviewSize(progress, words, LATER)).toBe(30);
    const quest = build({ progress, words });
    expect(tasks(quest)).toHaveLength(REVIEW_MAX_WORDS);
    expect(JSON.stringify(quest)).not.toContain('z1.gone');
    const end = quest?.steps.at(-1);
    expect(end).toMatchObject({ kind: 'summary', en: expect.stringContaining('18 more words') });
  });
});

describe('the task for each word', () => {
  it('a weak word: first its meaning, later in the session its Spanish', () => {
    const quest = build({ progress: IDS.map(met) });
    for (const id of IDS) expect(typesOf(quest, id)).toEqual(['listen_choose', 'fill_gap']);
    const order = tasks(quest).map((t) => t.words[0]);
    for (const id of IDS) {
      expect(order.lastIndexOf(id) - order.indexOf(id)).toBeGreaterThanOrEqual(3);
    }
  });

  it('a stronger word: one task, and the form changes with each rating', () => {
    expect(typesOf(build({ progress: [rated('z1.a', 'good', 'good')] }), 'z1.a')).toEqual([
      'listen_type',
    ]);
    const third = rated('z1.a', 'good', 'good', 'good');
    const far = new Date(T0.getTime() + 400 * DAY);
    expect(typesOf(build({ progress: [third], now: far }), 'z1.a')).toEqual(['fill_gap']);
  });

  it('choices: one correct, all different, with pictures only when all have one', () => {
    for (const id of IDS) {
      const [task] = tasks(build({ progress: [met(id)] }));
      if (task?.type !== 'listen_choose') throw new Error('listen_choose expected');
      expect(task.options).toHaveLength(CHOICES);
      expect(task.options.filter((o) => o.correct).map((o) => o.en)).toEqual([WORDS.get(id)?.en]);
      expect(new Set(task.options.map((o) => o.en)).size).toBe(CHOICES);
      const images = task.options.filter((o) => o.image).length;
      expect(images).toBe(WORDS.get(id)?.image ? CHOICES : 0);
    }
  });

  it('with no Spanish voice, shows the text and never asks for a sound', () => {
    const quest = build({
      progress: [met('z1.a'), rated('z1.b', 'good', 'good')],
      voice: false,
    });
    expect(tasks(quest).some((t) => t.type === 'listen_type')).toBe(false);
    expect(tasks(quest).some((t) => t.prompt?.audioOnly === true)).toBe(false);
  });
});

describe('sentences from finished quests', () => {
  const gap = (id: string, answer: string, extra: object = {}): Step =>
    ({
      kind: 'task',
      id,
      type: 'fill_gap',
      instruction: 'Old instruction.',
      text: 'Hay una ___.',
      en: 'There is one.',
      answer: [answer],
      words: ['z1.a', 'z1.b'],
      check: true,
      introduces: ['z1.b'],
      ...extra,
    }) as Step;

  it('uses a sentence in which the player writes this word', () => {
    const quest = build({
      progress: [strong('z1.a')],
      finished: [finished([gap('z1.q9.s1', 'b'), gap('z1.q9.s2', 'a')])],
    });
    const [task] = tasks(quest);
    expect(task).toMatchObject({ type: 'fill_gap', answer: ['a'], words: ['z1.a'] });
    expect(task?.instruction).toContain('There is one.');
    expect(task?.introduces).toBeUndefined();
    expect(task?.check).toBeUndefined();
  });

  it('leaves out a sentence whose question shows the answer', () => {
    const step = gap('z1.q9.s1', 'a', { prompt: { speaker: 'x', es: '¿Y la a?', en: 'And?' } });
    const quest = build({ progress: [strong('z1.a')], finished: [finished([step])] });
    expect(tasks(quest)[0]).toMatchObject({ text: '___' });
  });

  it('uses each sentence one time in a round', () => {
    const step = {
      ...gap('z1.q9.s1', 'a b'),
      type: 'build_sentence',
      tiles: ['a', 'b'],
    } as unknown as Step;
    const quest = build({
      progress: [strong('z1.a'), strong('z1.b')],
      finished: [finished([step])],
    });
    expect(
      tasks(quest)
        .map((t) => t.type)
        .sort(),
    ).toEqual(['build_sentence', 'fill_gap']);
  });

  it('leaves out sentences with the player name, and quests that are not finished', () => {
    const named = gap('z1.q9.s1', '{playerName}');
    const quest = build({ progress: [strong('z1.a')], finished: [finished([named])] });
    expect(tasks(quest)[0]).toMatchObject({ text: '___' });
    expect(tasks(build({ progress: [strong('z1.a')] }))[0]).toMatchObject({ text: '___' });
  });
});

const build4 = (id: string): Step =>
  ({
    kind: 'task',
    id,
    type: 'build_sentence',
    en: `sentence ${id}`,
    tiles: ['x', 'y', 'z'],
    answer: [`x y z ${id}`],
    words: ['z1.f'],
  }) as unknown as Step;

describe('whole sentences at the end of a round', () => {
  const many = ['1', '2', '3', '4', '5'].map((n) => finished([build4(`z1.q${n}.s1`)]));
  const sentences = (quest: Quest | null) => tasks(quest).filter((t) => t.words.length === 0);

  it('adds a few, from different quests, and one is from the newest two', () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const found = sentences(build({ progress: [strong('z1.a')], finished: many, seed }));
      expect(found).toHaveLength(REVIEW_SENTENCES);
      expect(new Set(found.map((t) => ('en' in t ? t.en : ''))).size).toBe(REVIEW_SENTENCES);
      expect(found[0]).toMatchObject({ en: expect.stringMatching(/q[45]\.s1/) as string });
    }
  });

  it('each sentence has another form: tiles, from its sound, from memory', () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const found = sentences(build({ progress: [strong('z1.a')], finished: many, seed }));
      const forms = found.map((t) =>
        t.type === 'fill_gap' ? 'memory' : t.prompt?.audioOnly ? 'heard' : 'tiles',
      );
      expect(forms.sort()).toEqual(['heard', 'memory', 'tiles']);
      const heard = found.find((t) => t.prompt?.audioOnly);
      // The English would give the answer away: it is not in the instruction.
      expect(heard?.instruction).not.toContain('sentence');
    }
  });

  it('a long sentence is never asked from memory or from its sound', () => {
    const long = {
      ...build4('z1.q1.s1'),
      answer: ['one two three four five six seven eight nine ten'],
    } as Step;
    for (let seed = 0; seed < 10; seed += 1) {
      const quest = build({ progress: [strong('z1.a')], finished: [finished([long])], seed });
      expect(sentences(quest)).toMatchObject([{ type: 'build_sentence', tiles: ['x', 'y', 'z'] }]);
    }
  });

  it('a gap becomes its whole sentence, with every accepted answer', () => {
    const gap = {
      ...build4('z1.q1.s1'),
      type: 'fill_gap',
      text: 'Yo ___ pan.',
      answer: ['como', 'quiero'],
    } as unknown as Step;
    const texts = new Set<string>();
    for (let seed = 0; seed < 20; seed += 1) {
      const quest = build({ progress: [strong('z1.a')], finished: [finished([gap])], seed });
      const [task] = sentences(quest);
      expect(roundSentences(quest as Quest)).toEqual(['Yo como pan.']);
      if (task?.type === 'fill_gap' && task.text === '___') {
        expect(task.answer).toEqual(['Yo como pan.', 'Yo quiero pan.']);
      }
      if (task) texts.add(task.type === 'fill_gap' ? task.text : task.type);
    }
    expect(texts).toEqual(new Set(['Yo ___ pan.', '___', 'build_sentence']));
  });

  it('the next round uses other sentences, and old ones only when nothing else is left', () => {
    const six = ['1', '2', '3', '4', '5', '6'].map((n) => finished([build4(`z1.q${n}.s1`)]));
    let recent: string[] = [];
    for (let round = 0; round < 4; round += 1) {
      const quest = build({ progress: [strong('z1.a')], finished: six, seed: round, recent });
      const now = roundSentences(quest as Quest);
      // build4 sentences are talks with no line, so they are only in the sentence part.
      expect(now).toHaveLength(REVIEW_SENTENCES);
      expect(now.filter((text) => recent.slice(-REVIEW_SENTENCES).includes(text))).toEqual([]);
      recent = [...recent, ...now];
    }
  });

  it('leaves out single words and questions that show the answer', () => {
    const single = { ...build4('z1.q9.s1'), answer: ['solo'] } as Step;
    const shown = {
      ...build4('z1.q9.s2'),
      prompt: { speaker: 'x', es: 'x y z z1.q9.s2', en: 'x' },
    } as Step;
    const quest = build({ progress: [strong('z1.a')], finished: [finished([single, shown])] });
    expect(sentences(quest)).toEqual([]);
  });

  it('sentences alone make no review', () => {
    expect(build({ progress: [], finished: many })).toBeNull();
  });
});

describe('lines of finished talks and chats', () => {
  const talk = (n: number, reply = `Sí, claro ${n}.`): Quest => ({
    ...finished([
      {
        kind: 'task',
        type: 'dialogue_choice',
        id: `z1.q${n}.s1`,
        instruction: 'Answer.',
        prompt: { speaker: 'carmen', es: `¿Quieres ${n}?`, en: `Do you want ${n}?` },
        options: [
          { es: reply, en: `Yes, sure ${n}.`, correct: true },
          { es: 'Me llamo Ana.', en: 'My name is Ana.', correct: false },
        ],
        words: [],
      },
    ]),
    id: `z1.q${n}-talk`,
  });
  const replays = (quest: Quest | null) => tasks(quest).filter((t) => t.words.length === 0);
  const talks = [1, 2, 3, 4].map((n) => talk(n));

  it('end the round: the line plays again, and each answer has another form', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 12; seed += 1) {
      const quest = build({ progress: [strong('z1.a')], finished: talks, seed });
      const found = replays(quest);
      expect(found).toHaveLength(REVIEW_CHATS);
      expect(tasks(quest).at(-1)).toBe(found.at(-1));
      expect(new Set(found.map((t) => t.type)).size).toBe(REVIEW_CHATS);
      expect(new Set(roundSentences(quest as Quest)).size).toBe(REVIEW_CHATS);
      for (const task of found) {
        seen.add(task.type);
        expect(task.prompt?.speaker).toBe('carmen');
        if (task.type === 'build_sentence') {
          const tiles = task.answer[0]!.split(' ');
          expect(task.tiles.slice(0, tiles.length)).toEqual(tiles);
          // Distractors from the wrong reply.
          expect(task.tiles.length).toBe(tiles.length + 2);
          expect(task.instruction).toContain(task.en);
        } else if (task.type === 'dialogue_choice') {
          // The player only hears the line. The instruction of the quest stays.
          expect(task.prompt.audioOnly).toBe(true);
          expect(task.instruction).toBe('Answer.');
        } else {
          expect(task).toMatchObject({ type: 'fill_gap', text: '___' });
        }
      }
    }
    expect(seen).toEqual(new Set(['build_sentence', 'dialogue_choice', 'fill_gap']));
  });

  it('never asks two whole sentences from memory one after the other', () => {
    const quests = talks.map((quest, i) => ({
      ...quest,
      steps: [...quest.steps, { ...build4(`z1.q${i}.s2`), answer: [`x y ${i}`] } as Step],
    }));
    for (let seed = 0; seed < 40; seed += 1) {
      const found = replays(build({ progress: [strong('z1.a')], finished: quests, seed }));
      expect(found).toHaveLength(REVIEW_SENTENCES + REVIEW_CHATS);
      const memory = found.map((t) => t.type === 'fill_gap' && t.text === '___');
      expect(memory.some((m, i) => m && memory[i + 1])).toBe(false);
    }
  });

  it('with no Spanish voice, never only play the line', () => {
    for (let seed = 0; seed < 12; seed += 1) {
      const quest = build({ progress: [strong('z1.a')], finished: talks, seed, voice: false });
      expect(replays(quest).some((t) => t.prompt?.audioOnly === true)).toBe(false);
    }
  });

  it('leave out replies with a placeholder, and one-word replies', () => {
    const quest = build({
      progress: [strong('z1.a')],
      finished: [talk(1, '{g:Listo|Lista}, gracias.'), talk(2, 'Vale.')],
    });
    expect(replays(quest)).toEqual([]);
  });
});

describe('words that a content update added to a finished quest', () => {
  const quests = [finished([], ['z1.a', 'z1.b', 'z1.gone'])];

  it('finds them', () => {
    expect(unmetWordIds(quests, [met('z1.a')], WORDS)).toEqual(['z1.b']);
  });

  it('shows the card before the first task', () => {
    const quest = build({ progress: [met('z1.a')], finished: quests, now: T0 });
    expect(typesOf(quest, 'z1.b')).toEqual(['listen_choose', 'fill_gap']);
    expect(tasks(quest)[0]).toMatchObject({ introduces: ['z1.b'] });
  });
});

describe('extra practice', () => {
  it('takes the weakest words, also when nothing is due', () => {
    const progress = [strong('z1.a'), met('z1.b'), rated('z1.c', 'again')];
    expect(practiceWordIds(progress, WORDS, 2)).toEqual(['z1.b', 'z1.c']);
    const now = new Date(T0.getTime() + HOUR);
    expect(build({ progress, now })).toBeNull();
    expect(tasks(build({ progress, now, mode: 'extra' })).length).toBeGreaterThan(0);
  });
});

describe('in the quest runner', () => {
  it('plays to the end and rates each word', () => {
    const progress = IDS.slice(1).map((id, i) => (i % 2 ? met(id) : strong(id)));
    const quest = build({ progress, seed: 1, finished: [finished([], ['z1.a'])] });
    if (!quest) throw new Error('quest expected');
    expect(quest.id).toBe(REVIEW_QUEST_ID);
    expect(isReviewQuest(quest.id)).toBe(true);
    expect(quest).toEqual(build({ progress, seed: 1, finished: [finished([], ['z1.a'])] }));

    const ctx: QuestContext = {
      quest,
      words: WORDS,
      letters: new Map(),
      checkAnswer: (input, accepted) =>
        accepted.includes(input)
          ? { verdict: 'correct', expected: input }
          : { verdict: 'wrong', expected: accepted[0] ?? '' },
      knownWordIds: new Set(IDS.slice(1)),
    };
    let { state } = createQuestRun(ctx, { playerName: 'Ana', addressForm: 'f' });
    const events: QuestEvent[] = [];
    let cards = 0;
    for (let guard = 0; guard < 80 && !state.finished; guard += 1) {
      const view = currentView(state, ctx);
      const step = view.kind === 'finished' ? undefined : quest.steps[view.stepIndex];
      if (view.kind === 'task' && view.phase === 'meet') cards += 1;
      const answering = view.kind === 'task' && view.phase === 'answer';
      const r =
        answering && step?.kind === 'task' && 'options' in step
          ? questReducer(
              state,
              {
                type: 'choose',
                optionId: `o${step.options.findIndex((o) => o.correct)}`,
              },
              ctx,
            )
          : answering && step?.kind === 'task' && 'answer' in step
            ? questReducer(state, { type: 'submit', text: step.answer[0] ?? '' }, ctx)
            : questReducer(state, { type: 'continue' }, ctx);
      expect(r.ignored).toBeUndefined();
      state = r.state;
      events.push(...r.events);
    }
    expect(state.finished).toBe(true);
    expect(cards).toBe(1);
    const words = events.flatMap((e) => (e.type === 'word_reviewed' ? [e.wordId] : []));
    expect(new Set(words)).toEqual(new Set(IDS));
    expect(events.find((e) => e.type === 'quest_completed')).toMatchObject({
      newWords: ['z1.a'],
      rewards: [],
    });
  });
});
