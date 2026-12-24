import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { buildStory, givers } from '@/story/story';

const { bundle } = getContent();
const done = (questId: string, day = 1): QuestProgress => ({
  questId,
  status: 'completed',
  bestAccuracy: 1,
  completedAt: `2026-12-0${day}T10:00:00.000Z`,
  updatedAt: `2026-12-0${day}T10:00:00.000Z`,
});

describe('the story so far', () => {
  it('tells only finished quests, the newest region and the newest part first', () => {
    const story = buildStory(bundle, [
      done('z1.p-llegada', 1),
      done('z1.q1-plaza', 3),
      done('z1.f1-recado', 2),
      done('z2.q1-etapa', 4),
      { ...done('z2.q2-flechas'), status: 'in_progress', completedAt: null },
    ]);
    expect(story.regions.map((r) => r.zone)).toEqual([2, 1]);
    expect(story.regions[0]?.parts.map((p) => p.questId)).toEqual(['z2.q1-etapa']);
    expect(story.regions[1]?.parts.map((p) => [p.questId, p.favour])).toEqual([
      ['z1.q1-plaza', false],
      ['z1.f1-recado', true],
      ['z1.p-llegada', false],
    ]);
    expect(story.more).toBe(true);
  });

  it('keeps the letters of a quest', () => {
    const story = buildStory(bundle, [done('z1.p-llegada')]);
    expect(story.regions[0]?.parts[0]?.letterIds).toEqual(['z1.letter-rosa-01']);
  });

  it('skips a quest with no recap', () => {
    const without = { ...bundle, recaps: undefined };
    expect(buildStory(without, [done('z1.p-llegada')])).toEqual({ regions: [], more: true });
  });

  it('has no empty page after the last chapter', () => {
    const all = bundle.zones.flatMap((z) => z.zone?.data.quests.map((q) => done(q.id)) ?? []);
    expect(buildStory(bundle, all).more).toBe(false);
  });
});

describe('who gives what', () => {
  it('names one quest for each postcard', () => {
    const postcards = givers(bundle, 'postcard');
    const ids = bundle.zones.flatMap((z) => z.postcards.map((p) => p.data.id));
    expect(postcards.map((g) => g.itemId).sort()).toEqual([...ids].sort());
    expect(postcards.find((g) => g.itemId === 'z1.postcard-plaza')?.questId).toBe('z1.q1-plaza');
  });

  it('gives a tool card the zone of its quest', () => {
    expect(givers(bundle, 'tool_card').find((g) => g.itemId === 'gender')?.zone).toBe(1);
  });
});
