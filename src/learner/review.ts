/**
 * The daily review session. It turns the words that are due into a short quest
 * that the normal quest runner plays. Pure functions. It works for every zone.
 *
 * All Spanish comes from the word data and the quests in content/. This file
 * holds only English instructions and the shape of the session.
 *
 * Each word gets the task that teaches most at its strength:
 *
 * | Word            | Task                                                          |
 * | --------------- | ------------------------------------------------------------- |
 * | never met       | its card, then the two tasks of a weak word                   |
 * | weak            | hear it and choose the meaning, later in the session write it |
 * | stronger        | write it: from English, in a sentence, or from its sound      |
 *
 * After the words come up to `REVIEW_SENTENCES` sentences from finished quests. Words
 * have their own dates, but verb forms do not: without this they get no more practice.
 * Between and after them come up to `REVIEW_CHATS` lines from finished talks and pack
 * chats: the line plays again, and the player answers. Conversation is the goal of the
 * game, so it comes back too.
 *
 * The end of the round does not repeat one kind of work. Each form comes once, in a
 * seeded order, when a sentence fits it:
 *
 * | Form   | A sentence                            | A chat                           |
 * | ------ | ------------------------------------- | -------------------------------- |
 * | tiles  | the task of its quest (tiles or gap)  | build the reply from tiles       |
 * | heard  | hear it, then build it: no English    | only hear the line, then choose  |
 * | memory | short ones: say or write all of it    | short ones: say or write all     |
 *
 * `recent` holds the sentences of the last rounds. They come back only when there is
 * nothing else.
 *
 * - "Weak" = no rating yet, or a stability of less than `WEAK_BELOW_DAYS`.
 * - The form changes with the number of ratings, so a word is not learned in one form only.
 * - Sentences come from quests that the player finished. They hold no unknown words.
 * - With no Spanish voice, the text shows and no task asks the player to write a sound.
 * - A word is due on the calendar day of its date, not at the exact minute. A player who
 *   plays at 20:00 on Monday can review at 08:00 on Tuesday.
 */
import type { ListenChooseTask, Quest, Step, Word, WordId } from '@/content/schema';
import type { WordProgress } from '@/engine/contracts';
import { replyTiles, seededShuffle } from '@/engine/tasks';
import { foldAccents, normalizeAnswer, stripArticle } from '@/services/answerChecker';
import { holds } from './recall';
import { lastSeen, reviewCount, SAME_SITTING_HOURS } from './srs';

/** The id of the review quest. It is never saved as quest progress. */
export const REVIEW_QUEST_ID = 'z1.review-daily';
/** Most words in one round (about 3 to 5 minutes, PLAN "Daily play"). */
export const REVIEW_MAX_WORDS = 12;
/** Most words that a review shows for the first time (PLAN: 3 new words on a screen). */
export const REVIEW_MAX_UNMET = 3;
/** A word below this stability first gets an easier task. */
export const WEAK_BELOW_DAYS = 2;
/** Whole sentences in one round, for the verb forms and the word order. */
export const REVIEW_SENTENCES = 3;
/** Lines of finished talks and chats in one round: the player answers each one. */
export const REVIEW_CHATS = 2;
/** Longest sentence (in words) to say or write from memory. */
export const MEMORY_MAX_WORDS = 6;
/** Longest sentence (in words) to build from its sound. */
export const HEARD_MAX_WORDS = 9;
/** Sentences that the game remembers, so that the next rounds use other ones. */
export const REVIEW_RECENT = 20;
/** Options in a "choose the meaning" task. */
export const CHOICES = 4;
/** The character who speaks the listening tasks: the old radio in the hall. */
export const REVIEW_SPEAKER = 'radio';
const REVIEW_SCENE = 'casa.hall';

export const REVIEW_TEXT = {
  title: 'Daily review',
  choose: 'What does it mean?',
  listen: 'Listen, then type what you hear.',
  recall: 'Say or write this in Spanish.',
  gap: (en: string) => `Write the missing word: “${en}”`,
  build: (en: string) => `Build this in Spanish: “${en}”`,
  reply: (en: string) => `Answer. Build your reply: “${en}”`,
  heard: 'Listen, then build what you hear. Some words do not belong.',
  memory: 'From memory: say or write the whole sentence in Spanish.',
  replyMemory: 'Answer from memory: say or write this in Spanish.',
  summary: 'Your words are bright again. Come back tomorrow.',
  summaryMore: (left: number) =>
    `Good round. ${left} more ${left === 1 ? 'word waits' : 'words wait'}. Do one more round, or stop here.`,
  summaryExtra: 'Good practice. The next review comes tomorrow.',
} as const;

/** The id of El Pozo de los Ecos, the dictation game (src/learner/echo.ts). Never saved. */
export const ECHO_QUEST_ID = 'z1.echo-well';

/** A practice round that is not a quest: the daily review or the well of echoes. */
export function isReviewQuest(questId: string): boolean {
  return questId === REVIEW_QUEST_ID || questId === ECHO_QUEST_ID;
}

type Words = ReadonlyMap<WordId, Word>;

function endOfDay(now: Date): number {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

function restedSince(progress: WordProgress, now: Date): boolean {
  return now.getTime() - lastSeen(progress).getTime() >= SAME_SITTING_HOURS * 60 * 60 * 1000;
}

function byDueDate(a: WordProgress, b: WordProgress): number {
  return (
    new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime() ||
    (a.wordId < b.wordId ? -1 : a.wordId > b.wordId ? 1 : 0)
  );
}

/** All words to review today that the content knows, most overdue first. */
export function reviewWordIds(
  progress: readonly WordProgress[],
  words: Words,
  now: Date,
  limit?: number,
): WordId[] {
  const end = endOfDay(now);
  const due = progress
    .filter((p) => words.has(p.wordId))
    .filter((p) => new Date(p.dueAt).getTime() <= end && restedSince(p, now))
    .sort(byDueDate)
    .map((p) => p.wordId);
  return limit === undefined ? due : due.slice(0, limit);
}

/** The number of words to review today (all rounds). */
export function reviewSize(progress: readonly WordProgress[], words: Words, now: Date): number {
  return reviewWordIds(progress, words, now).length;
}

/** Extra practice: the weakest words that the player met, when no word is due. */
export function practiceWordIds(
  progress: readonly WordProgress[],
  words: Words,
  limit = REVIEW_MAX_WORDS,
): WordId[] {
  return progress
    .filter((p) => words.has(p.wordId))
    .sort((a, b) => a.stability - b.stability || byDueDate(a, b))
    .slice(0, limit)
    .map((p) => p.wordId);
}

/** Words of finished quests that have no progress: a content update added them later. */
export function unmetWordIds(
  finished: readonly Quest[],
  progress: readonly WordProgress[],
  words: Words,
): WordId[] {
  const met = new Set(progress.map((p) => p.wordId));
  const ids = finished.flatMap((quest) => quest.newWords);
  return [...new Set(ids)].filter((id) => words.has(id) && !met.has(id));
}

export interface ReviewInput {
  progress: readonly WordProgress[];
  words: Words;
  now: Date;
  /** Quests that the player finished. Their sentences come back in the review. */
  finished?: readonly Quest[];
  /** false = this device has no Spanish voice. */
  voice?: boolean;
  /** `extra` = free practice with the weakest words, when nothing is due. */
  mode?: 'due' | 'extra';
  /** It changes the order. The same seed gives the same quest. */
  seed?: number;
  limit?: number;
  /** Sentences of the last rounds, oldest first (`roundSentences`). */
  recent?: readonly string[];
}

const fold = (text: string): string => foldAccents(normalizeAnswer(text));

type SentenceTask = Extract<Step, { type: 'fill_gap' | 'build_sentence' }>;

/** The question of the task has the answer in it. It is then no practice. */
function showsAnswer(step: SentenceTask): boolean {
  return step.prompt !== undefined && holds(fold(step.prompt.es), fold(step.answer[0] ?? ''));
}

/** Sentence tasks of finished quests in which the player must produce this word. */
function sentencesFor(word: Word, finished: readonly Quest[]): Step[] {
  const es = fold(word.es);
  const bare = stripArticle(es) ?? es;
  const out: Step[] = [];
  for (const quest of finished) {
    for (const step of quest.steps) {
      if (step.kind !== 'task' || !step.words.includes(word.id)) continue;
      if (step.type !== 'fill_gap' && step.type !== 'build_sentence') continue;
      const answer = step.answer[0] ?? '';
      // A sentence with a placeholder ({playerName}) has no fixed answer.
      if (/[{}]/.test(`${answer}${step.en}`)) continue;
      const produced = fold(answer);
      const target =
        step.type === 'fill_gap'
          ? holds(es, produced) || holds(produced, bare)
          : holds(produced, bare);
      if (!target || showsAnswer(step)) continue;
      out.push(asReviewTask(step, [word.id]));
    }
  }
  return out;
}

function asReviewTask(step: SentenceTask, words: WordId[]): SentenceTask {
  return {
    ...step,
    introduces: undefined,
    check: undefined,
    scene: undefined,
    instruction: step.type === 'fill_gap' ? REVIEW_TEXT.gap(step.en) : REVIEW_TEXT.build(step.en),
    words,
  };
}

type Form = 'tiles' | 'heard' | 'memory';
const FORMS: readonly Form[] = ['tiles', 'heard', 'memory'];

const wordCount = (text: string): number =>
  text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** The whole Spanish sentence of a task. */
function wholeSentence(step: SentenceTask): string {
  const answer = step.answer[0] ?? '';
  return step.type === 'fill_gap' ? step.text.replace('___', answer) : answer;
}

/** The sentences at the end of a round, for the `recent` list of the next rounds. */
export function roundSentences(quest: Quest): string[] {
  return quest.steps.flatMap((step) => {
    // Only these tasks change no word dates.
    if (step.kind !== 'task' || step.words.length > 0) return [];
    if (step.type === 'fill_gap' || step.type === 'build_sentence') return [wholeSentence(step)];
    if (step.type !== 'dialogue_choice') return [];
    const right = step.options.find((option) => option.correct);
    return right ? [right.es] : [];
  });
}

/**
 * One item for each form, from different pools (one pool = one quest, oldest first).
 * The first one is from one of the two newest quests. Items of the last rounds wait
 * until there is nothing else; then the oldest of them comes first.
 */
function pickItems<T>(
  pools: readonly T[][],
  forms: readonly Form[],
  fits: (item: T, form: Form) => boolean,
  textOf: (item: T) => string,
  recent: readonly string[],
  key: string,
): { item: T; form: Form }[] {
  const age = (item: T): number => recent.lastIndexOf(textOf(item));
  const poolAge = (pool: readonly T[]): number => Math.min(...pool.map(age));
  const full = pools.filter((pool) => pool.length > 0);
  const newest = full.slice(-2).filter((pool) => poolAge(pool) < 0);
  const first = seededShuffle(newest, `${key}:new`).slice(0, 1);
  const rest = seededShuffle(
    full.filter((pool) => !first.includes(pool)),
    `${key}:old`,
  ).sort((a, b) => poolAge(a) - poolAge(b));
  const left = [...forms];
  return [...first, ...rest].slice(0, forms.length).map((pool) => {
    const oldest = poolAge(pool);
    const items = seededShuffle(
      pool.filter((item) => age(item) === oldest),
      key,
    );
    for (const [i, form] of left.entries()) {
      const item = items.find((candidate) => fits(candidate, form));
      if (item === undefined) continue;
      left.splice(i, 1);
      return { item, form };
    }
    return { item: items[0] as T, form: 'tiles' };
  });
}

/**
 * Sentences for grammar practice, each in another form. They change no word dates
 * (`words` is empty): a wrong verb form does not mean that the player forgot the word.
 */
function grammarSentences(input: ReviewInput, used: ReadonlySet<string>, key: string) {
  const pools = (input.finished ?? []).map((quest) =>
    quest.steps.filter(
      (step): step is SentenceTask =>
        step.kind === 'task' &&
        (step.type === 'fill_gap' || step.type === 'build_sentence') &&
        !used.has(step.id) &&
        !showsAnswer(step) &&
        !/[{}]/.test(`${wholeSentence(step)}${step.en}`) &&
        // One word is vocabulary. The words have their own tasks.
        fold(step.type === 'fill_gap' ? step.text : (step.answer[0] ?? '')).includes(' '),
    ),
  );
  const fits = (step: SentenceTask, form: Form): boolean => {
    const length = wordCount(wholeSentence(step));
    if (form === 'heard') return input.voice !== false && length <= HEARD_MAX_WORDS;
    return form === 'tiles' || length <= MEMORY_MAX_WORDS;
  };
  const forms = seededShuffle(FORMS, `${key}:forms`).slice(0, REVIEW_SENTENCES);
  const others = pools.flat().map(wholeSentence);
  return pickItems(pools, forms, fits, wholeSentence, input.recent ?? [], key).map(
    ({ item, form }): { id: string; draft: Draft } => ({
      id: item.id,
      draft: inForm(item, form, others, key),
    }),
  );
}

function inForm(step: SentenceTask, form: Form, others: readonly string[], key: string): Draft {
  const es = wholeSentence(step);
  if (form === 'heard') {
    return {
      kind: 'task',
      type: 'build_sentence',
      instruction: REVIEW_TEXT.heard,
      prompt: { speaker: REVIEW_SPEAKER, es, en: step.en, audioOnly: true },
      tiles: replyTiles(es, seededShuffle(others, `${key}:${step.id}`).slice(0, 3), key),
      answer: [es],
      en: step.en,
      words: [],
    };
  }
  if (form === 'memory') {
    return {
      kind: 'task',
      type: 'fill_gap',
      instruction: REVIEW_TEXT.memory,
      ...(step.prompt ? { prompt: step.prompt } : {}),
      text: '___',
      en: step.en,
      answer:
        step.type === 'fill_gap'
          ? step.answer.map((part) => step.text.replace('___', part))
          : step.answer,
      words: [],
    };
  }
  return asReviewTask(step, []);
}

interface Exchange {
  id: string;
  prompt: NonNullable<Extract<Step, { type: 'build_sentence' }>['prompt']>;
  reply: { es: string; en: string };
  others: string[];
  /** The choice of the quest, when the exchange was a choice. */
  choice?: Extract<Step, { type: 'dialogue_choice' }>;
}

/** The exchanges of a quest: a line, the right reply, and the wrong replies. */
function exchangesOf(quest: Quest): Exchange[] {
  const out: Exchange[] = [];
  for (const step of quest.steps) {
    if (step.kind !== 'task' || !step.prompt) continue;
    if (step.type === 'dialogue_choice') {
      const right = step.options.find((o) => o.correct);
      if (!right?.es || !right.en) continue;
      const others = step.options.flatMap((o) => (o.correct || !o.es ? [] : [o.es]));
      out.push({
        id: step.id,
        prompt: step.prompt,
        reply: { es: right.es, en: right.en },
        others,
        choice: step,
      });
    } else if (step.type === 'build_sentence' && step.answer[0]) {
      const answer = step.answer[0];
      const words = new Set(answer.split(/\s+/));
      const others = [step.tiles.filter((t) => !words.has(t)).join(' ')];
      out.push({ id: step.id, prompt: step.prompt, reply: { es: answer, en: step.en }, others });
    }
  }
  // A placeholder ({playerName}, {g:…}) has no fixed tiles. One word is no conversation.
  return out.filter(
    (e) =>
      !/[{}]/.test(`${e.prompt.es}${e.prompt.en ?? ''}${e.reply.es}${e.reply.en}`) &&
      e.reply.es.trim().includes(' ') &&
      e.prompt.audioOnly !== true &&
      !holds(fold(e.prompt.es), fold(e.reply.es)),
  );
}

/** Lines of finished talks. Each one gets another form of answer. */
function chatReplays(input: ReviewInput, used: ReadonlySet<string>, key: string): Draft[] {
  const pools = (input.finished ?? []).map((quest) =>
    exchangesOf(quest).filter((e) => !used.has(e.id)),
  );
  const fits = (e: Exchange, form: Form): boolean => {
    if (form === 'heard') return input.voice !== false && e.choice !== undefined;
    return form === 'tiles' || wordCount(e.reply.es) <= MEMORY_MAX_WORDS;
  };
  const forms = seededShuffle(FORMS, `${key}:forms`).slice(0, REVIEW_CHATS);
  return pickItems(pools, forms, fits, (e) => e.reply.es, input.recent ?? [], key).map(
    ({ item: e, form }): Draft => {
      // A wrong answer does not mean that the player forgot a word: `words` is empty.
      if (form === 'heard' && e.choice) {
        return {
          kind: 'task',
          type: 'dialogue_choice',
          instruction: e.choice.instruction,
          instructionEs: e.choice.instructionEs,
          prompt: { ...e.prompt, audioOnly: true },
          options: e.choice.options,
          words: [],
        };
      }
      if (form === 'memory') {
        return {
          kind: 'task',
          type: 'fill_gap',
          instruction: REVIEW_TEXT.replyMemory,
          prompt: { ...e.prompt },
          text: '___',
          en: e.reply.en,
          answer: [e.reply.es],
          words: [],
        };
      }
      return {
        kind: 'task',
        type: 'build_sentence',
        instruction: REVIEW_TEXT.reply(e.reply.en),
        prompt: { ...e.prompt },
        tiles: replyTiles(e.reply.es, e.others, `${key}:${e.id}`),
        answer: [e.reply.es],
        en: e.reply.en,
        words: [],
      };
    },
  );
}

/** Hear the word, choose its meaning. null when there are not enough other words. */
function chooseMeaning(
  word: Word,
  input: ReviewInput,
  key: string,
): Omit<ListenChooseTask, 'id'> | null {
  const met = new Set(input.progress.map((p) => p.wordId));
  const accepted = new Set([word.es, ...(word.alternatives ?? [])].map(fold));
  const others = seededShuffle(
    [...input.words.values()].filter(
      (w) =>
        w.id !== word.id && w.en !== word.en && w.zone === word.zone && !accepted.has(fold(w.es)),
    ),
    key,
  );
  // Near words are better practice: the same kind of word, and words that the player met.
  const near = (w: Word): number =>
    (w.partOfSpeech === word.partOfSpeech ? 2 : 0) +
    (w.tags.some((tag) => word.tags.includes(tag)) ? 1 : 0) +
    (met.has(w.id) ? 4 : 0);
  others.sort((a, b) => near(b) - near(a));
  const pictured = others.filter((w) => w.image !== undefined);
  const pictures = word.image !== undefined && pictured.length >= CHOICES - 1;
  const wrong: Word[] = [];
  for (const other of pictures ? pictured : others) {
    if (wrong.length === CHOICES - 1) break;
    if (!wrong.some((w) => w.en === other.en)) wrong.push(other);
  }
  if (wrong.length === 0) return null;
  const option = (w: Word, correct: boolean) => ({
    en: w.en,
    correct,
    ...(pictures && w.image ? { image: w.image } : {}),
  });
  return {
    kind: 'task',
    type: 'listen_choose',
    instruction: REVIEW_TEXT.choose,
    prompt: spoken(word, input.voice !== false),
    options: [option(word, true), ...wrong.map((w) => option(w, false))],
    words: [word.id],
  };
}

function spoken(word: Word, audioOnly: boolean): ListenChooseTask['prompt'] {
  return {
    speaker: REVIEW_SPEAKER,
    es: word.es,
    en: word.en,
    audioOnly,
    ...(word.audio ? { audio: word.audio } : {}),
  };
}

type Draft = Step extends infer S ? (S extends unknown ? Omit<S, 'id'> : never) : never;

/** Write the word: from English, in a sentence, or from its sound, in turn. */
function produce(
  word: Word,
  ratings: number,
  input: ReviewInput,
  key: string,
  used: Set<string>,
): Draft {
  const answer = [word.es, ...(word.alternatives ?? [])];
  const recall: Draft = {
    kind: 'task',
    type: 'fill_gap',
    instruction: REVIEW_TEXT.recall,
    text: '___',
    en: word.en,
    answer,
    words: [word.id],
  };
  const turn = ratings % 3;
  if (turn === 1) {
    // One round uses each sentence one time only.
    const sentence = seededShuffle(sentencesFor(word, input.finished ?? []), key).find(
      (s) => !used.has(s.id),
    );
    if (sentence) {
      used.add(sentence.id);
      return sentence;
    }
  }
  if (turn === 2 && input.voice !== false) {
    return {
      kind: 'task',
      type: 'listen_type',
      instruction: REVIEW_TEXT.listen,
      prompt: spoken(word, true),
      answer,
      words: [word.id],
    };
  }
  return recall;
}

const fromMemory = (draft: Draft): boolean =>
  draft.kind === 'task' && draft.type === 'fill_gap' && draft.text === '___';

/** Builds one round of the review, or null when there is nothing to practise. */
export function buildReviewQuest(input: ReviewInput): Quest | null {
  const { progress, words, now, finished = [], mode = 'due', seed = 0 } = input;
  const limit = input.limit ?? REVIEW_MAX_WORDS;
  const all =
    mode === 'extra'
      ? practiceWordIds(progress, words, limit)
      : reviewWordIds(progress, words, now);
  const unmet = unmetWordIds(finished, progress, words).slice(0, REVIEW_MAX_UNMET);
  const old = all.slice(0, limit - unmet.length);
  if (old.length + unmet.length === 0) return null;

  const byId = new Map(progress.map((p) => [p.wordId, p]));
  const order = seededShuffle([...unmet, ...old], `review:${seed}`);
  const easy: Draft[] = [];
  const hard: Draft[] = [];
  const used = new Set<string>();
  for (const id of order) {
    const word = words.get(id) as Word;
    const row = byId.get(id);
    const key = `review:${seed}:${id}`;
    const ratings = row ? reviewCount(row) : 0;
    if (row === undefined || ratings === 0 || row.stability < WEAK_BELOW_DAYS) {
      const choice = chooseMeaning(word, input, key);
      if (choice) easy.push(row === undefined ? { ...choice, introduces: [id] } : choice);
      hard.push(produce(word, choice ? 0 : ratings, input, key, used));
    } else {
      hard.push(produce(word, ratings, input, key, used));
    }
  }

  // The easy tasks come first, in the same order: many tasks are between the two of one word.
  const sentences = grammarSentences(input, used, `review:${seed}:sentences`);
  for (const { id } of sentences) used.add(id);
  const chats = chatReplays(input, used, `review:${seed}:chats`);
  const last = sentences.map(({ draft }) => draft);
  // Two sentences from memory are far apart: one is first, the other is last.
  if (last.some(fromMemory) && chats.some(fromMemory)) {
    last.sort((a, b) => Number(fromMemory(b)) - Number(fromMemory(a)));
    chats.sort((a, b) => Number(fromMemory(a)) - Number(fromMemory(b)));
  }
  // A chat comes before the last sentence, and a chat ends the round.
  if (chats.length > 1) last.splice(-1, 0, ...chats.splice(0, 1));
  const drafts: Draft[] = [...easy, ...hard, ...last, ...chats];
  const steps = drafts.map((draft, i) => ({
    ...draft,
    id: `z1.review.s${i + 1}`,
    ...(i === 0 ? { scene: REVIEW_SCENE } : {}),
  })) as Step[];
  const left = all.length - old.length;
  steps.push({
    kind: 'summary',
    id: `z1.review.s${steps.length + 1}`,
    en:
      mode === 'extra'
        ? REVIEW_TEXT.summaryExtra
        : left > 0
          ? REVIEW_TEXT.summaryMore(left)
          : REVIEW_TEXT.summary,
  });

  return {
    review: 'not_reviewed',
    id: REVIEW_QUEST_ID,
    zone: 1,
    title: { es: REVIEW_TEXT.title, en: REVIEW_TEXT.title },
    place: 'casa',
    requires: [],
    newWords: [],
    steps,
    passAccuracy: 0,
    rewards: [],
  };
}
