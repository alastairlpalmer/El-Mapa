/** What a quest is in the story: a chapter of a region, a favour, or a lesson of the gallery. */
import type { ZoneFile } from '@/content/schema';
import { bookContent } from '@/ui/contentLookup';

export type Chapter = { zone: number; region: string } & (
  { kind: 'chapter'; number: number; total: number } | { kind: 'favour' } | { kind: 'culture' }
);

export function chapterIn(zones: readonly ZoneFile[], questId: string): Chapter | null {
  for (const zone of zones) {
    const quest = zone.quests.find((q) => q.id === questId);
    if (!quest) continue;
    const base = { zone: zone.zone, region: zone.name.es };
    if (quest.kind === 'side' || quest.kind === 'pack') return { ...base, kind: 'favour' };
    if (quest.kind === 'culture') return { ...base, kind: 'culture' };
    const story = zone.quests.filter(
      (q) => q.kind !== 'side' && q.kind !== 'culture' && q.kind !== 'pack',
    );
    return { ...base, kind: 'chapter', number: story.indexOf(quest) + 1, total: story.length };
  }
  return null;
}

/** Null for a daily review and for the games: they are not in the story. */
export function chapterOf(questId: string): Chapter | null {
  return chapterIn(bookContent().zones, questId);
}
