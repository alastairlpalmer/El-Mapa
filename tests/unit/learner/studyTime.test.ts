import { describe, expect, it } from 'vitest';
import type { SessionRecord, WordProgress } from '@/engine/contracts';
import { createProgress } from '@/learner/srs';
import { dailyPace, lastDays, minutesByDay, totalMinutes, wordEffort } from '@/learner/studyTime';

const at = (time: string) => `2026-12-01T${time}Z`;
const session = (from: string, to: string | null): SessionRecord => ({
  id: from,
  startedAt: at(from),
  endedAt: to && at(to),
  newWords: 0,
  reviewedWords: 0,
  accuracy: 1,
});
const answers = (...times: string[]) => times.map((t) => ({ reviewedAt: at(t) }));
const total = (...args: Parameters<typeof minutesByDay>) => totalMinutes(minutesByDay(...args));

describe('minutesByDay', () => {
  it('adds sessions, with parts of a minute', () => {
    expect(
      total([session('10:00:00', '10:05:30'), session('12:00:00', '12:01:00')], []),
    ).toBeCloseTo(6.5);
  });

  it('stops at 20 minutes for a game that stays open', () => {
    expect(total([session('10:00:00', '13:00:00')], [])).toBe(20);
  });

  it('counts a long session in full when the answers prove it', () => {
    const times = Array.from({ length: 13 }, (_, i) => `10:${String(i * 3).padStart(2, '0')}:00`);
    expect(total([session('10:00:00', '10:36:00')], answers(...times))).toBe(36);
  });

  it('counts time once, and finds the time of a quest that was closed', () => {
    expect(total([session('10:00:00', '10:10:00')], answers('10:02:00', '10:06:00'))).toBe(10);
    expect(total([session('09:00:00', null)], answers('10:00:00', '10:04:00', '11:00:00'))).toBe(4);
  });

  it('uses the player’s time zone', () => {
    const days = minutesByDay([session('23:30:00', '23:40:00')], [], -60);
    expect([...days]).toEqual([['2026-12-02', 10]]);
  });

  it('gives nothing for no data', () => {
    expect(total([], [])).toBe(0);
  });
});

describe('lastDays and dailyPace', () => {
  const now = new Date(2026, 11, 10, 12);

  it('gives each day, oldest first, with the empty days', () => {
    const week = lastDays(new Map([['2026-12-09', 12]]), 7, now);
    expect(week.map((d) => d.day)).toEqual([
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    expect(week[5]?.minutes).toBe(12);
    expect(week[6]?.minutes).toBe(0);
  });

  it('counts days off, but not the days before the first one', () => {
    expect(dailyPace(new Map([['2026-12-07', 40]]), now)).toBe(10);
    expect(
      dailyPace(
        new Map([
          ['2026-10-01', 90],
          ['2026-12-10', 14],
        ]),
        now,
      ),
    ).toBe(1);
    expect(dailyPace(new Map(), now)).toBe(0);
  });
});

describe('wordEffort', () => {
  const row = (wordId: string, stability: number): WordProgress => {
    const base = createProgress(wordId, new Date(at('10:00:00')));
    return { ...base, stability, fsrsState: { ...base.fsrsState, stability, reps: 3 } };
  };

  it('divides by the words that are Known or Mastered', () => {
    const progress = { a: row('a', 8), b: row('b', 30), c: row('c', 2) };
    const reviews = ['a', 'a', 'a', 'b', 'c', 'c'].map((wordId) => ({ wordId }));
    expect(wordEffort(progress, reviews, 30)).toEqual({
      learnt: 2,
      minutesPerWord: 15,
      attemptsPerWord: 2,
    });
  });

  it('has no number before the first learnt word', () => {
    expect(wordEffort({ c: row('c', 2) }, [{ wordId: 'c' }], 30).minutesPerWord).toBeNull();
  });
});
