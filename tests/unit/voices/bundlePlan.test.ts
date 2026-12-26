// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { bundleSlug, planBundles } from '../../../scripts/voices/bundlePlan';

const file = (name: string, bytes = 100) => ({ file: name, bytes });

describe('planBundles', () => {
  it('puts the files of one group together, in the order of the content', () => {
    const groups = new Map([
      ['b1', 'z1.q2'],
      ['a1', 'z1.q1'],
      ['a2', 'z1.q1'],
    ]);
    const plan = planBundles([file('a2'), file('b1'), file('a1')], groups);
    expect(plan.map((b) => [b.name, b.files.map((f) => f.file)])).toEqual([
      ['z1.q2-0', ['b1']],
      ['z1.q1-0', ['a1', 'a2']],
    ]);
  });

  it('cuts a large group into parts, and puts files of no group in "misc"', () => {
    const groups = new Map([
      ['a', 'q'],
      ['b', 'q'],
      ['c', 'q'],
    ]);
    const plan = planBundles([file('a'), file('b'), file('c'), file('x')], groups, 250);
    expect(plan.map((b) => [b.name, b.files.length])).toEqual([
      ['q-0', 2],
      ['q-1', 1],
      ['misc-0', 1],
    ]);
  });

  it('keeps a file that is larger than a bundle, alone', () => {
    const plan = planBundles([file('a', 900), file('b', 10)], new Map(), 500);
    expect(plan.map((b) => b.files.map((f) => f.file))).toEqual([['a'], ['b']]);
  });

  it('a new group does not change the bundles of the other groups', () => {
    const before = planBundles(
      [file('a'), file('b')],
      new Map([
        ['a', 'q1'],
        ['b', 'q2'],
      ]),
    );
    const after = planBundles(
      [file('a'), file('b'), file('c')],
      new Map([
        ['a', 'q1'],
        ['c', 'q1b'],
        ['b', 'q2'],
      ]),
    );
    expect(after.filter((b) => b.name !== 'q1b-0')).toEqual(before);
  });

  it('makes safe file names', () => {
    expect(bundleSlug('z1.v1-desayuno')).toBe('z1.v1-desayuno');
    expect(bundleSlug('Zone 1/words')).toBe('zone-1-words');
  });
});
