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
  knownWords: number;
  minutesADay: number;
  now: Date;
}): Projection | null {
  const { goal, minutesDone, knownWords, minutesADay, now } = input;
  const needs = goalNeeds(goal);
  const byHours = Math.max(0, needs.minutes - minutesDone);
  const wordsLeft = Math.max(0, needs.words - knownWords);
  const hasPace = knownWords >= MIN_WORDS_FOR_PACE && minutesDone >= MIN_MINUTES_FOR_PACE;
  const byWords = hasPace ? (wordsLeft * minutesDone) / knownWords : 0;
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
