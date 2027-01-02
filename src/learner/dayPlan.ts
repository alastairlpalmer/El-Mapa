/**
 * The plan of one day: four blocks of work, and when to stop new words (docs/day-plan.md).
 * Pure functions.
 *
 * The shares are a judgement from Nation's four strands and the player's level. No study
 * gives one best split.
 */
import type { ReviewLogEntry, StudyKind } from '@/engine/contracts';
import { localDate } from '@/learner/stats';
import { KINDS } from '@/learner/studyKinds';
import type { KindMinutes } from '@/learner/studyTime';

/** From this many known words the player can follow easy texts: more listening and speaking. */
export const MORE_INPUT_FROM_WORDS = 1500;

const SHARES: Record<'start' | 'later', KindMinutes> = {
  start: { review: 0.25, listen: 1 / 3, new: 1 / 6, speak: 0.25 },
  later: { review: 0.2, listen: 0.4, new: 0.1, speak: 0.3 },
};

/** Whole minutes for each block. They add up to `minutes`. */
export function splitDay(minutes: number, knownWords: number): KindMinutes {
  const shares = SHARES[knownWords >= MORE_INPUT_FROM_WORDS ? 'later' : 'start'];
  const need: KindMinutes = { review: 0, listen: 0, new: 0, speak: 0 };
  let share = 0;
  let given = 0;
  for (const kind of KINDS) {
    share += shares[kind];
    const upTo = Math.round(minutes * share);
    need[kind] = upTo - given;
    given = upTo;
  }
  return need;
}

// --- New words: when to stop ----------------------------------------------------------

/** More waiting words than this (3 rounds): review first. */
export const MANY_WAITING = 36;
/** Below this share of remembered words, the limit of new words is half. */
export const RECALL_AIM = 0.85;
const RECALL_DAYS = 7;
/** With fewer reviews than this, the share says nothing. */
const MIN_RECALLS = 20;

/**
 * Share of the words that the player remembered after one day or more, in the last 7 days.
 * Only the first answer of a word on a day counts. null = too few answers.
 */
export function recallShare(
  reviews: readonly Pick<ReviewLogEntry, 'wordId' | 'rating' | 'reviewedAt'>[],
  now: Date,
): number | null {
  const offset = now.getTimezoneOffset();
  const since = now.getTime() - RECALL_DAYS * 24 * 60 * 60 * 1000;
  const lastDay = new Map<string, string>();
  let all = 0;
  let good = 0;
  for (const r of [...reviews].sort(
    (a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt),
  )) {
    const day = localDate(r.reviewedAt, offset);
    const before = lastDay.get(r.wordId);
    lastDay.set(r.wordId, day);
    if (before === undefined || before === day || Date.parse(r.reviewedAt) < since) continue;
    all += 1;
    if (r.rating > 1) good += 1;
  }
  return all < MIN_RECALLS ? null : good / all;
}

export type NewWordStop =
  | { reason: 'waiting'; waiting: number }
  | { reason: 'recall'; met: number; limit: number; recall: number }
  | { reason: 'limit'; met: number; limit: number };

/** Why the player should learn no more new words now. null = go on. It is advice, not a lock. */
export function newWordStop(input: {
  met: number;
  limit: number;
  waiting: number;
  recall: number | null;
}): NewWordStop | null {
  const { met, limit, waiting, recall } = input;
  if (waiting > MANY_WAITING) return { reason: 'waiting', waiting };
  if (met >= limit) return { reason: 'limit', met, limit };
  const half = Math.ceil(limit / 2);
  if (recall !== null && recall < RECALL_AIM && met >= half) {
    return { reason: 'recall', met, limit: half, recall };
  }
  return null;
}

// --- The day --------------------------------------------------------------------------

export interface Block {
  kind: StudyKind;
  done: number;
  need: number;
  /** Whole minutes. 0 = done, or nothing to do in this block today. */
  left: number;
}

export interface DayPlan {
  blocks: Block[];
  /** The block to do now. null = the work of today is done. */
  next: StudyKind | null;
  /** All blocks are done, but not all the time of today: `next` is extra work. */
  extra: boolean;
}

export function dayPlan(input: {
  minutes: number;
  /** Minutes that are left today (src/learner/weekPlan.ts). Less when the player is ahead. */
  left: number;
  done: KindMinutes;
  knownWords: number;
  waiting: number;
  stop: NewWordStop | null;
}): DayPlan {
  const { minutes, left, done, knownWords, waiting, stop } = input;
  const need = splitDay(minutes, knownWords);
  const idle = { review: waiting === 0, new: stop !== null, listen: false, speak: false };
  const blocks = KINDS.map((kind) => ({
    kind,
    done: done[kind],
    need: need[kind],
    left: idle[kind] ? 0 : Math.max(0, Math.ceil(need[kind] - done[kind])),
  }));
  if (left <= 0) return { blocks, next: null, extra: false };
  const open = blocks.find((b) => b.left > 0);
  if (open) return { blocks, next: open.kind, extra: false };
  return { blocks, next: stop?.reason === 'waiting' ? 'review' : 'speak', extra: true };
}
