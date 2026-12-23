import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  buildUserMessage,
  checkRequest,
  checkResult,
  knownWordSet,
  normalizeWord,
  replyKeepsWordRule,
  standInResult,
  unknownReplyWords,
  type WritingRequest,
} from '../../../supabase/functions/_shared/writingCore';

// Test data only. Real Spanish comes from content files, the player and the model.
const journal: WritingRequest = {
  kind: 'journal',
  text: 'me llamo Ana',
  task: 'Write your name.',
  knownWords: ['me llamo', 'hola', 'la plaza'],
};
const letter: WritingRequest = {
  kind: 'letter',
  text: 'Querida Rosa: Me gusta la plaza.',
  task: 'Answer Rosa.',
  knownWords: ['querida', 'me gusta', 'la plaza', 'hola', 'un abrazo', 'el pan', 'bonito'],
  replyFrom: 'Rosa',
  playerName: 'Ana',
};

describe('checkRequest', () => {
  it('accepts a good journal request and trims the text', () => {
    const r = checkRequest({ ...journal, text: '  me llamo Ana  ' });
    expect(r).toEqual({ ok: true, value: { ...journal, text: 'me llamo Ana' } });
  });

  it.each([
    [null, 'not_an_object'],
    [{ ...journal, kind: 'essay' }, 'bad_kind'],
    [{ ...journal, text: '   ' }, 'empty_text'],
    [{ ...journal, text: 'a'.repeat(LIMITS.textMax + 1) }, 'text_too_long'],
    [{ ...journal, task: 5 }, 'bad_task'],
    [{ ...journal, knownWords: 'hola' }, 'bad_known_words'],
    [{ ...journal, knownWords: Array(LIMITS.knownWordsMax + 1).fill('a') }, 'bad_known_words'],
    [{ ...journal, playerName: 'x'.repeat(LIMITS.nameMax + 1) }, 'bad_name'],
    [{ ...letter, replyFrom: undefined }, 'letter_needs_reply_from'],
    [{ ...journal, playerGender: 'x' }, 'bad_gender'],
  ])('refuses %j', (input, error) => {
    expect(checkRequest(input)).toEqual({ ok: false, error });
  });
});

describe('words', () => {
  it('normalises case, accents and punctuation but keeps ñ', () => {
    expect(normalizeWord('¿Qué?')).toBe('que');
    expect(normalizeWord('Música,')).toBe('musica');
    expect(normalizeWord('España')).toBe('españa');
  });

  it('splits phrases into single words', () => {
    expect([...knownWordSet(['un kilo de', 'la música'])].sort()).toEqual([
      'de',
      'kilo',
      'la',
      'musica',
      'un',
    ]);
  });
});

describe('reply word rule', () => {
  it('passes a reply with only known words and names', () => {
    const reply = { lines: ['Hola, Ana.', 'Me gusta el pan.'], newWords: [] };
    expect(unknownReplyWords(reply, letter)).toEqual([]);
    expect(replyKeepsWordRule(reply, letter)).toBe(true);
  });

  it('passes up to 2 new words when they are listed', () => {
    const reply = {
      lines: ['Hola, Ana. Me gusta el mar y el sol.'],
      newWords: [
        { es: 'el mar', en: 'the sea' },
        { es: 'y', en: 'and' },
      ],
    };
    // "sol" is not listed: unknown "mar", "y", "sol" = 3.
    expect(replyKeepsWordRule(reply, letter)).toBe(false);
    const two = { ...reply, lines: ['Hola, Ana. Me gusta el mar y la plaza.'] };
    expect(replyKeepsWordRule(two, letter)).toBe(true);
  });

  it('fails when an unknown word is not listed', () => {
    const reply = { lines: ['Hola, Ana. Me gusta el mar.'], newWords: [] };
    expect(unknownReplyWords(reply, letter)).toEqual(['mar']);
    expect(replyKeepsWordRule(reply, letter)).toBe(false);
  });

  it('fails when more than 2 new words are listed', () => {
    const reply = {
      lines: ['Hola.'],
      newWords: [
        { es: 'a', en: 'a' },
        { es: 'b', en: 'b' },
        { es: 'c', en: 'c' },
      ],
    };
    expect(replyKeepsWordRule(reply, letter)).toBe(false);
  });
});

describe('checkResult', () => {
  const good = {
    corrected: 'Me llamo Ana.',
    corrections: [{ from: 'me', to: 'Me', why: 'Capital letter.' }],
    tip: 'Add one more sentence.',
    praise: 'Clear sentence.',
    reply: null,
  };

  it('accepts a good journal result and drops the reply', () => {
    expect(checkResult(good, journal)).toEqual({
      ok: true,
      value: {
        corrected: 'Me llamo Ana.',
        corrections: good.corrections,
        tip: 'Add one more sentence.',
        praise: 'Clear sentence.',
      },
    });
  });

  it('keeps at most 3 corrections and drops empty or unchanged ones', () => {
    const many = {
      ...good,
      corrections: [
        { from: 'a', to: 'b', why: '' },
        { from: 'c', to: 'c', why: 'same' },
        { from: '', to: 'x', why: 'empty' },
        { from: 'd', to: 'e', why: '' },
        { from: 'f', to: 'g', why: '' },
        { from: 'h', to: 'i', why: '' },
      ],
    };
    const r = checkResult(many, journal);
    expect(r.ok && r.value.corrections.map((c) => c.from)).toEqual(['a', 'd', 'f']);
  });

  it.each([
    [{ ...good, corrected: '' }, 'no_corrected'],
    [{ ...good, tip: '' }, 'no_tip'],
    [{ ...good, praise: 3 }, 'no_praise'],
    [{ ...good, corrections: 'x' }, 'no_corrections'],
    ['text', 'not_an_object'],
  ])('refuses a bad answer %#', (raw, error) => {
    expect(checkResult(raw, journal)).toEqual({ ok: false, error });
  });

  it('keeps a letter reply that keeps the word rule', () => {
    const raw = { ...good, reply: { lines: ['Hola, Ana.', 'Un abrazo.'], newWords: [] } };
    const r = checkResult(raw, letter);
    expect(r.ok && r.value.reply).toEqual({ lines: ['Hola, Ana.', 'Un abrazo.'], newWords: [] });
  });

  it('drops a letter reply that breaks the word rule but keeps the feedback', () => {
    const raw = { ...good, reply: { lines: ['Hola, Ana. Vamos al cine mañana.'], newWords: [] } };
    const r = checkResult(raw, letter);
    expect(r.ok).toBe(true);
    expect(r.ok && r.value.reply).toBeUndefined();
  });
});

describe('prompt', () => {
  it('puts the player text inside tags and lists the known words', () => {
    const message = buildUserMessage(letter);
    expect(message).toContain('<player_text>\nQuerida Rosa: Me gusta la plaza.\n</player_text>');
    expect(message).toContain('Known words (7): querida | me gusta');
    expect(message).toContain('Write a reply as: Rosa');
    expect(buildUserMessage(journal)).toContain('Set "reply" to null.');
  });
});

describe('stand-in model', () => {
  it('fixes the first capital and the full stop', () => {
    const r = standInResult(journal);
    expect(r.corrected).toBe('Me llamo Ana.');
    expect(r.corrections).toHaveLength(2);
    expect(checkResult(r, journal).ok).toBe(true);
  });

  it('makes no corrections for a correct text', () => {
    expect(standInResult({ ...journal, text: 'Me llamo Ana.' }).corrections).toEqual([]);
  });

  it('writes a letter reply that keeps the word rule', () => {
    const r = standInResult(letter);
    expect(r.reply).toBeDefined();
    const checked = checkResult(r, letter);
    expect(checked.ok && checked.value.reply).toEqual(r.reply);
  });
});
