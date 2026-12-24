import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { SCENE_SPOTS } from '@/scenes/defs/spots';
import { bookContent } from '@/ui/contentLookup';
import { linesOf, placeName, touchables, visitScenes } from '@/visit/visitData';

const done = (...ids: string[]): QuestProgress[] =>
  ids.map((questId) => ({
    questId,
    status: 'completed',
    bestAccuracy: 1,
    completedAt: null,
    updatedAt: '2026-12-24T10:00:00.000Z',
  }));
const player = { playerName: 'Robin', addressForm: 'f' as const };

describe('visits', () => {
  it('finds the places of a quest in its steps, the main place first', () => {
    expect(visitScenes('z1.q1-plaza')).toEqual(['plaza.main']);
    // The bakery quest starts in the hall. That is only a passage.
    expect(visitScenes('z1.q2-panaderia')).toEqual(['panaderia.main']);
    expect(visitScenes('z3.q1-ciudad')[0]).toBe('toledo.escuela');
    expect(visitScenes('z3.q1-ciudad')).toHaveLength(3);
    expect(visitScenes('nowhere')).toEqual([]);
  });

  it('has a place with a name for every main quest', () => {
    for (const zone of bookContent().zones)
      for (const quest of zone.quests) {
        if (quest.kind === 'culture' || quest.kind === 'side') continue;
        const [scene] = visitScenes(quest.id);
        expect(scene, quest.id).toBeDefined();
        expect(placeName(scene ?? '', null), quest.id).not.toBe('');
      }
  });

  it('gives lines of finished quests only, for this player', () => {
    expect(linesOf('tomas', 'plaza.main', [], player)).toEqual([]);
    const lines = linesOf('tomas', 'plaza.main', done('z1.q1-plaza'), player);
    expect(lines.length).toBeGreaterThan(3);
    expect(new Set(lines.map((l) => l.es)).size).toBe(lines.length);
    for (const line of lines) {
      expect(line.es + line.en).not.toMatch(/[{}]|___/);
      expect(line.sound).toMatchObject({ speak: line.es, speaker: 'tomas' });
    }
    expect(linesOf('tomas', 'reloj.torre', done('z1.q1-plaza'), player)).toEqual([]);
  });

  it('names only words that the player has met', () => {
    expect(
      touchables(
        'casa.hall',
        () => false,
        () => false,
      ),
    ).toEqual([]);
    const some = touchables(
      'casa.hall',
      (id) => id === 'z1.la-mesa',
      () => false,
    );
    expect(some.map((t) => t.id)).toEqual(['hall.mesa']);
    const all = touchables(
      'casa.hall',
      () => true,
      () => false,
    );
    expect(all.map((t) => t.id)).toEqual(
      expect.arrayContaining(['hall.puerta', 'hall.silla', 'hall.carta', 'spot:z1.la-ventana']),
    );
  });

  it('puts people on top', () => {
    const plaza = touchables(
      'plaza.main',
      () => true,
      () => true,
    );
    expect(plaza.at(-1)).toMatchObject({ person: 'tomas' });
  });

  it('has a word in the content for every painted thing', () => {
    expect(getContent().ok).toBe(true);
    for (const [scene, spots] of Object.entries(SCENE_SPOTS)) {
      for (const { word } of spots)
        expect(bookContent().words.has(word), `${scene} ${word}`).toBe(true);
      expect(new Set(spots.map((s) => s.word)).size, scene).toBe(spots.length);
    }
  });
});
