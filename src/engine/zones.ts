/**
 * More than one zone (Phase 5). Pure functions.
 *
 * - Zone 1 is always open.
 * - Zone n+1 opens when the unlock rule of zone n is true (canOpenNextZone)
 *   and zone n+1 has a zone.json. An open zone stays open: the rule is
 *   checked again each time, but a zone that the player already travelled
 *   to stays open even if words fade later.
 * - The player is in one zone at a time (settings.zone). They change zone
 *   by travelling on El Mapa. The door offers the quests of that zone.
 */
import type { WordId, ZoneFile } from '@/content/schema';
import type { QuestProgress, WordProgress } from '@/engine/contracts';
import { canOpenNextZone } from '@/engine/unlocks';

export interface ZoneEntry {
  file: ZoneFile;
  coreWordIds: readonly WordId[];
}

/** The zone numbers that are open, in order. */
export function openZones(
  zones: readonly ZoneEntry[],
  questProgress: readonly QuestProgress[],
  wordProgress: readonly WordProgress[],
  now: Date,
  visited: readonly number[] = [],
): number[] {
  const sorted = [...zones].sort((a, b) => a.file.zone - b.file.zone);
  const open: number[] = [];
  for (const [i, entry] of sorted.entries()) {
    const n = entry.file.zone;
    if (i === 0) {
      open.push(n);
      continue;
    }
    const previous = sorted[i - 1];
    if (previous === undefined || !open.includes(previous.file.zone)) break;
    const ruleTrue = canOpenNextZone(
      previous.file,
      questProgress,
      wordProgress,
      previous.coreWordIds,
      now,
    ).open;
    if (ruleTrue || visited.includes(n)) open.push(n);
    else break;
  }
  return open;
}

/** The zone the player is in: the saved zone if it is open, else the first zone. */
export function activeZone(saved: number | undefined, open: readonly number[]): number {
  if (saved !== undefined && open.includes(saved)) return saved;
  return open[0] ?? 1;
}

/** An open zone that the player has not travelled to yet. null when there is none. */
export function newZone(open: readonly number[], visited: readonly number[]): number | null {
  const first = open[0];
  return open.find((n) => n !== first && !visited.includes(n)) ?? null;
}
