import { describe, expect, it } from 'vitest';
import { composeAccent } from '@/ui/components/AccentBar';
import { correctText } from '@/ui/copy';

describe('composeAccent', () => {
  it.each([
    ["l'a", 'lá'],
    ["'e", 'é'],
    ["ma'n", 'mañ'],
    ['ma~n', 'mañ'],
    ['"u', 'ü'],
    ["'?", '¿'],
    ["'!", '¡'],
    ["''", "'"],
    ["'A", 'Á'],
  ])('%s becomes %s', (input, output) => {
    expect(composeAccent(input)).toBe(output);
  });

  it('leaves other text alone', () => {
    expect(composeAccent('la mesa')).toBeNull();
    expect(composeAccent("'x")).toBeNull();
  });
});

describe('correctText', () => {
  it('gives the same text for the same step', () => {
    expect(correctText('z1.p.s1')).toBe(correctText('z1.p.s1'));
  });
});
