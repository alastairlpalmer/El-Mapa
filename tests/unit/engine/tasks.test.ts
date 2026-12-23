import { describe, expect, it } from 'vitest';
import type {
  DialogueChoiceTask,
  FillGapTask,
  ListenChooseTask,
  NameObjectTask,
  SayRepeatTask,
  Step,
  Word,
} from '@/content/schema';
import {
  acceptedAnswers,
  acceptsAnyText,
  answerShape,
  correctOptionIds,
  countedStepIds,
  fillGap,
  firstLetters,
  gapParts,
  gapWidth,
  hasFixedOptionOrder,
  isChoiceTask,
  isPhase1Task,
  isTypedTask,
  modelAnswer,
  optionOrder,
  ratingFor,
  ratingForWord,
  seededShuffle,
} from '@/engine/tasks';

// Test data only. Real game text lives in content/.
const mesa: Word = {
  id: 'z1.la-mesa',
  es: 'la mesa',
  en: 'the table',
  gender: 'f',
  partOfSpeech: 'noun',
  alternatives: ['la mesita'],
  zone: 1,
  tags: [],
  core: true,
};
const words = new Map([[mesa.id, mesa]]);
const values = { playerName: 'Alex', addressForm: 'f' as const };

const nameObject: NameObjectTask = {
  kind: 'task',
  id: 'z1.q1.s1',
  type: 'name_object',
  word: mesa.id,
  objectId: 'hall.mesa',
  words: [mesa.id],
};
const sayRepeat: SayRepeatTask = {
  kind: 'task',
  id: 'z1.q1.s2',
  type: 'say_repeat',
  say: { es: '{g:Encantado|Encantada}.', en: 'Pleased to meet you.' },
  answer: ['{g:Encantado|Encantada}.', 'Mucho gusto.'],
  words: [],
};
const nameGap: FillGapTask = {
  kind: 'task',
  id: 'z1.q1.s3',
  type: 'fill_gap',
  text: 'Me llamo ___.',
  en: 'My name is ___.',
  answer: ['{playerName}'],
  words: [],
};
const wordGap: FillGapTask = {
  ...nameGap,
  id: 'z1.q1.s4',
  text: '¿Cuánto ___ el queso?',
  answer: ['cuesta'],
};
const dialogue: DialogueChoiceTask = {
  kind: 'task',
  id: 'z1.q1.s5',
  type: 'dialogue_choice',
  prompt: { speaker: 'javi', es: '¡Hola!', en: 'Hello!' },
  options: [
    { es: 'Buenos días.', correct: false },
    { es: 'Buenas tardes.', correct: true },
    { es: 'Buenas noches.', correct: false },
    { es: 'Hasta luego.', correct: false },
  ],
  words: [],
};
const vowels: ListenChooseTask = {
  kind: 'task',
  id: 'z1.q1.s6',
  type: 'listen_choose',
  prompt: { speaker: 'radio', es: 'A, casa.', en: 'The sound a.', audioOnly: true },
  options: ['a', 'e', 'i', 'o', 'u'].map((es) => ({ es, correct: es === 'a' })),
  words: [],
};

describe('task groups', () => {
  it('sorts the task types into choice and typed', () => {
    expect(isChoiceTask(dialogue)).toBe(true);
    expect(isChoiceTask(vowels)).toBe(true);
    expect(isTypedTask(nameObject)).toBe(true);
    expect(isTypedTask(sayRepeat)).toBe(true);
    expect(isTypedTask(nameGap)).toBe(true);
    expect(isPhase1Task({ ...nameGap, type: 'free_write' } as never)).toBe(false);
  });
});

describe('typed answers', () => {
  it('name_object: the word, then its alternatives', () => {
    expect(acceptedAnswers(nameObject, words, values)).toEqual([
      mesa.es,
      ...(mesa.alternatives ?? []),
    ]);
    expect(modelAnswer(nameObject, words, values)).toBe(mesa.es);
    expect(acceptedAnswers({ ...nameObject, word: 'z1.nada' }, words, values)).toEqual([]);
  });

  it('say_repeat: the answer list with templates filled', () => {
    expect(acceptedAnswers(sayRepeat, words, values)).toEqual(['Encantada.', 'Mucho gusto.']);
    expect(acceptedAnswers(sayRepeat, words, { ...values, addressForm: 'm' })[0]).toBe(
      'Encantado.',
    );
  });

  it('fill_gap: gap parts, full sentence and the name gap', () => {
    expect(gapParts(wordGap, values)).toEqual({ before: '¿Cuánto ', after: ' el queso?' });
    expect(fillGap(wordGap, 'cuesta', values)).toBe('¿Cuánto cuesta el queso?');
    expect(acceptsAnyText(wordGap)).toBe(false);
    expect(acceptsAnyText(nameGap)).toBe(true);
    expect(acceptedAnswers(nameGap, words, values)).toEqual(['Alex']);
    expect(gapWidth(['cuesta'])).toBe(8);
    expect(gapWidth(['sí'])).toBe(6);
  });

  it('makes the hints from the answer', () => {
    expect(firstLetters('la mesa')).toBe('la m');
    expect(firstLetters('Gracias.')).toBe('G');
    expect(firstLetters('¿Y usted?')).toBe('¿Y u');
    expect(answerShape('la mesa')).toBe('l_ m___');
    expect(answerShape('¿Qué tal?')).toBe('¿Q__ t__?');
  });
});

describe('options', () => {
  it('finds the correct option', () => {
    expect(correctOptionIds(dialogue)).toEqual(['o1']);
    expect(correctOptionIds(vowels)).toEqual(['o0']);
  });

  it('keeps the order of very short labels and shuffles the others', () => {
    expect(hasFixedOptionOrder(vowels)).toBe(true);
    expect(hasFixedOptionOrder(dialogue)).toBe(false);
    expect(optionOrder(vowels, 'any')).toEqual(['o0', 'o1', 'o2', 'o3', 'o4']);
    const orders = new Set(
      Array.from({ length: 30 }, (_, seed) => optionOrder(dialogue, `${seed}`).join()),
    );
    expect(orders.size).toBeGreaterThan(3);
  });

  it('gives the same order for the same seed, with every option one time', () => {
    expect(optionOrder(dialogue, '7:x')).toEqual(optionOrder(dialogue, '7:x'));
    expect([...optionOrder(dialogue, '7:x')].sort()).toEqual(['o0', 'o1', 'o2', 'o3']);
    const items = [1, 2, 3, 4, 5];
    seededShuffle(items, 'k');
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('rating (D16)', () => {
  const typed = { ladder: 'typed' as const, wrongTries: 0, answerShown: false, supported: false };
  const choice = { ...typed, ladder: 'choice' as const };

  it.each([
    [typed, 'good'],
    [{ ...typed, supported: true }, 'hard'],
    [{ ...typed, wrongTries: 1 }, 'hard'],
    [{ ...typed, wrongTries: 2 }, 'again'],
    [{ ...typed, answerShown: true }, 'again'],
    [choice, 'good'],
    [{ ...choice, supported: true }, 'hard'],
    [{ ...choice, wrongTries: 1 }, 'again'],
    [{ ...choice, answerShown: true }, 'again'],
  ])('%o -> %s', (outcome, rating) => {
    expect(ratingFor(outcome)).toBe(rating);
  });

  it('a lookup makes good into hard, and changes nothing else', () => {
    expect(ratingForWord('good', true)).toBe('hard');
    expect(ratingForWord('good', false)).toBe('good');
    expect(ratingForWord('again', true)).toBe('again');
  });
});

describe('accuracy set', () => {
  const line: Step = { kind: 'line', id: 'z1.q1.s0', speaker: 'javi', es: 'Hola.', en: 'Hello.' };
  const unsupported = { ...nameGap, id: 'z1.q1.s9', type: 'free_write' } as unknown as Step;

  it('counts all playable tasks when no task has a check', () => {
    expect(countedStepIds([line, nameObject, dialogue, unsupported])).toEqual([
      nameObject.id,
      dialogue.id,
    ]);
  });

  it('counts only the check tasks when the quest has some', () => {
    expect(countedStepIds([nameObject, { ...dialogue, check: true }])).toEqual([dialogue.id]);
  });
});
