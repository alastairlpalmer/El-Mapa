/**
 * The El Mapa screen data: each quest of a zone as a stop on the map, with its
 * state, plus the map pieces. Rules: design/PLAN.md "Unlock rules".
 */
import type { ZoneFile, ZoneQuestEntry } from '@/content/schema';
import type { QuestProgress } from '@/engine/contracts';
import { isQuestAvailable, isQuestComplete, mapPieces } from '@/engine/unlocks';

/** done = complete; open = can start now; locked = an earlier quest is not complete. */
export type StopStatus = 'done' | 'open' | 'locked';

export interface MapStop {
  questId: string;
  kind: ZoneQuestEntry['kind'];
  title: ZoneQuestEntry['title'];
  place: string;
  status: StopStatus;
}

export interface ZoneMapView {
  stops: MapStop[];
  pieces: { earned: number; total: number; complete: boolean };
}

export function zoneMapView(zone: ZoneFile, questProgress: readonly QuestProgress[]): ZoneMapView {
  const stops = zone.quests
    .filter((q) => q.kind !== 'culture' && q.kind !== 'side' && q.kind !== 'pack')
    .map((q): MapStop => {
      let status: StopStatus = 'locked';
      if (isQuestComplete(q.id, questProgress)) status = 'done';
      else if (isQuestAvailable(q.id, zone, questProgress)) status = 'open';
      return { questId: q.id, kind: q.kind, title: q.title, place: q.place, status };
    });
  return { stops, pieces: mapPieces(zone, questProgress) };
}
