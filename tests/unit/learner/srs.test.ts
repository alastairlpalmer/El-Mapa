import { describe, expect, it } from 'vitest';
import type { Rating, WordProgress } from '@/engine/contracts';
import {
  createProgress,
  dueWords,
  effectiveStability,
  isDue,
  lookupsSinceReview,
  ratingForOutcome,
  ratingValue,
  recordLookup,
  reviewCount,
  reviewProgress,
} from '@/learner/srs';

const DAY_MS = 24 * 60 * 60 * 1000;
const T0 = new Date('2026-01-10T09:00:00.000Z');
const WORD = 'z1.la-mesa';

function days(from: Date, n: number): Date {
  return new Date(from.getTime() + n * DAY_MS);
}

function dueInDays(progress: WordProgress, from: Date): number {
  return (new Date(progress.dueAt).getTime() - from.getTime()) / DAY_MS;
}

function roundTrip(progress: WordProgress): WordProgress {
  return JSON.parse(JSON.stringify(progress)) as WordProgress;
}

/** Applies each rating on the day the word is due. */
function reviewOnDueDate(ratings: Rating[]): WordProgress[] {
  const steps: WordProgress[] = [];
  let progress = createProgress(WORD, T0);
  let now = T0;
  for (const rating of ratings) {
    progress = reviewProgress(progress, rating, now);
    steps.push(progress);
    now = new Date(progress.dueAt);
  }
  return steps;
}

describe('createProgress', () => {
  const progress = createProgress(WORD, T0);

  it('makes a new card with no rating', () => {
    expect(progress.wordId).toBe(WORD);
    expect(progress.lookups).toBe(0);
    expect(progress.stability).toBe(0);
    expect(progress.updatedAt).toBe(T0.toISOString());
    expect(reviewCount(progress)).toBe(0);
  });

  it('is due at once', () => {
    expect(progress.dueAt).toBe(T0.toISOString());
    expect(isDue(progress, T0)).toBe(true);
  });

  it('holds plain JSON only', () => {
    expect(roundTrip(progress)).toEqual(progress);
    expect(typeof progress.fsrsState.due).toBe('string');
  });
});

describe('reviewProgress', () => {
  it('gives the first due dates of the fixed parameters (first rating on a later day)', () => {
    const fresh = createProgress(WORD, days(T0, -1));
    const again = reviewProgress(fresh, 'again', T0);
    const hard = reviewProgress(fresh, 'hard', T0);
    const good = reviewProgress(fresh, 'good', T0);
    expect(dueInDays(again, T0)).toBe(1);
    expect(dueInDays(hard, T0)).toBe(2);
    expect(dueInDays(good, T0)).toBe(3);
    expect(again.stability).toBeCloseTo(0.212, 3);
    expect(hard.stability).toBeCloseTo(1.2931, 3);
    expect(good.stability).toBeCloseTo(2.3065, 3);
  });

  it('first Good is due later than first Hard, and Hard later than Again', () => {
    const fresh = createProgress(WORD, days(T0, -1));
    const due = (rating: Rating) => new Date(reviewProgress(fresh, rating, T0).dueAt).getTime();
    expect(due('good')).toBeGreaterThan(due('hard'));
    expect(due('hard')).toBeGreaterThan(due('again'));
  });

  it('a mistake puts a known word back in the queue earlier', () => {
    const steps = reviewOnDueDate(['good', 'good', 'good']);
    const known = steps[2]!;
    const now = new Date(known.dueAt);
    const again = reviewProgress(known, 'again', now);
    const good = reviewProgress(known, 'good', now);
    expect(new Date(again.dueAt).getTime()).toBeLessThan(new Date(good.dueAt).getTime());
    expect(dueInDays(again, now)).toBeLessThanOrEqual(7);
    expect(again.stability).toBeLessThan(known.stability);
    expect(good.stability).toBeGreaterThan(known.stability);
  });

  it('repeated Good grows stability and the interval each time', () => {
    const steps = reviewOnDueDate(['good', 'good', 'good', 'good', 'good', 'good']);
    for (let i = 1; i < steps.length; i++) {
      const before = steps[i - 1]!;
      const after = steps[i]!;
      expect(after.stability).toBeGreaterThan(before.stability);
      expect(new Date(after.dueAt).getTime()).toBeGreaterThan(new Date(before.dueAt).getTime());
    }
    expect(steps.map((s) => Math.round(s.stability))).toEqual([2, 7, 32, 118, 373, 1041]);
  });

  it('is deterministic (no fuzz)', () => {
    const a = reviewOnDueDate(['good', 'hard', 'again', 'good']);
    const b = reviewOnDueDate(['good', 'hard', 'again', 'good']);
    expect(a).toEqual(b);
  });

  it('returns a new object and does not change the input', () => {
    const fresh = createProgress(WORD, T0);
    const copy = roundTrip(fresh);
    const next = reviewProgress(fresh, 'good', T0);
    expect(next).not.toBe(fresh);
    expect(next.fsrsState).not.toBe(fresh.fsrsState);
    expect(fresh).toEqual(copy);
  });

  it('sets dueAt, stability and updatedAt from the card', () => {
    const now = days(T0, 2);
    const next = reviewProgress(createProgress(WORD, T0), 'good', now);
    expect(next.updatedAt).toBe(now.toISOString());
    expect(next.fsrsState.due).toBe(next.dueAt);
    expect(next.fsrsState.stability).toBe(next.stability);
    expect(next.fsrsState.last_review).toBe(now.toISOString());
    expect(reviewCount(next)).toBe(1);
    expect(roundTrip(next)).toEqual(next);
  });

  it('gives the same result after a JSON round trip at every step', () => {
    const ratings: Rating[] = ['good', 'again', 'hard', 'good', 'good'];
    let direct = createProgress(WORD, T0);
    let stored = roundTrip(direct);
    let now = T0;
    for (const rating of ratings) {
      direct = reviewProgress(direct, rating, now);
      stored = roundTrip(reviewProgress(stored, rating, now));
      expect(stored).toEqual(direct);
      now = days(new Date(direct.dueAt), 1);
    }
  });

  it('a second review on the same day does not grow stability', () => {
    const first = reviewProgress(createProgress(WORD, T0), 'good', T0);
    const second = reviewProgress(first, 'good', new Date(T0.getTime() + 5 * 60 * 1000));
    expect(second.stability).toBeCloseTo(first.stability, 6);
  });

  it('a correct answer soon after the word card is reviewed the next day', () => {
    const soon = new Date(T0.getTime() + 5 * 60 * 1000);
    const good = reviewProgress(createProgress(WORD, T0), 'good', soon);
    expect(dueInDays(good, soon)).toBe(1);
    expect(good.fsrsState.scheduled_days).toBe(1);
  });

  it('more correct answers in one sitting never move the review to a later day', () => {
    const minutes = (n: number) => new Date(T0.getTime() + n * 60 * 1000);
    let progress = reviewProgress(createProgress(WORD, T0), 'good', minutes(1));
    const due = progress.dueAt;
    for (const n of [2, 10, 60]) progress = reviewProgress(progress, 'good', minutes(n));
    expect(progress.dueAt).toBe(due);
  });

  it('a mistake in the same sitting still brings the word back the next day', () => {
    const known = reviewOnDueDate(['good', 'good', 'good'])[2]!;
    const now = new Date(known.dueAt);
    const good = reviewProgress(known, 'good', now);
    const soon = new Date(now.getTime() + 60_000);
    const again = reviewProgress(good, 'again', soon);
    expect(new Date(again.dueAt).getTime()).toBeLessThan(new Date(good.dueAt).getTime());
  });

  it('a late review still works', () => {
    const first = reviewProgress(createProgress(WORD, T0), 'good', T0);
    const late = reviewProgress(first, 'good', days(T0, 40));
    expect(late.stability).toBeGreaterThan(first.stability);
    expect(new Date(late.dueAt).getTime()).toBeGreaterThan(days(T0, 40).getTime());
  });

  it('reads a state with missing fields as a new card', () => {
    const broken: WordProgress = { ...createProgress(WORD, T0), fsrsState: {} };
    const next = reviewProgress(broken, 'good', days(T0, 1));
    expect(dueInDays(next, days(T0, 1))).toBe(3);
  });
});

describe('recordLookup', () => {
  const reviewed = reviewOnDueDate(['good', 'good'])[1]!;
  const later = days(T0, 5);

  it('adds one lookup and changes nothing in the FSRS state', () => {
    const looked = recordLookup(reviewed, later);
    expect(looked.lookups).toBe(1);
    expect(looked.updatedAt).toBe(later.toISOString());
    expect(looked.fsrsState).toEqual(reviewed.fsrsState);
    expect(looked.dueAt).toBe(reviewed.dueAt);
    expect(looked.stability).toBe(reviewed.stability);
    expect(reviewed.lookups).toBe(0);
  });

  it('lowers the effective stability by 10% for each lookup, 5 at most', () => {
    let progress = reviewed;
    expect(effectiveStability(progress)).toBe(reviewed.stability);
    progress = recordLookup(progress, later);
    expect(effectiveStability(progress)).toBeCloseTo(reviewed.stability * 0.9, 6);
    progress = recordLookup(progress, later);
    expect(effectiveStability(progress)).toBeCloseTo(reviewed.stability * 0.81, 6);
    for (let i = 0; i < 10; i++) progress = recordLookup(progress, later);
    expect(progress.lookups).toBe(12);
    expect(effectiveStability(progress)).toBeCloseTo(reviewed.stability * 0.9 ** 5, 6);
  });

  it('the next rating clears the effect and keeps the count', () => {
    const looked = recordLookup(recordLookup(reviewed, later), later);
    const now = new Date(looked.dueAt);
    const next = reviewProgress(looked, 'good', now);
    expect(next.lookups).toBe(2);
    expect(lookupsSinceReview(next)).toBe(0);
    expect(effectiveStability(next)).toBe(next.stability);
    expect(next.stability).toBe(reviewProgress(reviewed, 'good', now).stability);
  });

  it('survives a JSON round trip', () => {
    const looked = roundTrip(recordLookup(reviewed, later));
    expect(lookupsSinceReview(looked)).toBe(1);
  });

  it('data with no lookup marker has no effect', () => {
    const foreign: WordProgress = { ...reviewed, lookups: 4, fsrsState: { ...reviewed.fsrsState } };
    delete foreign.fsrsState.lookups_at_review;
    expect(lookupsSinceReview(foreign)).toBe(0);
  });
});

describe('isDue and dueWords', () => {
  const make = (wordId: string, dueAt: Date): WordProgress => ({
    ...createProgress(wordId, T0),
    dueAt: dueAt.toISOString(),
  });
  const now = days(T0, 10);
  const all = [
    make('z1.b', days(T0, 9)),
    make('z1.future', days(T0, 11)),
    make('z1.a', days(T0, 9)),
    make('z1.old', days(T0, 1)),
    make('z1.now', now),
  ];

  it('is due at the due time and after it', () => {
    expect(isDue(make('z1.x', now), now)).toBe(true);
    expect(isDue(make('z1.x', new Date(now.getTime() - 1)), now)).toBe(true);
    expect(isDue(make('z1.x', new Date(now.getTime() + 1)), now)).toBe(false);
  });

  it('lists due words, most overdue first', () => {
    expect(dueWords(all, now).map((p) => p.wordId)).toEqual(['z1.old', 'z1.a', 'z1.b', 'z1.now']);
  });

  it('takes a limit', () => {
    expect(dueWords(all, now, 2).map((p) => p.wordId)).toEqual(['z1.old', 'z1.a']);
    expect(dueWords(all, now, 0)).toEqual([]);
    expect(dueWords(all, now, 99)).toHaveLength(4);
  });

  it('does not change the input list', () => {
    const before = all.map((p) => p.wordId);
    dueWords(all, now);
    expect(all.map((p) => p.wordId)).toEqual(before);
  });

  it('gives an empty list for no words', () => {
    expect(dueWords([], now)).toEqual([]);
  });
});

describe('ratingForOutcome (decision D16)', () => {
  it.each([
    [{ kind: 'typed', wrongTries: 0, supportUsed: false }, 'good'],
    [{ kind: 'typed', wrongTries: 0, supportUsed: true }, 'hard'],
    [{ kind: 'typed', wrongTries: 1, supportUsed: false }, 'hard'],
    [{ kind: 'typed', wrongTries: 1, supportUsed: true }, 'hard'],
    [{ kind: 'typed', wrongTries: 2, supportUsed: true }, 'again'],
    [{ kind: 'typed', wrongTries: 3, supportUsed: true, answerShown: true }, 'again'],
    [{ kind: 'choice', wrongTries: 0, supportUsed: false }, 'good'],
    [{ kind: 'choice', wrongTries: 0, supportUsed: true }, 'hard'],
    [{ kind: 'choice', wrongTries: 1, supportUsed: false }, 'again'],
    [{ kind: 'choice', wrongTries: 2, supportUsed: true }, 'again'],
  ] as const)('%j → %s', (outcome, rating) => {
    expect(ratingForOutcome(outcome)).toBe(rating);
  });

  it('maps ratings to the FSRS numbers', () => {
    expect([ratingValue('again'), ratingValue('hard'), ratingValue('good')]).toEqual([1, 2, 3]);
  });
});
