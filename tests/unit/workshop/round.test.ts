import { describe, expect, it } from 'vitest';
import type { WorkshopRule } from '@/content';
import { getContent } from '@/content';
import { checkAnswer } from '@/services/answerChecker';
import {
  acceptedAnswers,
  createRound,
  currentItem,
  NO_WORKSHOP,
  openRules,
  roundReducer,
  saveAfter,
  splitEnding,
  starsOf,
  type Round,
} from '@/workshop/round';

const rule = (id: string): WorkshopRule => {
  const word = (n: number) => ({ slug: `${id}${n}`, from: `${id}${n}`, es: `${id}${n}o` });
  return {
    id,
    from: '-x',
    to: '-xo',
    wrong: ['-a', '-b'],
    tip: 'Tip.',
    watch: { text: 'Watch.', examples: [word(9)] },
    examples: [word(1), word(2)],
    words: [word(3), word(4), word(5), word(6)],
    help: [{ es: 'y', en: 'and' }],
    sentences: [
      { es: 'uno', en: 'one' },
      { es: 'uno dos', en: 'one two' },
    ],
  };
};
const rules = [rule('a'), rule('b'), rule('c')];

function begin(save = NO_WORKSHOP, ruleId = 'a'): Round {
  const round = createRound({ rules, ruleId, save, seed: 1 })!;
  return roundReducer(roundReducer(round, { type: 'ending', ending: '-xo' }), { type: 'continue' });
}

function play(round: Round, verdict: 'correct' | 'wrong'): Round {
  let now = round;
  while (now.phase === 'work') {
    while (!now.done) now = roundReducer(now, { type: 'answer', verdict });
    now = roundReducer(now, { type: 'continue' });
  }
  return now;
}

describe('the word workshop', () => {
  it('opens the rules one after the other', () => {
    expect(openRules(rules, NO_WORKSHOP).map((r) => r.id)).toEqual(['a']);
    expect(openRules(rules, { rounds: 1, stars: { a: 1 } }).map((r) => r.id)).toEqual(['a', 'b']);
    expect(createRound({ rules, ruleId: 'c', save: NO_WORKSHOP, seed: 1 })).toBeNull();
  });

  it('goes on only after the player finds the rule', () => {
    const round = createRound({ rules, ruleId: 'a', save: NO_WORKSHOP, seed: 1 })!;
    expect([...round.endings].sort()).toEqual(['-a', '-b', '-xo']);
    expect(roundReducer(round, { type: 'continue' })).toBe(round);
    const wrong = roundReducer(round, { type: 'ending', ending: '-a' });
    expect(wrong).toMatchObject({ phase: 'find', done: false, wrongEndings: ['-a'] });
    expect(begin().phase).toBe('work');
  });

  it('brings back two words of older rules, but starts with the new rule', () => {
    const { items } = begin({ rounds: 1, stars: { a: 3 } }, 'b');
    expect(items[0]!.rule.id).toBe('b');
    expect(items.filter((i) => i.rule.id === 'a')).toHaveLength(2);
    expect(items.slice(-2).map((i) => i.kind)).toEqual(['sentence', 'sentence']);
  });

  it('shows the answer after two errors, and a hint makes the result "helped"', () => {
    let round = roundReducer(begin(), { type: 'answer', verdict: 'wrong' });
    expect(round).toMatchObject({ done: false, tries: 1 });
    round = roundReducer(round, { type: 'answer', verdict: 'almost' });
    expect(round.results).toEqual([{ key: round.items[0]!.key, result: 'shown' }]);
    round = roundReducer(round, { type: 'continue' });
    round = roundReducer(round, { type: 'hint' });
    round = roundReducer(round, { type: 'answer', verdict: 'correct' });
    expect(round.results.at(-1)!.result).toBe('helped');
  });

  it('gives one to three stars, and they never go down', () => {
    const good = play(begin(), 'correct');
    const bad = play(begin(), 'wrong');
    expect([starsOf(good), starsOf(bad)]).toEqual([3, 1]);
    expect(currentItem(good)).toBeNull();
    const save = saveAfter(NO_WORKSHOP, good);
    expect(saveAfter(save, bad)).toEqual({ rounds: 2, stars: { a: 3 } });
  });

  it('marks the ending of a word', () => {
    expect(splitEnding('abxo', '-xo')).toEqual(['ab', 'xo']);
    expect(splitEnding('abzo', '-xo, -zo')).toEqual(['ab', 'zo']);
    expect(splitEnding('abc', '')).toEqual(['abc', '']);
  });
});

describe('the real rules', () => {
  const real = getContent().bundle.workshop!.data.rules;

  it('accepts every written answer, and never the English word', () => {
    for (const r of real) {
      const round = createRound({
        rules: real,
        ruleId: r.id,
        save: { rounds: 0, stars: Object.fromEntries(real.map((x) => [x.id, 1 as const])) },
        seed: 7,
      })!;
      for (const item of round.items) {
        const accepted = acceptedAnswers(item);
        for (const es of accepted) expect(checkAnswer(es, accepted).verdict).toBe('correct');
        if (item.kind === 'sentence')
          expect(checkAnswer(item.sentence.en, accepted).verdict).toBe('wrong');
      }
    }
  });
});
