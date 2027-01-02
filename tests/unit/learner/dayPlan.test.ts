import { describe, expect, it } from 'vitest';
import {
  dayPlan,
  MANY_WAITING,
  newWordStop,
  recallShare,
  splitDay,
  type NewWordStop,
} from '@/learner/dayPlan';
import { NO_MINUTES } from '@/learner/studyTime';

describe('splitDay', () => {
  it('gives the split of the report for two hours', () => {
    expect(splitDay(120, 50)).toEqual({ review: 30, listen: 40, new: 20, speak: 30 });
  });

  it('gives more listening and speaking to a player with many words', () => {
    expect(splitDay(120, 1500)).toEqual({ review: 24, listen: 48, new: 12, speak: 36 });
  });

  it('never loses a minute', () => {
    for (let m = 0; m <= 200; m += 1) {
      for (const words of [0, 2000]) {
        const parts = Object.values(splitDay(m, words));
        expect(parts.reduce((a, b) => a + b, 0)).toBe(m);
        expect(Math.min(...parts)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('recallShare', () => {
  const now = new Date(2027, 0, 10, 12);
  const at = (day: number, minute = 0) => new Date(2027, 0, day, 9, minute).toISOString();
  const answer = (wordId: string, rating: 1 | 3, reviewedAt: string) => ({
    wordId,
    rating,
    reviewedAt,
  });
  const words = Array.from({ length: 20 }, (_, i) => `w${i}`);

  it('counts the first answer of a later day only', () => {
    const log = words.flatMap((w, i) => [
      answer(w, 1, at(5)), // the first day: it proves nothing
      answer(w, i < 15 ? 3 : 1, at(6)),
      answer(w, 1, at(6, 5)), // the same day again
    ]);
    expect(recallShare(log, now)).toBeCloseTo(0.75);
    expect(recallShare([...log].reverse(), now)).toBeCloseTo(0.75);
  });

  it('says nothing with few answers, or with old answers', () => {
    const few = words.slice(1).flatMap((w) => [answer(w, 3, at(5)), answer(w, 3, at(6))]);
    expect(recallShare(few, now)).toBeNull();
    const old = words.flatMap((w) => [answer(w, 3, at(1)), answer(w, 3, at(2))]);
    expect(recallShare(old, now)).toBeNull();
  });
});

describe('newWordStop', () => {
  const ok = { met: 0, limit: 15, waiting: 0, recall: 0.9 };

  it('lets the player go on', () => {
    expect(newWordStop(ok)).toBeNull();
    expect(newWordStop({ ...ok, met: 14, waiting: MANY_WAITING, recall: null })).toBeNull();
  });

  it('stops at the limit, and at half of it when the player forgets too much', () => {
    expect(newWordStop({ ...ok, met: 15 })).toMatchObject({ reason: 'limit', limit: 15 });
    expect(newWordStop({ ...ok, met: 7, recall: 0.81 })).toBeNull();
    expect(newWordStop({ ...ok, met: 8, recall: 0.81 })).toMatchObject({
      reason: 'recall',
      limit: 8,
    });
  });

  it('puts waiting words first', () => {
    expect(newWordStop({ ...ok, met: 55, waiting: 80 })).toEqual({
      reason: 'waiting',
      waiting: 80,
    });
  });
});

describe('dayPlan: 120 minutes', () => {
  const waitingStop: NewWordStop = { reason: 'waiting', waiting: 80 };
  const base = {
    minutes: 120,
    left: 120,
    done: { ...NO_MINUTES },
    knownWords: 50,
    waiting: 10,
    stop: null,
  };
  const left = (plan: ReturnType<typeof dayPlan>) =>
    Object.fromEntries(plan.blocks.map((b) => [b.kind, b.left]));

  it('starts with the review, then goes through the day', () => {
    expect(dayPlan(base).next).toBe('review');
    expect(dayPlan({ ...base, done: { ...NO_MINUTES, review: 30 } }).next).toBe('listen');
    expect(dayPlan({ ...base, done: { ...NO_MINUTES, review: 30, listen: 40 } }).next).toBe('new');
  });

  it('skips a review with no words, and new words after the stop', () => {
    expect(dayPlan({ ...base, waiting: 0 }).next).toBe('listen');
    const stop: NewWordStop = { reason: 'limit', met: 15, limit: 15 };
    const plan = dayPlan({ ...base, stop, done: { ...NO_MINUTES, review: 30, listen: 40 } });
    expect(plan.next).toBe('speak');
    expect(left(plan)).toEqual({ review: 0, listen: 0, new: 0, speak: 30 });
  });

  it('fills the rest of the day, with the review when many words wait', () => {
    const done = { review: 30, listen: 40, new: 0, speak: 30 };
    expect(dayPlan({ ...base, left: 20, done, waiting: 50, stop: waitingStop })).toMatchObject({
      next: 'review',
      extra: true,
    });
    const limit: NewWordStop = { reason: 'limit', met: 15, limit: 15 };
    expect(dayPlan({ ...base, left: 20, done, stop: limit })).toMatchObject({
      next: 'speak',
      extra: true,
    });
  });

  it('is done when the time of today is done', () => {
    expect(dayPlan({ ...base, left: 0 }).next).toBeNull();
  });

  it('keeps a block open until its last minute is complete', () => {
    expect(left(dayPlan({ ...base, done: { ...NO_MINUTES, review: 29.2 } })).review).toBe(1);
  });
});
