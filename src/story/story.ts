/**
 * What the story page and the museum show. Pure functions on the content and the player data.
 */
import type { ContentBundle } from '@/content';
import type { Localized, Quest, Reward, ZoneQuestEntry } from '@/content/schema';
import type { QuestProgress } from '@/engine/contracts';
import { isQuestComplete } from '@/engine/unlocks';

export interface StoryPart {
  questId: string;
  title: Localized;
  place: string;
  favour: boolean;
  text: string;
  /** Letters of this quest, in order. */
  letterIds: string[];
}

export interface StoryRegion {
  zone: number;
  name: Localized;
  /** The newest part first. */
  parts: StoryPart[];
}

export interface Story {
  /** The newest region first. A region with nothing to tell is not in the list. */
  regions: StoryRegion[];
  /** true = a chapter of the story is not finished yet. */
  more: boolean;
}

const isChapter = (entry: ZoneQuestEntry) =>
  entry.kind !== 'culture' && entry.kind !== 'side' && entry.kind !== 'pack';

function lettersOf(quest: Quest | undefined): string[] {
  const ids = (quest?.steps ?? []).flatMap((step) => (step.kind === 'letter' ? [step.letter] : []));
  return [...new Set(ids)];
}

export function buildStory(bundle: ContentBundle, progress: readonly QuestProgress[]): Story {
  const recaps = bundle.recaps?.data.recaps ?? {};
  const doneAt = new Map(progress.map((q) => [q.questId, q.completedAt ?? '']));
  const zones = bundle.zones.flatMap((z) =>
    z.zone ? [{ file: z.zone.data, quests: z.quests }] : [],
  );
  const regions = zones.map(({ file, quests }) => {
    const parts = file.quests.flatMap((entry) => {
      const text = recaps[entry.id];
      if (
        entry.kind === 'culture' ||
        entry.kind === 'pack' ||
        !text ||
        !isQuestComplete(entry.id, progress)
      )
        return [];
      return {
        questId: entry.id,
        title: entry.title,
        place: entry.place,
        favour: entry.kind === 'side',
        text,
        letterIds: lettersOf(quests.find((q) => q.data.id === entry.id)?.data),
      };
    });
    const order = (id: string) => doneAt.get(id) ?? '';
    // As it happened. Quests with the same time keep the order of the zone file.
    parts.sort((a, b) => order(a.questId).localeCompare(order(b.questId)));
    return { zone: file.zone, name: file.name, parts: parts.reverse() };
  });
  return {
    regions: regions.filter((r) => r.parts.length > 0).sort((a, b) => b.zone - a.zone),
    more: zones.some(({ file }) =>
      file.quests.some(
        (e) => isChapter(e) && e.status === 'ready' && !isQuestComplete(e.id, progress),
      ),
    ),
  };
}

/** The quest that gives a postcard or a tool card, and its zone. */
export interface Giver {
  itemId: string;
  zone: number;
  questId: string;
  title: Localized;
}

/** Every postcard or tool card that a quest gives, in the order of the story. */
export function givers(bundle: ContentBundle, kind: 'postcard' | 'tool_card'): Giver[] {
  const idOf = (reward: Reward) =>
    kind === 'postcard' && reward.kind === 'postcard'
      ? reward.postcardId
      : kind === 'tool_card' && reward.kind === 'tool_card'
        ? reward.grammarId
        : null;
  const found = new Map<string, Giver>();
  for (const zone of bundle.zones) {
    for (const entry of zone.zone?.data.quests ?? []) {
      const quest = zone.quests.find((q) => q.data.id === entry.id)?.data;
      for (const reward of quest?.rewards ?? []) {
        const itemId = idOf(reward);
        if (!quest || !itemId || found.has(itemId)) continue;
        found.set(itemId, { itemId, zone: quest.zone, questId: quest.id, title: quest.title });
      }
    }
  }
  return [...found.values()];
}
