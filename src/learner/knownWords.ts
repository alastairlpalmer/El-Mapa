/**
 * The words that the player knows, as Spanish forms (Phase 4).
 *
 * The writing feedback sends this list to the model, so that a character's
 * reply uses only these words plus at most 2 new words.
 */
import type { WordId } from '@/content/schema';
import type { WordProgress } from '@/engine/contracts';

export interface WordForms {
  es: string;
  alternatives?: readonly string[];
}

/** A word counts as known when it has progress (the player met it). Sorted, no repeats. */
export function knownSpanishForms(
  progress: Readonly<Record<WordId, WordProgress>>,
  words: ReadonlyMap<WordId, WordForms>,
): string[] {
  const forms = new Set<string>();
  for (const id of Object.keys(progress)) {
    const word = words.get(id);
    if (word === undefined) continue;
    forms.add(word.es);
    for (const alt of word.alternatives ?? []) forms.add(alt);
  }
  return [...forms].sort((a, b) => a.localeCompare(b, 'es'));
}
