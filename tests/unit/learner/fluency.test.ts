import { describe, expect, it } from 'vitest';
import { LEVELS, goalNeeds, levelByWords, projectFluency } from '@/learner/fluency';

const now = new Date('2027-01-01T12:00:00Z');
const project = (minutesDone: number, knownWords: number, minutesADay: number) =>
  projectFluency({ goal: 'B2', minutesDone, knownWords, minutesADay, now });

describe('levels', () => {
  it('go up in words and hours', () => {
    for (let i = 1; i < LEVELS.length; i += 1) {
      expect(LEVELS[i]!.words).toBeGreaterThan(LEVELS[i - 1]!.words);
      expect(LEVELS[i]!.hours[0]).toBeGreaterThan(LEVELS[i - 1]!.hours[1]);
    }
  });

  it('finds the level for a number of words', () => {
    expect([0, 1499, 1500, 3250, 9000].map(levelByWords)).toEqual(['A1', 'A1', 'A2', 'B2', 'C2']);
  });
});

describe('projectFluency', () => {
  it('uses the study hours for a new player', () => {
    expect(goalNeeds('B2')).toEqual({ words: 3250, minutes: 33_000 });
    const result = project(0, 0, 15);
    expect(result).toMatchObject({ days: 2200, slowest: 'hours' });
    expect(result?.date.toISOString().slice(0, 7)).toBe('2033-01');
  });

  it('is two times faster with two times the minutes', () => {
    expect(project(0, 0, 30)?.days).toBe(1100);
  });

  it('uses the player’s own speed with words when that is slower', () => {
    // 20 minutes a word, and 3,150 words left.
    expect(project(2000, 100, 60)).toMatchObject({ minutesLeft: 63_000, slowest: 'words' });
  });

  it('does not trust the speed of the first words', () => {
    expect(project(1000, 10, 60)?.slowest).toBe('hours');
  });

  it('needs time each day, but not when the goal is reached', () => {
    expect(project(0, 0, 0)).toBeNull();
    expect(project(40_000, 4000, 0)?.days).toBe(0);
  });
});
