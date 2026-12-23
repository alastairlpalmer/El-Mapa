/**
 * Spaced repetition: a thin wrapper on ts-fsrs. Pure functions. `now` always comes in.
 *
 * Decisions:
 * - Fixed parameters (FSRS-6 defaults of ts-fsrs 5.4, copied here), request retention 0.9,
 *   no fuzz: the same input gives the same due date.
 * - No short-term learning steps (`enable_short_term: false`). FSRS plans in days.
 *   The quest runner brings a missed word back in the same session (UX task-components 2.1).
 * - "Easy" is not used (UX decision D16).
 * - A new card is due at once: its first real retrieval can come at any time.
 * - Lookups: a lookup never changes the FSRS state. `fsrsState.lookups_at_review` keeps
 *   the lookup count at the last rating. Each lookup after that rating lowers
 *   `effectiveStability` by 10% (maximum 5 lookups, so never less than 59%).
 *   The next rating clears the effect. Mastery reads `effectiveStability`.
 * - One sitting proves little. A correct answer some minutes after the word card is not
 *   proof of memory, so the first review is always the next day (`SAME_SITTING_HOURS`).
 *   More correct answers in the same sitting never move the review to a later day.
 */
import { createEmptyCard, fsrs, generatorParameters, Rating as FsrsRating, State } from 'ts-fsrs';
import type { Card, Grade } from 'ts-fsrs';
import type { Rating, WordProgress } from '@/engine/contracts';
import { RATING_VALUE } from '@/engine/contracts';
import type { WordId } from '@/content/schema';

export const REQUEST_RETENTION = 0.9;
/** Ratings closer together than this are one sitting. */
export const SAME_SITTING_HOURS = 8;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** One lookup lowers the effective stability by this factor. */
export const LOOKUP_STABILITY_FACTOR = 0.9;
/** More lookups than this have no more effect. */
export const LOOKUP_MAX_COUNTED = 5;

/** FSRS-6 default weights (ts-fsrs 5.4.2). Fixed here so that a library update cannot move due dates. */
const FSRS_WEIGHTS: readonly number[] = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835,
  0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];

const scheduler = fsrs(
  generatorParameters({
    request_retention: REQUEST_RETENTION,
    maximum_interval: 36500,
    w: FSRS_WEIGHTS,
    enable_fuzz: false,
    enable_short_term: false,
  }),
);

const GRADE: Record<Rating, Grade> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
};

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function date(value: unknown, fallback: Date): Date {
  if (typeof value === 'string' || typeof value === 'number' || value instanceof Date) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
}

/** Plain JSON (or a ts-fsrs card) → ts-fsrs card. Missing fields get the values of a new card. */
function toCard(progress: WordProgress): Card {
  const raw = progress.fsrsState;
  const due = date(raw.due, date(progress.dueAt, new Date(0)));
  const state = num(raw.state, State.New);
  const card: Card = {
    due,
    stability: num(raw.stability, progress.stability),
    difficulty: num(raw.difficulty),
    elapsed_days: num(raw.elapsed_days),
    scheduled_days: num(raw.scheduled_days),
    learning_steps: num(raw.learning_steps),
    reps: num(raw.reps),
    lapses: num(raw.lapses),
    state: state >= State.New && state <= State.Relearning ? (state as State) : State.New,
  };
  if (raw.last_review !== undefined && raw.last_review !== null) {
    card.last_review = date(raw.last_review, due);
  }
  return card;
}

function toState(card: Card, lookupsAtReview: number): Record<string, unknown> {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
    lookups_at_review: lookupsAtReview,
  };
}

/** First meeting of a word: a new card, no rating yet. */
export function createProgress(wordId: WordId, now: Date): WordProgress {
  const card = createEmptyCard(now);
  return {
    wordId,
    fsrsState: toState(card, 0),
    dueAt: card.due.toISOString(),
    stability: card.stability,
    lookups: 0,
    updatedAt: now.toISOString(),
  };
}

/**
 * The latest time for the next review after a rating in the same sitting, or null.
 * - First rating soon after the word card: one day from now.
 * - A second rating in one sitting: the review that is already planned.
 */
function latestDue(before: Card, now: Date): number | null {
  const sitting = SAME_SITTING_HOURS * HOUR_MS;
  if (before.reps === 0) {
    // The due date of a card with no rating is the time of the first meeting.
    const sinceMeeting = now.getTime() - before.due.getTime();
    return sinceMeeting < sitting ? now.getTime() + DAY_MS : null;
  }
  if (!before.last_review || now.getTime() - before.last_review.getTime() >= sitting) return null;
  return before.due.getTime() > now.getTime() ? before.due.getTime() : null;
}

/** Applies one rating. Returns a new object. Works on data that came back from JSON. */
export function reviewProgress(progress: WordProgress, rating: Rating, now: Date): WordProgress {
  const before = toCard(progress);
  const { card } = scheduler.next(before, now, GRADE[rating]);
  const latest = latestDue(before, now);
  if (latest !== null && card.due.getTime() > latest) {
    card.due = new Date(latest);
    card.scheduled_days = Math.max(1, Math.round((latest - now.getTime()) / DAY_MS));
  }
  return {
    wordId: progress.wordId,
    fsrsState: toState(card, progress.lookups),
    dueAt: card.due.toISOString(),
    stability: card.stability,
    lookups: progress.lookups,
    updatedAt: now.toISOString(),
  };
}

/** The player tapped the word for its meaning. FSRS state and due date do not change. */
export function recordLookup(progress: WordProgress, now: Date): WordProgress {
  return { ...progress, lookups: progress.lookups + 1, updatedAt: now.toISOString() };
}

/** Number of ratings so far. 0 = met, but no retrieval yet. */
export function reviewCount(progress: WordProgress): number {
  return num(progress.fsrsState.reps);
}

/** The time of the last rating, or of the first meeting when there is no rating yet. */
export function lastSeen(progress: WordProgress): Date {
  const card = toCard(progress);
  return card.last_review ?? card.due;
}

/** Lookups after the last rating. Data with no `lookups_at_review` counts as 0. */
export function lookupsSinceReview(progress: WordProgress): number {
  const atReview = num(progress.fsrsState.lookups_at_review, progress.lookups);
  return Math.max(0, progress.lookups - atReview);
}

/** Stability in days, lowered a little by lookups after the last rating. */
export function effectiveStability(progress: WordProgress): number {
  const counted = Math.min(lookupsSinceReview(progress), LOOKUP_MAX_COUNTED);
  return progress.stability * LOOKUP_STABILITY_FACTOR ** counted;
}

export function isDue(progress: WordProgress, now: Date): boolean {
  return new Date(progress.dueAt).getTime() <= now.getTime();
}

/** Words to review now. Most overdue first. Ties: word id order. */
export function dueWords(all: readonly WordProgress[], now: Date, limit?: number): WordProgress[] {
  const due = all
    .filter((p) => isDue(p, now))
    .sort(
      (a, b) =>
        new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime() ||
        (a.wordId < b.wordId ? -1 : a.wordId > b.wordId ? 1 : 0),
    );
  return limit === undefined ? due : due.slice(0, Math.max(0, limit));
}

/** What one task result means for a word (UX task-components section 4, decision D16). */
export interface TaskOutcome {
  /** `typed`: typed or built answers. `choice`: choice answers. */
  kind: 'typed' | 'choice';
  /** Number of wrong tries before the correct answer. An "almost" that was free does not count. */
  wrongTries: number;
  /** A hint, the English meaning or a lookup was used before the answer. */
  supportUsed: boolean;
  /** The game showed the answer (try 3 was wrong). */
  answerShown?: boolean;
}

export function ratingForOutcome(outcome: TaskOutcome): Rating {
  if (outcome.answerShown) return 'again';
  if (outcome.kind === 'choice') {
    if (outcome.wrongTries > 0) return 'again';
    return outcome.supportUsed ? 'hard' : 'good';
  }
  if (outcome.wrongTries >= 2) return 'again';
  if (outcome.wrongTries === 1) return 'hard';
  return outcome.supportUsed ? 'hard' : 'good';
}

/** The number for `review_log.rating`. */
export function ratingValue(rating: Rating): 1 | 2 | 3 {
  return RATING_VALUE[rating];
}
