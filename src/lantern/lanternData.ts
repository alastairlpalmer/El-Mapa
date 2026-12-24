import type { LanternFile, LanternPlace, LanternSecret } from '@/content';
import { getContent } from '@/content';
import type { LanternSave, QuestProgress } from '@/engine/contracts';
import { stopPicture } from '@/ui/bookArt';

export const NO_LIGHTS: LanternSave = { lights: 0, walks: 0, pagesRead: 0 };

export function lanternFile(): LanternFile | null {
  return getContent().bundle.lantern?.data ?? null;
}

/** The places whose quest is complete, newest first. */
export function openPlaces(
  file: LanternFile,
  questProgress: readonly QuestProgress[],
): LanternPlace[] {
  const done = new Set(questProgress.filter((q) => q.status === 'completed').map((q) => q.questId));
  return file.places.filter((p) => done.has(p.after)).reverse();
}

/** The zone of a place: the first number of its quest id. */
export function zoneOf(place: LanternPlace): number {
  return Number(/^z(\d+)/.exec(place.after)?.[1] ?? 1);
}

export function zoneName(zone: number): string {
  return getContent().bundle.zones.find((z) => z.dirZone === zone)?.zone?.data.name.es ?? '';
}

/** Zones in the order of the places, so the newest is first. */
export function placesByZone(
  places: readonly LanternPlace[],
): { zone: number; places: LanternPlace[] }[] {
  const zones = [...new Set(places.map(zoneOf))];
  return zones.map((zone) => ({ zone, places: places.filter((p) => zoneOf(p) === zone) }));
}

/** The small picture of the place, from the map page of Rosa's book. */
export function placePicture(place: LanternPlace): string | null {
  const own = stopPicture(place.scene.split('.')[1] ?? '');
  if (own) return own;
  for (const zone of getContent().bundle.zones) {
    const quest = zone.quests.find((q) => q.data.id === place.after);
    if (quest) return stopPicture(quest.data.place);
  }
  return null;
}

/** The pages that these lights open. */
export function openSecrets(file: LanternFile, lights: number): LanternSecret[] {
  return file.secrets.filter((s) => s.lights <= lights);
}

/** Lights to go to the next page, or null when all pages are open. */
export function lightsToNext(file: LanternFile, lights: number): number | null {
  const next = file.secrets.find((s) => s.lights > lights);
  return next ? next.lights - lights : null;
}
