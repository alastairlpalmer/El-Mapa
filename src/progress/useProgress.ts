import { useMemo } from 'react';
import { getContent, renderSpanish } from '@/content';
import type { LevelsSave } from '@/engine/contracts';
import { levelRewards, titleOf, type LevelReward } from '@/progress/rewards';
import { levelView, type LevelView } from '@/progress/xp';
import { useGameStore } from '@/store/gameStore';

/** The id of a thing for the house in the scene. */
export const homeObject = (id: string): string => `home.${id}`;

const NO_LEVELS: LevelsSave = { seen: 1, hidden: [] };

let rewardsCache: LevelReward[] | null = null;
export function allRewards(): LevelReward[] {
  const { bundle } = getContent();
  rewardsCache ??= levelRewards(bundle.player?.data, bundle.progress?.data);
  return rewardsCache;
}

export function useLevel(): LevelView {
  const xp = useGameStore((s) => s.xp());
  return useMemo(() => levelView(xp), [xp]);
}

export function useLevelsSave(): LevelsSave {
  return useGameStore((s) => s.profile?.settings.levels ?? NO_LEVELS);
}

/** The title of a level in the player's form of address. */
export function useTitle(level: number): { es: string; en: string } {
  const addressForm = useGameStore((s) => s.profile?.addressForm ?? 'm');
  const title = titleOf(getContent().bundle.progress?.data, level);
  if (!title) return { es: '', en: '' };
  return { es: renderSpanish(title.es, { playerName: '', addressForm }), en: title.en };
}

/** The things for the house that the player has. `shown` = not put away. */
export function useHomeItems(): (LevelReward & { shown: boolean })[] {
  const { level } = useLevel();
  const { hidden } = useLevelsSave();
  return useMemo(
    () =>
      allRewards()
        .filter((r) => r.kind === 'home' && r.level <= level)
        .map((r) => ({ ...r, shown: !hidden.includes(r.id) })),
    [level, hidden],
  );
}
