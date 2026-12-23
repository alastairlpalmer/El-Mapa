import { describe, expect, it } from 'vitest';
import { ZoneFileSchema } from '@/content/schema';
import type { QuestProgress } from '@/engine/contracts';
import { zoneMapView } from '@/engine/zoneMap';
import zone1Json from '@content/zones/zone1/zone.json';

const zone1 = ZoneFileSchema.parse(zone1Json);

function done(questId: string): QuestProgress {
  return {
    questId,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  };
}

describe('zoneMapView (Zone 1)', () => {
  it('a new player: the Prologue is open, the rest is locked, no pieces', () => {
    const view = zoneMapView(zone1, []);
    expect(view.stops.map((s) => s.status)).toEqual([
      'open',
      ...Array<string>(view.stops.length - 1).fill('locked'),
    ]);
    expect(view.pieces).toEqual({ earned: 0, total: 7, complete: false });
  });

  it('after Quest 2: three stops done, Quest 3 open, the Fiesta locked', () => {
    const view = zoneMapView(zone1, ['z1.p-llegada', 'z1.q1-plaza', 'z1.q2-panaderia'].map(done));
    const status = Object.fromEntries(view.stops.map((s) => [s.questId, s.status]));
    expect(status).toMatchObject({
      'z1.q2-panaderia': 'done',
      'z1.q3-llave': 'open',
      'z1.q4-familia': 'locked',
      'z1.boss-fiesta': 'locked',
    });
    expect(view.pieces.earned).toBe(2);
  });

  it('all main quests done: the region is complete and the Fiesta is open', () => {
    const ids = zone1.quests.filter((q) => q.kind !== 'boss').map((q) => q.id);
    const view = zoneMapView(zone1, ids.map(done));
    expect(view.pieces.complete).toBe(true);
    expect(view.stops.at(-1)).toMatchObject({ questId: 'z1.boss-fiesta', status: 'open' });
  });
});

describe('zoneMapView and favours', () => {
  it('favours are not stops on the map', () => {
    const withSide = {
      ...zone1,
      quests: [
        ...zone1.quests,
        {
          id: 'z1.f1-recado',
          kind: 'side' as const,
          title: { es: 'Un recado', en: 'An errand' },
          place: 'plaza',
          requires: ['z1.boss-fiesta'],
          status: 'ready' as const,
        },
      ],
    };
    const view = zoneMapView(withSide, []);
    expect(view.stops.some((s) => s.questId === 'z1.f1-recado')).toBe(false);
  });
});
