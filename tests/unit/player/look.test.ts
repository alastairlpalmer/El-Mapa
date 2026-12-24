import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import {
  DEFAULT_LOOK,
  finishedZones,
  LOOK_OPTIONS,
  LOOK_PARTS,
  lookLayers,
  lookOf,
  PLAYER_FACES,
  randomLook,
} from '@/player/look';

const exists = (path: string) => existsSync(resolve(process.cwd(), 'assets', path));

describe('the look of the player', () => {
  it('has a name in the content for each choice, in the same order', () => {
    const file = getContent().bundle.player?.data;
    expect(file?.parts.map((p) => p.id)).toEqual(LOOK_PARTS);
    for (const part of file?.parts ?? []) {
      expect(part.options.map((o) => o.id)).toEqual(LOOK_OPTIONS[part.id as 'skin']);
    }
    expect(file?.address.map((o) => o.id)).toEqual(['m', 'f']);
  });

  it('shows the colours of the drawings on the buttons', async () => {
    const path = '../../../scripts/art/sources/player.mjs';
    const art = (await import(/* @vite-ignore */ path)) as Record<string, Record<string, string>>;
    const css = readFileSync(resolve(process.cwd(), 'src/ui/tokens.css'), 'utf8');
    const colours = { ...art.SKINS, ...art.HAIR_COLOURS, ...art.CLOTH_COLOURS };
    expect(Object.keys(colours)).toHaveLength(22);
    for (const [id, hex] of Object.entries(colours)) {
      expect(css).toContain(`--color-player-${id}: ${hex.toLowerCase()};`);
    }
  });

  it('has a keepsake for each zone', () => {
    const part = getContent().bundle.player?.data.parts.find((p) => p.id === 'keepsake');
    expect(part?.options.map((o) => o.zone)).toEqual([undefined, 1, 2, 3, 4, 5, 6]);
  });

  it('has an image for every choice', () => {
    const missing = new Set<string>();
    const check = (look: Parameters<typeof lookLayers>[0]) => {
      const { behind, face, front } = lookLayers(look);
      for (const path of [...behind, ...PLAYER_FACES.map(face), ...front]) {
        if (!exists(path)) missing.add(path);
      }
    };
    for (const part of LOOK_PARTS) {
      for (const id of LOOK_OPTIONS[part]) check({ ...DEFAULT_LOOK, [part]: id });
    }
    for (const hair of LOOK_OPTIONS.hair)
      for (const hairColour of LOOK_OPTIONS.hairColour)
        for (const beard of LOOK_OPTIONS.beard) check({ ...DEFAULT_LOOK, hair, hairColour, beard });
    for (const outfit of LOOK_OPTIONS.outfit)
      for (const outfitColour of LOOK_OPTIONS.outfitColour)
        check({ ...DEFAULT_LOOK, hair: 'scarf', outfit, outfitColour });
    expect([...missing]).toEqual([]);
  });

  it('gives the default for a missing or unknown choice', () => {
    expect(lookOf(undefined)).toEqual(DEFAULT_LOOK);
    expect(lookOf({ hair: 'wings', skin: 's5' })).toEqual({ ...DEFAULT_LOOK, skin: 's5' });
  });

  it('a character by chance is a real one and keeps the keepsake', () => {
    for (const value of [0, 0.3, 0.62, 0.999]) {
      const look = randomLook({ hat: 'cap', keepsake: 'shell' }, undefined, () => value);
      expect(lookOf(look)).toEqual(look);
      expect(look.keepsake).toBe('shell');
    }
  });

  it('a zone is finished when its last quest is complete', () => {
    const zones = [
      { zone: 1, unlock: { bossQuest: 'z1.boss' } },
      { zone: 2, unlock: { bossQuest: 'z2.boss' } },
    ];
    const done = finishedZones(zones, [
      { questId: 'z1.boss', status: 'completed' },
      { questId: 'z2.boss', status: 'in_progress' },
    ]);
    expect([...done]).toEqual([1]);
  });
});
