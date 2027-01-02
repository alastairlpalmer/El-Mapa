/**
 * The work of today and of this week for the finish date (docs/stats.md). Pure functions.
 *
 * - A week is Monday to Sunday. The first week starts on the day the player set the date.
 * - The amount for one day is worked out at the start of the week, so extra work in the week
 *   does not move it: it puts the player ahead.
 * - Ahead: the next days of the week need less, or nothing.
 * - Behind: today never asks for more than one day's amount. The week shows all that is left.
 */
import type { WordId } from '@/content/schema';
import type {
  FluencySave,
  ReviewLogEntry,
  SessionRecord,
  StudySave,
  WordProgress,
} from '@/engine/contracts';
import { daysBetween, planTimeline, type Timeline } from '@/learner/fluency';
import { localDate, newWordsSince } from '@/learner/stats';
import { minutesByDay, outsideMinutes, totalMinutes, wordEffort } from '@/learner/studyTime';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Share {
  today: { done: number; need: number; left: number };
  week: { done: number; need: number; left: number };
  /** Work of this week that is more than the amount up to and with today. */
  ahead: number;
}

export interface WeekPlan {
  /** The amount for one day, from the start of this week. */
  rate: Timeline;
  /** The days of this week that count: 7, or less in the first and the last week. */
  daysInWeek: number;
  /** Today is day 1, 2, … of them. */
  dayNumber: number;
  /** Days to the finish date, with today. */
  daysLeft: number;
  minutes: Share;
  words: Share;
}

/** The Monday of the week of `day` (YYYY-MM-DD). */
export function mondayOf(day: string): string {
  const time = Date.parse(day);
  const sinceMonday = (new Date(time).getUTCDay() + 6) % 7;
  return new Date(time - sinceMonday * DAY_MS).toISOString().slice(0, 10);
}

/** `dayNumber`: today is day 1, 2, … of the days that count in this week. */
export function shareOf(
  rate: number,
  daysInWeek: number,
  dayNumber: number,
  doneToday: number,
  doneThisWeek: number,
): Share {
  const upToToday = rate * dayNumber;
  const need = rate * daysInWeek;
  return {
    today: {
      done: doneToday,
      need: rate,
      left: Math.max(0, Math.min(rate - doneToday, upToToday - doneThisWeek)),
    },
    week: { done: doneThisWeek, need, left: Math.max(0, need - doneThisWeek) },
    ahead: Math.max(0, doneThisWeek - upToToday),
  };
}

/** null = no finish date, the date is here, or the goal is reached. */
export function weekPlan(input: {
  fluency: FluencySave | undefined;
  progress: Readonly<Record<WordId, WordProgress>>;
  sessions: readonly SessionRecord[];
  reviews: readonly ReviewLogEntry[];
  study?: StudySave | undefined;
  now: Date;
}): WeekPlan | null {
  const { fluency, progress, sessions, reviews, study, now } = input;
  if (fluency?.finishBy === undefined) return null;
  const { finishBy } = fluency;
  const offset = now.getTimezoneOffset();
  const today = localDate(now.toISOString(), offset);
  const daysLeft = daysBetween(today, finishBy);
  if (!(daysLeft > 0)) return null;

  const monday = mondayOf(today);
  const from = fluency.from ?? monday;
  const start = from > today ? today : from > monday ? from : monday;
  const days = minutesByDay(sessions, reviews, offset, study);
  const minutesThisWeek = totalMinutes(new Map([...days].filter(([day]) => day >= start)));
  const wordsThisWeek = newWordsSince(sessions, start, offset);
  const minutesBefore = totalMinutes(days) - minutesThisWeek;

  const rate = planTimeline({
    goal: fluency.goal,
    today: start,
    finishBy,
    minutesDone: minutesBefore,
    appMinutes: minutesBefore - outsideMinutes(study?.outside.filter((e) => e.day < start)),
    knownWords: wordEffort(progress, [], 0).learnt,
    metWords: Math.max(0, Object.keys(progress).length - wordsThisWeek),
  });
  if (rate === null || (rate.minutesADay === 0 && rate.newWordsADay === 0)) return null;

  const daysInWeek = Math.min(7 - daysBetween(monday, start), daysBetween(start, finishBy));
  const dayNumber = daysBetween(start, today) + 1;
  return {
    rate,
    daysInWeek,
    dayNumber,
    daysLeft,
    minutes: shareOf(
      rate.minutesADay,
      daysInWeek,
      dayNumber,
      days.get(today) ?? 0,
      minutesThisWeek,
    ),
    words: shareOf(
      rate.newWordsADay,
      daysInWeek,
      dayNumber,
      newWordsSince(sessions, today, offset),
      wordsThisWeek,
    ),
  };
}
