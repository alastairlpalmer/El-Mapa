import { describe, expect, it } from 'vitest';
import type { WordProgress } from '@/engine/contracts';
import {
  COLOUR_LEVEL,
  FADING_DRAIN_DAYS,
  FADING_GRACE_DAYS,
  KNOWN_MIN_STABILITY_DAYS,
  MASTERED_MIN_STABILITY_DAYS,
  colourLevel,
  indexProgress,
  knownShare,
  masteryState,
  stabilityState,
  villageColourLevel,
} from '@/learner/mastery';
import { createProgress, recordLookup, reviewProgress } from '@/learner/srs';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-03-01T12:00:00.000Z');

function days(n: number): Date {
  return new Date(NOW.getTime() + n * DAY_MS);
}

/** A rated word with a given stability. `dueInDays` < 0 means overdue. */
function word(
  wordId: string,
  stability: number,
  dueInDays = 5,
  lookupsAfterReview = 0,
): WordProgress {
  const rated = reviewProgress(createProgress(wordId, days(-10)), 'good', days(-10));
  const dueAt = days(dueInDays).toISOString();
  return {
    ...rated,
    stability,
    dueAt,
    fsrsState: { ...rated.fsrsState, stability, due: dueAt },
    lookups: lookupsAfterReview,
  };
}

describe('constants', () => {
  it('match the plan', () => {
    expect(KNOWN_MIN_STABILITY_DAYS).toBe(7);
    expect(MASTERED_MIN_STABILITY_DAYS).toBe(21);
    expect(FADING_GRACE_DAYS).toBe(1);
  });
});

describe('masteryState', () => {
  it('no progress is new', () => {
    expect(masteryState(undefined, NOW)).toBe('new');
  });

  it('met, but not rated, is new', () => {
    expect(masteryState(createProgress('z1.x', days(-3)), NOW)).toBe('new');
  });

  it('met long ago, but not rated, is still new (not fading)', () => {
    expect(masteryState(createProgress('z1.x', days(-90)), NOW)).toBe('new');
  });

  it('after the first rating it is learning', () => {
    const rated = reviewProgress(createProgress('z1.x', NOW), 'good', NOW);
    expect(masteryState(rated, NOW)).toBe('learning');
    const missed = reviewProgress(createProgress('z1.x', NOW), 'again', NOW);
    expect(masteryState(missed, NOW)).toBe('learning');
  });

  it.each([
    [0.2, 'learning'],
    [6.99, 'learning'],
    [7, 'known'],
    [20.99, 'known'],
    [21, 'mastered'],
    [400, 'mastered'],
  ] as const)('stability %f days → %s', (stability, state) => {
    expect(masteryState(word('z1.x', stability), NOW)).toBe(state);
    expect(stabilityState(word('z1.x', stability))).toBe(state);
  });

  it('real reviews reach known, then mastered', () => {
    let progress = createProgress('z1.x', NOW);
    let now = NOW;
    const states: string[] = [];
    for (let i = 0; i < 3; i++) {
      progress = reviewProgress(progress, 'good', now);
      states.push(masteryState(progress, now));
      now = new Date(progress.dueAt);
    }
    expect(states).toEqual(['learning', 'known', 'mastered']);
  });

  describe('fading', () => {
    it('not due yet: not fading', () => {
      expect(masteryState(word('z1.x', 10, 0.5), NOW)).toBe('known');
    });
    it('due one minute ago: not fading', () => {
      expect(masteryState(word('z1.x', 10, -1 / 1440), NOW)).toBe('known');
    });
    it('overdue by exactly the grace time: not fading', () => {
      expect(masteryState(word('z1.x', 10, -FADING_GRACE_DAYS), NOW)).toBe('known');
    });
    it('overdue by more than the grace time: fading', () => {
      expect(masteryState(word('z1.x', 10, -FADING_GRACE_DAYS - 1 / 1440), NOW)).toBe('fading');
    });
    it.each([3, 10, 30])('fading wins for stability %i', (stability) => {
      expect(masteryState(word('z1.x', stability, -5), NOW)).toBe('fading');
    });
    it('stabilityState ignores fading', () => {
      expect(stabilityState(word('z1.x', 30, -5))).toBe('mastered');
    });
    it('one review restores the word', () => {
      const fading = word('z1.x', 10, -5);
      expect(masteryState(reviewProgress(fading, 'good', NOW), NOW)).not.toBe('fading');
    });
  });

  describe('lookups', () => {
    it('one lookup takes a word at the border back to learning', () => {
      expect(masteryState(word('z1.x', 7.5), NOW)).toBe('known');
      expect(masteryState(word('z1.x', 7.5, 5, 1), NOW)).toBe('learning');
    });
    it('one lookup does not move a word well inside its state', () => {
      expect(masteryState(word('z1.x', 12, 5, 1), NOW)).toBe('known');
    });
    it('many lookups lower a word by 41% at most', () => {
      expect(masteryState(word('z1.x', 36, 5, 50), NOW)).toBe('mastered');
      expect(masteryState(word('z1.x', 35, 5, 50), NOW)).toBe('known');
    });
    it('recordLookup has the same effect', () => {
      const looked = recordLookup(word('z1.x', 21.5), NOW);
      expect(masteryState(looked, NOW)).toBe('known');
    });
  });
});

describe('colourLevel', () => {
  it('gives the level of each state', () => {
    expect(colourLevel(undefined, NOW)).toBe(0);
    expect(colourLevel(createProgress('z1.x', NOW), NOW)).toBe(COLOUR_LEVEL.new);
    expect(colourLevel(word('z1.x', 3), NOW)).toBe(COLOUR_LEVEL.learning);
    expect(colourLevel(word('z1.x', 10), NOW)).toBe(1);
    expect(colourLevel(word('z1.x', 30), NOW)).toBe(1);
  });

  it('learning is paler than known', () => {
    expect(COLOUR_LEVEL.learning).toBeGreaterThan(COLOUR_LEVEL.new);
    expect(COLOUR_LEVEL.learning).toBeLessThan(COLOUR_LEVEL.known);
    expect(COLOUR_LEVEL.fadingFloor).toBeGreaterThan(COLOUR_LEVEL.new);
    expect(COLOUR_LEVEL.fadingFloor).toBeLessThan(COLOUR_LEVEL.learning);
  });

  it('keeps full colour inside the grace time', () => {
    expect(colourLevel(word('z1.x', 10, -0.5), NOW)).toBe(1);
    expect(colourLevel(word('z1.x', 10, -FADING_GRACE_DAYS), NOW)).toBe(1);
  });

  it('drains slowly while fading, down to the floor', () => {
    const at = (overdue: number) => colourLevel(word('z1.x', 10, -overdue), NOW);
    const levels = [2, 5, 10, 20, 31].map(at);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]!).toBeLessThan(levels[i - 1]!);
    }
    expect(at(2)).toBeGreaterThan(0.95);
    expect(at(FADING_GRACE_DAYS + FADING_DRAIN_DAYS / 2)).toBeCloseTo(
      (1 + COLOUR_LEVEL.fadingFloor) / 2,
      6,
    );
    expect(at(FADING_GRACE_DAYS + FADING_DRAIN_DAYS)).toBeCloseTo(COLOUR_LEVEL.fadingFloor, 6);
    expect(at(500)).toBeCloseTo(COLOUR_LEVEL.fadingFloor, 6);
  });

  it('a fading learning word starts from the pale level', () => {
    const level = colourLevel(word('z1.x', 3, -10), NOW);
    expect(level).toBeLessThan(COLOUR_LEVEL.learning);
    expect(level).toBeGreaterThan(COLOUR_LEVEL.fadingFloor);
  });

  it('is always from 0 to 1', () => {
    for (const stability of [0.1, 5, 7, 21, 1000]) {
      for (const due of [100, 0, -1, -15, -1000]) {
        const level = colourLevel(word('z1.x', stability, due), NOW);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('knownShare', () => {
  const all = [
    word('z1.a', 30),
    word('z1.b', 10),
    word('z1.c', 3),
    createProgress('z1.d', NOW),
    word('z1.f', 10, -8), // fading, known under it
  ];
  const byWord = indexProgress(all);

  it('counts known and mastered words', () => {
    expect(knownShare(['z1.a', 'z1.b', 'z1.c', 'z1.d'], byWord, NOW)).toBe(0.5);
  });

  it('counts a word with no progress as not known', () => {
    expect(knownShare(['z1.a', 'z1.zzz'], byWord, NOW)).toBe(0.5);
  });

  it('counts fading words by default', () => {
    expect(knownShare(['z1.a', 'z1.f'], byWord, NOW)).toBe(1);
  });

  it('can leave fading words out', () => {
    expect(knownShare(['z1.a', 'z1.f'], byWord, NOW, { countFading: false })).toBe(0.5);
  });

  it('gives 0 for an empty list', () => {
    expect(knownShare([], byWord, NOW)).toBe(0);
  });

  it('counts a repeated id one time', () => {
    expect(knownShare(['z1.a', 'z1.a', 'z1.c'], byWord, NOW)).toBe(0.5);
  });

  it('takes a plain object too', () => {
    const record = Object.fromEntries(all.map((p) => [p.wordId, p]));
    expect(knownShare(['z1.a', 'z1.b', 'z1.c', 'z1.d'], record, NOW)).toBe(0.5);
    expect(knownShare(['toString', 'z1.a'], record, NOW)).toBe(0.5);
  });

  it('gives 4 of 5 as 0.8', () => {
    const five = [
      word('z1.1', 8),
      word('z1.2', 8),
      word('z1.3', 8),
      word('z1.4', 8),
      word('z1.5', 2),
    ];
    const ids = five.map((p) => p.wordId);
    expect(knownShare(ids, indexProgress(five), NOW)).toBe(0.8);
  });
});

describe('villageColourLevel', () => {
  it('is the share of core words known or mastered, without fading words', () => {
    const all = [word('z1.a', 30), word('z1.b', 10), word('z1.c', 3), word('z1.f', 10, -8)];
    const ids = all.map((p) => p.wordId);
    expect(villageColourLevel(ids, indexProgress(all), NOW)).toBe(0.5);
  });

  it('is 0 for a new player and 1 when all is known', () => {
    expect(villageColourLevel(['z1.a', 'z1.b'], new Map(), NOW)).toBe(0);
    const all = [word('z1.a', 30), word('z1.b', 10)];
    expect(villageColourLevel(['z1.a', 'z1.b'], indexProgress(all), NOW)).toBe(1);
  });
});
