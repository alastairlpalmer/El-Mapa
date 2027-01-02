/**
 * The score of a daily review: accuracy and speed. Pure functions. Rules: docs/review-score.md.
 *
 * - One answer gives 0 to 100 points. Right on the first try: 70. Speed: up to 30 more.
 * - The score of a round is the mean of its answers x 10 (0 to 1,000). So a short round and
 *   a long round compare fairly.
 * - Each task has its own times: a long sentence needs more time than one word. So the speed
 *   of two rounds compares fairly too, also when the tasks are different.
 * - A slow answer loses nothing but the extra points.
 */
import type { Step } from '@/content/schema';
import type { ReviewRound, ReviewScoreSave } from '@/engine/contracts';

export const RIGHT_POINTS = 70;
export const SPEED_POINTS = 30;
/** With fewer answers, the score is luck. The round then gets none. */
export const MIN_ANSWERS = 5;
/** The save keeps this number of rounds: more than half a year of daily rounds. */
export const MAX_ROUNDS = 200;

const BASE_MS = 2000;
/** To hear or read one letter of Spanish: the line, and the replies to choose from. */
const PROMPT_LETTER_MS = 70;
/** To read one letter of English. */
const ENGLISH_LETTER_MS = 40;
/** To type one letter, on a phone. */
const TYPE_LETTER_MS = 250;
/** To find and press one word tile. */
const TILE_MS = 900;
/** The speed points reach 0 at this many times the full-points time. */
const SLOW_TIMES = 3;

export interface AnswerTimes {
  /** Up to here: all speed points. */
  fastMs: number;
  /** From here: no speed points. */
  slowMs: number;
}

type Task = Extract<Step, { kind: 'task' }>;

export function answerTimes(task: Task): AnswerTimes {
  let fastMs = BASE_MS + (task.prompt?.es.length ?? 0) * PROMPT_LETTER_MS;
  if ('options' in task) {
    for (const o of task.options)
      fastMs += ('es' in o ? (o.es?.length ?? 0) : 0) * PROMPT_LETTER_MS;
  }
  const answer = 'answer' in task ? (task.answer[0] ?? '') : '';
  if ('en' in task && typeof task.en === 'string') fastMs += task.en.length * ENGLISH_LETTER_MS;
  fastMs += 'tiles' in task ? answer.split(/\s+/).length * TILE_MS : answer.length * TYPE_LETTER_MS;
  return { fastMs, slowMs: fastMs * SLOW_TIMES };
}

/** 1 = as fast as possible, 0 = no speed points. */
export function speedOf(ms: number, { fastMs, slowMs }: AnswerTimes): number {
  return Math.min(1, Math.max(0, (slowMs - ms) / (slowMs - fastMs)));
}

export interface ScoredAnswer {
  /** Right on the first try. */
  right: boolean;
  ms: number;
  /** 0 to 1. It is 0 for a wrong answer and for an answer with help. */
  speed: number;
}

export function scoreAnswer(input: {
  right: boolean;
  helped: boolean;
  ms: number;
  times: AnswerTimes;
}): ScoredAnswer {
  const { right, helped, ms, times } = input;
  return { right, ms, speed: right && !helped ? speedOf(ms, times) : 0 };
}

export function pointsOf({ right, speed }: ScoredAnswer): number {
  return right ? Math.round(RIGHT_POINTS + SPEED_POINTS * speed) : 0;
}

function median(values: readonly number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const high = sorted[middle];
  if (high === undefined) return null;
  return sorted.length % 2 === 1 ? high : ((sorted[middle - 1] ?? high) + high) / 2;
}

/** The result of a round. null = too few answers for a score. */
export function scoreRound(answers: readonly ScoredAnswer[], at: string): ReviewRound | null {
  if (answers.length < MIN_ANSWERS) return null;
  const right = answers.filter((a) => a.right);
  const accuracy = right.length / answers.length;
  // The speed of the right answers only: a fast wrong answer is not fast.
  const speed = right.length === 0 ? 0 : right.reduce((sum, a) => sum + a.speed, 0) / right.length;
  let streak = 0;
  let run = 0;
  for (const answer of answers) {
    run = answer.right ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  // The median: one long break does not change it.
  const ms = median(right.map((a) => a.ms));
  return {
    at,
    score: Math.round(accuracy * (RIGHT_POINTS + SPEED_POINTS * speed) * 10),
    accuracy,
    speed,
    seconds: ms === null ? null : Math.round(ms / 100) / 10,
    streak,
    answers: answers.length,
  };
}

export interface RoundResult {
  round: ReviewRound;
  previous: ReviewRound | null;
  /** The best score before this round. null = this is the first round. */
  bestBefore: number | null;
  isRecord: boolean;
}

export function addRound(
  save: ReviewScoreSave | undefined,
  round: ReviewRound,
): { save: ReviewScoreSave; result: RoundResult } {
  const old = save?.rounds ?? [];
  const bestBefore = save && old.length > 0 ? save.best : null;
  return {
    save: {
      best: Math.max(bestBefore ?? 0, round.score),
      rounds: [...old, round].slice(-MAX_ROUNDS),
    },
    result: {
      round,
      previous: old.at(-1) ?? null,
      bestBefore,
      isRecord: bestBefore !== null && round.score > bestBefore,
    },
  };
}
