import { describe, expect, it } from 'vitest';
import type { Letter, Word } from '@/content/schema';
import {
  glossSources,
  renderLetter,
  renderLine,
  SPANISH_LANG,
  SPANISH_VOICE_LANG,
  speakText,
  tokenize,
  tokenWordIds,
  wordSources,
  wordsById,
} from '@/engine/dialogue';

// Test data only. Real game text lives in content/.
function word(slug: string, es: string, extra: Partial<Word> = {}): Word {
  return {
    id: `z1.${slug}`,
    es,
    en: slug,
    partOfSpeech: 'other',
    zone: 1,
    tags: [],
    core: true,
    ...extra,
  };
}
const carta = word('la-carta', 'la carta', { partOfSpeech: 'noun', gender: 'f' });
const paraTi = word('para-ti', 'para ti', { partOfSpeech: 'chunk' });
const hola = word('hola', 'hola', { alternatives: ['buenas'] });
const values = { playerName: 'Alex', addressForm: 'f' as const };

const letter: Letter = {
  review: 'not_reviewed',
  id: 'z1.letter-test',
  zone: 1,
  from: 'rosa',
  title: { en: 'A letter for {playerName}' },
  lines: [
    { es: 'Hola, {g:querido|querida} {playerName}:', en: 'Hello, dear {playerName}:' },
    { es: 'La carta es para ti.', en: 'The letter is for you.' },
  ],
  glosses: [
    { text: 'Hola', en: 'hello', word: hola.id },
    { text: 'querido', en: 'dear (to a man)' },
    { text: 'querida', en: 'dear (to a woman)' },
    { text: 'La carta', en: 'the letter', word: carta.id },
    { text: 'para ti', en: 'for you', word: paraTi.id },
  ],
};

describe('tokenize', () => {
  it('keeps punctuation outside the token', () => {
    const tokens = tokenize('¡Hola, Alex! ¿Qué tal?');
    expect(tokens.map((t) => t.text)).toEqual(['Hola', 'Alex', 'Qué', 'tal']);
    expect(tokens.map((t) => t.lead)).toEqual(['¡', '', '¿', '']);
    expect(tokens.map((t) => t.trail)).toEqual([',', '!', '', '?']);
    expect(tokens.map((t) => `${t.lead}${t.text}${t.trail}`).join(' ')).toBe(
      '¡Hola, Alex! ¿Qué tal?',
    );
  });

  it('links words and chunks to word ids, with no regard to capitals', () => {
    const tokens = tokenize('Una carta para ti.', wordSources([carta, paraTi]));
    expect(tokens.map((t) => t.meaning?.wordId)).toEqual([
      undefined,
      carta.id,
      paraTi.id,
      paraTi.id,
    ]);
    // "para" and "ti" are one chunk; "carta" is a different one.
    expect(tokens[2]?.meaning?.chunk).toBe(tokens[3]?.meaning?.chunk);
    expect(tokens[1]?.meaning?.chunk).not.toBe(tokens[2]?.meaning?.chunk);
    expect(tokens[2]?.meaning?.en).toBe(paraTi.en);
    expect(tokenWordIds(tokens)).toEqual([carta.id, paraTi.id]);
  });

  it('prefers the longest phrase and uses alternatives', () => {
    const tokens = tokenize('La carta. Buenas.', wordSources([carta, hola]));
    expect(tokens.map((t) => t.meaning?.phrase)).toEqual(['la carta', 'la carta', 'buenas']);
  });

  it('does not join a phrase across punctuation', () => {
    const tokens = tokenize('Para, ti.', wordSources([paraTi]));
    expect(tokens.every((t) => t.meaning === undefined)).toBe(true);
  });
});

describe('lines', () => {
  it('renders templates, the voice text and the language', () => {
    const line = renderLine(
      {
        speaker: 'tomas',
        es: '{g:Bienvenido|Bienvenida}, {playerName}.',
        en: 'Welcome, {playerName}.',
      },
      values,
    );
    expect(line.es).toBe('Bienvenida, Alex.');
    expect(line.en).toBe('Welcome, Alex.');
    expect(line.speak).toBe(line.es);
    expect(line.lang).toBe(SPANISH_LANG);
    expect(line.audioOnly).toBe(false);
    expect(SPANISH_VOICE_LANG).toBe('es-ES');
  });

  it('gives the voice text for an audio-only line too', () => {
    const line = renderLine(
      { speaker: 'radio', es: 'Hola.', en: 'Hello.', audioOnly: true },
      values,
      [hola],
    );
    expect(line.audioOnly).toBe(true);
    expect(line.speak).toBe('Hola.');
    expect(tokenWordIds(line.tokens)).toEqual([hola.id]);
    expect(speakText('{g:Querido|Querida} {playerName}', { ...values, addressForm: 'm' })).toBe(
      'Querido Alex',
    );
  });

  it('wordsById drops ids that the content does not have', () => {
    const lookup = new Map([[hola.id, hola]]);
    expect(wordsById([hola.id, 'z1.nada'], lookup)).toEqual([hola]);
  });
});

describe('letters', () => {
  it('renders each line with tappable glosses', () => {
    const rendered = renderLetter(letter, values);
    expect(rendered.title.en).toBe('A letter for Alex');
    expect(rendered.lines.map((l) => l.es)).toEqual([
      'Hola, querida Alex:',
      'La carta es para ti.',
    ]);
    expect(rendered.lines[0]?.en).toBe('Hello, dear Alex:');
    const first = rendered.lines[0]?.tokens ?? [];
    expect(first.map((t) => t.meaning?.en)).toEqual(['hello', 'dear (to a woman)', undefined]);
    expect(first[1]?.meaning?.wordId).toBeUndefined();
    expect(rendered.lines.map((l) => l.wordIds)).toEqual([[hola.id], [carta.id, paraTi.id]]);
    expect(rendered.speak).toBe('Hola, querida Alex:\nLa carta es para ti.');
  });

  it('uses the other form of address', () => {
    const rendered = renderLetter(letter, { ...values, addressForm: 'm' });
    expect(rendered.lines[0]?.tokens[1]?.meaning?.en).toBe('dear (to a man)');
    expect(glossSources(letter.glosses)).toHaveLength(5);
  });
});
