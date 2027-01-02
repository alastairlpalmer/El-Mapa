/**
 * Numbers for the stats screen (Phase 3): words by state, days played, accuracy.
 * Pure functions over the player's data.
 */
import type { WordId } from '@/content/schema';
import type { MasteryState, SessionRecord, WordProgress } from '@/engine/contracts';
import { masteryState } from '@/learner/mastery';

/** Words by state. `unseen` = the player has not met the word yet. */
export type WordCounts = Record<MasteryState | 'unseen', number>;

export function wordsByState(
  wordIds: readonly WordId[],
  progress: Readonly<Record<WordId, WordProgress>>,
  now: Date,
): WordCounts {
  const counts: WordCounts = { unseen: 0, new: 0, learning: 0, known: 0, mastered: 0, fading: 0 };
  for (const wordId of new Set(wordIds)) {
    const row = Object.hasOwn(progress, wordId) ? progress[wordId] : undefined;
    if (row === undefined) counts.unseen += 1;
    else counts[masteryState(row, now)] += 1;
  }
  return counts;
}

/** The local calendar date (YYYY-MM-DD) of an ISO time, in the given time zone offset. */
export function localDate(iso: string, offsetMinutes: number): string {
  const time = new Date(iso).getTime() - offsetMinutes * 60_000;
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Number of different days with a session. A missed day is never shown as a
 * failure (plan: "No punishment"), so there is no streak here.
 * `offsetMinutes` is `Date#getTimezoneOffset()` of the player's clock.
 */
export function daysPlayed(sessions: readonly SessionRecord[], offsetMinutes = 0): number {
  return new Set(sessions.map((s) => localDate(s.startedAt, offsetMinutes))).size;
}

/** New words of all sessions that started on the calendar day of `now`. */
export function newWordsOn(sessions: readonly SessionRecord[], now: Date): number {
  const offset = now.getTimezoneOffset();
  const today = localDate(now.toISOString(), offset);
  return sessions
    .filter((s) => localDate(s.startedAt, offset) === today)
    .reduce((sum, s) => sum + s.newWords, 0);
}

/** New words of the sessions that started on the local day `firstDay` (YYYY-MM-DD) or later. */
export function newWordsSince(
  sessions: readonly SessionRecord[],
  firstDay: string,
  offsetMinutes = 0,
): number {
  return sessions
    .filter((s) => localDate(s.startedAt, offsetMinutes) >= firstDay)
    .reduce((sum, s) => sum + s.newWords, 0);
}

/**
 * Accuracy over all sessions with a result: each session counts by the number
 * of words in it (a session with no words counts as 1). null = no result yet.
 */
export function overallAccuracy(sessions: readonly SessionRecord[]): number | null {
  let weight = 0;
  let sum = 0;
  for (const s of sessions) {
    if (s.accuracy === null || !Number.isFinite(s.accuracy)) continue;
    const w = Math.max(1, s.newWords + s.reviewedWords);
    weight += w;
    sum += s.accuracy * w;
  }
  return weight === 0 ? null : sum / weight;
}
