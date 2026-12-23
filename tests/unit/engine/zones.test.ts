import { describe, expect, it } from 'vitest';
import type { ZoneFile } from '@/content/schema';
import type { QuestProgress, WordProgress } from '@/engine/contracts';
import { activeZone, newZone, openZones, type ZoneEntry } from '@/engine/zones';
import { createProgress, reviewProgress } from '@/learner/srs';

const NOW = new Date('2026-03-01T12:00:00.000Z');

function zoneFile(n: number): ZoneFile {
  return {
    review: 'not_reviewed',
    id: `z${n}`,
    zone: n,
    name: { es: `Zona ${n}`, en: `Zone ${n}` },
    cefr: 'A1',
    description: 'A test zone.',
    characters: [],
    quests: [
      {
        id: `z${n}.boss`,
        kind: 'boss',
        title: { es: 'b', en: 'b' },
        place: 'plaza',
        requires: [],
        status: 'ready',
      },
    ],
    unlock: { zone: n, bossQuest: `z${n}.boss`, minKnownShare: 0.8, listeningCheck: `z${n}.boss` },
  };
}

const done = (id: string): QuestProgress => ({
  questId: id,
  status: 'completed',
  bestAccuracy: 1,
  completedAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
});

function known(id: string): WordProgress {
  const rated = reviewProgress(createProgress(id, NOW), 'good', NOW);
  return { ...rated, stability: 10, fsrsState: { ...rated.fsrsState, stability: 10 } };
}

const zones: ZoneEntry[] = [
  { file: zoneFile(2), coreWordIds: ['z2.a'] },
  { file: zoneFile(1), coreWordIds: ['z1.a', 'z1.b'] },
  { file: zoneFile(3), coreWordIds: ['z3.a'] },
];

describe('openZones', () => {
  it('opens only zone 1 at the start', () => {
    expect(openZones(zones, [], [], NOW)).toEqual([1]);
  });

  it('opens zone 2 when the rule of zone 1 is true', () => {
    expect(openZones(zones, [done('z1.boss')], [known('z1.a'), known('z1.b')], NOW)).toEqual([
      1, 2,
    ]);
  });

  it('keeps zone 2 closed when words are missing', () => {
    expect(openZones(zones, [done('z1.boss')], [known('z1.a')], NOW)).toEqual([1]);
  });

  it('keeps a visited zone open after words fade', () => {
    expect(openZones(zones, [done('z1.boss')], [], NOW, [2])).toEqual([1, 2]);
  });

  it('never skips a zone', () => {
    // Zone 2's rule is true, but zone 2 itself is not open.
    expect(openZones(zones, [done('z2.boss')], [known('z2.a')], NOW)).toEqual([1]);
  });
});

describe('activeZone and newZone', () => {
  it('uses the saved zone only when it is open', () => {
    expect(activeZone(2, [1, 2])).toBe(2);
    expect(activeZone(3, [1, 2])).toBe(1);
    expect(activeZone(undefined, [1])).toBe(1);
  });

  it('finds an open zone that was never visited', () => {
    expect(newZone([1], [])).toBeNull();
    expect(newZone([1, 2], [])).toBe(2);
    expect(newZone([1, 2], [2])).toBeNull();
  });
});
