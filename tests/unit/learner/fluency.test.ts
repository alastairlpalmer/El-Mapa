import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  addMonths,
  goalNeeds,
  levelByHours,
  levelByWords,
  monthsLeft,
  planTimeline,
  projectFluency,
} from '@/learner/fluency';

const now = new Date('2027-01-01T12:00:00Z');
const project = (minutesDone: number, knownWords: number, minutesADay: number) =>
  projectFluency({ goal: 'B2', minutesDone, knownWords, minutesADay, now });

describe('levels', () => {
  it('go up in words and hours', () => {
    for (let i = 1; i < LEVELS.length; i += 1) {
      expect(LEVELS[i]!.words).toBeGreaterThan(LEVELS[i - 1]!.words);
      expect(LEVELS[i]!.hours[0]).toBeGreaterThan(LEVELS[i - 1]!.hours[1]);
    }
  });

  it('finds the level for a number of words', () => {
    expect([0, 1499, 1500, 3250, 9000].map(levelByWords)).toEqual(['A1', 'A1', 'A2', 'B2', 'C2']);
  });
});

describe('projectFluency', () => {
  it('uses the study hours for a new player', () => {
    expect(goalNeeds('B2')).toEqual({ words: 3250, minutes: 33_000 });
    const result = project(0, 0, 15);
    expect(result).toMatchObject({ days: 2200, slowest: 'hours' });
    expect(result?.date.toISOString().slice(0, 7)).toBe('2033-01');
  });

  it('is two times faster with two times the minutes', () => {
    expect(project(0, 0, 30)?.days).toBe(1100);
  });

  it('uses the player’s own speed with words when that is slower', () => {
    // 20 minutes a word, and 3,150 words left.
    expect(project(2000, 100, 60)).toMatchObject({ minutesLeft: 63_000, slowest: 'words' });
  });

  it('does not trust the speed of the first words', () => {
    expect(project(1000, 10, 60)?.slowest).toBe('hours');
  });

  it('needs time each day, but not when the goal is reached', () => {
    expect(project(0, 0, 0)).toBeNull();
    expect(project(40_000, 4000, 0)?.days).toBe(0);
  });
});

describe('the timeline', () => {
  const today = '2027-01-02';
  const plan = (finishBy: string, done = {}) =>
    planTimeline({
      goal: 'B2',
      today,
      finishBy,
      minutesDone: 0,
      knownWords: 0,
      metWords: 0,
      ...done,
    });

  it('adds months, also at the end of a month and a year', () => {
    expect(addMonths(today, 8)).toBe('2027-09-02');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-11-30', 3)).toBe('2028-02-29');
  });

  it('reads the same number of months back', () => {
    for (let n = 1; n <= 120; n += 1) expect(monthsLeft(today, addMonths(today, n))).toBe(n);
    expect(monthsLeft(today, '2026-01-01')).toBe(1);
  });

  it('gives the amount for each day', () => {
    // 243 days for 33,000 minutes and 3,250 words.
    expect(plan('2027-09-02')).toEqual({ days: 243, minutesADay: 136, newWordsADay: 14 });
  });

  it('needs less when work is done, and agrees with the projection', () => {
    const left = plan('2027-09-02', { minutesDone: 3000, metWords: 1000 });
    expect(left).toMatchObject({ minutesADay: 124, newWordsADay: 10 });
    expect(project(3000, 0, 124)?.days).toBeLessThanOrEqual(243);
  });

  it('has no amount when the date is here', () => {
    expect(plan(today)).toBeNull();
    expect(plan('2026-12-01')).toBeNull();
  });

  it('finds the level that the real speed gives', () => {
    expect(levelByHours(0, 10, 243)).toBeNull();
    expect(levelByHours(0, 60, 243)).toBe('A2');
    expect(levelByHours(0, 136, 243)).toBe('B2');
  });
});
