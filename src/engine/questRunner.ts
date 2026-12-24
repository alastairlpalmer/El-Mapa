/**
 * The quest runner: a pure state machine that plays one quest.
 *
 *   const { state, events } = createQuestRun(ctx, { playerName, addressForm, seed });
 *   const next = questReducer(state, action, ctx);   // { state, events }
 *   const view = currentView(next.state, ctx);       // all the UI needs
 *
 * The state is plain JSON (it is saved for "quit and resume"). The runner
 * holds no Spanish text and no answers: all come from `ctx.quest`, `ctx.words`
 * and `ctx.letters`. Guide: `docs/quest-runner.md`.
 */
import type {
  InstructionMode,
  Letter,
  Quest,
  Reward,
  Step,
  Task,
  TaskType,
  Word,
} from '@/content/schema';
import { renderEnglish, renderSpanish } from '@/content/template';
import { practisedWords } from '@/content/validate';
import type {
  AddressForm,
  AnswerNote,
  CheckAnswer,
  CheckResult,
  PlayerSettings,
  Rating,
} from './contracts';
import type { RenderedLetter, WordToken } from './dialogue';
import { renderLetter, renderLine, SPANISH_LANG, wordsById } from './dialogue';
import type {
  ChoiceTask,
  CoinTask,
  MatchTask,
  PlayableTask,
  RenderValues,
  TileView,
  TypedTask,
} from './tasks';
import {
  acceptedAnswers,
  acceptsAnyText,
  answerShape,
  coinsFor,
  correctOptionIds,
  countedStepIds,
  fillGap,
  firstLetters,
  fromWallet,
  gapParts,
  gapWidth,
  hashString,
  isChoiceTask,
  isCoinTask,
  isCorrectOption,
  isMatchTask,
  isPlayableTask,
  isTypedTask,
  matchRating,
  modelTileIds,
  optionIndex,
  optionOrder,
  ratingFor,
  ratingForWord,
  seededShuffle,
  sumCents,
  tileOrder,
  walletOf,
} from './tasks';

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

/** Everything the runner reads but does not own. It is never saved. */
export interface QuestContext {
  quest: Quest;
  words: ReadonlyMap<string, Word>;
  letters: ReadonlyMap<string, Letter>;
  /** The answer checker (src/services/answerChecker.ts), given from outside. */
  checkAnswer: CheckAnswer;
  /** Zone number for the checker. Default: the quest's zone. */
  zone?: number;
  /** The player's settings that change what a task shows. */
  settings?: Partial<Pick<PlayerSettings, 'englishHints' | 'captions'>>;
  /**
   * Words that the player met before this run (words with a card). The runner
   * does not introduce them again. The set may grow during the run.
   */
  knownWordIds?: ReadonlySet<string>;
  /** Language of task instructions (the zone's `instructions`). Default: "en". */
  instructionMode?: InstructionMode;
}

export interface QuestRunOptions {
  /** From the profile. A setting step is skipped when its value is already set. */
  playerName?: string | null;
  addressForm?: AddressForm | null;
  /** Seed for the order of options. Give a random number for a new run. Default: 0. */
  seed?: number;
}

// ---------------------------------------------------------------------------
// State (plain JSON)
// ---------------------------------------------------------------------------

export const RUN_STATE_VERSION = 1;

/** "first" = the normal pass. "again" = a missed task that comes back before the summary. */
export type Pass = 'first' | 'again';

export interface PlanItem {
  /** Index in `quest.steps`. */
  step: number;
  pass: Pass;
  /** true = start this task with more support (UX decision D9). */
  support: boolean;
}

export type SupportKind = 'hint1' | 'hint2' | 'english' | 'answer_shown' | 'captioned';
export type InputMode = 'tap' | 'typed' | 'spoken';
export type HintLevel = 0 | 1 | 2 | 3;

export type FeedbackKind =
  | 'correct'
  | 'correct_with_note'
  | 'almost'
  | 'not_yet'
  | 'answer_shown'
  | 'only_one_left'
  | 'not_caught';

export interface FeedbackState {
  kind: FeedbackKind;
  note: AnswerNote | null;
  /** The accepted answer that matched (typed tasks, correct only). */
  expected: string | null;
  /** The option that the player chose (choice tasks). */
  optionId: string | null;
}

interface BeatBase {
  /** Words that this step shows for the first time. */
  newHere: string[];
  /** Words that the player tapped for their meaning on this step. */
  lookups: string[];
  /** The player's choice for the English line. null = the default rule. */
  englishOn: boolean | null;
}

export interface SimpleBeat extends BeatBase {
  kind: 'simple';
}

export interface LetterBeat extends BeatBase {
  kind: 'letter';
  /** Index of the last line that shows. */
  line: number;
}

export interface TaskBeat extends BeatBase {
  kind: 'task';
  /** meet = word cards first; copy = the answer shows and the player types it. */
  phase: 'meet' | 'answer' | 'copy' | 'feedback';
  /** Word cards that the player opened in the meet phase. */
  met: string[];
  /** Wrong tries. The free "almost" and speech that was not caught do not count. */
  wrongTries: number;
  almostUsed: boolean;
  hintLevel: HintLevel;
  support: SupportKind[];
  /** Wrong options that the player chose. */
  tried: string[];
  /** Wrong options that the game took away. */
  eliminated: string[];
  speechMisses: number;
  inputMode: InputMode | null;
  feedback: FeedbackState | null;
  result: { firstTryCorrect: boolean; rating: Rating; tries: number } | null;
  /** match_pairs: words that are matched. */
  matched?: string[];
  /** match_pairs: wrong matches per word (both words of a wrong pair count). */
  wrongMatches?: Record<string, number>;
  /** pay_coins: the coins of the last wrong payment, in cents. */
  lastPaid?: number[];
}

export type Beat = SimpleBeat | LetterBeat | TaskBeat;

/** The result of one task in the first pass. */
export interface TaskRecord {
  stepId: string;
  step: number;
  counted: boolean;
  firstTryCorrect: boolean;
  rating: Rating;
  hasWords: boolean;
}

export interface QuestOutcome {
  /** Share of counted tasks that were correct on the first try, 0 to 1. */
  accuracy: number;
  /** accuracy >= quest.passAccuracy. The quest completes in both cases (D9). */
  passed: boolean;
}

export interface QuestRunState {
  version: typeof RUN_STATE_VERSION;
  questId: string;
  /** Changes when the steps of the quest change. See `resumeQuestRun`. */
  signature: string;
  seed: number;
  playerName: string | null;
  addressForm: AddressForm | null;
  /** The play order. Missed tasks are added before the summary. */
  plan: PlanItem[];
  pos: number;
  beat: Beat;
  /** Words first met in this run, in order. */
  introduced: string[];
  /** Words that got a rating in this run. */
  ratedWords: string[];
  results: TaskRecord[];
  repeatsPlanned: boolean;
  outcome: QuestOutcome | null;
  /** quest_completed was sent. */
  completed: boolean;
  /** The player left the last step. */
  finished: boolean;
}

// ---------------------------------------------------------------------------
// Actions and events
// ---------------------------------------------------------------------------

export type QuestAction =
  /** "Continue", "Next line", "Got it" (after all cards), and leaving the summary. */
  | { type: 'continue' }
  | { type: 'answer_setting'; setting: 'playerName' | 'addressForm'; value: string }
  /** A typed or spoken answer. */
  | { type: 'submit'; text: string; mode?: 'typed' | 'speech' }
  | { type: 'choose'; optionId: string; mode?: 'tap' | 'spoken' }
  /** The player opened the word card of a new object (name_object, meet phase). */
  | { type: 'meet_word'; wordId: string }
  /** The player touched a different object of the group to name it first. */
  | { type: 'select_object'; objectId: string }
  /** The "Hint" button: level 1, then level 2. */
  | { type: 'request_hint' }
  /** The "Show the answer" button (after hint level 2). */
  | { type: 'show_answer' }
  /** The "English" button. */
  | { type: 'toggle_english' }
  /** The player tapped a word to see its meaning. */
  | { type: 'lookup'; wordId: string }
  /** The microphone heard nothing. */
  | { type: 'speech_not_caught' }
  /** pay_coins: the coins that the player puts on the counter, in cents. */
  | { type: 'pay'; coins: number[] }
  /** match_pairs: the player joins a Spanish word to a picture, sound or meaning. */
  | { type: 'match'; wordId: string; withWordId: string };

export type QuestEvent =
  | { type: 'step_changed'; stepId: string; stepIndex: number; kind: Step['kind']; pass: Pass }
  /** First meeting: create the card. No rating. */
  | { type: 'word_introduced'; wordId: string }
  | {
      type: 'word_reviewed';
      wordId: string;
      taskType: TaskType;
      rating: Rating;
      /** true if the first try was correct. */
      correct: boolean;
      stepId: string;
    }
  | { type: 'word_lookup'; wordId: string }
  | { type: 'setting_changed'; setting: 'playerName'; value: string }
  | { type: 'setting_changed'; setting: 'addressForm'; value: AddressForm }
  | {
      type: 'task_completed';
      stepId: string;
      taskType: TaskType;
      pass: Pass;
      /** true if this task counts for the quest's accuracy. */
      counted: boolean;
      firstTryCorrect: boolean;
      /** 1 to 4. */
      tries: number;
      supportUsed: SupportKind[];
      inputMode: InputMode;
      rating: Rating;
    }
  /** A task type that this phase cannot play was passed over. */
  | { type: 'task_skipped'; stepId: string; taskType: TaskType }
  /** The UI plays the prompt again (wrong choice in a listening task, hint level 2, answer shown). */
  | { type: 'audio_cue'; what: 'prompt' | 'answer'; rate: 'normal' | 'slow' }
  | {
      type: 'quest_completed';
      questId: string;
      accuracy: number;
      passed: boolean;
      /** Every task was right on the first try. */
      noMistakes: boolean;
      rewards: Reward[];
      /** Words first met in this run. */
      newWords: string[];
      /** Words known before this run that got a rating. */
      reviewedWords: string[];
      /** Number of tasks that came back before the summary. */
      repeatedTasks: number;
    }
  /** The player left the last step. The UI goes to the next screen. */
  | { type: 'quest_finished'; questId: string };

export interface QuestStepResult {
  state: QuestRunState;
  events: QuestEvent[];
  /** Set when the action did nothing, with the reason (for logs and tests). */
  ignored?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const PLAYER_NAME_MAX = 40;

/** Adaptive support (UX 2.4). It starts after this number of counted tasks. */
export const ADAPTIVE_MIN_TASKS = 3;
export const ADAPTIVE_MORE_BELOW = 0.7;
export const ADAPTIVE_LESS_ABOVE = 0.95;

export type SupportMode = 'more' | 'normal' | 'less';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function valuesOf(state: QuestRunState): RenderValues {
  return { playerName: state.playerName ?? '', addressForm: state.addressForm ?? 'm' };
}

/** A fingerprint of the quest's steps. A text fix does not change it; a new, removed or moved step does. */
export function questSignature(quest: Quest): string {
  const parts = quest.steps.map((step) => {
    if (step.kind !== 'task') return `${step.id}:${step.kind}`;
    const options = 'options' in step ? step.options.length : 0;
    return `${step.id}:${step.type}:${options}`;
  });
  return `${quest.steps.length}-${hashString(`${quest.id}|${parts.join(',')}`).toString(16)}`;
}

/** `z1.p.s7.3` -> `s7`. Steps with the same key are one stop on the ink path. */
function stopKey(stepId: string): string {
  return /\.(s\d+)(?:\.\d+)?$/.exec(stepId)?.[1] ?? stepId;
}

function isKnown(state: QuestRunState, ctx: QuestContext, wordId: string): boolean {
  return state.introduced.includes(wordId) || ctx.knownWordIds?.has(wordId) === true;
}

function currentItem(state: QuestRunState): PlanItem | undefined {
  return state.plan[state.pos];
}

function currentStep(state: QuestRunState, ctx: QuestContext): Step | undefined {
  const item = currentItem(state);
  return item === undefined ? undefined : ctx.quest.steps[item.step];
}

function playableTask(step: Step | undefined, ctx: QuestContext): PlayableTask | undefined {
  if (step === undefined || step.kind !== 'task' || !isPlayableTask(step)) return undefined;
  if (step.type === 'name_object' && !ctx.words.has(step.word)) return undefined;
  if (step.type === 'match_pairs' && !step.pairs.every((wordId) => ctx.words.has(wordId))) {
    return undefined;
  }
  if (step.type === 'pay_coins' && coinsFor(step.priceCents, walletOf(step)) === null) {
    return undefined;
  }
  return step;
}

function promptHidden(task: Task, ctx: QuestContext): boolean {
  return task.prompt?.audioOnly === true && ctx.settings?.captions !== 'always';
}

/** The options are the sounds themselves (Spanish text only): no meaning is needed to answer. */
function choosesBySound(task: Task): boolean {
  return (
    task.type === 'listen_choose' &&
    task.options.every((option) => option.en === undefined && option.image === undefined)
  );
}

function settingValue(state: QuestRunState, setting: 'playerName' | 'addressForm'): string | null {
  return setting === 'playerName' ? state.playerName : state.addressForm;
}

/** Trims and checks a player name: 1 to 40 characters, any script. */
export function cleanPlayerName(value: string): string | null {
  const name = value.normalize('NFC').replace(/\s+/g, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= PLAYER_NAME_MAX ? name : null;
}

/** First-try answers in a row, counted back from the newest task. A new round starts at 0. */
function answersInARow(state: QuestRunState): number {
  const lastMiss = state.results.findLastIndex((record) => !record.firstTryCorrect);
  return state.results.length - 1 - lastMiss;
}

/** Every task of the quest was right on the first try, not only the counted ones. */
function hasNoMistakes(state: QuestRunState): boolean {
  return state.results.length > 0 && state.results.every((record) => record.firstTryCorrect);
}

function firstTryAccuracy(state: QuestRunState): { accuracy: number; count: number } {
  const counted = state.results.filter((record) => record.counted);
  if (counted.length === 0) return { accuracy: 1, count: 0 };
  const correct = counted.filter((record) => record.firstTryCorrect).length;
  return { accuracy: correct / counted.length, count: counted.length };
}

/** More or less support for the next task, from the first-try accuracy so far (UX 2.4). */
export function supportMode(state: QuestRunState): SupportMode {
  if (currentItem(state)?.support === true) return 'more';
  const { accuracy, count } = firstTryAccuracy(state);
  if (count < ADAPTIVE_MIN_TASKS) return 'normal';
  if (accuracy < ADAPTIVE_MORE_BELOW) return 'more';
  if (accuracy > ADAPTIVE_LESS_ABOVE) return 'less';
  return 'normal';
}

/**
 * The name_object tasks that the player can name in any order: the task that
 * shows the word cards, and the name_object tasks after it (same plan step)
 * that show no cards of their own. Returns indexes in `quest.steps`.
 */
function objectGroup(quest: Quest, index: number): number[] {
  const first = quest.steps[index];
  if (first === undefined) return [];
  const key = stopKey(first.id);
  const member = (i: number): boolean => {
    const step = quest.steps[i];
    return (
      step !== undefined &&
      step.kind === 'task' &&
      step.type === 'name_object' &&
      stopKey(step.id) === key
    );
  };
  const opensGroup = (i: number): boolean => (quest.steps[i]?.introduces ?? []).length > 0;
  if (!member(index)) return [index];
  let start = index;
  while (!opensGroup(start) && member(start - 1)) start -= 1;
  let end = start;
  while (member(end + 1) && !opensGroup(end + 1)) end += 1;
  const out: number[] = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}

// ---------------------------------------------------------------------------
// Entering a step
// ---------------------------------------------------------------------------

function introduce(
  state: QuestRunState,
  ctx: QuestContext,
  wordIds: readonly string[],
  events: QuestEvent[],
): void {
  for (const wordId of wordIds) {
    if (isKnown(state, ctx, wordId)) continue;
    state.introduced.push(wordId);
    events.push({ type: 'word_introduced', wordId });
  }
}

function letterOf(
  ctx: QuestContext,
  letterId: string,
  values: RenderValues,
): RenderedLetter | undefined {
  const letter = ctx.letters.get(letterId);
  return letter === undefined ? undefined : renderLetter(letter, values);
}

/** The new words of a letter step that show when line `line` appears. */
function letterLineWords(
  letter: RenderedLetter | undefined,
  newHere: readonly string[],
  line: number,
): string[] {
  if (letter === undefined) return line === 0 ? [...newHere] : [];
  const lineOf = (wordId: string): number => {
    const at = letter.lines.findIndex((entry) => entry.wordIds.includes(wordId));
    return at === -1 ? 0 : at;
  };
  return newHere.filter((wordId) => lineOf(wordId) === line);
}

function baseBeat(newHere: string[]): BeatBase {
  return { newHere, lookups: [], englishOn: null };
}

function taskBeat(newHere: string[], phase: TaskBeat['phase'], more: boolean): TaskBeat {
  return {
    kind: 'task',
    ...baseBeat(newHere),
    phase,
    met: [],
    wrongTries: 0,
    almostUsed: false,
    hintLevel: more ? 1 : 0,
    support: more ? ['hint1'] : [],
    tried: [],
    eliminated: [],
    speechMisses: 0,
    inputMode: null,
    feedback: null,
    result: null,
  };
}

function buildBeat(
  state: QuestRunState,
  ctx: QuestContext,
  item: PlanItem,
  step: Step,
  events: QuestEvent[],
): Beat {
  const newHere =
    item.pass === 'first'
      ? (step.introduces ?? []).filter((wordId) => !isKnown(state, ctx, wordId))
      : [];

  if (step.kind === 'letter') {
    const letter = letterOf(ctx, step.letter, valuesOf(state));
    introduce(state, ctx, letterLineWords(letter, newHere, 0), events);
    return { kind: 'letter', ...baseBeat(newHere), line: 0 };
  }

  const task = playableTask(step, ctx);
  if (task === undefined) {
    introduce(state, ctx, newHere, events);
    return { kind: 'simple', ...baseBeat(newHere) };
  }

  const more = supportMode(state) === 'more';
  if (task.type === 'name_object' && newHere.length > 0) {
    // "Present, then name": the cards come first. Each card is a first meeting.
    return taskBeat(newHere, 'meet', more);
  }
  if (newHere.length > 0 && promptHidden(task, ctx) && !choosesBySound(task)) {
    // Teach, then test: the cards come before the sound, so the player never guesses.
    return taskBeat(newHere, 'meet', more);
  }
  // A task that asks only for the sound (the vowels) shows its word cards after the answer.
  if (!promptHidden(task, ctx)) introduce(state, ctx, newHere, events);
  return taskBeat(newHere, 'answer', more);
}

function computeOutcome(state: QuestRunState, ctx: QuestContext): QuestOutcome {
  const { accuracy } = firstTryAccuracy(state);
  return { accuracy, passed: accuracy >= ctx.quest.passAccuracy };
}

/**
 * The tasks that come back one time before the summary:
 * - every task with the rating "again" that practises a word (UX 2.1, 2.2);
 * - if the quest did not reach its pass accuracy: every counted task that was
 *   not correct on the first try, with more support (UX decision D9).
 */
function planRepeats(state: QuestRunState, outcome: QuestOutcome): PlanItem[] {
  return state.results
    .filter(
      (record) =>
        (record.rating === 'again' && record.hasWords) ||
        (!outcome.passed && record.counted && !record.firstTryCorrect),
    )
    .map((record) => ({ step: record.step, pass: 'again' as const, support: !outcome.passed }));
}

function completeQuest(state: QuestRunState, ctx: QuestContext, events: QuestEvent[]): void {
  if (state.completed) return;
  state.completed = true;
  const outcome = state.outcome ?? computeOutcome(state, ctx);
  state.outcome = outcome;
  events.push({
    type: 'quest_completed',
    questId: ctx.quest.id,
    accuracy: outcome.accuracy,
    passed: outcome.passed,
    noMistakes: hasNoMistakes(state),
    rewards: clone(ctx.quest.rewards),
    newWords: [...state.introduced],
    reviewedWords: state.ratedWords.filter((wordId) => !state.introduced.includes(wordId)),
    repeatedTasks: state.plan.filter((item) => item.pass === 'again').length,
  });
}

/** Moves to the step at `state.pos` (or past steps that need no screen). */
function enter(state: QuestRunState, ctx: QuestContext, events: QuestEvent[]): void {
  for (;;) {
    const item = currentItem(state);
    const step = item === undefined ? undefined : ctx.quest.steps[item.step];

    if ((step === undefined || step.kind === 'summary') && !state.repeatsPlanned) {
      state.repeatsPlanned = true;
      const outcome = computeOutcome(state, ctx);
      state.outcome = outcome;
      const repeats = planRepeats(state, outcome);
      if (repeats.length > 0) {
        state.plan.splice(state.pos, 0, ...repeats);
        continue;
      }
    }

    if (item === undefined || step === undefined) {
      completeQuest(state, ctx, events);
      state.finished = true;
      state.beat = { kind: 'simple', ...baseBeat([]) };
      events.push({ type: 'quest_finished', questId: ctx.quest.id });
      return;
    }

    if (step.kind === 'setting' && settingValue(state, step.setting) !== null) {
      state.pos += 1;
      continue;
    }

    events.push({
      type: 'step_changed',
      stepId: step.id,
      stepIndex: item.step,
      kind: step.kind,
      pass: item.pass,
    });
    state.beat = buildBeat(state, ctx, item, step, events);
    if (step.kind === 'summary') completeQuest(state, ctx, events);
    return;
  }
}

// ---------------------------------------------------------------------------
// Start and resume
// ---------------------------------------------------------------------------

/** Starts a quest. The events are the ones of the first step. */
export function createQuestRun(ctx: QuestContext, options: QuestRunOptions = {}): QuestStepResult {
  const name = options.playerName == null ? null : cleanPlayerName(options.playerName);
  const state: QuestRunState = {
    version: RUN_STATE_VERSION,
    questId: ctx.quest.id,
    signature: questSignature(ctx.quest),
    seed: options.seed ?? 0,
    playerName: name,
    addressForm: options.addressForm ?? null,
    plan: ctx.quest.steps.map((_, step) => ({ step, pass: 'first' as const, support: false })),
    pos: 0,
    beat: { kind: 'simple', ...baseBeat([]) },
    introduced: [],
    ratedWords: [],
    results: [],
    repeatsPlanned: false,
    outcome: null,
    completed: false,
    finished: false,
  };
  const events: QuestEvent[] = [];
  enter(state, ctx, events);
  return { state, events };
}

export type ResumeResult =
  | { ok: true; state: QuestRunState }
  | {
      ok: false;
      /**
       * invalid = not a run state. version = saved by a different runner version.
       * other_quest = a run of a different quest. content_changed = the quest's
       * steps changed. In every case: start the quest again with createQuestRun.
       */
      reason: 'invalid' | 'version' | 'other_quest' | 'content_changed';
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks a saved run state (`settings.resume.runState`) and makes it ready to
 * play. A task that was not finished starts again from its first try
 * (UX flows 3: "a stop in the middle of a task loses that task only").
 */
export function resumeQuestRun(saved: unknown, ctx: QuestContext): ResumeResult {
  if (!isRecord(saved)) return { ok: false, reason: 'invalid' };
  if (saved.version !== RUN_STATE_VERSION) return { ok: false, reason: 'version' };
  if (saved.questId !== ctx.quest.id) return { ok: false, reason: 'other_quest' };
  if (saved.signature !== questSignature(ctx.quest)) {
    return { ok: false, reason: 'content_changed' };
  }
  const plan = saved.plan;
  const pos = saved.pos;
  if (
    !Array.isArray(plan) ||
    typeof pos !== 'number' ||
    !Number.isInteger(pos) ||
    pos < 0 ||
    pos > plan.length ||
    !isRecord(saved.beat) ||
    !Array.isArray(saved.introduced) ||
    !Array.isArray(saved.ratedWords) ||
    !Array.isArray(saved.results) ||
    !plan.every(
      (item) =>
        isRecord(item) &&
        typeof item.step === 'number' &&
        ctx.quest.steps[item.step] !== undefined &&
        (item.pass === 'first' || item.pass === 'again'),
    )
  ) {
    return { ok: false, reason: 'invalid' };
  }

  const state = clone(saved) as unknown as QuestRunState;
  const beat = state.beat;
  if (beat.kind === 'task' && (beat.phase === 'answer' || beat.phase === 'copy')) {
    const fresh = taskBeat(beat.newHere, 'answer', supportMode(state) === 'more');
    fresh.met = beat.met;
    state.beat = fresh;
  }
  return { ok: true, state };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function ignored(state: QuestRunState, reason: string): QuestStepResult {
  return { state, events: [], ignored: reason };
}

function addSupport(beat: TaskBeat, kind: SupportKind): void {
  if (!beat.support.includes(kind)) beat.support.push(kind);
}

function raiseHint(beat: TaskBeat, level: HintLevel): void {
  if (level > beat.hintLevel) beat.hintLevel = level;
  if (beat.hintLevel >= 1) addSupport(beat, 'hint1');
  if (beat.hintLevel >= 2) addSupport(beat, 'hint2');
  if (beat.hintLevel >= 3) addSupport(beat, 'answer_shown');
}

/** Ends the task: ratings, the task result, and the feedback phase. */
function completeTask(
  state: QuestRunState,
  ctx: QuestContext,
  task: PlayableTask,
  beat: TaskBeat,
  feedback: FeedbackState,
  events: QuestEvent[],
): void {
  const item = currentItem(state);
  if (item === undefined) return;
  const answerShown = beat.support.includes('answer_shown');
  const firstTryCorrect = beat.wrongTries === 0 && !answerShown;
  const supported = beat.support.some((kind) => kind === 'hint1' || kind === 'english');
  const rating = ratingFor({
    ladder: isChoiceTask(task) ? 'choice' : 'typed',
    wrongTries: beat.wrongTries,
    answerShown,
    supported,
  });
  const tries = Math.min(4, beat.wrongTries + 1);
  if (task.prompt?.audioOnly === true && ctx.settings?.captions === 'always') {
    addSupport(beat, 'captioned');
  }

  // Word cards of a listening task show now.
  introduce(state, ctx, beat.newHere, events);

  const words = practisedWords(task);
  for (const wordId of words) {
    // First meeting with the text and the English in view: no retrieval, so no rating.
    // name_object is a real retrieval, also directly after its card (UX 5.5).
    const firstMeeting =
      item.pass === 'first' && beat.newHere.includes(wordId) && task.type !== 'name_object';
    if (firstMeeting) continue;
    const wrong = beat.wrongMatches?.[wordId] ?? 0;
    const wordRating = isMatchTask(task) ? matchRating(wrong, false, supported) : rating;
    events.push({
      type: 'word_reviewed',
      wordId,
      taskType: task.type,
      rating: ratingForWord(wordRating, beat.lookups.includes(wordId)),
      correct: isMatchTask(task) ? wrong === 0 && !answerShown : firstTryCorrect,
      stepId: task.id,
    });
    if (!state.ratedWords.includes(wordId)) state.ratedWords.push(wordId);
  }

  const counted = countedStepIds(ctx.quest.steps).includes(task.id);
  if (item.pass === 'first') {
    state.results.push({
      stepId: task.id,
      step: item.step,
      counted,
      firstTryCorrect,
      rating,
      hasWords: words.length > 0,
    });
  }
  events.push({
    type: 'task_completed',
    stepId: task.id,
    taskType: task.type,
    pass: item.pass,
    counted: counted && item.pass === 'first',
    firstTryCorrect,
    tries,
    supportUsed: [...beat.support],
    inputMode: beat.inputMode ?? 'typed',
    rating,
  });
  beat.phase = 'feedback';
  beat.feedback = feedback;
  beat.result = { firstTryCorrect, rating, tries };
  // The player's own Spanish is said aloud: each answer ends with its right sound.
  if (saysAnswer(task)) events.push({ type: 'audio_cue', what: 'answer', rate: 'normal' });
}

/** Tasks that end with a Spanish answer from the player. The player's own name has no voice. */
function saysAnswer(task: PlayableTask): boolean {
  if (task.type === 'dialogue_choice') return true;
  return isTypedTask(task) && !acceptsAnyText(task);
}

function isAccepted(result: CheckResult): boolean {
  return result.verdict === 'correct' || result.verdict === 'correct_with_note';
}

function reduceSubmit(
  state: QuestRunState,
  ctx: QuestContext,
  task: TypedTask,
  beat: TaskBeat,
  text: string,
  mode: 'typed' | 'speech',
  events: QuestEvent[],
): string | undefined {
  const input = text.normalize('NFC').trim();
  if (input === '') return 'empty_answer';
  // The name gap takes any text that holds a letter or a digit (as the answer checker does).
  if (acceptsAnyText(task) && !/[\p{L}\p{N}]/u.test(input)) return 'empty_answer';
  if (beat.phase !== 'answer' && beat.phase !== 'copy') return 'not_waiting_for_an_answer';

  const result: CheckResult = acceptsAnyText(task)
    ? { verdict: 'correct', expected: input }
    : ctx.checkAnswer(input, acceptedAnswers(task, ctx.words, valuesOf(state)), {
        mode,
        zone: ctx.zone ?? ctx.quest.zone,
      });
  beat.inputMode = mode === 'speech' ? 'spoken' : 'typed';

  if (isAccepted(result)) {
    completeTask(
      state,
      ctx,
      task,
      beat,
      {
        kind: result.verdict === 'correct_with_note' ? 'correct_with_note' : 'correct',
        note: result.note ?? null,
        expected: result.expected,
        optionId: null,
      },
      events,
    );
    return undefined;
  }

  // Speech that does not match is not a wrong try (UX 2.3).
  if (mode === 'speech') {
    beat.speechMisses += 1;
    beat.feedback = { kind: 'not_caught', note: null, expected: null, optionId: null };
    return undefined;
  }

  // The copy cannot fail: the answer stays in view.
  if (beat.phase === 'copy') {
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
    return undefined;
  }

  // The first "almost" is free.
  if (result.verdict === 'almost' && !beat.almostUsed) {
    beat.almostUsed = true;
    beat.feedback = { kind: 'almost', note: null, expected: null, optionId: null };
    return undefined;
  }

  beat.wrongTries += 1;
  const before = beat.hintLevel;
  raiseHint(beat, Math.min(3, beat.wrongTries) as HintLevel);
  if (beat.hintLevel >= 3) {
    beat.phase = 'copy';
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
    events.push({ type: 'audio_cue', what: 'answer', rate: 'normal' });
  } else {
    beat.feedback = {
      kind: result.verdict === 'almost' ? 'almost' : 'not_yet',
      note: null,
      expected: null,
      optionId: null,
    };
    if (before < 2 && beat.hintLevel === 2) {
      events.push({ type: 'audio_cue', what: 'prompt', rate: 'slow' });
    }
  }
  return undefined;
}

function activeOptionIds(state: QuestRunState, task: ChoiceTask, beat: TaskBeat): string[] {
  return shownOptionOrder(state, task).filter(
    (id) => !beat.tried.includes(id) && !beat.eliminated.includes(id),
  );
}

function shownOptionOrder(state: QuestRunState, task: ChoiceTask): string[] {
  const pass = currentItem(state)?.pass ?? 'first';
  return optionOrder(task, `${state.seed}:${task.id}:${pass}`);
}

function reduceChoose(
  state: QuestRunState,
  ctx: QuestContext,
  task: ChoiceTask,
  beat: TaskBeat,
  id: string,
  mode: 'tap' | 'spoken',
  events: QuestEvent[],
): string | undefined {
  if (beat.phase !== 'answer') return 'not_waiting_for_an_answer';
  if (optionIndex(task, id) === -1) return 'unknown_option';
  if (!activeOptionIds(state, task, beat).includes(id)) return 'option_not_active';
  beat.inputMode = mode;

  if (isCorrectOption(task, id)) {
    completeTask(
      state,
      ctx,
      task,
      beat,
      { kind: 'correct', note: null, expected: null, optionId: id },
      events,
    );
    return undefined;
  }

  beat.tried.push(id);
  beat.wrongTries += 1;
  raiseHint(beat, Math.min(2, beat.wrongTries) as HintLevel);
  // From the second wrong choice, one more wrong option goes out.
  if (beat.wrongTries >= 2) {
    const next = activeOptionIds(state, task, beat).find(
      (option) => !isCorrectOption(task, option),
    );
    if (next !== undefined) beat.eliminated.push(next);
  }
  const wrongLeft = activeOptionIds(state, task, beat).filter(
    (option) => !isCorrectOption(task, option),
  );
  beat.feedback = {
    kind: wrongLeft.length === 0 ? 'only_one_left' : 'not_yet',
    note: null,
    expected: null,
    optionId: id,
  };
  if (task.type === 'listen_choose') {
    events.push({ type: 'audio_cue', what: 'prompt', rate: 'normal' });
  }
  return undefined;
}

function reducePay(
  state: QuestRunState,
  ctx: QuestContext,
  task: CoinTask,
  beat: TaskBeat,
  coins: readonly number[],
  events: QuestEvent[],
): string | undefined {
  if (beat.phase !== 'answer' && beat.phase !== 'copy') return 'not_waiting_for_an_answer';
  if (coins.length === 0) return 'empty_answer';
  if (!fromWallet(coins, walletOf(task))) return 'coins_not_in_wallet';
  beat.inputMode = 'tap';
  const paid = sumCents(coins);
  if (paid === task.priceCents) {
    completeTask(
      state,
      ctx,
      task,
      beat,
      { kind: 'correct', note: null, expected: String(paid), optionId: null },
      events,
    );
    return undefined;
  }
  beat.lastPaid = [...coins];
  if (beat.phase === 'copy') {
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
    return undefined;
  }
  beat.wrongTries += 1;
  const before = beat.hintLevel;
  raiseHint(beat, Math.min(3, beat.wrongTries) as HintLevel);
  if (beat.hintLevel >= 3) {
    beat.phase = 'copy';
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
  } else {
    beat.feedback = { kind: 'not_yet', note: null, expected: String(paid), optionId: null };
  }
  if (before < 2 && beat.hintLevel >= 2) {
    events.push({ type: 'audio_cue', what: 'prompt', rate: 'slow' });
  } else {
    events.push({ type: 'audio_cue', what: 'prompt', rate: 'normal' });
  }
  return undefined;
}

function reduceMatch(
  state: QuestRunState,
  ctx: QuestContext,
  task: MatchTask,
  beat: TaskBeat,
  wordId: string,
  withWordId: string,
  events: QuestEvent[],
): string | undefined {
  if (beat.phase !== 'answer') return 'not_waiting_for_an_answer';
  if (!task.pairs.includes(wordId) || !task.pairs.includes(withWordId)) return 'unknown_pair';
  const matched = beat.matched ?? [];
  if (matched.includes(wordId) || matched.includes(withWordId)) return 'already_matched';
  beat.inputMode = 'tap';
  if (wordId === withWordId) {
    beat.matched = [...matched, wordId];
    if (beat.matched.length === task.pairs.length) {
      const wrong = Object.values(beat.wrongMatches ?? {}).reduce((a, b) => a + b, 0);
      beat.wrongTries = Math.min(wrong, 3);
      completeTask(
        state,
        ctx,
        task,
        beat,
        { kind: 'correct', note: null, expected: null, optionId: null },
        events,
      );
    } else {
      beat.feedback = null;
    }
    return undefined;
  }
  const counts = { ...(beat.wrongMatches ?? {}) };
  counts[wordId] = (counts[wordId] ?? 0) + 1;
  counts[withWordId] = (counts[withWordId] ?? 0) + 1;
  beat.wrongMatches = counts;
  beat.feedback = {
    kind: 'not_yet',
    note: null,
    expected: null,
    optionId: `${wordId}|${withWordId}`,
  };
  return undefined;
}

function reduceShowAnswer(
  state: QuestRunState,
  ctx: QuestContext,
  task: PlayableTask,
  beat: TaskBeat,
  events: QuestEvent[],
): string | undefined {
  if (beat.phase !== 'answer') return 'not_waiting_for_an_answer';
  if (isTypedTask(task) && acceptsAnyText(task)) return 'no_answer_to_show';
  raiseHint(beat, 3);
  if (isMatchTask(task)) {
    // The game joins the pairs that are left. Those words count as "again".
    const counts = { ...(beat.wrongMatches ?? {}) };
    for (const wordId of task.pairs) {
      if (!(beat.matched ?? []).includes(wordId)) counts[wordId] = Math.max(2, counts[wordId] ?? 0);
    }
    beat.wrongMatches = counts;
    beat.matched = [...task.pairs];
    beat.wrongTries = 3;
    completeTask(
      state,
      ctx,
      task,
      beat,
      { kind: 'answer_shown', note: null, expected: null, optionId: null },
      events,
    );
    return undefined;
  }
  if (isCoinTask(task)) {
    beat.phase = 'copy';
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
    events.push({ type: 'audio_cue', what: 'prompt', rate: 'slow' });
    return undefined;
  }
  if (isChoiceTask(task)) {
    for (const id of activeOptionIds(state, task, beat)) {
      if (!isCorrectOption(task, id)) beat.eliminated.push(id);
    }
    beat.feedback = { kind: 'only_one_left', note: null, expected: null, optionId: null };
  } else {
    beat.phase = 'copy';
    beat.feedback = { kind: 'answer_shown', note: null, expected: null, optionId: null };
    events.push({ type: 'audio_cue', what: 'answer', rate: 'normal' });
  }
  return undefined;
}

function reduceLookup(
  state: QuestRunState,
  ctx: QuestContext,
  wordId: string,
  events: QuestEvent[],
): string | undefined {
  if (!ctx.words.has(wordId)) return 'unknown_word';
  const beat = state.beat;
  // A word that this step shows for the first time: a first meeting, not a lookup.
  if (beat.newHere.includes(wordId)) return 'first_meeting';
  if (!isKnown(state, ctx, wordId)) {
    // UX decision D8: a tap on a word that the player has not met is its first meeting.
    introduce(state, ctx, [wordId], events);
    beat.newHere.push(wordId);
    if (beat.kind === 'task') beat.met.push(wordId);
    return undefined;
  }
  if (beat.lookups.includes(wordId)) return 'lookup_already_counted';
  beat.lookups.push(wordId);
  events.push({ type: 'word_lookup', wordId });
  return undefined;
}

function reduceSelectObject(
  state: QuestRunState,
  ctx: QuestContext,
  beat: TaskBeat,
  objectId: string,
  events: QuestEvent[],
): string | undefined {
  const item = currentItem(state);
  if (item === undefined || item.pass !== 'first') return 'no_object_group';
  if (beat.phase !== 'answer' || beat.wrongTries > 0 || beat.feedback !== null) {
    return 'task_already_started';
  }
  const group = objectGroup(ctx.quest, item.step);
  const target = state.plan.findIndex((candidate, at) => {
    if (at <= state.pos || candidate.pass !== 'first' || !group.includes(candidate.step)) {
      return false;
    }
    const step = ctx.quest.steps[candidate.step];
    return step?.kind === 'task' && step.type === 'name_object' && step.objectId === objectId;
  });
  const other = state.plan[target];
  if (other === undefined) return 'object_not_waiting';
  state.plan[state.pos] = other;
  state.plan[target] = item;
  enter(state, ctx, events);
  return undefined;
}

function reduceContinue(
  state: QuestRunState,
  ctx: QuestContext,
  step: Step,
  events: QuestEvent[],
): string | undefined {
  const beat = state.beat;
  if (step.kind === 'setting') return 'setting_needs_an_answer';

  if (beat.kind === 'letter') {
    const letter = step.kind === 'letter' ? letterOf(ctx, step.letter, valuesOf(state)) : undefined;
    const last = (letter?.lines.length ?? 1) - 1;
    if (beat.line < last) {
      beat.line += 1;
      introduce(state, ctx, letterLineWords(letter, beat.newHere, beat.line), events);
      return undefined;
    }
  }

  if (beat.kind === 'task') {
    if (beat.phase === 'meet') {
      if (step.kind === 'task' && step.type !== 'name_object') {
        // A listening task shows all its cards at one time: "Continue" meets them all.
        for (const wordId of beat.newHere) {
          if (!beat.met.includes(wordId)) beat.met.push(wordId);
        }
        introduce(state, ctx, beat.newHere, events);
      }
      if (beat.newHere.some((wordId) => !beat.met.includes(wordId))) return 'cards_not_all_met';
      beat.phase = 'answer';
      return undefined;
    }
    if (beat.phase !== 'feedback') return 'task_needs_an_answer';
  } else if (step.kind === 'task') {
    events.push({ type: 'task_skipped', stepId: step.id, taskType: step.type });
  }

  state.pos += 1;
  enter(state, ctx, events);
  return undefined;
}

/** The transition function. It never changes `state`; it returns a new one. */
export function questReducer(
  state: QuestRunState,
  action: QuestAction,
  ctx: QuestContext,
): QuestStepResult {
  if (state.finished) return ignored(state, 'quest_finished');
  const next = clone(state);
  const events: QuestEvent[] = [];
  const step = currentStep(next, ctx);
  if (step === undefined) return ignored(state, 'no_current_step');
  const beat = next.beat;
  const task = beat.kind === 'task' ? playableTask(step, ctx) : undefined;
  let reason: string | undefined;

  switch (action.type) {
    case 'continue':
      reason = reduceContinue(next, ctx, step, events);
      break;

    case 'answer_setting': {
      if (step.kind !== 'setting' || step.setting !== action.setting) {
        reason = 'not_this_setting';
      } else if (action.setting === 'playerName') {
        const name = cleanPlayerName(action.value);
        if (name === null) {
          reason = 'invalid_player_name';
        } else {
          next.playerName = name;
          events.push({ type: 'setting_changed', setting: 'playerName', value: name });
        }
      } else if (action.value === 'm' || action.value === 'f') {
        next.addressForm = action.value;
        events.push({ type: 'setting_changed', setting: 'addressForm', value: action.value });
      } else {
        reason = 'invalid_address_form';
      }
      if (reason === undefined) {
        next.pos += 1;
        enter(next, ctx, events);
      }
      break;
    }

    case 'submit':
      if (task === undefined || beat.kind !== 'task' || !isTypedTask(task)) {
        reason = 'not_a_typed_task';
      } else {
        reason = reduceSubmit(next, ctx, task, beat, action.text, action.mode ?? 'typed', events);
      }
      break;

    case 'choose':
      if (task === undefined || beat.kind !== 'task' || !isChoiceTask(task)) {
        reason = 'not_a_choice_task';
      } else {
        reason = reduceChoose(next, ctx, task, beat, action.optionId, action.mode ?? 'tap', events);
      }
      break;

    case 'meet_word':
      if (beat.kind !== 'task' || beat.phase !== 'meet') reason = 'no_cards_to_meet';
      else if (!beat.newHere.includes(action.wordId)) reason = 'word_not_on_this_step';
      else if (beat.met.includes(action.wordId)) reason = 'card_already_met';
      else {
        beat.met.push(action.wordId);
        introduce(next, ctx, [action.wordId], events);
      }
      break;

    case 'select_object':
      if (task === undefined || beat.kind !== 'task' || task.type !== 'name_object') {
        reason = 'not_a_name_object_task';
      } else {
        reason = reduceSelectObject(next, ctx, beat, action.objectId, events);
      }
      break;

    case 'request_hint':
      if (task === undefined || beat.kind !== 'task' || beat.phase !== 'answer') {
        reason = 'no_hint_now';
      } else if (beat.hintLevel >= 2) {
        reason = 'use_show_answer';
      } else {
        raiseHint(beat, (beat.hintLevel + 1) as HintLevel);
        if (beat.hintLevel === 2) events.push({ type: 'audio_cue', what: 'prompt', rate: 'slow' });
      }
      break;

    case 'show_answer':
      if (task === undefined || beat.kind !== 'task') reason = 'not_a_task';
      else reason = reduceShowAnswer(next, ctx, task, beat, events);
      break;

    case 'pay':
      if (task === undefined || beat.kind !== 'task' || !isCoinTask(task)) {
        reason = 'not_a_coin_task';
      } else {
        reason = reducePay(next, ctx, task, beat, action.coins, events);
      }
      break;

    case 'match':
      if (task === undefined || beat.kind !== 'task' || !isMatchTask(task)) {
        reason = 'not_a_match_task';
      } else {
        reason = reduceMatch(next, ctx, task, beat, action.wordId, action.withWordId, events);
      }
      break;

    case 'toggle_english': {
      const visible = englishVisible(next, ctx, step);
      beat.englishOn = !visible;
      if (!visible && beat.kind === 'task' && beat.phase === 'answer') {
        addSupport(beat, 'english');
      }
      break;
    }

    case 'lookup':
      reason = reduceLookup(next, ctx, action.wordId, events);
      break;

    case 'speech_not_caught':
      if (beat.kind !== 'task' || (beat.phase !== 'answer' && beat.phase !== 'copy')) {
        reason = 'not_waiting_for_an_answer';
      } else {
        beat.speechMisses += 1;
        if (beat.phase === 'answer') {
          beat.feedback = { kind: 'not_caught', note: null, expected: null, optionId: null };
        }
      }
      break;
  }

  if (reason !== undefined) return ignored(state, reason);
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The ink path. It has no numbers on screen; the counts are for the accessible name. */
export interface ProgressView {
  /** Number of stops. The last one is the reward. */
  stops: number;
  /** Stops that are done (ink). */
  done: number;
  /** Index of the stop that is active now (0-based), or null between stops. */
  current: number | null;
  /** Tasks in a row that were right on the first try, up to now. */
  run: number;
}

export interface WordCardView {
  wordId: string;
  es: string;
  en: string;
  lang: typeof SPANISH_LANG;
  /** The text for the voice. */
  speak: string;
  image: string | null;
  audio: string | null;
  gender: 'm' | 'f' | null;
  note: string | null;
}

export interface PromptView {
  /** Character id. */
  speaker: string;
  /** null while the text is hidden (a listening line before the answer). */
  es: string | null;
  /** null while the English is hidden. */
  en: string | null;
  textHidden: boolean;
  lang: typeof SPANISH_LANG;
  /** The text for the voice. It is set also when the text is hidden. */
  speak: string;
  audio: string | null;
  /** Words to tap for their meaning. Empty while the text is hidden. */
  tokens: WordToken[];
}

export interface OptionView {
  id: string;
  /** The label. Picture options have no label. */
  text: { value: string; lang: 'es' | 'en' } | null;
  /** English under a Spanish label. null while the English is hidden. */
  gloss: string | null;
  image: string | null;
  /** Text alternative of the picture (English). */
  alt: string | null;
  /** The text for the voice (Spanish options only). */
  speak: string | null;
  /** tried = the player chose it and it was wrong. correct shows only after the answer. */
  state: 'active' | 'tried' | 'eliminated' | 'correct';
}

export interface HintView {
  level: HintLevel;
  /** Level 1: the task's hint text (English). */
  text: string | null;
  /** Level 1, typed task with no hint text: the first letters of the answer. */
  firstLetters: string | null;
  /** Level 2, typed task: first letter and length of each word. */
  shape: string | null;
  /** Level 3: the answer. The player types it. */
  answer: string | null;
  /** What the hint button does now. null = no button. */
  next: 'hint' | 'show_answer' | null;
}

export interface FeedbackView {
  kind: FeedbackKind;
  note: AnswerNote | null;
  /** The correct form to show in the banner. null if the banner shows no Spanish. */
  answer: string | null;
  /** The model answer, when the player's accepted answer is a different one. */
  model: string | null;
  /** The player's full line for the voice (the answer, or the sentence with the gap filled). */
  speak: string | null;
  /** The option that the player chose. */
  optionId: string | null;
  /** true when the answer was shown before (the banner text is calmer). */
  afterAnswerShown: boolean;
}

export interface LetterView {
  id: string;
  from: string;
  title: { en: string; es?: string };
  lang: typeof SPANISH_LANG;
  audio: string | null;
  /** The lines that show now. `en` is null while the English is hidden. */
  lines: {
    es: string;
    en: string | null;
    speak: string;
    tokens: WordToken[];
    wordIds: string[];
    /** Words of this line that are new on this step (bold). */
    newWordIds: string[];
  }[];
  /** Number of lines in the full letter. */
  totalLines: number;
  /** The full letter for the voice (all lines that show). */
  speak: string;
}

export interface ObjectView {
  objectId: string;
  stepId: string;
  wordId: string;
  image: string | null;
  /** English description of the picture. */
  alt: string | null;
  status: 'named' | 'current' | 'waiting';
}

export type ResponseView =
  | {
      mode: 'options';
      options: OptionView[];
      /** Set when only the correct option is left: it gets the focus. */
      onlyOptionId: string | null;
      /** read_choose: the question. */
      question: { en: string; es: string | null } | null;
    }
  | {
      mode: 'text';
      /** false for the name gap: no Spanish letters bar. */
      accentBar: boolean;
      /** fill_gap: the sentence around the input. */
      gap: { before: string; after: string; width: number } | null;
      /**
       * fill_gap: the English meaning of the full sentence. It always shows
       * when the gap is the whole text (recall: English to Spanish).
       */
      meaning: string | null;
      /** say_repeat: the player's line. */
      model: {
        es: string;
        en: string | null;
        speak: string;
        audio: string | null;
        /** true = hide the text when the input gets the focus (type from memory). */
        hideOnInput: boolean;
      } | null;
      /** name_object: the object to name. */
      object: (ObjectView & { audioAllowed: boolean }) | null;
      /** true after two speech tries that were not caught: open the typed input. */
      typedInputForced: boolean;
    }
  | {
      /** build_sentence: tap the tiles in order. Typing the sentence also works. */
      mode: 'tiles';
      tiles: TileView[];
      /** English meaning of the sentence. null while the English is hidden. */
      en: string | null;
      /** Support level 3: the tile ids of the model answer, in order. */
      modelTileIds: string[] | null;
    }
  | {
      /** pay_coins: tap coins, then pay. */
      mode: 'coins';
      /** The coins in the wallet, in cents, largest first. */
      wallet: number[];
      /** The price in cents. Shown as text only when `priceVisible`. */
      priceCents: number;
      /** true when the price shows as text: a written price, a hint, or the feedback. */
      priceVisible: boolean;
      /** Support level 3: the coins that pay the price. */
      suggested: number[] | null;
      /** The last wrong payment, in cents. */
      lastPaid: number | null;
    }
  | {
      /** match_pairs: join each Spanish word to its partner. */
      mode: 'pairs';
      matchWith: 'image' | 'audio' | 'en';
      /** The Spanish side, in a shuffled order. */
      left: { wordId: string; es: string; speak: string; matched: boolean }[];
      /** The partner side, in another shuffled order. */
      right: {
        wordId: string;
        image: string | null;
        en: string;
        speak: string;
        matched: boolean;
      }[];
      /** The last wrong pair, for a short shake. */
      lastWrong: { wordId: string; withWordId: string } | null;
    };

interface ViewBase {
  questId: string;
  stepId: string;
  stepIndex: number;
  pass: Pass;
  /** The last scene that a step set, up to this step. */
  sceneId: string | null;
  progress: ProgressView;
  supportMode: SupportMode;
}

export interface SettingView extends ViewBase {
  kind: 'setting';
  setting: 'playerName' | 'addressForm';
  /** The question, in English. */
  question: string;
  /** addressForm: the two choices with example words. */
  options: { value: AddressForm; examples: string[]; en?: string }[];
  /** playerName: the longest name. */
  maxLength: number;
}

export interface NarrationView extends ViewBase {
  kind: 'narration';
  en: string;
  es: string | null;
  newWords: WordCardView[];
}

export interface LineStepView extends ViewBase {
  kind: 'line';
  line: PromptView;
  english: { visible: boolean };
  newWords: WordCardView[];
}

export interface NoteView extends ViewBase {
  kind: 'note';
  en: string;
  toolCard: string | null;
}

export interface LetterStepView extends ViewBase {
  kind: 'letter';
  letter: LetterView;
  /** Index of the line that appeared last. */
  lineIndex: number;
  isLastLine: boolean;
  english: { visible: boolean };
  /** Cards for the new words of the line that appeared last. */
  newWords: WordCardView[];
}

export interface TaskView extends ViewBase {
  kind: 'task';
  taskType: PlayableTask['type'];
  phase: TaskBeat['phase'];
  /** One line: English, or Spanish in a zone with Spanish instructions. null if the content has none. */
  instruction: string | null;
  /** The English line to show on a tap, when `instruction` is Spanish ("es_on_tap"). */
  instructionEn: string | null;
  /** The language of `instruction`. */
  instructionLang: 'en' | 'es';
  prompt: PromptView | null;
  /** read_choose with a letter: the full letter. */
  letter: LetterView | null;
  english: { visible: boolean };
  /** true = play the audio slowly the first time (more support). */
  slowFirstPlay: boolean;
  /**
   * Cards for the words that are new on this step. In the meet phase the
   * player opens each one (`meet_word`). The list is empty while the cards
   * must not show: a listening task before the answer, and name_object while
   * the player types the name.
   */
  newWords: (WordCardView & { met: boolean; objectId: string | null })[];
  /** name_object: the objects of the group. The player can choose the order. */
  objects: ObjectView[];
  response: ResponseView;
  hint: HintView;
  feedback: FeedbackView | null;
  /** Set in the feedback phase. */
  result: { firstTryCorrect: boolean; tries: number } | null;
  /** true in the feedback phase: "Continue" is active. */
  canContinue: boolean;
}

export interface UnsupportedView extends ViewBase {
  kind: 'unsupported';
  taskType: TaskType;
  /** unsupported_task_type = a later phase plays it. missing_content = a word is not in the content. */
  reason: 'unsupported_task_type' | 'missing_content';
}

export interface SummaryView extends ViewBase {
  kind: 'summary';
  /** The closing line, with {newWordCount} filled. */
  en: string;
  newWords: WordCardView[];
  reviewedWordIds: string[];
  rewards: Reward[];
  /** Every task was right on the first try: the gold seal. */
  noMistakes: boolean;
}

export interface FinishedView {
  kind: 'finished';
  questId: string;
}

export type QuestView =
  | SettingView
  | NarrationView
  | LineStepView
  | NoteView
  | LetterStepView
  | TaskView
  | UnsupportedView
  | SummaryView
  | FinishedView;

function wordCard(word: Word): WordCardView {
  return {
    wordId: word.id,
    es: word.es,
    en: word.en,
    lang: SPANISH_LANG,
    speak: word.es,
    image: word.image ?? null,
    audio: word.audio ?? null,
    gender: word.gender ?? null,
    note: word.note ?? null,
  };
}

function wordCards(ctx: QuestContext, wordIds: readonly string[]): WordCardView[] {
  return wordsById(wordIds, ctx.words).map(wordCard);
}

function sceneAt(quest: Quest, stepIndex: number): string | null {
  for (let i = Math.min(stepIndex, quest.steps.length - 1); i >= 0; i -= 1) {
    const scene = quest.steps[i]?.scene;
    if (scene !== undefined) return scene;
  }
  return null;
}

function isStopStep(step: Step): boolean {
  return step.kind === 'task' || step.kind === 'letter' || step.kind === 'summary';
}

function progressOf(state: QuestRunState, ctx: QuestContext): ProgressView {
  const keys: string[] = [];
  ctx.quest.steps.forEach((step) => {
    const key = stopKey(step.id);
    if (isStopStep(step) && !keys.includes(key)) keys.push(key);
  });
  const doneSteps = new Set(
    state.plan.filter((item, at) => at < state.pos && item.pass === 'first').map((i) => i.step),
  );
  const done = keys.filter((key) =>
    ctx.quest.steps.every(
      (step, index) => !isStopStep(step) || stopKey(step.id) !== key || doneSteps.has(index),
    ),
  ).length;
  const item = currentItem(state);
  const step = item === undefined ? undefined : ctx.quest.steps[item.step];
  const at =
    step !== undefined && item?.pass === 'first' && isStopStep(step)
      ? keys.indexOf(stopKey(step.id))
      : -1;
  return {
    stops: keys.length,
    done,
    current: at === -1 ? null : at,
    run: answersInARow(state),
  };
}

/**
 * Is the English line in view? The player's own choice wins. Then support
 * level 2. Then the automatic cases (setting "always", a first meeting, more
 * support), but never for a listening line whose text is still hidden.
 */
function englishVisible(state: QuestRunState, ctx: QuestContext, step: Step): boolean {
  const beat = state.beat;
  if (beat.englishOn !== null) return beat.englishOn;
  if (beat.kind === 'task' && beat.hintLevel >= 2) return true;

  let firstMeeting = beat.newHere.length > 0;
  let hidden = false;
  if (beat.kind === 'task' && step.kind === 'task') {
    hidden = beat.phase !== 'feedback' && promptHidden(step, ctx);
    if (step.type === 'name_object') {
      firstMeeting =
        state.introduced.includes(step.word) &&
        (beat.phase === 'feedback' || !state.ratedWords.includes(step.word));
    }
  }
  // After a listening task the meaning always shows: a player can write a sound and not know it.
  const heard =
    beat.kind === 'task' &&
    step.kind === 'task' &&
    beat.phase === 'feedback' &&
    step.prompt?.audioOnly === true;
  const automatic =
    heard ||
    ctx.settings?.englishHints === 'always' ||
    firstMeeting ||
    supportMode(state) === 'more';
  return automatic && !hidden;
}

/** Also used by the story page, where a finished letter can be read again. */
export function letterView(
  letter: RenderedLetter | undefined,
  letterId: string,
  shownLines: number,
  english: boolean,
  newHere: readonly string[],
): LetterView {
  const lines = (letter?.lines ?? []).slice(0, shownLines).map((line) => ({
    es: line.es,
    en: english ? line.en : null,
    speak: line.speak,
    tokens: line.tokens,
    wordIds: line.wordIds,
    newWordIds: line.wordIds.filter((wordId) => newHere.includes(wordId)),
  }));
  return {
    id: letterId,
    from: letter?.from ?? '',
    title: letter?.title ?? { en: '' },
    lang: SPANISH_LANG,
    audio: letter?.audio ?? null,
    lines,
    totalLines: letter?.lines.length ?? 0,
    speak: lines.map((line) => line.speak).join('\n'),
  };
}

function promptView(
  task: Task,
  values: RenderValues,
  ctx: QuestContext,
  hidden: boolean,
  english: boolean,
): PromptView | null {
  const prompt = task.prompt;
  if (prompt === undefined) return null;
  const tapWords = wordsById([...new Set([...task.words, ...(task.introduces ?? [])])], ctx.words);
  const line = renderLine(prompt, values, tapWords);
  return {
    speaker: line.speaker,
    es: hidden ? null : line.es,
    en: english ? line.en : null,
    textHidden: hidden,
    lang: SPANISH_LANG,
    speak: line.speak,
    audio: line.audio ?? null,
    tokens: hidden ? [] : line.tokens,
  };
}

function objectViews(state: QuestRunState, ctx: QuestContext, item: PlanItem): ObjectView[] {
  const steps = item.pass === 'first' ? objectGroup(ctx.quest, item.step) : [item.step];
  const beat = state.beat;
  const out: ObjectView[] = [];
  for (const index of steps) {
    const step = ctx.quest.steps[index];
    if (step === undefined || step.kind !== 'task' || step.type !== 'name_object') continue;
    const word = ctx.words.get(step.word);
    const at = state.plan.findIndex(
      (candidate) => candidate.step === index && candidate.pass === item.pass,
    );
    const isCurrent = at === state.pos;
    const named =
      at < state.pos || (isCurrent && beat.kind === 'task' && beat.phase === 'feedback');
    out.push({
      objectId: step.objectId,
      stepId: step.id,
      wordId: step.word,
      image: word?.image ?? null,
      alt: word?.en ?? null,
      status: named ? 'named' : isCurrent ? 'current' : 'waiting',
    });
  }
  return out;
}

function optionViews(
  state: QuestRunState,
  task: ChoiceTask,
  beat: TaskBeat,
  values: RenderValues,
  english: boolean,
): OptionView[] {
  const correct = correctOptionIds(task);
  return shownOptionOrder(state, task).flatMap((id): OptionView[] => {
    const option = task.options[optionIndex(task, id)];
    if (option === undefined) return [];
    const es = option.es === undefined ? null : renderSpanish(option.es, values);
    const image = 'image' in option ? (option.image ?? null) : null;
    const en = option.en ?? null;
    let text: OptionView['text'] = null;
    if (es !== null) text = { value: es, lang: 'es' };
    else if (image === null && en !== null) text = { value: en, lang: 'en' };
    let optionState: OptionView['state'] = 'active';
    if (beat.tried.includes(id)) optionState = 'tried';
    else if (beat.eliminated.includes(id)) optionState = 'eliminated';
    else if (beat.phase === 'feedback' && correct.includes(id)) optionState = 'correct';
    return [
      {
        id,
        text,
        gloss: es !== null && english ? en : null,
        image,
        alt: image === null ? null : en,
        speak: es,
        state: optionState,
      },
    ];
  });
}

function hintView(
  task: PlayableTask,
  beat: TaskBeat,
  model: string | undefined,
  anyText: boolean,
): HintView {
  const shown = isTypedTask(task) && !anyText ? (model ?? null) : null;
  if (isCoinTask(task) || isMatchTask(task)) {
    const level = beat.hintLevel;
    return {
      level,
      text: level >= 1 ? (task.hint ?? null) : null,
      firstLetters: null,
      shape: null,
      answer: null,
      next: beat.phase !== 'answer' ? null : level < 1 ? 'hint' : 'show_answer',
    };
  }
  const level = beat.hintLevel;
  let next: HintView['next'] = null;
  if (beat.phase === 'answer') {
    if (level < 2) next = 'hint';
    else if (level === 2 && !anyText) next = 'show_answer';
  }
  return {
    level,
    text: level >= 1 ? (task.hint ?? null) : null,
    firstLetters:
      level >= 1 && shown !== null && task.hint === undefined ? firstLetters(shown) : null,
    shape: level >= 2 && shown !== null ? answerShape(shown) : null,
    answer: level >= 3 ? shown : null,
    next,
  };
}

function feedbackView(
  task: PlayableTask,
  beat: TaskBeat,
  values: RenderValues,
  model: string | undefined,
): FeedbackView | null {
  const feedback = beat.feedback;
  if (feedback === null) return null;
  const done = beat.phase === 'feedback';
  let answer: string | null = null;
  let speak: string | null = null;
  if (feedback.kind === 'answer_shown') {
    answer = model ?? null;
    speak = answer;
  } else if (done && isTypedTask(task)) {
    answer = feedback.expected;
    speak = answer;
    if (task.type === 'fill_gap' && answer !== null) speak = fillGap(task, answer, values);
  } else if (done && isChoiceTask(task) && feedback.optionId !== null) {
    const option = task.options[optionIndex(task, feedback.optionId)];
    answer = option?.es === undefined ? null : renderSpanish(option.es, values);
    speak = answer;
  }
  if (isCoinTask(task) || isMatchTask(task)) {
    answer = null;
    speak = null;
  }
  const differs = done && isTypedTask(task) && answer !== null && model !== undefined;
  return {
    kind: feedback.kind,
    note: feedback.note,
    answer,
    model: differs && model !== answer && !acceptsAnyText(task) ? model : null,
    speak,
    optionId: feedback.optionId,
    afterAnswerShown: done && beat.support.includes('answer_shown'),
  };
}

function taskView(
  state: QuestRunState,
  ctx: QuestContext,
  base: ViewBase,
  item: PlanItem,
  task: PlayableTask,
  beat: TaskBeat,
): TaskView {
  const values = valuesOf(state);
  const english = englishVisible(state, ctx, task);
  const done = beat.phase === 'feedback';
  const hidden = !done && promptHidden(task, ctx);

  let response: ResponseView;
  let model: string | undefined;
  let anyText = false;
  const pass = item.pass;
  if (isCoinTask(task)) {
    const wallet = walletOf(task);
    response = {
      mode: 'coins',
      wallet,
      priceCents: task.priceCents,
      priceVisible: done || beat.hintLevel >= 2 || !promptHidden(task, ctx),
      suggested: beat.phase === 'copy' || done ? coinsFor(task.priceCents, wallet) : null,
      lastPaid: beat.lastPaid === undefined ? null : sumCents(beat.lastPaid),
    };
  } else if (isMatchTask(task)) {
    const matched = beat.matched ?? [];
    const seed = `${state.seed}:${task.id}:${pass}`;
    const words = task.pairs.flatMap((wordId) => {
      const word = ctx.words.get(wordId);
      return word === undefined ? [] : [word];
    });
    const lastWrong =
      beat.feedback?.kind === 'not_yet' && beat.feedback.optionId !== null
        ? (() => {
            const [wordId = '', withWordId = ''] = (beat.feedback.optionId ?? '').split('|');
            return { wordId, withWordId };
          })()
        : null;
    response = {
      mode: 'pairs',
      matchWith: task.matchWith,
      left: seededShuffle(words, `${seed}:l`).map((word) => ({
        wordId: word.id,
        es: word.es,
        speak: word.es,
        matched: matched.includes(word.id),
      })),
      right: seededShuffle(words, `${seed}:r`).map((word) => ({
        wordId: word.id,
        image: word.image ?? null,
        en: word.en,
        speak: word.es,
        matched: matched.includes(word.id),
      })),
      lastWrong,
    };
  } else if (task.type === 'build_sentence') {
    const answers = acceptedAnswers(task, ctx.words, values);
    model = answers[0];
    response = {
      mode: 'tiles',
      tiles: tileOrder(task, `${state.seed}:${task.id}:${pass}`),
      en: english ? task.en : null,
      modelTileIds:
        (beat.phase === 'copy' || beat.hintLevel >= 3) && model !== undefined
          ? modelTileIds(task, model)
          : null,
    };
  } else if (isChoiceTask(task)) {
    const active = activeOptionIds(state, task, beat);
    response = {
      mode: 'options',
      options: optionViews(state, task, beat, values, english),
      onlyOptionId: !done && active.length === 1 ? (active[0] ?? null) : null,
      question:
        task.type === 'read_choose'
          ? {
              en: renderEnglish(task.question.en, { playerName: values.playerName }),
              es: task.question.es === undefined ? null : renderSpanish(task.question.es, values),
            }
          : null,
    };
  } else {
    const answers = acceptedAnswers(task, ctx.words, values);
    model = answers[0];
    anyText = acceptsAnyText(task);
    const object =
      task.type === 'name_object'
        ? objectViews(state, ctx, item).find((entry) => entry.stepId === task.id)
        : undefined;
    response = {
      mode: 'text',
      accentBar: !anyText,
      gap:
        task.type === 'fill_gap'
          ? { ...gapParts(task, values), width: gapWidth(anyText ? [] : answers) }
          : null,
      meaning:
        task.type === 'fill_gap' && (english || task.text.trim() === '___')
          ? renderEnglish(task.en, { playerName: values.playerName })
          : null,
      model:
        task.type === 'say_repeat'
          ? {
              es: renderSpanish(task.say.es, values),
              en: english ? task.say.en : null,
              speak: renderSpanish(task.say.es, values),
              audio: task.say.audio ?? null,
              hideOnInput: !(done || beat.newHere.length > 0 || beat.hintLevel >= 1),
            }
          : null,
      object:
        object === undefined ? null : { ...object, audioAllowed: done || beat.hintLevel >= 2 },
      typedInputForced: beat.speechMisses >= 2,
    };
  }

  // Listening task: the cards show after the answer. name_object: the labels
  // close while the player names the object (they hold the answer).
  const cardsHidden =
    (hidden &&
      beat.phase !== 'meet' &&
      !beat.newHere.every((wordId) => state.introduced.includes(wordId))) ||
    (task.type === 'name_object' && (beat.phase === 'answer' || beat.phase === 'copy'));
  const objectOfWord = (wordId: string): string | null => {
    if (item.pass !== 'first') return null;
    for (const index of objectGroup(ctx.quest, item.step)) {
      const step = ctx.quest.steps[index];
      if (step?.kind === 'task' && step.type === 'name_object' && step.word === wordId) {
        return step.objectId;
      }
    }
    return null;
  };

  let letter: LetterView | null = null;
  if (task.type === 'read_choose' && task.letter !== undefined) {
    const rendered = letterOf(ctx, task.letter, values);
    letter = letterView(rendered, task.letter, rendered?.lines.length ?? 0, english, beat.newHere);
  }

  return {
    ...base,
    kind: 'task',
    taskType: task.type,
    phase: beat.phase,
    ...instructionLines(task, ctx.instructionMode ?? 'en'),
    prompt: promptView(task, values, ctx, hidden, english),
    letter,
    english: { visible: english },
    slowFirstPlay: base.supportMode === 'more',
    newWords: cardsHidden
      ? []
      : wordCards(ctx, beat.newHere).map((card) => ({
          ...card,
          met: beat.phase !== 'meet' || beat.met.includes(card.wordId),
          objectId: objectOfWord(card.wordId),
        })),
    objects: task.type === 'name_object' ? objectViews(state, ctx, item) : [],
    response,
    hint: hintView(task, beat, model, anyText),
    feedback: feedbackView(task, beat, values, model),
    result:
      beat.result === null
        ? null
        : { firstTryCorrect: beat.result.firstTryCorrect, tries: beat.result.tries },
    canContinue: done,
  };
}

/** Everything the UI needs for the current beat. The UI never reads answers from content. */
export function currentView(state: QuestRunState, ctx: QuestContext): QuestView {
  const item = currentItem(state);
  const step = item === undefined ? undefined : ctx.quest.steps[item.step];
  if (state.finished || item === undefined || step === undefined) {
    return { kind: 'finished', questId: state.questId };
  }
  const values = valuesOf(state);
  const beat = state.beat;
  const base: ViewBase = {
    questId: state.questId,
    stepId: step.id,
    stepIndex: item.step,
    pass: item.pass,
    sceneId: sceneAt(ctx.quest, item.step),
    progress: progressOf(state, ctx),
    supportMode: supportMode(state),
  };
  const english = englishVisible(state, ctx, step);
  const playerName = values.playerName;

  switch (step.kind) {
    case 'setting':
      return {
        ...base,
        kind: 'setting',
        setting: step.setting,
        question: renderEnglish(step.en, { playerName }),
        options: (step.options ?? []).map((option) => ({
          value: option.value,
          examples: option.examples.map((example) => renderSpanish(example, values)),
          ...(option.en ? { en: option.en } : {}),
        })),
        maxLength: PLAYER_NAME_MAX,
      };

    case 'narration':
      return {
        ...base,
        kind: 'narration',
        en: renderEnglish(step.en, { playerName }),
        es: step.es === undefined ? null : renderSpanish(step.es, values),
        newWords: wordCards(ctx, beat.newHere),
      };

    case 'line': {
      const tapWords = wordsById(
        [...new Set([...(step.words ?? []), ...(step.introduces ?? [])])],
        ctx.words,
      );
      const hidden = step.audioOnly === true && ctx.settings?.captions !== 'always';
      const line = renderLine(step, values, tapWords);
      const showEnglish = english && (!hidden || beat.englishOn === true);
      return {
        ...base,
        kind: 'line',
        line: {
          speaker: line.speaker,
          es: hidden ? null : line.es,
          en: showEnglish ? line.en : null,
          textHidden: hidden,
          lang: SPANISH_LANG,
          speak: line.speak,
          audio: line.audio ?? null,
          tokens: hidden ? [] : line.tokens,
        },
        english: { visible: showEnglish },
        newWords: wordCards(ctx, beat.newHere),
      };
    }

    case 'note':
      return {
        ...base,
        kind: 'note',
        en: renderEnglish(step.en, { playerName }),
        toolCard: step.toolCard ?? null,
      };

    case 'letter': {
      const rendered = letterOf(ctx, step.letter, values);
      const lineIndex = beat.kind === 'letter' ? beat.line : 0;
      const view = letterView(rendered, step.letter, lineIndex + 1, english, beat.newHere);
      return {
        ...base,
        kind: 'letter',
        letter: view,
        lineIndex,
        isLastLine: lineIndex >= view.totalLines - 1,
        english: { visible: english },
        newWords: wordCards(ctx, view.lines[lineIndex]?.newWordIds ?? []),
      };
    }

    case 'summary':
      return {
        ...base,
        kind: 'summary',
        en: renderEnglish(step.en, { playerName, newWordCount: state.introduced.length }),
        newWords: wordCards(ctx, state.introduced),
        reviewedWordIds: state.ratedWords.filter((wordId) => !state.introduced.includes(wordId)),
        rewards: clone(ctx.quest.rewards),
        noMistakes: hasNoMistakes(state),
      };

    case 'task': {
      const task = playableTask(step, ctx);
      if (task === undefined || beat.kind !== 'task') {
        return {
          ...base,
          kind: 'unsupported',
          taskType: step.type,
          reason: isPlayableTask(step) ? 'missing_content' : 'unsupported_task_type',
        };
      }
      return taskView(state, ctx, base, item, task, beat);
    }
  }
}

/** The instruction lines of a task for the zone's instruction mode. */
function instructionLines(
  task: { instruction?: string; instructionEs?: string },
  mode: InstructionMode,
): { instruction: string | null; instructionEn: string | null; instructionLang: 'en' | 'es' } {
  const en = task.instruction ?? null;
  const es = task.instructionEs ?? null;
  if (mode === 'en' || es === null) {
    return { instruction: en, instructionEn: null, instructionLang: 'en' };
  }
  return {
    instruction: es,
    instructionEn: mode === 'es_on_tap' ? en : null,
    instructionLang: 'es',
  };
}
