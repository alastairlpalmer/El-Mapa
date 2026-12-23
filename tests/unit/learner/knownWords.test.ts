import { describe, expect, it } from 'vitest';
import type { WordProgress } from '@/engine/contracts';
import { knownSpanishForms } from '@/learner/knownWords';

const p = (wordId: string) => ({ wordId }) as WordProgress;

describe('knownSpanishForms', () => {
  it('lists the Spanish forms of words with progress, with alternatives, sorted', () => {
    const words = new Map([
      ['z1.hola', { es: 'hola' }],
      ['z1.adios', { es: 'adiós', alternatives: ['adios'] }],
      ['z1.la-mesa', { es: 'la mesa' }],
    ]);
    const progress = {
      'z1.hola': p('z1.hola'),
      'z1.adios': p('z1.adios'),
      'z1.gone': p('z1.gone'),
    };
    expect(knownSpanishForms(progress, words)).toEqual(['adios', 'adiós', 'hola']);
  });
});
