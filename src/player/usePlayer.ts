import { useMemo } from 'react';
import type { CharacterLook } from '@/engine/contracts';
import { lookOf } from '@/player/look';
import { useGameStore } from '@/store/gameStore';

/** The look of the player's character. The default when the player did not make one. */
export function usePlayerLook(): CharacterLook {
  const saved = useGameStore((s) => s.profile?.settings.character);
  return useMemo(() => lookOf(saved), [saved]);
}
