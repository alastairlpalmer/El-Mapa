import { describe, expect, it } from 'vitest';
import type { AnswerNote, CheckOptions, Verdict } from '@/engine/contracts';
import {
  checkAnswer,
  editDistance,
  foldAccents,
  normalizeAnswer,
  stripArticle,
} from '@/services/answerChecker';

interface Case {
  name: string;
  input: string;
  accepted: string[];
  options?: CheckOptions;
  verdict: Verdict;
  note?: AnswerNote;
  expected?: string;
}

function runTable(cases: Case[]): void {
  it.each(cases)('$name', ({ input, accepted, options, verdict, note, expected }) => {
    const result = checkAnswer(input, accepted, options);
    expect(result.verdict).toBe(verdict);
    expect(result.note).toBe(note);
    if (expected !== undefined) expect(result.expected).toBe(expected);
    if (verdict !== 'correct_with_note') expect('note' in result).toBe(false);
  });
}

const ZONE2: CheckOptions = { zone: 2 };
const SPEECH: CheckOptions = { mode: 'speech' };

describe('normalizeAnswer', () => {
  it.each([
    ['  Hola  ', 'hola'],
    ['¡Hola!', 'hola'],
    ['¿Cómo te llamas?', 'cómo te llamas'],
    ['buenos    días', 'buenos días'],
    ['Sí, gracias.', 'sí gracias'],
    ['“hola”', 'hola'],
    ['adio\u0301s', 'adiós'],
    ['an\u0303o', 'año'],
    ['ÁRBOL', 'árbol'],
    ['¿?!', ''],
  ])('%j → %j', (input, output) => {
    expect(normalizeAnswer(input)).toBe(output);
  });
});

describe('foldAccents', () => {
  it('removes accent marks from vowels', () => {
    expect(foldAccents('está adiós pingüino')).toBe('esta adios pinguino');
  });
  it('keeps the tilde letter', () => {
    expect(foldAccents('año')).toBe('año');
    expect(foldAccents('an\u0303o')).toBe('año');
  });
});

describe('stripArticle', () => {
  it.each([
    ['la mesa', 'mesa'],
    ['el mapa', 'mapa'],
    ['los huevos', 'huevos'],
    ['las llaves', 'llaves'],
    ['un gato', 'gato'],
    ['una casa', 'casa'],
  ])('%j → %j', (input, output) => {
    expect(stripArticle(input)).toBe(output);
  });
  it.each(['mesa', 'la', 'él come', 'buenos días'])('%j has no article', (input) => {
    expect(stripArticle(input)).toBeNull();
  });
});

describe('editDistance', () => {
  it.each([
    ['mesa', 'mesa', 0],
    ['ventana', 'ventena', 1],
    ['ventana', 'ventna', 1],
    ['ventana', 'ventanaa', 1],
    ['ventana', 'vnetana', 1],
    ['ventana', 'vnetena', 2],
    ['', 'abc', 3],
    ['año', 'ano', 1],
  ])('%j / %j = %i', (a, b, d) => {
    expect(editDistance(a, b)).toBe(d);
    expect(editDistance(b, a)).toBe(d);
  });
});

describe('checkAnswer: capitals, spaces, punctuation', () => {
  runTable([
    { name: 'exact', input: 'hola', accepted: ['hola'], verdict: 'correct', expected: 'hola' },
    { name: 'capitals', input: 'HOLA', accepted: ['hola'], verdict: 'correct' },
    {
      name: 'capital in the answer',
      input: 'españa',
      accepted: ['España'],
      verdict: 'correct',
      expected: 'España',
    },
    { name: 'outer spaces', input: '  hola  ', accepted: ['hola'], verdict: 'correct' },
    {
      name: 'repeated inner spaces',
      input: 'buenos    días',
      accepted: ['buenos días'],
      verdict: 'correct',
    },
    {
      name: 'tabs and line breaks',
      input: 'buenos\t días\n',
      accepted: ['buenos días'],
      verdict: 'correct',
    },
    {
      name: 'input without ¡ !',
      input: 'hola',
      accepted: ['¡Hola!'],
      verdict: 'correct',
      expected: '¡Hola!',
    },
    {
      name: 'input with ¡ ! when the answer has none',
      input: '¡Hola!',
      accepted: ['hola'],
      verdict: 'correct',
    },
    {
      name: 'full question, exact',
      input: '¿Cómo te llamas?',
      accepted: ['¿Cómo te llamas?'],
      verdict: 'correct',
    },
    {
      name: 'question without ¿ ?',
      input: 'Cómo te llamas',
      accepted: ['¿Cómo te llamas?'],
      verdict: 'correct',
    },
    {
      name: 'comma and full stop',
      input: 'sí gracias',
      accepted: ['Sí, gracias.'],
      verdict: 'correct',
    },
    { name: 'quotes', input: '"hola"', accepted: ['hola'], verdict: 'correct' },
  ]);
});

describe('checkAnswer: empty input', () => {
  runTable([
    { name: 'empty', input: '', accepted: ['hola'], verdict: 'wrong', expected: 'hola' },
    { name: 'spaces only', input: '   ', accepted: ['hola'], verdict: 'wrong', expected: 'hola' },
    { name: 'punctuation only', input: '¿?!.,', accepted: ['hola'], verdict: 'wrong' },
    { name: 'empty, speech', input: '', accepted: ['hola'], options: SPEECH, verdict: 'wrong' },
    { name: 'empty, name gap', input: '  ', accepted: ['{playerName}'], verdict: 'wrong' },
    { name: 'no accepted answers', input: 'hola', accepted: [], verdict: 'wrong', expected: '' },
  ]);
});

describe('checkAnswer: accents', () => {
  runTable([
    {
      name: 'zone 1 (default): missing accent',
      input: 'esta',
      accepted: ['está'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'está',
    },
    {
      name: 'zone 1: missing accent in a longer word',
      input: 'adios',
      accepted: ['adiós'],
      options: { zone: 1 },
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'adiós',
    },
    {
      name: 'zone 1: extra accent',
      input: 'mésa',
      accepted: ['mesa'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'mesa',
    },
    {
      name: 'zone 1: wrong kind of accent',
      input: 'estàs',
      accepted: ['estás'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
    },
    {
      name: 'zone 1: missing diaeresis',
      input: 'pinguino',
      accepted: ['pingüino'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'pingüino',
    },
    {
      name: 'zone 1: question without ¿ and accents',
      input: 'como te llamas',
      accepted: ['¿Cómo te llamas?'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: '¿Cómo te llamas?',
    },
    {
      name: 'zone 1: "si" for "sí"',
      input: 'si',
      accepted: ['sí'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'sí',
    },
    {
      name: 'zone 1: "el" for "él"',
      input: 'el',
      accepted: ['él'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'él',
    },
    {
      name: 'zone 2: missing accent is almost',
      input: 'esta',
      accepted: ['está'],
      options: ZONE2,
      verdict: 'almost',
      expected: 'está',
    },
    {
      name: 'zone 2: "si" for "sí" is almost',
      input: 'si',
      accepted: ['sí'],
      options: ZONE2,
      verdict: 'almost',
    },
    {
      name: 'zone 5: missing accent is almost',
      input: 'adios',
      accepted: ['adiós'],
      options: { zone: 5 },
      verdict: 'almost',
    },
    {
      name: 'zone 2: with the accent',
      input: 'está',
      accepted: ['está'],
      options: ZONE2,
      verdict: 'correct',
    },
    {
      name: 'decomposed accent (phone keyboard)',
      input: 'adio\u0301s',
      accepted: ['adiós'],
      options: ZONE2,
      verdict: 'correct',
    },
    {
      name: 'decomposed accent in the content',
      input: 'adiós',
      accepted: ['adio\u0301s'],
      options: ZONE2,
      verdict: 'correct',
    },
    {
      name: 'exact match wins over an accent match (1)',
      input: 'si',
      accepted: ['sí', 'si'],
      verdict: 'correct',
      expected: 'si',
    },
    {
      name: 'exact match wins over an accent match (2)',
      input: 'sí',
      accepted: ['si', 'sí'],
      options: ZONE2,
      verdict: 'correct',
      expected: 'sí',
    },
    {
      name: 'exact match wins over an accent match (3)',
      input: 'el',
      accepted: ['él', 'el'],
      options: ZONE2,
      verdict: 'correct',
      expected: 'el',
    },
  ]);
});

describe('checkAnswer: ñ is a letter', () => {
  runTable([
    {
      name: '"ano" is not "año"',
      input: 'ano',
      accepted: ['año'],
      verdict: 'wrong',
      expected: 'año',
    },
    { name: '"el ano" is not "el año"', input: 'el ano', accepted: ['el año'], verdict: 'wrong' },
    { name: 'with ñ', input: 'año', accepted: ['año'], verdict: 'correct' },
    { name: 'decomposed ñ', input: 'an\u0303o', accepted: ['año'], verdict: 'correct' },
    { name: 'capital Ñ', input: 'AÑO', accepted: ['año'], verdict: 'correct' },
    {
      name: 'missing ñ in a word of 6 letters is almost, not an accent note',
      input: 'espana',
      accepted: ['España'],
      verdict: 'almost',
      expected: 'España',
    },
    {
      name: 'missing ñ in a word of 4 letters',
      input: 'nino',
      accepted: ['niño'],
      verdict: 'wrong',
    },
    {
      name: '"ano" is not "año" in speech',
      input: 'ano',
      accepted: ['año'],
      options: SPEECH,
      verdict: 'wrong',
    },
  ]);
});

describe('checkAnswer: alternatives', () => {
  const accepted = ['encantado', 'encantada', 'mucho gusto'];
  runTable([
    { name: 'first', input: 'encantado', accepted, verdict: 'correct', expected: 'encantado' },
    { name: 'second', input: 'Encantada', accepted, verdict: 'correct', expected: 'encantada' },
    { name: 'third', input: 'mucho gusto', accepted, verdict: 'correct', expected: 'mucho gusto' },
    { name: 'none', input: 'hola', accepted, verdict: 'wrong' },
    {
      name: 'almost on the second',
      input: 'mucho gutso',
      accepted,
      verdict: 'almost',
      expected: 'mucho gusto',
    },
    {
      name: 'wrong: expected is the nearest',
      input: 'mucho',
      accepted,
      verdict: 'wrong',
      expected: 'mucho gusto',
    },
  ]);
});

describe('checkAnswer: articles (D21)', () => {
  runTable([
    { name: 'with the article', input: 'la mesa', accepted: ['la mesa'], verdict: 'correct' },
    {
      name: 'no article: la',
      input: 'mesa',
      accepted: ['la mesa'],
      verdict: 'correct_with_note',
      note: 'missing_article',
      expected: 'la mesa',
    },
    {
      name: 'no article: el',
      input: 'mapa',
      accepted: ['el mapa'],
      verdict: 'correct_with_note',
      note: 'missing_article',
      expected: 'el mapa',
    },
    {
      name: 'no article: los',
      input: 'huevos',
      accepted: ['los huevos'],
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'no article: las',
      input: 'llaves',
      accepted: ['las llaves'],
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'no article: un',
      input: 'gato',
      accepted: ['un gato'],
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'no article: una',
      input: 'casa',
      accepted: ['una casa'],
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'no article, zone 2: same note',
      input: 'mesa',
      accepted: ['la mesa'],
      options: ZONE2,
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'wrong article',
      input: 'el mesa',
      accepted: ['la mesa'],
      verdict: 'almost',
      expected: 'la mesa',
    },
    {
      name: 'wrong article: un for la',
      input: 'un mesa',
      accepted: ['la mesa'],
      verdict: 'almost',
    },
    {
      name: 'wrong article, zone 2',
      input: 'el mesa',
      accepted: ['la mesa'],
      options: ZONE2,
      verdict: 'almost',
    },
    {
      name: 'no article + no accent, zone 1: the accent note wins',
      input: 'lampara',
      accepted: ['la lámpara'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
      expected: 'la lámpara',
    },
    {
      name: 'no article + no accent, zone 2',
      input: 'lampara',
      accepted: ['la lámpara'],
      options: ZONE2,
      verdict: 'almost',
    },
    {
      name: 'article + no accent, zone 1',
      input: 'la lampara',
      accepted: ['la lámpara'],
      verdict: 'correct_with_note',
      note: 'missing_accent',
    },
    {
      name: 'wrong article + no accent, zone 1',
      input: 'el lampara',
      accepted: ['la lámpara'],
      verdict: 'almost',
    },
    {
      name: 'wrong article + no accent, zone 2: two mistakes',
      input: 'el lampara',
      accepted: ['la lámpara'],
      options: ZONE2,
      verdict: 'wrong',
    },
    {
      name: 'wrong article + wrong letter',
      input: 'el ventena',
      accepted: ['la ventana'],
      verdict: 'wrong',
    },
    {
      name: 'no article + one wrong letter',
      input: 'ventena',
      accepted: ['la ventana'],
      verdict: 'almost',
      expected: 'la ventana',
    },
    {
      name: 'a pronoun with an accent is not an article',
      input: 'come',
      accepted: ['él come'],
      verdict: 'wrong',
    },
    {
      name: 'a sentence that starts with an article word',
      input: 'mesa es grande',
      accepted: ['La mesa es grande.'],
      verdict: 'correct_with_note',
      note: 'missing_article',
    },
    {
      name: 'the article alone is not the answer',
      input: 'la',
      accepted: ['la mesa'],
      verdict: 'wrong',
    },
    {
      name: 'an alternative with the right article wins',
      input: 'el mar',
      accepted: ['la mar', 'el mar'],
      verdict: 'correct',
      expected: 'el mar',
    },
  ]);
});

describe('checkAnswer: almost correct', () => {
  runTable([
    {
      name: 'one substitution, 7 letters',
      input: 'ventena',
      accepted: ['ventana'],
      verdict: 'almost',
      expected: 'ventana',
    },
    { name: 'one missing letter', input: 'ventna', accepted: ['ventana'], verdict: 'almost' },
    { name: 'one extra letter', input: 'ventanna', accepted: ['ventana'], verdict: 'almost' },
    {
      name: 'two adjacent letters swapped',
      input: 'vnetana',
      accepted: ['ventana'],
      verdict: 'almost',
    },
    { name: 'two wrong letters', input: 'vantena', accepted: ['ventana'], verdict: 'wrong' },
    { name: 'exactly 5 letters', input: 'plaza', accepted: ['plaxa'], verdict: 'almost' },
    { name: '4 letters: wrong', input: 'masa', accepted: ['mesa'], verdict: 'wrong' },
    {
      name: '4-letter answer with an extra letter: wrong',
      input: 'mesaa',
      accepted: ['mesa'],
      verdict: 'wrong',
    },
    {
      name: '5-letter answer with a missing letter',
      input: 'plza',
      accepted: ['plaza'],
      verdict: 'almost',
    },
    {
      name: 'error in the long word of two',
      input: 'la ventena',
      accepted: ['la ventana'],
      verdict: 'almost',
    },
    {
      name: 'error in the short word of two',
      input: 'buenos dixs',
      accepted: ['buenos días'],
      verdict: 'wrong',
    },
    {
      name: 'error in the long word of a phrase',
      input: 'buenes días',
      accepted: ['buenos días'],
      verdict: 'almost',
    },
    {
      name: 'one error in each of two words',
      input: 'buenes tardas',
      accepted: ['buenas tardes'],
      verdict: 'wrong',
    },
    { name: 'missing space', input: 'buenosdías', accepted: ['buenos días'], verdict: 'wrong' },
    {
      name: 'zone 1: wrong letter + no accent is still almost',
      input: 'lampra',
      accepted: ['lámpara'],
      verdict: 'almost',
    },
    {
      name: 'zone 2: wrong letter + no accent is wrong',
      input: 'lampra',
      accepted: ['lámpara'],
      options: ZONE2,
      verdict: 'wrong',
    },
    {
      name: 'zone 2: wrong letter, accent kept',
      input: 'lámpata',
      accepted: ['lámpara'],
      options: ZONE2,
      verdict: 'almost',
    },
    {
      name: 'capitals and punctuation do not block almost',
      input: '¡Ventena!',
      accepted: ['ventana'],
      verdict: 'almost',
    },
  ]);
});

describe('checkAnswer: speech', () => {
  runTable([
    {
      name: 'exact',
      input: 'hola',
      accepted: ['¡Hola!'],
      options: SPEECH,
      verdict: 'correct',
      expected: '¡Hola!',
    },
    {
      name: 'no accent, zone 1',
      input: 'adios',
      accepted: ['adiós'],
      options: SPEECH,
      verdict: 'correct',
    },
    {
      name: 'no accent, zone 3',
      input: 'esta',
      accepted: ['está'],
      options: { mode: 'speech', zone: 3 },
      verdict: 'correct',
      expected: 'está',
    },
    {
      name: 'no article',
      input: 'mesa',
      accepted: ['la mesa'],
      options: SPEECH,
      verdict: 'correct',
      expected: 'la mesa',
    },
    {
      name: 'no article, no accent, zone 3',
      input: 'lampara',
      accepted: ['la lámpara'],
      options: { mode: 'speech', zone: 3 },
      verdict: 'correct',
    },
    {
      name: 'wrong article',
      input: 'el mesa',
      accepted: ['la mesa'],
      options: SPEECH,
      verdict: 'almost',
    },
    {
      name: 'one edit, 7 letters',
      input: 'ventena',
      accepted: ['ventana'],
      options: SPEECH,
      verdict: 'correct',
    },
    {
      name: 'one edit, 5 letters',
      input: 'plasa',
      accepted: ['plaza'],
      options: SPEECH,
      verdict: 'correct',
    },
    {
      name: 'one edit, 4 letters',
      input: 'masa',
      accepted: ['mesa'],
      options: SPEECH,
      verdict: 'wrong',
    },
    {
      name: 'two edits, 7 letters',
      input: 'vantena',
      accepted: ['ventana'],
      options: SPEECH,
      verdict: 'wrong',
    },
    {
      name: 'two edits, 10 letters',
      input: 'buenos diaz',
      accepted: ['buenos días'],
      options: SPEECH,
      verdict: 'correct',
    },
    {
      name: 'two edits, 13 letters',
      input: 'como te yamaz',
      accepted: ['¿Cómo te llamas?'],
      options: SPEECH,
      verdict: 'wrong',
    },
    {
      name: 'joined words',
      input: 'buenosdias',
      accepted: ['buenos días'],
      options: SPEECH,
      verdict: 'correct',
    },
    {
      name: 'three edits',
      input: 'buenas noches',
      accepted: ['buenos días'],
      options: SPEECH,
      verdict: 'wrong',
    },
    {
      name: 'another word',
      input: 'gracias',
      accepted: ['hola'],
      options: SPEECH,
      verdict: 'wrong',
    },
    {
      name: 'no note in speech',
      input: 'si',
      accepted: ['sí'],
      options: SPEECH,
      verdict: 'correct',
    },
  ]);
});

describe('checkAnswer: the name gap', () => {
  runTable([
    {
      name: 'any name',
      input: 'Alex',
      accepted: ['{playerName}'],
      verdict: 'correct',
      expected: 'Alex',
    },
    {
      name: 'the input is trimmed',
      input: '  María José ',
      accepted: ['{playerName}'],
      verdict: 'correct',
      expected: 'María José',
    },
    {
      name: 'a name in zone 2',
      input: 'Zoë',
      accepted: ['{playerName}'],
      options: ZONE2,
      verdict: 'correct',
      expected: 'Zoë',
    },
    {
      name: 'a name in speech',
      input: 'alex',
      accepted: ['{playerName}'],
      options: SPEECH,
      verdict: 'correct',
    },
    { name: 'punctuation only', input: '...', accepted: ['{playerName}'], verdict: 'wrong' },
    {
      name: 'a fixed answer beside the token still matches itself',
      input: 'yo',
      accepted: ['yo', '{playerName}'],
      verdict: 'correct',
      expected: 'yo',
    },
  ]);
});

describe('checkAnswer: properties', () => {
  const samples = [
    '¡Hola!',
    'adiós',
    'está',
    'sí',
    'si',
    'él',
    'el',
    'año',
    'la mesa',
    'el mapa',
    'los huevos',
    'una casa',
    'la lámpara',
    'el pingüino',
    '¿Cómo te llamas?',
    'Me llamo Rosa.',
    'buenos días',
    'mucho gusto',
    'España',
    'a',
  ];
  const modes: CheckOptions[] = [
    {},
    { zone: 1 },
    { zone: 2 },
    { mode: 'speech' },
    { mode: 'speech', zone: 4 },
  ];

  it('every accepted answer is correct against itself', () => {
    for (const options of modes) {
      for (const sample of samples) {
        expect(checkAnswer(sample, [sample], options)).toEqual({
          verdict: 'correct',
          expected: sample,
        });
        expect(checkAnswer(sample, samples, options)).toEqual({
          verdict: 'correct',
          expected: sample,
        });
      }
    }
  });

  it('capitals, outer spaces and decomposed letters never change the verdict', () => {
    for (const options of modes) {
      for (const sample of samples) {
        const messy = `  ${sample.toUpperCase().normalize('NFD')}  `;
        expect(checkAnswer(messy, [sample], options).verdict).toBe('correct');
      }
    }
  });

  it('expected is always one of the accepted answers', () => {
    const inputs = [
      '',
      'x',
      'hola',
      'mesa',
      'adios',
      'el mesa',
      'ventena',
      'zzzzzz',
      'como te llamas',
    ];
    for (const options of modes) {
      for (const input of inputs) {
        expect(samples).toContain(checkAnswer(input, samples, options).expected);
      }
    }
  });

  it('a note is set only with correct_with_note', () => {
    const inputs = ['hola', 'mesa', 'adios', 'el mesa', 'lampara', 'zzz', 'si'];
    for (const options of modes) {
      for (const input of inputs) {
        const result = checkAnswer(input, samples, options);
        expect(result.note !== undefined).toBe(result.verdict === 'correct_with_note');
      }
    }
  });

  it('speech never gives a worse verdict than typing', () => {
    const rank: Record<Verdict, number> = { wrong: 0, almost: 1, correct_with_note: 2, correct: 3 };
    const inputs = [
      'hola',
      'mesa',
      'adios',
      'el mesa',
      'lampara',
      'ventena',
      'como te llamas',
      'buenos diaz',
    ];
    for (const zone of [1, 2]) {
      for (const input of inputs) {
        for (const sample of samples) {
          const typed = checkAnswer(input, [sample], { zone });
          const spoken = checkAnswer(input, [sample], { zone, mode: 'speech' });
          expect(rank[spoken.verdict]).toBeGreaterThanOrEqual(rank[typed.verdict]);
        }
      }
    }
  });

  it('does not change the accepted list', () => {
    const accepted = ['la mesa', '{playerName}'];
    checkAnswer('mesa', accepted);
    expect(accepted).toEqual(['la mesa', '{playerName}']);
  });
});
