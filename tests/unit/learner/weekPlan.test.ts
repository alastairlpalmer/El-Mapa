import { describe, expect, it } from 'vitest';
import type { SessionRecord } from '@/engine/contracts';
import { mondayOf, shareOf, weekPlan } from '@/learner/weekPlan';

describe('mondayOf', () => {
  it('finds the Monday, also on a Monday and a Sunday', () => {
    expect(mondayOf('2027-01-04')).toBe('2027-01-04');
    expect(mondayOf('2027-01-10')).toBe('2027-01-04');
    expect(mondayOf('2027-01-02')).toBe('2026-12-28');
  });
});

describe('shareOf: 60 minutes a day, 7 days, today is day 3', () => {
  const share = (today: number, week: number) => shareOf(60, 7, 3, today, week);

  it('shows what is left when the player is on time', () => {
    expect(share(20, 140)).toEqual({
      today: { done: 20, need: 60, left: 40 },
      week: { done: 140, need: 420, left: 280 },
      ahead: 0,
    });
  });

  it('puts extra work in front: today needs less', () => {
    expect(share(0, 150).today.left).toBe(30);
    expect(share(0, 200)).toMatchObject({ today: { left: 0 }, week: { left: 220 }, ahead: 20 });
  });

  it('counts extra work of today as ahead', () => {
    expect(share(90, 210)).toMatchObject({ today: { left: 0 }, ahead: 30 });
  });

  it('never asks for more than one day when the player is behind', () => {
    expect(share(0, 0)).toMatchObject({ today: { left: 60 }, week: { left: 420 } });
    expect(share(60, 60)).toMatchObject({ today: { left: 0 }, week: { left: 360 }, ahead: 0 });
  });

  it('is done at the end of the week, never less than zero', () => {
    expect(share(500, 500)).toMatchObject({ today: { left: 0 }, week: { left: 0 } });
  });
});

describe('weekPlan', () => {
  // Wednesday, at noon on the player's clock.
  const now = new Date(2027, 0, 6, 12);
  const visit = (day: number, minutes: number, newWords = 0): SessionRecord => {
    const start = new Date(2027, 0, day, 10);
    return {
      id: `s-${day}`,
      startedAt: start.toISOString(),
      endedAt: new Date(start.getTime() + minutes * 60_000).toISOString(),
      newWords,
      reviewedWords: 0,
      accuracy: 1,
    };
  };
  const plan = (sessions: SessionRecord[], from?: string, finishBy = '2028-07-04') =>
    weekPlan({
      fluency: { goal: 'B2', minutesADay: 15, finishBy, from },
      progress: {},
      sessions,
      reviews: [],
      now,
    });

  it('counts from Monday, not the last 7 days', () => {
    const result = plan([visit(3, 20, 5), visit(4, 20, 5), visit(6, 10, 2)], '2026-12-01');
    expect(result).toMatchObject({ daysInWeek: 7, dayNumber: 3 });
    expect(result?.minutes.week.done).toBe(30);
    expect(result?.minutes.today.done).toBe(10);
    expect(result?.words.week.done).toBe(7);
  });

  it('keeps the amount for a day when the player works more in the week', () => {
    const before = plan([visit(3, 20)], '2026-12-01');
    const after = plan([visit(3, 20), visit(4, 20), visit(5, 20), visit(6, 20)], '2026-12-01');
    expect(after?.rate).toEqual(before?.rate);
  });

  it('starts the first week on the day the date was set', () => {
    const result = plan([visit(4, 20)], '2027-01-06');
    expect(result).toMatchObject({ daysInWeek: 5, dayNumber: 1 });
    expect(result?.minutes.week).toMatchObject({ done: 0, need: result!.rate.minutesADay * 5 });
  });

  it('ends the last week at the finish date', () => {
    expect(plan([], '2026-12-01', '2027-01-08')).toMatchObject({ daysInWeek: 4, daysLeft: 2 });
  });

  it('counts time outside the app for the day and the week', () => {
    const outside = [{ id: 'a', day: '2027-01-06', kind: 'listen' as const, minutes: 45 }];
    const result = weekPlan({
      fluency: { goal: 'B2', minutesADay: 15, finishBy: '2028-07-04', from: '2026-12-01' },
      progress: {},
      sessions: [visit(6, 10)],
      reviews: [],
      study: { kinds: [], outside },
      now,
    });
    expect(result?.minutes.today.done).toBe(55);
    expect(result?.minutes.week.done).toBe(55);
  });

  it('is empty with no date, or when the date is here', () => {
    expect(plan([], undefined, '2027-01-06')).toBeNull();
    expect(
      weekPlan({ fluency: undefined, progress: {}, sessions: [], reviews: [], now }),
    ).toBeNull();
  });
});
