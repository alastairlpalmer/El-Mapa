/**
 * El Pozo de los Ecos (the well of echoes): the dictation game of PLAN "Game mechanics"
 * (listening). The player hears a word or a whole line, then types it. Pure functions.
 *
 * All Spanish comes from the words and the quests in content/. The title comes from
 * content/echo/echo.json. This file holds only English instructions and the shape.
 *
 * - Words: met words that have a voice file, the weakest first. Their dates change.
 * - Lines: short lines that a character said in a finished quest, with only met words
 *   and a voice file of that character. They change no dates: a line tests the ear.
 * - The lines play in the voice of the character who said them. Words play in the
 *   narrator's voice, from the old radio, as in the daily review.
 * - The round needs a Spanish voice file for each item. With too few items, no round.
 */
import type { Localized, Quest, Step, Word, WordId } from '@/content/schema';
import type { WordProgress } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';
import { ECHO_QUEST_ID, REVIEW_SPEAKER } from './review';

/** Words in one round. */
export const ECHO_WORDS = 5;
/** Lines in one round. */
export const ECHO_LINES = 3;
/** Fewer items than this: no round. */
export const ECHO_MIN_ITEMS = 4;
/** Longer lines are too long to type from the ear. */
export const ECHO_MAX_LINE_WORDS = 8;
const ECHO_SCENE = 'casa.hall';

export const ECHO_TEXT = {
  word: 'Listen to the echo. Type the word.',
  line: 'Listen to the echo. Type what you hear.',
  summary: 'The well is quiet again. Your ear is getting stronger.',
} as const;

export interface EchoInput {
  progress: readonly WordProgress[];
  words: ReadonlyMap<WordId, Word>;
  /** Quests that the player finished. Their lines come back as echoes. */
  finished: readonly Quest[];
  /** True when a voice file exists for this text in this voice ('' = the narrator). */
  hasAudio: (speaker: string, text: string) => boolean;
  /** The name of the game, from content/echo/echo.json. */
  title: Localized;
  /** It changes the order. The same seed gives the same round. */
  seed?: number;
}

type LineStep = Extract<Step, { kind: 'line' }>;

function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** The weakest met words with a voice file, in a seeded order. Each echo makes a word
 * stronger, so the next round hears other words. */
export function echoWordIds(input: EchoInput): WordId[] {
  const pool = input.progress
    .filter((p) => {
      const word = input.words.get(p.wordId);
      return word !== undefined && input.hasAudio('', word.es);
    })
    .sort((a, b) => a.stability - b.stability || a.wordId.localeCompare(b.wordId))
    .slice(0, ECHO_WORDS)
    .map((p) => p.wordId);
  return seededShuffle(pool, `echo:${input.seed ?? 0}:words`);
}

/** Short lines of finished quests: only met words, a voice file, no placeholder. */
export function echoLines(input: EchoInput): LineStep[] {
  const met = new Set(input.progress.map((p) => p.wordId));
  const seen = new Set<string>();
  const lines: LineStep[] = [];
  for (const quest of input.finished) {
    for (const step of quest.steps) {
      if (step.kind !== 'line' || seen.has(step.es)) continue;
      if (/[{}]/.test(step.es) || wordCount(step.es) > ECHO_MAX_LINE_WORDS) continue;
      if (!(step.words ?? []).every((id) => met.has(id))) continue;
      if (!input.hasAudio(step.speaker, step.es)) continue;
      seen.add(step.es);
      lines.push(step);
    }
  }
  return seededShuffle(lines, `echo:${input.seed ?? 0}:lines`).slice(0, ECHO_LINES);
}

/** Builds one round of the well of echoes, or null when there is too little to hear. */
export function buildEchoQuest(input: EchoInput): Quest | null {
  const words = echoWordIds(input).map((id) => input.words.get(id) as Word);
  const lines = echoLines(input);
  if (words.length + lines.length < ECHO_MIN_ITEMS) return null;

  type Draft = Omit<Extract<Step, { type: 'listen_type' }>, 'id'>;
  const fromWord = (word: Word): Draft => ({
    kind: 'task',
    type: 'listen_type',
    instruction: ECHO_TEXT.word,
    prompt: {
      speaker: REVIEW_SPEAKER,
      es: word.es,
      en: word.en,
      audioOnly: true,
      ...(word.audio ? { audio: word.audio } : {}),
    },
    answer: [word.es, ...(word.alternatives ?? [])],
    words: [word.id],
  });
  const fromLine = (line: LineStep): Draft => ({
    kind: 'task',
    type: 'listen_type',
    instruction: ECHO_TEXT.line,
    prompt: { speaker: line.speaker, es: line.es, en: line.en, audioOnly: true },
    answer: [line.es],
    words: [],
  });
  // Two words, then a line, and so on: the lines are harder, so they are spread out.
  const drafts: Draft[] = [];
  const w = words.map(fromWord);
  const l = lines.map(fromLine);
  while (w.length > 0 || l.length > 0) {
    drafts.push(...w.splice(0, 2));
    drafts.push(...l.splice(0, 1));
  }
  const steps = drafts.map((draft, i) => ({
    ...draft,
    id: `z1.echo.s${i + 1}`,
    ...(i === 0 ? { scene: ECHO_SCENE } : {}),
  })) as Step[];
  steps.push({ kind: 'summary', id: `z1.echo.s${steps.length + 1}`, en: ECHO_TEXT.summary });

  return {
    review: 'not_reviewed',
    id: ECHO_QUEST_ID,
    zone: 1,
    title: input.title,
    place: 'casa',
    requires: [],
    newWords: [],
    steps,
    passAccuracy: 0,
    rewards: [],
  };
}
