/**
 * Pure helpers for each task type. No state, no Spanish text: every answer
 * comes from the content objects that are passed in.
 */
import type {
  BuildSentenceTask,
  DialogueChoiceTask,
  FillGapTask,
  ListenChooseTask,
  ListenTypeTask,
  MatchPairsTask,
  NameObjectTask,
  PayCoinsTask,
  ReadChooseTask,
  SayRepeatTask,
  Step,
  Task,
  Word,
} from '@/content/schema';
import { renderSpanish } from '@/content/template';
import type { AddressForm, Rating } from './contracts';

// ---------------------------------------------------------------------------
// Task groups
// ---------------------------------------------------------------------------

/** The task types that the Phase 1 runner can play. */
export const PHASE1_TASK_TYPES = [
  'dialogue_choice',
  'listen_choose',
  'read_choose',
  'say_repeat',
  'name_object',
  'fill_gap',
] as const;

export type Phase1TaskType = (typeof PHASE1_TASK_TYPES)[number];

/** The task types that the runner can play now (Phase 2 adds four). */
export const PLAYABLE_TASK_TYPES = [
  ...PHASE1_TASK_TYPES,
  'listen_type',
  'build_sentence',
  'pay_coins',
  'match_pairs',
] as const;

export type PlayableTaskType = (typeof PLAYABLE_TASK_TYPES)[number];

/** The player answers with one choice (support ladder 2.2). */
export type ChoiceTask = DialogueChoiceTask | ListenChooseTask | ReadChooseTask;
/**
 * The player answers with typed or spoken text (support ladder 2.1).
 * build_sentence: the tiles in order make the text; typing also works.
 */
export type TypedTask =
  SayRepeatTask | NameObjectTask | FillGapTask | ListenTypeTask | BuildSentenceTask;
/** The player pays with coins (support ladder 2.1: wrong tries count). */
export type CoinTask = PayCoinsTask;
/** The player matches pairs. Each word gets its own rating. */
export type MatchTask = MatchPairsTask;
export type PlayableTask = ChoiceTask | TypedTask | CoinTask | MatchTask;
/** @deprecated Use PlayableTask. Kept for Phase 1 code. */
export type Phase1Task = PlayableTask;

export function isTask(step: Step): step is Task {
  return step.kind === 'task';
}

export function isChoiceTask(task: Task): task is ChoiceTask {
  return (
    task.type === 'dialogue_choice' || task.type === 'listen_choose' || task.type === 'read_choose'
  );
}

export function isTypedTask(task: Task): task is TypedTask {
  return (
    task.type === 'say_repeat' ||
    task.type === 'name_object' ||
    task.type === 'fill_gap' ||
    task.type === 'listen_type' ||
    task.type === 'build_sentence'
  );
}

export function isCoinTask(task: Task): task is CoinTask {
  return task.type === 'pay_coins';
}

export function isMatchTask(task: Task): task is MatchTask {
  return task.type === 'match_pairs';
}

export function isPlayableTask(task: Task): task is PlayableTask {
  return isChoiceTask(task) || isTypedTask(task) || isCoinTask(task) || isMatchTask(task);
}

/** @deprecated Use isPlayableTask. */
export const isPhase1Task = isPlayableTask;

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

/** Values for {playerName} and {g:m|f}. */
export interface RenderValues {
  playerName: string;
  addressForm: AddressForm;
}

export type WordLookup = ReadonlyMap<string, Word>;

// ---------------------------------------------------------------------------
// Typed tasks
// ---------------------------------------------------------------------------

const PLAYER_NAME_ANSWER = '{playerName}';

/**
 * true for a gap that holds the player's name (UX gap C13): any text is
 * accepted, and the answer checker is not used.
 */
export function acceptsAnyText(task: TypedTask): boolean {
  return task.type === 'fill_gap' && task.answer.includes(PLAYER_NAME_ANSWER);
}

/**
 * The accepted answers of a typed task, with templates filled.
 * name_object: the word's Spanish text, then its alternatives.
 * Other typed tasks: the task's answer list.
 * The first entry is the model answer.
 */
export function acceptedAnswers(
  task: TypedTask,
  words: WordLookup,
  values: RenderValues,
): string[] {
  const raw =
    task.type === 'name_object'
      ? wordAnswers(words.get(task.word))
      : task.answer.filter((answer) => answer !== PLAYER_NAME_ANSWER || values.playerName !== '');
  return unique(raw.map((answer) => renderSpanish(answer, values)));
}

function wordAnswers(word: Word | undefined): string[] {
  return word === undefined ? [] : [word.es, ...(word.alternatives ?? [])];
}

/** The answer that the game shows as the model (support level 3). */
export function modelAnswer(
  task: TypedTask,
  words: WordLookup,
  values: RenderValues,
): string | undefined {
  return acceptedAnswers(task, words, values)[0];
}

/** The two parts of a fill_gap sentence, around the gap. */
export function gapParts(
  task: FillGapTask,
  values: RenderValues,
): { before: string; after: string } {
  const [before = '', after = ''] = renderSpanish(task.text, values).split('___');
  return { before, after };
}

/** The full fill_gap sentence with the answer in the gap (for the voice and the banner). */
export function fillGap(task: FillGapTask, answer: string, values: RenderValues): string {
  const { before, after } = gapParts(task, values);
  return `${before}${answer}${after}`;
}

/** Number of characters that the gap input needs: the longest accepted answer + 2, minimum 6. */
export function gapWidth(answers: readonly string[]): number {
  const longest = answers.reduce((max, answer) => Math.max(max, [...answer].length), 0);
  return Math.max(6, longest + 2);
}

// ---------------------------------------------------------------------------
// Hints made from the answer
// ---------------------------------------------------------------------------

const LETTER = /\p{L}/u;

/**
 * Hint level 1 for a typed answer with no hint text: the first letters.
 * One word: its first letter. More words: the first word and the first
 * letter of the second ("xx y").
 */
export function firstLetters(answer: string): string {
  const parts = answer.trim().split(/\s+/);
  const first = parts[0] ?? '';
  const second = parts[1];
  if (second === undefined) return leadingLetter(first);
  return `${first} ${leadingLetter(second)}`;
}

function leadingLetter(word: string): string {
  const chars = [...word];
  const at = chars.findIndex((char) => LETTER.test(char));
  return at === -1 ? '' : chars.slice(0, at + 1).join('');
}

/**
 * Hint level 2: the shape of the answer. The first letter of each word stays,
 * every other letter becomes "_". Spaces and punctuation stay.
 */
export function answerShape(answer: string): string {
  let atWordStart = true;
  let out = '';
  for (const char of answer) {
    if (LETTER.test(char)) {
      out += atWordStart ? char : '_';
      atWordStart = false;
    } else {
      out += char;
      if (/\s/.test(char)) atWordStart = true;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Choice tasks
// ---------------------------------------------------------------------------

/** The id of an option: its place in the content file. */
export function optionId(index: number): string {
  return `o${index}`;
}

export function optionIds(task: ChoiceTask): string[] {
  return task.options.map((_, index) => optionId(index));
}

export function optionIndex(task: ChoiceTask, id: string): number {
  return optionIds(task).indexOf(id);
}

export function correctOptionIds(task: ChoiceTask): string[] {
  return optionIds(task).filter((_, index) => task.options[index]?.correct === true);
}

export function isCorrectOption(task: ChoiceTask, id: string): boolean {
  return correctOptionIds(task).includes(id);
}

/**
 * Options with very short Spanish labels (one or two letters each) keep the
 * order of the content file: the radio's vowel buttons and yes/no pairs.
 * All other options are shuffled.
 */
export function hasFixedOptionOrder(task: ChoiceTask): boolean {
  return task.options.every(
    (option) => option.es !== undefined && [...option.es.replace(/[^\p{L}]/gu, '')].length <= 2,
  );
}

/**
 * The option ids in the order to show them. The same `seedKey` always gives
 * the same order, so a reload shows the same screen.
 */
export function optionOrder(task: ChoiceTask, seedKey: string): string[] {
  const ids = optionIds(task);
  return hasFixedOptionOrder(task) ? ids : seededShuffle(ids, seedKey);
}

/** FNV-1a hash of a string, as an unsigned 32-bit number. */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Fisher-Yates shuffle with a seeded random generator (mulberry32). Does not change `items`. */
export function seededShuffle<T>(items: readonly T[], seedKey: string): T[] {
  let seed = hashString(seedKey);
  const random = (): number => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rating (UX decision D16)
// ---------------------------------------------------------------------------

export interface TaskOutcome {
  ladder: 'typed' | 'choice';
  /** Wrong tries before the correct answer. The free "almost" is not a wrong try. */
  wrongTries: number;
  /** The game showed the answer (three wrong tries, or the player asked for it). */
  answerShown: boolean;
  /** A hint, the English on request, or a lookup of this word. */
  supported: boolean;
}

/**
 * | Result                                            | Rating |
 * | Correct on try 1, no support                      | good   |
 * | Correct on try 1 with a hint, English or a lookup | hard   |
 * | Typed: correct on try 2                           | hard   |
 * | Typed: correct on try 3, or answer shown          | again  |
 * | Choice: any wrong choice                          | again  |
 */
export function ratingFor(outcome: TaskOutcome): Rating {
  if (outcome.answerShown) return 'again';
  if (outcome.ladder === 'choice') {
    if (outcome.wrongTries > 0) return 'again';
    return outcome.supported ? 'hard' : 'good';
  }
  if (outcome.wrongTries >= 2) return 'again';
  if (outcome.wrongTries === 1 || outcome.supported) return 'hard';
  return 'good';
}

/** Rating for one word: a lookup of that word makes a "good" result "hard". */
export function ratingForWord(taskRating: Rating, lookedUp: boolean): Rating {
  return taskRating === 'good' && lookedUp ? 'hard' : taskRating;
}

// ---------------------------------------------------------------------------
// Accuracy
// ---------------------------------------------------------------------------

/**
 * The tasks that count for the quest's accuracy: the tasks with `check: true`
 * if the quest has any, else all tasks. Tasks that this phase cannot play do
 * not count.
 */
export function countedStepIds(steps: readonly Step[]): string[] {
  const playable = steps.filter(isTask).filter(isPlayableTask);
  const checks = playable.filter((task) => task.check === true);
  return (checks.length > 0 ? checks : playable).map((task) => task.id);
}

// ---------------------------------------------------------------------------
// build_sentence
// ---------------------------------------------------------------------------

export interface TileView {
  id: string;
  text: string;
}

/** The tiles in a shuffled order. The same `seedKey` gives the same order. */
export function tileOrder(task: BuildSentenceTask, seedKey: string): TileView[] {
  const tiles = task.tiles.map((text, index) => ({ id: `t${index}`, text }));
  const shuffled = seededShuffle(tiles, seedKey);
  // Never show the tiles already in a correct order.
  const joined = (list: readonly TileView[]): string => joinTiles(list.map((tile) => tile.text));
  if (shuffled.length > 1 && task.answer.some((answer) => joined(shuffled) === answer)) {
    shuffled.push(shuffled.shift() as TileView);
  }
  return shuffled;
}

/** The sentence that a row of tiles makes: one space between tiles. */
export function joinTiles(texts: readonly string[]): string {
  return texts.join(' ').replace(/\s+([,.!?;:])/g, '$1');
}

/** The tiles of the model answer, in order (support level 3: the player copies them). */
export function modelTileIds(task: BuildSentenceTask, model: string): string[] | null {
  const left = task.tiles.map((text, index) => ({ id: `t${index}`, text }));
  const out: string[] = [];
  let rest = model.trim();
  while (rest.length > 0) {
    const at = left.findIndex((tile) => rest.startsWith(tile.text));
    if (at === -1) return null;
    const [tile] = left.splice(at, 1);
    if (tile === undefined) return null;
    out.push(tile.id);
    rest = rest.slice(tile.text.length).trimStart();
  }
  return out;
}

// ---------------------------------------------------------------------------
// pay_coins
// ---------------------------------------------------------------------------

/** Coins and notes in euro cents that the player holds when the task gives none. */
export const DEFAULT_WALLET: readonly number[] = [
  1000, 500, 200, 200, 100, 100, 50, 50, 20, 20, 10, 10, 5, 2, 1,
];

/** The wallet of a pay_coins task, largest first. */
export function walletOf(task: CoinTask): number[] {
  return [...(task.wallet ?? DEFAULT_WALLET)].sort((a, b) => b - a);
}

export function sumCents(coins: readonly number[]): number {
  return coins.reduce((total, coin) => total + coin, 0);
}

/**
 * Coins from the wallet that pay `price` exactly, with as few coins as
 * possible. null = the wallet cannot pay it.
 */
export function coinsFor(price: number, wallet: readonly number[]): number[] | null {
  const coins = [...wallet].sort((a, b) => b - a);
  // best[t] = fewest coins (as indexes) that make t, each coin used once.
  let best: (number[] | null)[] = Array.from({ length: price + 1 }, () => null);
  best[0] = [];
  coins.forEach((coin, index) => {
    const next = [...best];
    for (let total = coin; total <= price; total += 1) {
      const before = best[total - coin];
      if (before == null) continue;
      const candidate = [...before, index];
      const current = next[total];
      if (current == null || candidate.length < current.length) next[total] = candidate;
    }
    best = next;
  });
  const found = best[price];
  return found == null ? null : found.map((index) => coins[index] as number);
}

/** Is `paid` a selection of coins that the wallet holds? */
export function fromWallet(paid: readonly number[], wallet: readonly number[]): boolean {
  const left = [...wallet];
  for (const coin of paid) {
    const at = left.indexOf(coin);
    if (at === -1) return false;
    left.splice(at, 1);
  }
  return true;
}

// ---------------------------------------------------------------------------
// match_pairs
// ---------------------------------------------------------------------------

/**
 * Rating of one word in match_pairs: no wrong match = good (hard with
 * support), one wrong match = hard, two or more or answer shown = again.
 */
export function matchRating(
  wrongMatches: number,
  answerShown: boolean,
  supported: boolean,
): Rating {
  if (answerShown || wrongMatches >= 2) return 'again';
  if (wrongMatches === 1 || supported) return 'hard';
  return 'good';
}

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

const tileKey = (tile: string): string => tile.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const bareTile = (tile: string): string => tile.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/**
 * Word tiles for a reply in a conversation: the words of the reply, then `extra` words
 * from the other sentences as distractors. A distractor has no punctuation, and the first
 * word of its sentence starts with a small letter, so its form gives nothing away.
 */
export function replyTiles(
  reply: string,
  others: readonly string[],
  seedKey: string,
  extra = 2,
): string[] {
  const tiles = reply.split(/\s+/).filter((tile) => tile !== '');
  const used = new Set(tiles.map(tileKey));
  const pool = new Map<string, string>();
  for (const sentence of others) {
    for (const [i, word] of sentence.split(/\s+/).entries()) {
      const bare = bareTile(word);
      const tile = i === 0 ? bare.charAt(0).toLowerCase() + bare.slice(1) : bare;
      if (tile !== '' && !used.has(tileKey(tile)) && !pool.has(tileKey(tile))) {
        pool.set(tileKey(tile), tile);
      }
    }
  }
  return [...tiles, ...seededShuffle([...pool.values()], seedKey).slice(0, extra)];
}
