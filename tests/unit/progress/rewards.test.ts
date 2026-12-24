import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import { DEFAULT_LOOK, LOOK_OPTIONS, randomLook } from '@/player/look';
import { levelRewards, rewardsBetween, titleOf } from '@/progress/rewards';
import { homeObject } from '@/progress/useProgress';
import { casaHall } from '@/scenes/defs/casaHall';

const { player, progress } = getContent().bundle;
const rewards = levelRewards(player?.data, progress?.data);

describe('rewards of the levels', () => {
  it('has one reward for a level, and one for each of the first levels', () => {
    const levels = rewards.map((r) => r.level);
    expect(new Set(levels).size).toBe(levels.length);
    expect(levels.slice(0, 9)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(rewards.map((r) => r.key)).size).toBe(rewards.length);
  });

  it('gives each reward one time', () => {
    expect(rewardsBetween(rewards, 1, 3).map((r) => r.level)).toEqual([2, 3]);
    expect(rewardsBetween(rewards, 3, 3)).toEqual([]);
  });

  it('has a place and a picture for each thing for the house', () => {
    const things = rewards.filter((r) => r.kind === 'home').map((r) => homeObject(r.id));
    expect((casaHall.extras ?? []).map((e) => e.id).sort()).toEqual(things.sort());
    for (const extra of casaHall.extras ?? [])
      expect(existsSync(resolve(process.cwd(), 'assets', extra.texture.path))).toBe(true);
  });

  it('never takes away a choice that players had before the levels', () => {
    const locked = rewards.flatMap((r) => (r.kind === 'look' ? [r.key] : []));
    for (const id of ['tshirt', 'hoodie', 'shirt', 'dress', 'jacket'])
      expect(locked).not.toContain(`outfit.${id}`);
    for (const id of ['terracotta', 'mustard', 'olive', 'sky', 'indigo', 'plum'])
      expect(locked).not.toContain(`outfitColour.${id}`);
  });

  it('has a title for every level', () => {
    expect(titleOf(progress?.data, 1)?.en).toBe('Newcomer');
    expect(titleOf(progress?.data, 9)?.en).toBe('Traveller');
    expect(titleOf(progress?.data, 500)?.en).toBe('Guardian of time');
  });

  it('does not pick locked clothes by chance', () => {
    const last = randomLook(
      DEFAULT_LOOK,
      (_, id) => id !== 'cape' && id !== 'gold',
      () => 0.999,
    );
    expect(last.outfit).toBe('suit');
    expect(last.outfitColour).toBe('ink');
    expect(LOOK_OPTIONS.outfit.at(-1)).toBe('cape');
  });
});
