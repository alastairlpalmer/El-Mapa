/**
 * Desafío (challenge replays): a finished quest played again, harder. Pure functions.
 * This gives long play: every quest the player finished is a new test with less help.
 *
 * All Spanish comes from the quest and from content/challenge/challenge.json. This file
 * holds only the rules of the change.
 *
 * | Step                                       | In the challenge                          |
 * | ------------------------------------------ | ----------------------------------------- |
 * | build_sentence (word tiles)                | the whole sentence, typed (a fill_gap)    |
 * | listen_choose, sound only, short line      | type what you hear (a listen_type)        |
 * | a setting (name, form of address)          | left out: it is already set               |
 * | the summary                                | the challenge summary                     |
 * | all other steps                            | the same                                  |
 *
 * - No word cards (`introduces`), no written hints, no rewards, no new words.
 * - Every task counts for the result (no `check` marks). The pass mark is higher.
 * - Step ids do not change.
 * - A step whose answer has a placeholder ("{playerName}") does not change.
 * - The store saves the best result as stars. A challenge is never quest progress.
 */
import type { ChallengeFile, Quest, Step } from '@/content/schema';

/** The end of a challenge quest id: "z1.q1-plaza" + ".desafio". */
export const CHALLENGE_SUFFIX = '.desafio';
/** Share of correct answers to pass a challenge. */
export const CHALLENGE_PASS = 0.8;
/** Longest line (in words) that a listening choice changes into a dictation. */
export const CHALLENGE_MAX_DICTATION_WORDS = 10;

/** Accuracy for 1, 2 and 3 stars. */
export const STAR_LEVELS = [0.7, 0.85, 0.95] as const;

export type Stars = 0 | 1 | 2 | 3;

export function challengeId(questId: string): string {
  return `${questId}${CHALLENGE_SUFFIX}`;
}

export function isChallengeQuest(questId: string): boolean {
  return questId.endsWith(CHALLENGE_SUFFIX);
}

/** The id of the written quest behind a challenge. Other ids come back as they are. */
export function baseQuestId(questId: string): string {
  return isChallengeQuest(questId) ? questId.slice(0, -CHALLENGE_SUFFIX.length) : questId;
}

export function challengeStars(accuracy: number): Stars {
  let stars: Stars = 0;
  STAR_LEVELS.forEach((level, i) => {
    if (accuracy >= level) stars = (i + 1) as Stars;
  });
  return stars;
}

type ChallengeText = Pick<ChallengeFile, 'instructions' | 'summary'>;

const hasPlaceholder = (texts: readonly string[]): boolean => texts.some((t) => t.includes('{'));

const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

/** One step of the challenge, or null when the challenge leaves it out. */
function changeStep(step: Step, text: ChallengeText): Step | null {
  if (step.kind === 'setting') return null;
  // Remove the help that the first play gives.
  const rest = { ...step };
  delete rest.introduces;
  if (rest.kind === 'summary') return { ...rest, en: text.summary };
  if (rest.kind !== 'task') return rest;
  const task = { ...rest };
  delete task.hint;
  delete task.check;

  if (task.type === 'build_sentence' && !hasPlaceholder(task.answer)) {
    return {
      kind: 'task',
      type: 'fill_gap',
      id: task.id,
      ...(task.scene === undefined ? {} : { scene: task.scene }),
      words: task.words,
      instruction: text.instructions.write.en,
      instructionEs: text.instructions.write.es,
      ...(task.prompt === undefined ? {} : { prompt: task.prompt }),
      text: '___',
      en: task.en,
      answer: task.answer,
    };
  }

  if (
    task.type === 'listen_choose' &&
    task.prompt.audioOnly === true &&
    !hasPlaceholder([task.prompt.es]) &&
    wordCount(task.prompt.es) <= CHALLENGE_MAX_DICTATION_WORDS
  ) {
    return {
      kind: 'task',
      type: 'listen_type',
      id: task.id,
      ...(task.scene === undefined ? {} : { scene: task.scene }),
      words: task.words,
      instruction: text.instructions.listen.en,
      instructionEs: text.instructions.listen.es,
      prompt: task.prompt,
      answer: [task.prompt.es],
    };
  }

  return task;
}

/** The harder copy of a finished quest. */
export function buildChallengeQuest(quest: Quest, text: ChallengeText): Quest {
  const steps = quest.steps.map((step) => changeStep(step, text)).filter((s) => s !== null);
  return {
    ...quest,
    id: challengeId(quest.id),
    newWords: [],
    rewards: [],
    passAccuracy: CHALLENGE_PASS,
    steps,
  };
}
