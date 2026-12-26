/**
 * Small lookups from the content files for the screens:
 * character names, quest titles, and the scene object of each word.
 */
import { getContent, type Quest } from '@/content';
import { SCENE_DEFS } from '@/scenes/defs';

interface Lookup {
  characters: Map<string, { name: string; kind: string; roleEs: string | null }>;
  questTitles: Map<string, { es: string; en: string }>;
  /** Quest id → name of its zone. */
  questPlaces: Map<string, string>;
  home: string;
  wordTexts: Map<string, string>;
  /** Word id → scene object id, from the `name_object` steps of all quests. */
  wordObjects: Map<string, string>;
  /**
   * Every (word, object) pair: the name_object pairs, and the nameable scene
   * objects that use the word's picture (the food on the bakery counter).
   */
  pairs: [string, string][];
}

let cached: Lookup | null = null;

function build(): Lookup {
  const content = getContent();
  const lookup: Lookup = {
    characters: new Map(),
    questTitles: new Map(),
    questPlaces: new Map(),
    home: content.bundle.zones.find((z) => z.dirZone === 1)?.zone?.data.name.es ?? '',
    wordTexts: new Map(),
    wordObjects: new Map(),
    pairs: [],
  };
  const wordsByImage = new Map<string, string>();
  for (const zone of content.bundle.zones) {
    const zoneData = zone.zone?.data;
    for (const c of zoneData?.characters ?? []) {
      lookup.characters.set(c.id, { name: c.name, kind: c.kind, roleEs: c.role.es ?? null });
    }
    for (const q of zoneData?.quests ?? []) lookup.questTitles.set(q.id, q.title);
    for (const word of zone.words?.data.words ?? []) {
      lookup.wordTexts.set(word.id, word.es);
      if (word.image) wordsByImage.set(word.image, word.id);
    }
    for (const file of zone.quests) {
      const quest: Quest = file.data;
      lookup.questTitles.set(quest.id, quest.title);
      if (zoneData) lookup.questPlaces.set(quest.id, zoneData.name.es);
      for (const step of quest.steps) {
        if (step.kind === 'task' && step.type === 'name_object') {
          lookup.wordObjects.set(step.word, step.objectId);
        }
      }
    }
  }
  const paired = new Set<string>();
  for (const [wordId, objectId] of lookup.wordObjects) {
    lookup.pairs.push([wordId, objectId]);
    paired.add(objectId);
  }
  for (const def of Object.values(SCENE_DEFS)) {
    // La Casa keeps the pairs of its quests only (the Prologue look is approved).
    if (def.id.startsWith('casa.')) continue;
    for (const object of def.objects) {
      if (object.kind !== 'nameable' || paired.has(object.id)) continue;
      const wordId = wordsByImage.get(object.texture.path);
      if (!wordId) continue;
      lookup.pairs.push([wordId, object.id]);
      if (!lookup.wordObjects.has(wordId)) lookup.wordObjects.set(wordId, object.id);
    }
  }
  return lookup;
}

function lookup(): Lookup {
  cached ??= build();
  return cached;
}

/** The place of a quest, for its summary. A daily review is at home. */
export function placeOfQuest(questId: string): string {
  return lookup().questPlaces.get(questId) ?? lookup().home;
}

export function characterName(id: string): string {
  return lookup().characters.get(id)?.name ?? id;
}

export function questTitle(id: string): { es: string; en: string } | null {
  return lookup().questTitles.get(id) ?? null;
}

/** About how long a quest takes, from the content. */
export function questMinutes(id: string): number | null {
  for (const zone of getContent().bundle.zones) {
    const quest = zone.quests.find((q) => q.data.id === id);
    if (quest) return quest.data.minutes ?? null;
  }
  return null;
}

/** The new words of a quest (a word pack lists its words here). */
export function questNewWords(id: string): readonly string[] {
  for (const zone of getContent().bundle.zones) {
    const quest = zone.quests.find((q) => q.data.id === id);
    if (quest) return quest.data.newWords;
  }
  return [];
}

/** The Spanish text of a word, from the content. */
export function wordText(id: string): string | null {
  return lookup().wordTexts.get(id) ?? null;
}

/** All words that have an object in a scene, with the object id. */
export function wordObjectEntries(): [wordId: string, objectId: string][] {
  return [...lookup().pairs];
}

export function objectOfWord(wordId: string): string | null {
  return lookup().wordObjects.get(wordId) ?? null;
}

let zoneOneCache: ReturnType<typeof buildZoneOne> | null = null;

/** Zone 1 content for the book screens (map, museum, journal, stats). Read once. */
export function zoneOneContent() {
  zoneOneCache ??= buildZoneOne();
  return zoneOneCache;
}

function buildZoneOne() {
  const content = getContent();
  const zone = content.bundle.zones.find((z) => z.dirZone === 1);
  const words = zone?.words?.data.words ?? [];
  return {
    zone: zone?.zone?.data ?? null,
    words: new Map(words.map((w) => [w.id, w])),
    wordIds: words.map((w) => w.id),
    coreWordIds: words.filter((w) => w.core).map((w) => w.id),
    postcards: (zone?.postcards ?? []).map((p) => p.data),
    toolCards: content.bundle.grammar?.data.toolCards ?? [],
  };
}

let bookCache: ReturnType<typeof buildBook> | null = null;

/**
 * Content of every zone for the book screens (Phase 5): zone files in order,
 * all words, all postcards and the tool cards. Read once.
 */
export function bookContent() {
  bookCache ??= buildBook();
  return bookCache;
}

function buildBook() {
  const content = getContent();
  const bundles = [...content.bundle.zones].sort((a, b) => a.dirZone - b.dirZone);
  const words = bundles.flatMap((z) => z.words?.data.words ?? []);
  return {
    zones: bundles.flatMap((z) => (z.zone ? [z.zone.data] : [])),
    coreWordIds: new Map(
      bundles.map((z) => [
        z.dirZone,
        (z.words?.data.words ?? []).filter((w) => w.core).map((w) => w.id),
      ]),
    ),
    words: new Map(words.map((w) => [w.id, w])),
    postcards: bundles.flatMap((z) => z.postcards.map((p) => p.data)),
    toolCards: content.bundle.grammar?.data.toolCards ?? [],
  };
}
