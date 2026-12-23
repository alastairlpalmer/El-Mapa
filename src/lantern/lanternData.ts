import type { LanternFile, LanternPlace, LanternSecret } from '@/content';
import { getContent } from '@/content';
import type { LanternSave, QuestProgress } from '@/engine/contracts';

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

/** The pages that these lights open. */
export function openSecrets(file: LanternFile, lights: number): LanternSecret[] {
  return file.secrets.filter((s) => s.lights <= lights);
}

/** Lights to go to the next page, or null when all pages are open. */
export function lightsToNext(file: LanternFile, lights: number): number | null {
  const next = file.secrets.find((s) => s.lights > lights);
  return next ? next.lights - lights : null;
}
