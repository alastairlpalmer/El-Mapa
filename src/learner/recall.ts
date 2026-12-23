/**
 * The recall round: a few new words of a quest come back from memory, just before
 * its summary. Pure functions. It works for every zone, with no extra content.
 *
 * Why: most tasks ask the player to recognise a word (hear it, choose the meaning),
 * often right after its card. To produce the word some minutes later teaches more.
 *
 * - Only words that no task of the quest asks the player to produce.
 * - The words with the least practice come first, at most `RECALL_MAX_WORDS`.
 * - The order is the order of the quest, so each word had time to fade a little.
 * - The round does not count for the quest's pass accuracy. A quest with no final
 *   check (the Prologue) counts every task, so it gets no round.
 */
import type { FillGapTask, Quest, Word, WordId } from '@/content/schema';
import { practisedWords } from '@/content/validate';
import { foldAccents, normalizeAnswer, stripArticle } from '@/services/answerChecker';

export const RECALL_MAX_WORDS = 6;
export const RECALL_INSTRUCTION = 'From memory: say or write this in Spanish.';

const fold = (text: string): string => foldAccents(normalizeAnswer(text));

/** `part` is in `text` as whole words. */
export function holds(text: string, part: string): boolean {
  return part !== '' && ` ${text} `.includes(` ${part} `);
}

/** The words that the player must write or say from memory in this quest. */
export function producedWordIds(
  quest: Quest,
  words: ReadonlyMap<WordId, Word>,
): ReadonlySet<WordId> {
  const produced = new Set<WordId>();
  for (const step of quest.steps) {
    if (step.kind !== 'task') continue;
    if (step.type === 'name_object') produced.add(step.word);
    if (step.type !== 'fill_gap' && step.type !== 'build_sentence') continue;
    const answer = fold(step.answer[0] ?? '');
    for (const id of step.words) {
      const word = words.get(id);
      if (word && holds(answer, stripArticle(fold(word.es)) ?? fold(word.es))) produced.add(id);
    }
  }
  return produced;
}

/** The words of the recall round, in the order of the quest. */
export function recallWordIds(quest: Quest, words: ReadonlyMap<WordId, Word>): WordId[] {
  const produced = producedWordIds(quest, words);
  const practice = new Map<WordId, number>();
  for (const step of quest.steps) {
    if (step.kind !== 'task') continue;
    for (const id of practisedWords(step)) practice.set(id, (practice.get(id) ?? 0) + 1);
  }
  const place = new Map(quest.newWords.map((id, index) => [id, index]));
  const byPlace = (a: WordId, b: WordId) => (place.get(a) ?? 0) - (place.get(b) ?? 0);
  // Small words ("in", "a", "and") are better in a sentence: they give way to the others.
  const need = (id: WordId) =>
    (practice.get(id) ?? 0) + (words.get(id)?.partOfSpeech === 'other' ? 0.5 : 0);
  return [...place.keys()]
    .filter((id) => words.has(id) && !produced.has(id))
    .sort((a, b) => need(a) - need(b) || byPlace(a, b))
    .slice(0, RECALL_MAX_WORDS)
    .sort(byPlace);
}

/** The quest with its recall round. The same quest always gives the same round. */
export function withRecall(quest: Quest, words: ReadonlyMap<WordId, Word>): Quest {
  const end = quest.steps.findIndex((step) => step.kind === 'summary');
  const hasCheck = quest.steps.some((step) => step.kind === 'task' && step.check === true);
  if (end < 0 || !hasCheck) return quest;
  const round = recallWordIds(quest, words).map((id, index): FillGapTask => {
    const word = words.get(id) as Word;
    return {
      kind: 'task',
      type: 'fill_gap',
      // One stop on the ink path: `s900` is after every step of a quest.
      id: `${quest.id}.s900.${index + 1}`,
      instruction: RECALL_INSTRUCTION,
      text: '___',
      en: word.en,
      answer: [word.es, ...(word.alternatives ?? [])],
      words: [id],
    };
  });
  if (round.length === 0) return quest;
  return { ...quest, steps: [...quest.steps.slice(0, end), ...round, ...quest.steps.slice(end)] };
}
