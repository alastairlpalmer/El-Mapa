/**
 * Pure helpers for each task type. No state, no Spanish text: every answer
 * comes from the content objects that are passed in.
 */
import type {
  DialogueChoiceTask,
  FillGapTask,
  ListenChooseTask,
  NameObjectTask,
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

/** The player answers with one choice (support ladder 2.2). */
export type ChoiceTask = DialogueChoiceTask | ListenChooseTask | ReadChooseTask;
/** The player answers with typed or spoken text (support ladder 2.1). */
export type TypedTask = SayRepeatTask | NameObjectTask | FillGapTask;
export type Phase1Task = ChoiceTask | TypedTask;

export function isTask(step: Step): step is Task {
  return step.kind === 'task';
}

export function isChoiceTask(task: Task): task is ChoiceTask {
  return (
    task.type === 'dialogue_choice' || task.type === 'listen_choose' || task.type === 'read_choose'
  );
}

export function isTypedTask(task: Task): task is TypedTask {
  return task.type === 'say_repeat' || task.type === 'name_object' || task.type === 'fill_gap';
}

export function isPhase1Task(task: Task): task is Phase1Task {
  return isChoiceTask(task) || isTypedTask(task);
}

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
 * say_repeat and fill_gap: the task's answer list.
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
  const playable = steps.filter(isTask).filter(isPhase1Task);
  const checks = playable.filter((task) => task.check === true);
  return (checks.length > 0 ? checks : playable).map((task) => task.id);
}

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}
