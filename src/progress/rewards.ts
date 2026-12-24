/**
 * What the levels give: clothes for the character, and things for the house. Pure data.
 * The clothes are the choices with a `level` in content/player/player.json.
 * The things for the house and the titles are in content/progress/progress.json.
 */
import type { HomeItem, Localized, PlayerFile, ProgressFile } from '@/content/schema';
import type { LookPart } from '@/player/look';

interface RewardBase {
  /** The same for the same reward in every version of the game. */
  key: string;
  id: string;
  level: number;
  es: string;
  en: string;
  line: HomeItem['line'];
}
export type LevelReward =
  (RewardBase & { kind: 'home' }) | (RewardBase & { kind: 'look'; part: LookPart });

/** All rewards, the first level first. */
export function levelRewards(
  player: PlayerFile | undefined,
  progress: ProgressFile | undefined,
): LevelReward[] {
  const clothes = (player?.parts ?? []).flatMap((part) =>
    part.options.flatMap(({ id, level, es, en, line }): LevelReward[] =>
      level === undefined
        ? []
        : [
            {
              kind: 'look',
              part: part.id as LookPart,
              key: `${part.id}.${id}`,
              ...{ id, level, es, en, line },
            },
          ],
    ),
  );
  const things = (progress?.home ?? []).map((item): LevelReward => ({
    kind: 'home',
    key: `home.${item.id}`,
    ...item,
  }));
  return [...clothes, ...things].sort((a, b) => a.level - b.level);
}

/** The rewards of the levels after `from`, up to `to`. */
export function rewardsBetween(
  rewards: readonly LevelReward[],
  from: number,
  to: number,
): LevelReward[] {
  return rewards.filter((r) => r.level > from && r.level <= to);
}

/** The title of a level: the last one that the player reached. */
export function titleOf(progress: ProgressFile | undefined, level: number): Localized | null {
  return progress?.titles.filter((title) => title.level <= level).at(-1) ?? null;
}
