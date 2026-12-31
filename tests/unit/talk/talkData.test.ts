import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { talkRegions } from '@/talk/talkData';

const done = (ids: readonly string[]): QuestProgress[] =>
  ids.map((questId) => ({
    questId,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
const { bundle } = getContent();
const all = done(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));

describe('talkRegions', () => {
  it('is empty before the plaza, then has the people that the player met', () => {
    expect(talkRegions(done(['z1.p-llegada']))).toEqual([]);
    const [region] = talkRegions(done(['z1.p-llegada', 'z1.q1-plaza']));
    expect(region?.chats.map((c) => c.id)).toEqual(['z1-tomas-1', 'z1-javi-1']);
    expect(region?.scenes.get('tomas')).toEqual(['plaza.main']);
  });

  it('opens the talk of a word pack when the pack is complete', () => {
    const [region] = talkRegions(done(['z1.p-llegada', 'z1.q1-plaza', 'z1.v2-cortesia']));
    expect(region?.chats.map((c) => c.id)).toContain('z1.v2-cortesia');
  });

  it('has people in every region at the end, and each talk of content/talk has a place', () => {
    const regions = talkRegions(all);
    expect(regions.map((r) => r.zone)).toEqual(bundle.zones.map((z) => z.dirZone).reverse());
    const open = new Set(regions.flatMap((r) => r.chats.map((c) => c.id)));
    const written = bundle.talk!.data.chats.map((c) => c.id);
    expect(written.filter((id) => !open.has(id))).toEqual([]);
    for (const region of regions)
      for (const chat of region.chats) expect(region.scenes.get(chat.who)).not.toEqual([]);
  });
});
