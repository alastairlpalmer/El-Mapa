/**
 * Time spent learning, and the effort for each learnt word (stats screen). Pure functions.
 *
 * - A session counts up to `MAX_MINUTES`: a game that stays open on a table is not learning.
 * - Answers prove work. Answers that are close together count as time too. So a long session
 *   counts in full, and so does a quest that the player closed with no end time.
 * - Time that is in both is counted once.
 * - Each minute has a kind: the kind of the visit that it belongs to (src/learner/studyKinds.ts).
 * - Time outside the app is added by the player. It counts for the day, not for "minutes a word".
 *
 * The XP has its own, simpler rule (src/progress/xp.ts).
 */
import type { WordId } from '@/content/schema';
import type {
  OutsideEntry,
  ReviewLogEntry,
  SessionRecord,
  StudyKind,
  StudySave,
  WordProgress,
} from '@/engine/contracts';
import { stabilityState } from '@/learner/mastery';
import { localDate } from '@/learner/stats';
import { KINDS, kindOf } from '@/learner/studyKinds';
import { MAX_MINUTES } from '@/progress/xp';

const MINUTE_MS = 60_000;
/** Two answers with a longer break between them are not one piece of work. */
export const MAX_BREAK_MINUTES = 5;

type Span = { from: number; to: number; kind: StudyKind };

function sessionSpans(sessions: readonly SessionRecord[], study: StudySave | undefined): Span[] {
  const kind = kindOf(study);
  return sessions.flatMap((s) => {
    if (s.endedAt === null) return [];
    const from = Date.parse(s.startedAt);
    const to = Math.min(Date.parse(s.endedAt), from + MAX_MINUTES * MINUTE_MS);
    return to > from ? [{ from, to, kind: kind(s) }] : [];
  });
}

/** The answers belong to the visit that started last before them. No visit = a quest with no end. */
function answerSpans(
  reviews: readonly Pick<ReviewLogEntry, 'reviewedAt'>[],
  sessions: readonly SessionRecord[],
  study: StudySave | undefined,
): Span[] {
  const kind = kindOf(study);
  const visits = sessions
    .filter((s) => s.endedAt !== null)
    .map((s) => ({ from: Date.parse(s.startedAt), to: Date.parse(s.endedAt!), kind: kind(s) }))
    .sort((a, b) => a.from - b.from);
  const kindAt = (time: number): StudyKind => {
    const visit = visits.findLast((v) => v.from <= time);
    return visit && time <= visit.to ? visit.kind : 'new';
  };
  const times = reviews
    .map((r) => Date.parse(r.reviewedAt))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const spans: { from: number; to: number }[] = [];
  for (const time of times) {
    const last = spans.at(-1);
    if (last && time - last.to <= MAX_BREAK_MINUTES * MINUTE_MS) last.to = time;
    else spans.push({ from: time, to: time });
  }
  // One span can go over several visits: it is cut where a visit starts.
  return spans.flatMap(({ from, to }) => {
    const cuts = [from, ...visits.map((v) => v.from).filter((t) => t > from && t < to), to];
    return cuts.slice(1).map((end, i) => ({ from: cuts[i]!, to: end, kind: kindAt(cuts[i]!) }));
  });
}

export type KindMinutes = Record<StudyKind, number>;

export const NO_MINUTES: Readonly<KindMinutes> = { review: 0, new: 0, listen: 0, speak: 0 };

/** Minutes of each kind by local calendar day, with the time outside the app. */
export function kindsByDay(
  sessions: readonly SessionRecord[],
  reviews: readonly Pick<ReviewLogEntry, 'reviewedAt'>[],
  offsetMinutes = 0,
  study?: StudySave,
): Map<string, KindMinutes> {
  const spans = [...sessionSpans(sessions, study), ...answerSpans(reviews, sessions, study)].sort(
    (a, b) => a.from - b.from,
  );
  const days = new Map<string, KindMinutes>();
  const add = (day: string, kind: StudyKind, minutes: number) => {
    const row = days.get(day) ?? { ...NO_MINUTES };
    row[kind] += minutes;
    days.set(day, row);
  };
  let counted = -Infinity;
  for (const { from, to, kind } of spans) {
    const start = Math.max(from, counted);
    if (to <= start) continue;
    add(localDate(new Date(from).toISOString(), offsetMinutes), kind, (to - start) / MINUTE_MS);
    counted = to;
  }
  for (const entry of study?.outside ?? []) add(entry.day, entry.kind, entry.minutes);
  return days;
}

export const outsideMinutes = (outside: readonly OutsideEntry[] | undefined): number =>
  (outside ?? []).reduce((sum, entry) => sum + entry.minutes, 0);

/** Minutes of learning by local calendar day (YYYY-MM-DD). A span belongs to the day it starts. */
export function minutesByDay(
  sessions: readonly SessionRecord[],
  reviews: readonly Pick<ReviewLogEntry, 'reviewedAt'>[],
  offsetMinutes = 0,
  study?: StudySave,
): Map<string, number> {
  return new Map(
    [...kindsByDay(sessions, reviews, offsetMinutes, study)].map(([day, row]) => [
      day,
      KINDS.reduce((sum, kind) => sum + row[kind], 0),
    ]),
  );
}

export interface DayMinutes {
  /** YYYY-MM-DD in the player's time zone. */
  day: string;
  minutes: number;
}

/** The last `count` calendar days, oldest first. The last one is today. */
export function lastDays(
  days: ReadonlyMap<string, number>,
  count: number,
  now: Date,
): DayMinutes[] {
  const today = Date.parse(localDate(now.toISOString(), now.getTimezoneOffset()));
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(today - (count - 1 - i) * 24 * 60 * MINUTE_MS).toISOString().slice(0, 10);
    return { day, minutes: days.get(day) ?? 0 };
  });
}

export const totalMinutes = (days: ReadonlyMap<string, number>): number =>
  [...days.values()].reduce((sum, m) => sum + m, 0);

/** Days that make the average. A new player's average starts on their first day. */
export const PACE_DAYS = 14;

/** Mean minutes a day in the last `PACE_DAYS` days, with the days off. 0 = no time in them. */
export function dailyPace(days: ReadonlyMap<string, number>, now: Date): number {
  const first = [...days.keys()].sort()[0];
  if (first === undefined) return 0;
  const recent = lastDays(days, PACE_DAYS, now).filter((d) => d.day >= first);
  return recent.length === 0 ? 0 : recent.reduce((sum, d) => sum + d.minutes, 0) / recent.length;
}

export interface WordEffort {
  /** Words that are Known or Mastered. A fading word counts: the player learned it. */
  learnt: number;
  /** All learning time, divided by the learnt words. null = no learnt word yet. */
  minutesPerWord: number | null;
  /** Answers for the learnt words, divided by the learnt words. null = no learnt word yet. */
  attemptsPerWord: number | null;
}

export function wordEffort(
  progress: Readonly<Record<WordId, WordProgress>>,
  reviews: readonly Pick<ReviewLogEntry, 'wordId'>[],
  minutes: number,
): WordEffort {
  const learnt = new Set(
    Object.values(progress)
      .filter((row) => ['known', 'mastered'].includes(stabilityState(row)))
      .map((row) => row.wordId),
  );
  if (learnt.size === 0) return { learnt: 0, minutesPerWord: null, attemptsPerWord: null };
  const attempts = reviews.filter((r) => learnt.has(r.wordId)).length;
  return {
    learnt: learnt.size,
    minutesPerWord: minutes / learnt.size,
    attemptsPerWord: attempts / learnt.size,
  };
}
