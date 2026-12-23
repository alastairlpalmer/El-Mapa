/**
 * Answer checker. Pure functions, no state.
 * Rules: design/PLAN.md "Answer checker rules" and UX decision D21.
 *
 * Order of the checks (the first rule that matches any accepted answer wins):
 *
 * | Step | Typed, zone 1                          | Typed, zone 2+      | Speech    |
 * | ---- | -------------------------------------- | ------------------- | --------- |
 * | 1    | exact match → correct                  | same                | same      |
 * | 2    | accent slip → note `missing_accent`    | almost              | correct   |
 * | 3    | no article → note `missing_article`    | same                | correct   |
 * | 4    | no article + accent slip → note        | almost              | correct   |
 * |      | `missing_accent` (see below)           |                     |           |
 * | 5    | wrong article → almost                 | same (rest exact)   | almost    |
 * | 6    | one wrong letter, word of 5+ → almost  | same (accents count)| correct   |
 * | 7    | —                                      | —                   | 2 edits in an answer of 10+ letters → correct |
 * | 8    | wrong                                  | wrong               | wrong     |
 *
 * Decisions:
 * - "Exact" ignores capitals, outer and repeated spaces, and punctuation.
 * - An accent slip is a missing, extra or wrong accent mark on a vowel (acute, grave,
 *   circumflex, diaeresis). The tilde of the letter ene is NOT an accent: it is a letter.
 * - No article + accent slip gives ONE note: `missing_accent`. Reason: the accent slip
 *   becomes "almost" from zone 2, so the player must learn it first. `expected` shows
 *   the full form with the article in both cases.
 * - "One wrong letter" = one substitution, one missing letter, one extra letter, or two
 *   adjacent letters swapped. The word count must be the same, one word only may differ,
 *   and the accepted word must have 5 letters or more. In zone 1 accents are ignored for
 *   this test. In zone 2+ they count as letters.
 * - Speech: accents never count. The distance is measured on the whole answer.
 *   1 edit is accepted for answers of 5+ letters, 2 edits for 10+ letters
 *   (spaces are not letters). Digits against number words are out of scope.
 * - An empty input (or punctuation only) is always `wrong`.
 * - The accepted value `{playerName}` accepts any input that holds a letter or a digit.
 */
import type { CheckAnswer, CheckOptions, CheckResult } from '@/engine/contracts';

/** Accepted value for a gap that takes the player's name. */
export const PLAYER_NAME_TOKEN = '{playerName}';

/** Typed: the word with the wrong letter needs this many letters for "almost". */
export const ALMOST_MIN_WORD_LETTERS = 5;
/** Speech: 1 edit is accepted from this many letters. */
export const SPEECH_ONE_EDIT_MIN_LETTERS = 5;
/** Speech: 2 edits are accepted from this many letters. */
export const SPEECH_TWO_EDITS_MIN_LETTERS = 10;

/** Language rule data (not content): the articles that UX decision D21 is about. */
const ARTICLES: ReadonlySet<string> = new Set([
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'unos',
  'unas',
]);

const PUNCTUATION = /[¿¡.,!?;:"'«»“”‘’…()]/g;
/** Combining grave, acute, circumflex and diaeresis. Not the tilde (U+0303). */
const ACCENT_MARKS = /[\u0300\u0301\u0302\u0308]/g;

/** Lower case, NFC, no punctuation, single inner spaces, no outer spaces. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFC')
    .toLocaleLowerCase('es')
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Removes accent marks from vowels. Keeps the tilde letter. */
export function foldAccents(text: string): string {
  return text.normalize('NFD').replace(ACCENT_MARKS, '').normalize('NFC');
}

/** "article noun…" → "noun…". Returns null when the text does not start with an article. */
export function stripArticle(normalized: string): string | null {
  const space = normalized.indexOf(' ');
  if (space < 0) return null;
  return ARTICLES.has(normalized.slice(0, space)) ? normalized.slice(space + 1) : null;
}

/**
 * Edit distance where one substitution, one insertion, one deletion or one swap of
 * two adjacent letters costs 1 (optimal string alignment).
 */
export function editDistance(a: string, b: string): number {
  const s = Array.from(a);
  const t = Array.from(b);
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const row: number[] = [i];
    for (let j = 1; j <= t.length; j++) {
      const same = s[i - 1] === t[j - 1];
      let best = Math.min(
        (prev[j] ?? Infinity) + 1,
        (row[j - 1] ?? Infinity) + 1,
        (prev[j - 1] ?? Infinity) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        best = Math.min(best, (prev2[j - 2] ?? Infinity) + 1);
      }
      row.push(best);
    }
    prev2 = prev;
    prev = row;
  }
  return prev[t.length] ?? 0;
}

interface Candidate {
  original: string;
  /** Normalized. */
  full: string;
  /** Normalized without its article, or null. */
  bare: string | null;
}

function letterCount(text: string): number {
  return Array.from(text.replace(/ /g, '')).length;
}

/** True when `input` is `target` with one wrong letter in one word of 5+ letters. */
function oneWrongLetter(input: string, target: string): boolean {
  const a = input.split(' ');
  const b = target.split(' ');
  if (a.length !== b.length) return false;
  let errors = 0;
  for (let i = 0; i < b.length; i++) {
    const typed = a[i] ?? '';
    const wanted = b[i] ?? '';
    if (typed === wanted) continue;
    if (Array.from(wanted).length < ALMOST_MIN_WORD_LETTERS) return false;
    if (editDistance(typed, wanted) !== 1) return false;
    errors += 1;
  }
  return errors === 1;
}

function speechClose(input: string, target: string): boolean {
  const letters = letterCount(target);
  const distance = editDistance(input, target);
  if (distance <= 1) return letters >= SPEECH_ONE_EDIT_MIN_LETTERS;
  if (distance <= 2) return letters >= SPEECH_TWO_EDITS_MIN_LETTERS;
  return false;
}

function nearest(input: string, candidates: Candidate[]): string {
  const folded = foldAccents(input);
  let best = candidates[0]?.original ?? '';
  let bestDistance = Infinity;
  for (const c of candidates) {
    const forms = c.bare === null ? [c.full] : [c.full, c.bare];
    for (const form of forms) {
      const d = editDistance(folded, foldAccents(form));
      if (d < bestDistance) {
        bestDistance = d;
        best = c.original;
      }
    }
  }
  return best;
}

export const checkAnswer: CheckAnswer = (
  input: string,
  accepted: string[],
  options: CheckOptions = {},
): CheckResult => {
  const speech = options.mode === 'speech';
  /** Zone 1 (typed) and speech forgive accents. */
  const zoneOne = (options.zone ?? 1) <= 1;
  const typed = normalizeAnswer(input);

  const candidates: Candidate[] = accepted
    .filter((a) => a !== PLAYER_NAME_TOKEN)
    .map((original) => {
      const full = normalizeAnswer(original);
      return { original, full, bare: stripArticle(full) };
    })
    .filter((c) => c.full !== '');

  if (typed === '') {
    return { verdict: 'wrong', expected: candidates[0]?.original ?? '' };
  }

  // Step 1: exact.
  for (const c of candidates) {
    if (typed === c.full) return { verdict: 'correct', expected: c.original };
  }
  if (accepted.includes(PLAYER_NAME_TOKEN) && /[\p{L}\p{N}]/u.test(typed)) {
    return { verdict: 'correct', expected: input.normalize('NFC').trim() };
  }

  const accentSlip = (expected: string): CheckResult => {
    if (speech) return { verdict: 'correct', expected };
    if (zoneOne) return { verdict: 'correct_with_note', note: 'missing_accent', expected };
    return { verdict: 'almost', expected };
  };
  const typedFolded = foldAccents(typed);

  // Step 2: accent slip.
  for (const c of candidates) {
    if (typedFolded === foldAccents(c.full)) return accentSlip(c.original);
  }
  // Step 3: no article.
  for (const c of candidates) {
    if (c.bare !== null && typed === c.bare) {
      return speech
        ? { verdict: 'correct', expected: c.original }
        : { verdict: 'correct_with_note', note: 'missing_article', expected: c.original };
    }
  }
  // Step 4: no article and an accent slip.
  for (const c of candidates) {
    if (c.bare !== null && typedFolded === foldAccents(c.bare)) return accentSlip(c.original);
  }

  // From here, accents count only for typed answers in zone 2+.
  const strict = !speech && !zoneOne;
  const form = (text: string): string => (strict ? text : foldAccents(text));
  const typedForm = form(typed);
  const typedBare = stripArticle(typed);

  // Step 5: wrong article.
  if (typedBare !== null) {
    for (const c of candidates) {
      if (c.bare !== null && form(typedBare) === form(c.bare)) {
        return { verdict: 'almost', expected: c.original };
      }
    }
  }

  // Steps 6 and 7: a small difference.
  for (const c of candidates) {
    const targets = c.bare === null ? [c.full] : [c.full, c.bare];
    for (const target of targets) {
      if (speech) {
        if (speechClose(typedForm, form(target)))
          return { verdict: 'correct', expected: c.original };
      } else if (oneWrongLetter(typedForm, form(target))) {
        return { verdict: 'almost', expected: c.original };
      }
    }
  }

  return { verdict: 'wrong', expected: nearest(typed, candidates) };
};
