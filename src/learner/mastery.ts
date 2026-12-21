/**
 * Word mastery states and colour levels. Pure functions. `now` always comes in.
 * Rules: design/PLAN.md "Word mastery states". All numbers are starting values to tune.
 *
 * | State    | Rule                                                        |
 * | -------- | ----------------------------------------------------------- |
 * | new      | No progress row, or met with no rating yet                  |
 * | learning | Effective stability less than 7 days                        |
 * | known    | Effective stability 7 days or more, less than 21            |
 * | mastered | Effective stability 21 days or more                         |
 * | fading   | Rated, and the review is overdue by more than 1 day         |
 *
 * Decisions:
 * - "Effective stability" = FSRS stability, lowered a little by lookups (see srs.ts).
 * - Fading starts after a grace time of 1 day. A word that became due one minute ago,
 *   in the middle of a session, does not lose its colour.
 * - Fading wins over learning, known and mastered. `stabilityState` gives the state
 *   under the fading.
 * - Zone unlock (`knownShare`): a fading word still counts when its stability is Known
 *   or Mastered. Reason: "no punishment". A missed week must not close a door that the
 *   player already earned. The stability is still the proof of learning.
 * - Village colour (`villageColourLevel`): fading words do NOT count. The village shows
 *   what needs a review. One review session brings the colour back.
 */
import type { MasteryState, WordProgress } from '@/engine/contracts';
import type { WordId } from '@/content/schema';
import { effectiveStability, reviewCount } from './srs';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Stability (days) from which a word is Known. */
export const KNOWN_MIN_STABILITY_DAYS = 7;
/** Stability (days) from which a word is Mastered. */
export const MASTERED_MIN_STABILITY_DAYS = 21;
/** A review must be overdue by MORE than this before the word fades. */
export const FADING_GRACE_DAYS = 1;
/** Days (after the grace time) for a fading word to reach the lowest colour. */
export const FADING_DRAIN_DAYS = 30;

/** Colour level of each state, 0 (grey with an outline) to 1 (full colour). */
export const COLOUR_LEVEL = {
  new: 0,
  learning: 0.4,
  known: 1,
  mastered: 1,
  /** A fading word never goes below this: it stays different from a new word. */
  fadingFloor: 0.15,
} as const;

export type ProgressLookup =
  ReadonlyMap<WordId, WordProgress> | Readonly<Record<WordId, WordProgress | undefined>>;

export function indexProgress(all: readonly WordProgress[]): Map<WordId, WordProgress> {
  return new Map(all.map((p) => [p.wordId, p]));
}

function find(progressByWord: ProgressLookup, wordId: WordId): WordProgress | undefined {
  if (progressByWord instanceof Map) return progressByWord.get(wordId) as WordProgress | undefined;
  const record = progressByWord as Readonly<Record<WordId, WordProgress | undefined>>;
  return Object.hasOwn(record, wordId) ? record[wordId] : undefined;
}

/** Days after the grace time. 0 or less = not fading. */
function fadingDays(progress: WordProgress, now: Date): number {
  const overdueMs = now.getTime() - new Date(progress.dueAt).getTime();
  return overdueMs / DAY_MS - FADING_GRACE_DAYS;
}

/** The state from stability only. It ignores an overdue review. */
export function stabilityState(
  progress: WordProgress | undefined,
): Exclude<MasteryState, 'fading'> {
  if (!progress || reviewCount(progress) === 0) return 'new';
  const stability = effectiveStability(progress);
  if (stability >= MASTERED_MIN_STABILITY_DAYS) return 'mastered';
  if (stability >= KNOWN_MIN_STABILITY_DAYS) return 'known';
  return 'learning';
}

export function masteryState(progress: WordProgress | undefined, now: Date): MasteryState {
  const base = stabilityState(progress);
  if (!progress || base === 'new') return 'new';
  return fadingDays(progress, now) > 0 ? 'fading' : base;
}

/** How much colour the word's object has in the scene: 0 to 1. */
export function colourLevel(progress: WordProgress | undefined, now: Date): number {
  const base = stabilityState(progress);
  const full = COLOUR_LEVEL[base];
  if (!progress || base === 'new') return full;
  const days = fadingDays(progress, now);
  if (days <= 0) return full;
  const drained = Math.min(days / FADING_DRAIN_DAYS, 1);
  return full - (full - Math.min(full, COLOUR_LEVEL.fadingFloor)) * drained;
}

export interface KnownShareOptions {
  /** Count fading words whose stability is Known or Mastered. Default: true. */
  countFading?: boolean;
}

/** Share (0–1) of the words that are Known or Mastered. An empty list gives 0. */
export function knownShare(
  wordIds: readonly WordId[],
  progressByWord: ProgressLookup,
  now: Date,
  options: KnownShareOptions = {},
): number {
  const countFading = options.countFading ?? true;
  const unique = [...new Set(wordIds)];
  if (unique.length === 0) return 0;
  let known = 0;
  for (const wordId of unique) {
    const progress = find(progressByWord, wordId);
    const state = countFading ? stabilityState(progress) : masteryState(progress, now);
    if (state === 'known' || state === 'mastered') known += 1;
  }
  return known / unique.length;
}

/** Colour of the whole village: share of the zone's core words Known or Mastered and not fading. */
export function villageColourLevel(
  coreWordIds: readonly WordId[],
  progressByWord: ProgressLookup,
  now: Date,
): number {
  return knownShare(coreWordIds, progressByWord, now, { countFading: false });
}
