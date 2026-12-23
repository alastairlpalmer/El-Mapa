/**
 * Small lookups from the content files for the screens:
 * character names, quest titles, and the scene object of each word.
 */
import { getContent, type Quest } from '@/content';

interface Lookup {
  characters: Map<string, { name: string; kind: string; roleEs: string | null }>;
  questTitles: Map<string, { es: string; en: string }>;
  /** Word id → scene object id, from the `name_object` steps of all quests. */
  wordObjects: Map<string, string>;
}

let cached: Lookup | null = null;

function build(): Lookup {
  const content = getContent();
  const lookup: Lookup = { characters: new Map(), questTitles: new Map(), wordObjects: new Map() };
  for (const zone of content.bundle.zones) {
    const zoneData = zone.zone?.data;
    for (const c of zoneData?.characters ?? []) {
      lookup.characters.set(c.id, { name: c.name, kind: c.kind, roleEs: c.role.es ?? null });
    }
    for (const q of zoneData?.quests ?? []) lookup.questTitles.set(q.id, q.title);
    for (const file of zone.quests) {
      const quest: Quest = file.data;
      lookup.questTitles.set(quest.id, quest.title);
      for (const step of quest.steps) {
        if (step.kind === 'task' && step.type === 'name_object') {
          lookup.wordObjects.set(step.word, step.objectId);
        }
      }
    }
  }
  return lookup;
}

function lookup(): Lookup {
  cached ??= build();
  return cached;
}

export function characterName(id: string): string {
  return lookup().characters.get(id)?.name ?? id;
}

export function questTitle(id: string): { es: string; en: string } | null {
  return lookup().questTitles.get(id) ?? null;
}

/** All words that have an object in a scene, with the object id. */
export function wordObjectEntries(): [wordId: string, objectId: string][] {
  return [...lookup().wordObjects.entries()];
}

export function objectOfWord(wordId: string): string | null {
  return lookup().wordObjects.get(wordId) ?? null;
}
