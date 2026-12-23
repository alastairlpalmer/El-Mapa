/**
 * The daily review session (Phase 2). It turns the words that are due into a
 * short quest that the normal quest runner plays. Pure functions.
 *
 * All Spanish comes from the word data in content/. This file holds only
 * English instructions and the shape of the session.
 *
 * | Part      | Task                                     | Words                       |
 * | --------- | ---------------------------------------- | --------------------------- |
 * | Warm-up   | match_pairs (word to picture)            | up to 4 due words with art  |
 * | Main      | listen_type and fill_gap, one per word,  | every due word, up to the   |
 * |           | in turn                                  | limit                       |
 * | Summary   | "Your words are bright again."           |                             |
 *
 * listen_type = hear the word, type it (listening and spelling).
 * fill_gap with "___" only = see the English, write the Spanish (recall).
 */
import type { Quest, Step, Word, WordId } from '@/content/schema';
import type { WordProgress } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';
import { dueWords, reviewCount } from './srs';

/** The id of the review quest. It is never saved as quest progress. */
export const REVIEW_QUEST_ID = 'z1.review-daily';
/** Most words in one review session (about 3 to 5 minutes, PLAN "Daily play"). */
export const REVIEW_MAX_WORDS = 12;
/** The warm-up needs this many due words with a picture. */
export const MATCH_MIN_WORDS = 3;
export const MATCH_MAX_WORDS = 4;
/** The character who speaks the listening tasks: the old radio in the hall. */
export const REVIEW_SPEAKER = 'radio';
/**
 * A word that was met but never rated (a first meeting in a quest) waits this
 * long before it joins a review. Without the wait, a quest would end with a
 * review of the words that it just showed.
 */
export const UNRATED_WAIT_HOURS = 8;

export const REVIEW_TEXT = {
  title: 'Daily review',
  match: 'Match each word to its picture.',
  listen: 'Listen, then type what you hear.',
  recall: 'Write this in Spanish.',
  summary: 'Your words are bright again. Come back tomorrow.',
} as const;

export function isReviewQuest(questId: string): boolean {
  return questId === REVIEW_QUEST_ID;
}

/** The due words that the content knows, most overdue first. */
export function reviewWordIds(
  progress: readonly WordProgress[],
  words: ReadonlyMap<WordId, Word>,
  now: Date,
  limit = REVIEW_MAX_WORDS,
): WordId[] {
  const waitMs = UNRATED_WAIT_HOURS * 60 * 60 * 1000;
  return dueWords(progress, now)
    .filter((p) => words.has(p.wordId))
    .filter(
      (p) => reviewCount(p) > 0 || now.getTime() - new Date(p.updatedAt).getTime() >= waitMs,
    )
    .slice(0, limit)
    .map((p) => p.wordId);
}

/** The number of words that a review would hold now. */
export function reviewSize(
  progress: readonly WordProgress[],
  words: ReadonlyMap<WordId, Word>,
  now: Date,
): number {
  return reviewWordIds(progress, words, now).length;
}

/**
 * Builds the review quest, or null when no word is due.
 * `seed` changes the order; the same seed gives the same quest.
 */
export function buildReviewQuest(
  progress: readonly WordProgress[],
  words: ReadonlyMap<WordId, Word>,
  now: Date,
  seed = 0,
  limit = REVIEW_MAX_WORDS,
): Quest | null {
  const ids = reviewWordIds(progress, words, now, limit);
  if (ids.length === 0) return null;
  const due = seededShuffle(
    ids.map((id) => words.get(id) as Word),
    `review:${seed}`,
  );

  const steps: Step[] = [];
  let n = 0;
  const stepId = (): string => `z1.review.s${(n += 1)}`;

  const pictured = due.filter((word) => word.image !== undefined).slice(0, MATCH_MAX_WORDS);
  if (pictured.length >= MATCH_MIN_WORDS) {
    steps.push({
      kind: 'task',
      id: stepId(),
      type: 'match_pairs',
      instruction: REVIEW_TEXT.match,
      matchWith: 'image',
      pairs: pictured.map((word) => word.id),
      words: [],
      scene: 'casa.hall',
    });
  }

  due.forEach((word, index) => {
    const answers = [word.es, ...(word.alternatives ?? [])];
    if (index % 2 === 0) {
      steps.push({
        kind: 'task',
        id: stepId(),
        type: 'listen_type',
        instruction: REVIEW_TEXT.listen,
        prompt: {
          speaker: REVIEW_SPEAKER,
          es: word.es,
          en: word.en,
          audioOnly: true,
          ...(word.audio ? { audio: word.audio } : {}),
        },
        answer: answers,
        words: [word.id],
      });
    } else {
      steps.push({
        kind: 'task',
        id: stepId(),
        type: 'fill_gap',
        instruction: REVIEW_TEXT.recall,
        text: '___',
        en: word.en,
        answer: answers,
        words: [word.id],
      });
    }
  });

  steps.push({ kind: 'summary', id: stepId(), en: REVIEW_TEXT.summary });

  return {
    review: 'not_reviewed',
    id: REVIEW_QUEST_ID,
    zone: 1,
    title: { es: REVIEW_TEXT.title, en: REVIEW_TEXT.title },
    place: 'casa',
    requires: [],
    newWords: [],
    steps,
    passAccuracy: 0,
    rewards: [],
  };
}
