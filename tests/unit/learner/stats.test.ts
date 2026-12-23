import { describe, expect, it } from 'vitest';
import type { SessionRecord } from '@/engine/contracts';
import { createProgress, reviewProgress } from '@/learner/srs';
import { daysPlayed, overallAccuracy, wordsByState } from '@/learner/stats';

const T0 = new Date('2026-12-01T10:00:00Z');

function session(id: string, startedAt: string, accuracy: number | null, words = 4): SessionRecord {
  return { id, startedAt, endedAt: null, newWords: words, reviewedWords: 0, accuracy };
}

describe('wordsByState', () => {
  it('counts unseen, new and learning words once each', () => {
    const met = createProgress('z1.hola', T0);
    const rated = reviewProgress(createProgress('z1.si', T0), 'good', T0);
    const counts = wordsByState(
      ['z1.hola', 'z1.si', 'z1.no', 'z1.no'],
      { 'z1.hola': met, 'z1.si': rated },
      T0,
    );
    expect(counts).toEqual({ unseen: 1, new: 1, learning: 1, known: 0, mastered: 0, fading: 0 });
  });

  it('shows an overdue word as fading', () => {
    const rated = reviewProgress(createProgress('z1.si', T0), 'good', T0);
    const later = new Date(T0.getTime() + 60 * 24 * 60 * 60 * 1000);
    expect(wordsByState(['z1.si'], { 'z1.si': rated }, later).fading).toBe(1);
  });
});

describe('daysPlayed', () => {
  it('counts different days, not sessions', () => {
    const sessions = [
      session('a', '2026-12-01T08:00:00Z', 1),
      session('b', '2026-12-01T20:00:00Z', 1),
      session('c', '2026-12-03T08:00:00Z', 1),
    ];
    expect(daysPlayed(sessions)).toBe(2);
    expect(daysPlayed([])).toBe(0);
  });

  it('uses the player’s time zone', () => {
    // 23:30 UTC is the next day in Madrid (UTC+1, offset -60).
    const sessions = [
      session('a', '2026-12-01T10:00:00Z', 1),
      session('b', '2026-12-01T23:30:00Z', 1),
    ];
    expect(daysPlayed(sessions, 0)).toBe(1);
    expect(daysPlayed(sessions, -60)).toBe(2);
  });
});

describe('overallAccuracy', () => {
  it('weights each session by its words and skips sessions with no result', () => {
    const sessions = [
      session('a', '2026-12-01T08:00:00Z', 1, 3),
      session('b', '2026-12-02T08:00:00Z', 0.5, 1),
      session('c', '2026-12-03T08:00:00Z', null),
    ];
    expect(overallAccuracy(sessions)).toBeCloseTo(0.875);
    expect(overallAccuracy([])).toBeNull();
  });
});
