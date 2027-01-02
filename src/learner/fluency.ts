/**
 * Levels of fluency, and an estimate of the time to reach one. Pure functions.
 *
 * Sources (docs/stats.md has the links and the limits):
 * - Words: Milton and Alexiou (2009), X-Lex test, English. The test stops at 5,000 words.
 * - Hours: Cambridge English, guided learning hours from zero.
 *
 * All numbers are estimates. No one has a single true number for a level.
 */
export const LEVELS = [
  // `words` = the lowest number of known words at the level.
  { id: 'A1', words: 0, hours: [90, 100] },
  { id: 'A2', words: 1500, hours: [180, 200] },
  { id: 'B1', words: 2750, hours: [350, 400] },
  { id: 'B2', words: 3250, hours: [500, 600] },
  { id: 'C1', words: 3750, hours: [700, 800] },
  { id: 'C2', words: 4500, hours: [1000, 1200] },
] as const;

export type LevelId = (typeof LEVELS)[number]['id'];

export const GOALS = ['B1', 'B2', 'C1', 'C2'] as const satisfies readonly LevelId[];
export type FluencyGoal = (typeof GOALS)[number];

/** "Fluent" in this game: the player can talk with native speakers with no strain. */
export const DEFAULT_GOAL: FluencyGoal = 'B2';
export const DAILY_MINUTES = [10, 15, 20, 30, 45, 60] as const;
/** The session target of design/PLAN.md. */
export const DEFAULT_DAILY_MINUTES = 15;

/** Before this much play, the player's own speed for words says nothing. */
export const MIN_WORDS_FOR_PACE = 50;
export const MIN_MINUTES_FOR_PACE = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The level that the number of known words fits. Words only: it is not a test result. */
export function levelByWords(known: number): LevelId {
  return LEVELS.findLast((level) => known >= level.words)?.id ?? 'A1';
}

export function goalNeeds(goal: FluencyGoal): { words: number; minutes: number } {
  const level = LEVELS.find((l) => l.id === goal)!;
  return { words: level.words, minutes: ((level.hours[0] + level.hours[1]) / 2) * 60 };
}

/**
 * Minutes that are left, from the hours of the level and from the player's speed with words.
 * `appMinutes`: a podcast gives hours, but it does not make the player slower with words.
 */
function studyLeft(
  goal: FluencyGoal,
  minutesDone: number,
  knownWords: number,
  appMinutes = minutesDone,
) {
  const needs = goalNeeds(goal);
  const wordsLeft = Math.max(0, needs.words - knownWords);
  const hasPace = knownWords >= MIN_WORDS_FOR_PACE && appMinutes >= MIN_MINUTES_FOR_PACE;
  return {
    byHours: Math.max(0, needs.minutes - minutesDone),
    byWords: hasPace ? (wordsLeft * appMinutes) / knownWords : 0,
  };
}

export interface Projection {
  /** Study minutes that are left. 0 = the goal is reached. */
  minutesLeft: number;
  days: number;
  date: Date;
  /** What takes longer: the study hours, or the words at the player's own speed. */
  slowest: 'hours' | 'words';
}

/** null = no estimate, because the player spends no time. */
export function projectFluency(input: {
  goal: FluencyGoal;
  minutesDone: number;
  appMinutes?: number;
  knownWords: number;
  minutesADay: number;
  now: Date;
}): Projection | null {
  const { goal, minutesDone, appMinutes, knownWords, minutesADay, now } = input;
  const { byHours, byWords } = studyLeft(goal, minutesDone, knownWords, appMinutes);
  const minutesLeft = Math.max(byHours, byWords);
  if (minutesLeft > 0 && !(minutesADay > 0)) return null;
  const days = minutesLeft === 0 ? 0 : Math.ceil(minutesLeft / minutesADay);
  return {
    minutesLeft,
    days,
    date: new Date(now.getTime() + days * DAY_MS),
    slowest: byWords > byHours ? 'words' : 'hours',
  };
}

// --- The timeline: the player sets the date, the game gives the daily amount ----------

export const DEFAULT_MONTHS = 8;
export const MAX_MONTHS = 120;
/** More than this each day is hard to keep. The page says so. */
export const HARD_MINUTES_A_DAY = 120;

const DAYS_IN_MONTH = 365.25 / 12;

/** The calendar date `months` after the local day `today` (YYYY-MM-DD). 31 January + 1 = 28 February. */
export function addMonths(today: string, months: number): string {
  const [year = 0, month = 1, day = 1] = today.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10);
}

/** Calendar days from one date (YYYY-MM-DD) to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** Whole months from `today` to the date, 1 or more. */
export function monthsLeft(today: string, finishBy: string): number {
  return Math.min(
    MAX_MONTHS,
    Math.max(1, Math.round(daysBetween(today, finishBy) / DAYS_IN_MONTH)),
  );
}

export interface Timeline {
  /** Days that are left, with today. */
  days: number;
  minutesADay: number;
  newWordsADay: number;
}

/**
 * The amount for each day, so that the player reaches the goal on `finishBy`.
 * `today` is the first day of the plan, and the numbers of work are those from BEFORE it.
 * src/learner/weekPlan.ts starts it each week: what is left is shared again over all the days.
 * null = the date is `today` or in the past.
 */
export function planTimeline(input: {
  goal: FluencyGoal;
  today: string;
  finishBy: string;
  minutesDone: number;
  /** The part of `minutesDone` in the app. Missing = all of it. */
  appMinutes?: number;
  knownWords: number;
  metWords: number;
}): Timeline | null {
  const { goal, today, finishBy, minutesDone, appMinutes, knownWords, metWords } = input;
  const days = daysBetween(today, finishBy);
  if (!(days > 0)) return null;
  const minutes = studyLeft(goal, minutesDone, knownWords, appMinutes);
  const words = Math.max(0, goalNeeds(goal).words - metWords);
  return {
    days,
    minutesADay: Math.ceil(Math.max(minutes.byHours, minutes.byWords) / days),
    newWordsADay: Math.ceil(words / days),
  };
}

/** The level that the study hours give after `days` more days. null = not yet A1. Hours only. */
export function levelByHours(minutesDone: number, minutesADay: number, days: number) {
  const hours = (minutesDone + minutesADay * days) / 60;
  return LEVELS.findLast((l) => hours >= (l.hours[0] + l.hours[1]) / 2)?.id ?? null;
}
