import { canOpenNextZone } from '@/engine/unlocks';
import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';
import { ZONE_COPY } from '@/ui/zoneCopy';

/**
 * Home, when all quests of a region are done and the next region is still shut:
 * how many words the player knows, and how many open the path.
 */
export function NextRegionLine() {
  const zone = useGameStore((s) => s.zone);
  const openZones = useGameStore((s) => s.openZones);
  const questProgress = useGameStore((s) => s.questProgress);
  const progress = useGameStore((s) => s.progress);
  const book = bookContent();
  const here = book.zones.find((z) => z.zone === zone);
  const next = book.zones.find((z) => z.zone === zone + 1);
  if (!here || !next || openZones.includes(next.zone)) return null;
  const { knownShare } = canOpenNextZone(
    here,
    questProgress,
    Object.values(progress),
    book.coreWordIds.get(zone) ?? [],
    new Date(),
  ).conditions;
  if (knownShare.ok) return null;
  return (
    <p className="home__line" data-testid="next-region">
      {ZONE_COPY.nextRegion(
        next.name.es,
        Math.round(knownShare.needed * 100),
        Math.floor(knownShare.value * 100),
      )}
    </p>
  );
}
