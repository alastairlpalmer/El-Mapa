/**
 * Pure helpers for lines and letters: templates, the text to speak, and
 * tap-to-see-meaning tokens. No Spanish text lives here; all of it comes
 * from content.
 */
import type { Gloss, Letter, Line, Word } from '@/content/schema';
import { renderEnglish, renderSpanish } from '@/content/template';
import type { RenderValues, WordLookup } from './tasks';

/** Value for the `lang` attribute of Spanish text. */
export const SPANISH_LANG = 'es';
/** Voice to ask for in speech synthesis and speech recognition (Castilian). */
export const SPANISH_VOICE_LANG = 'es-ES';

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

/** One word of a line. The UI shows `lead + text + trail`; only `text` is the button. */
export interface WordToken {
  /** The word, with no punctuation around it. */
  text: string;
  /** Punctuation before the word (an opening question mark, a quote). */
  lead: string;
  /** Punctuation after the word. */
  trail: string;
  /** Set when the token has a meaning to show. */
  meaning?: TokenMeaning;
}

export interface TokenMeaning {
  /** Tokens with the same chunk number belong to one phrase. A tap marks them all. */
  chunk: number;
  /** The full phrase as the content gives it. */
  phrase: string;
  en: string;
  /** Vocabulary word, if any. A tap is then a lookup. */
  wordId?: string;
}

/** A phrase that can be found in a line. */
export interface TokenSource {
  phrase: string;
  en: string;
  wordId?: string;
}

const LEAD = /^[¿¡"'“‘«([—–-]+/u;
const TRAIL = /[.,;:!?…"'”’»)\]—–-]+$/u;

interface RawToken {
  text: string;
  lead: string;
  trail: string;
  key: string;
}

function splitTokens(text: string): RawToken[] {
  const out: RawToken[] = [];
  for (const piece of text.trim().split(/\s+/)) {
    if (piece === '') continue;
    const lead = LEAD.exec(piece)?.[0] ?? '';
    const rest = piece.slice(lead.length);
    const trail = TRAIL.exec(rest)?.[0] ?? '';
    const core = rest.slice(0, rest.length - trail.length);
    out.push({ text: core, lead, trail, key: core.toLocaleLowerCase('es') });
  }
  return out;
}

function phraseKeys(phrase: string): string[] {
  return splitTokens(phrase)
    .map((token) => token.key)
    .filter((key) => key !== '');
}

/**
 * Phrases for vocabulary words: the Spanish text, each alternative, and for a
 * noun also the noun with no article (so the word is found after another
 * article in a line).
 */
export function wordSources(words: readonly Word[]): TokenSource[] {
  const out: TokenSource[] = [];
  for (const word of words) {
    const phrases = [word.es, ...(word.alternatives ?? [])];
    if (word.partOfSpeech === 'noun') {
      const parts = word.es.split(/\s+/);
      if (parts.length > 1) phrases.push(parts.slice(1).join(' '));
    }
    for (const phrase of phrases) out.push({ phrase, en: word.en, wordId: word.id });
  }
  return out;
}

/** Phrases for the glosses of a letter. */
export function glossSources(glosses: readonly Gloss[]): TokenSource[] {
  return glosses.map((gloss) => ({
    phrase: gloss.text,
    en: gloss.en,
    ...(gloss.word === undefined ? {} : { wordId: gloss.word }),
  }));
}

/**
 * Splits rendered Spanish text into word tokens and links each token to the
 * longest source phrase that starts there. Capitals are ignored. A phrase does
 * not go across punctuation.
 */
export function tokenize(text: string, sources: readonly TokenSource[] = []): WordToken[] {
  const raw = splitTokens(text);
  const candidates = sources
    .map((source) => ({ source, keys: phraseKeys(source.phrase) }))
    .filter((candidate) => candidate.keys.length > 0)
    .sort((a, b) => b.keys.length - a.keys.length);

  const tokens: WordToken[] = raw.map(({ text: word, lead, trail }) => ({
    text: word,
    lead,
    trail,
  }));
  let chunk = 0;
  let i = 0;
  while (i < raw.length) {
    const match = candidates.find(({ keys }) =>
      keys.every((key, offset) => {
        const token = raw[i + offset];
        if (token === undefined || token.key !== key) return false;
        if (offset > 0 && token.lead !== '') return false;
        return offset === keys.length - 1 || token.trail === '';
      }),
    );
    if (match === undefined) {
      i += 1;
      continue;
    }
    const meaning: TokenMeaning = {
      chunk,
      phrase: match.source.phrase,
      en: match.source.en,
      ...(match.source.wordId === undefined ? {} : { wordId: match.source.wordId }),
    };
    for (let offset = 0; offset < match.keys.length; offset += 1) {
      const token = tokens[i + offset];
      if (token !== undefined) token.meaning = meaning;
    }
    chunk += 1;
    i += match.keys.length;
  }
  return tokens;
}

/** The word ids that a list of tokens links to, each one time. */
export function tokenWordIds(tokens: readonly WordToken[]): string[] {
  const ids = tokens.flatMap((token) => token.meaning?.wordId ?? []);
  return [...new Set(ids)];
}

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

/** The text to give to the voice: the Spanish line with templates filled. */
export function speakText(es: string, values: RenderValues): string {
  return renderSpanish(es, values);
}

export interface RenderedLine {
  /** Character id. */
  speaker: string;
  /** Spanish text with templates filled. */
  es: string;
  en: string;
  lang: typeof SPANISH_LANG;
  /** The text for the voice. Use it for audio-only lines too. */
  speak: string;
  /** Voice file, if the content has one. */
  audio?: string;
  audioOnly: boolean;
  tokens: WordToken[];
}

/** Renders a line and links its words to the given vocabulary words. */
export function renderLine(
  line: Line,
  values: RenderValues,
  words: readonly Word[] = [],
): RenderedLine {
  const es = renderSpanish(line.es, values);
  return {
    speaker: line.speaker,
    es,
    en: renderEnglish(line.en, { playerName: values.playerName }),
    lang: SPANISH_LANG,
    speak: es,
    ...(line.audio === undefined ? {} : { audio: line.audio }),
    audioOnly: line.audioOnly === true,
    tokens: tokenize(es, wordSources(words)),
  };
}

/** Looks up word ids and drops the ids that the content does not have. */
export function wordsById(ids: readonly string[], words: WordLookup): Word[] {
  return ids.flatMap((id) => words.get(id) ?? []);
}

// ---------------------------------------------------------------------------
// Letters
// ---------------------------------------------------------------------------

export interface RenderedLetterLine {
  es: string;
  en: string;
  speak: string;
  tokens: WordToken[];
  /** Vocabulary words in this line. */
  wordIds: string[];
}

export interface RenderedLetter {
  id: string;
  /** Character id of the writer. */
  from: string;
  title: { en: string; es?: string };
  lang: typeof SPANISH_LANG;
  audio?: string;
  lines: RenderedLetterLine[];
  /** The full letter for the voice. */
  speak: string;
}

/** Renders a letter line by line. Each word with a gloss can be tapped. */
export function renderLetter(letter: Letter, values: RenderValues): RenderedLetter {
  const sources = glossSources(letter.glosses);
  const lines = letter.lines.map((line) => {
    const es = renderSpanish(line.es, values);
    const tokens = tokenize(es, sources);
    return {
      es,
      en: renderEnglish(line.en, { playerName: values.playerName }),
      speak: es,
      tokens,
      wordIds: tokenWordIds(tokens),
    };
  });
  return {
    id: letter.id,
    from: letter.from,
    title: {
      en: renderEnglish(letter.title.en, { playerName: values.playerName }),
      ...(letter.title.es === undefined ? {} : { es: renderSpanish(letter.title.es, values) }),
    },
    lang: SPANISH_LANG,
    ...(letter.audio === undefined ? {} : { audio: letter.audio }),
    lines,
    speak: lines.map((line) => line.speak).join('\n'),
  };
}
