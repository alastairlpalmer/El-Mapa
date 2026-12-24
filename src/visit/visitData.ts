/**
 * What a player can see, touch and hear in a place that they know. Everything comes from the
 * quests, the words and the scene definitions. Free play: nothing here changes the progress.
 */
import type { Line, Quest, Word } from '@/content';
import { getContent, renderEnglish, renderSpanish } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { getSceneDef } from '@/scenes/defs';
import { SCENE_SPOTS, spotId } from '@/scenes/defs/spots';
import type { Rect, SceneDef, SceneObjectId } from '@/scenes/types';
import type { SpanishSound } from '@/ui/audio';
import { bookContent, characterName, questTitle, wordObjectEntries } from '@/ui/contentLookup';

/** A scene with fewer steps than this is only a passage to the place of the quest. */
const MIN_STEPS = 3;
/** With fewer lines than this, a person also says what they say in the tasks. */
const MIN_LINES = 3;

interface Said {
  scene: string;
  speaker: string;
  es: string;
  en: string;
  audio?: string;
  inTask: boolean;
}

interface QuestStage {
  scenes: string[];
  said: Said[];
}

const stages = new Map<string, QuestStage>();

function findQuest(questId: string): Quest | null {
  for (const zone of getContent().bundle.zones) {
    const file = zone.quests.find((q) => q.data.id === questId);
    if (file) return file.data;
  }
  return null;
}

/** Walks through the steps. A step without a scene stays in the scene of the step before it. */
export function stageOf(quest: Quest): QuestStage {
  const steps = new Map<string, number>();
  const said: Said[] = [];
  let scene: string | null = null;
  const add = (line: Line, inTask: boolean) => {
    if (!scene || line.es.includes('___')) return;
    const { speaker, es, en, audio } = line;
    said.push({ scene, speaker, es, en, inTask, ...(audio ? { audio } : {}) });
  };
  for (const step of quest.steps) {
    if ('scene' in step && step.scene) scene = step.scene;
    if (scene) steps.set(scene, (steps.get(scene) ?? 0) + 1);
    if (step.kind === 'line') add(step, false);
    if (step.kind === 'task' && 'prompt' in step && step.prompt) add(step.prompt, true);
  }
  const scenes = [...steps]
    .filter(([id, count]) => count >= MIN_STEPS && getSceneDef(id))
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  return { scenes, said };
}

function stage(questId: string): QuestStage | null {
  const known = stages.get(questId);
  if (known) return known;
  const quest = findQuest(questId);
  if (!quest) return null;
  const made = stageOf(quest);
  stages.set(questId, made);
  return made;
}

/** The places of a quest, the main one first. A favour at home has none. */
export const visitScenes = (questId: string): string[] => stage(questId)?.scenes ?? [];

/** The region of a quest: the first number of its id. */
export const zoneOfQuest = (questId: string): number => Number(/^z(\d+)/.exec(questId)?.[1] ?? 1);

/** The Spanish name of a place. */
export function placeName(sceneId: string, questId: string | null): string {
  const place = getContent().bundle.lantern?.data.places.find((p) => p.scene === sceneId);
  return place?.name.es ?? (questId ? questTitle(questId)?.es : undefined) ?? '';
}

export interface SpokenLine {
  es: string;
  en: string;
  sound: SpanishSound;
}

/** What this person says in this place, in the quests that the player finished. */
export function linesOf(
  person: string,
  sceneId: string,
  questProgress: readonly QuestProgress[],
  player: { playerName?: string | null; addressForm?: 'm' | 'f' | null },
): SpokenLine[] {
  const all = questProgress
    .filter((q) => q.status === 'completed')
    .flatMap((q) => stage(q.questId)?.said ?? [])
    .filter((s) => s.speaker === person && s.scene === sceneId);
  const plain = all.filter((s) => !s.inTask);
  const chosen = plain.length >= MIN_LINES ? plain : all;
  const playerName = player.playerName ?? '';
  const lines = chosen.map(({ es: text, en, audio, speaker }) => {
    const es = renderSpanish(text, { playerName, addressForm: player.addressForm ?? 'm' });
    const sound = { speak: es, speaker, ...(audio ? { audio } : {}) };
    return { es, en: renderEnglish(en, { playerName }), sound };
  });
  return [...new Map(lines.map((l) => [l.es, l])).values()];
}

export type Touchable =
  { id: SceneObjectId; word: Word } | { id: SceneObjectId; person: string; name: string };

const area = (r: Rect): number => r.width * r.height;

function covered(rect: Rect, by: Rect): number {
  const width = Math.min(rect.x + rect.width, by.x + by.width) - Math.max(rect.x, by.x);
  const height = Math.min(rect.y + rect.height, by.y + by.height) - Math.max(rect.y, by.y);
  return (Math.max(0, width) * Math.max(0, height)) / area(rect);
}

/** The word of an object: from the quests, or from its picture. */
function wordOf(object: SceneDef['objects'][number]): Word | undefined {
  const { words } = bookContent();
  const byId = wordObjectEntries().find(([, objectId]) => objectId === object.id);
  if (byId) return words.get(byId[0]);
  return [...words.values()].find((w) => w.image === object.texture.path);
}

/**
 * The things and people of a scene that the player can touch, from back to front. A word that
 * the player has not met is left out, so that nothing is told too early.
 */
export function touchables(
  sceneId: string,
  met: (wordId: string) => boolean,
  speaks: (person: string) => boolean,
): Touchable[] {
  const def = getSceneDef(sceneId);
  if (!def) return [];
  const people = def.objects.filter((o) => o.kind === 'character');
  const things: { rect: Rect; id: SceneObjectId; word: Word }[] = [];
  for (const object of def.objects) {
    const word = object.kind === 'character' ? undefined : wordOf(object);
    if (word) things.push({ id: object.id, rect: object.rect, word });
  }
  for (const spot of SCENE_SPOTS[sceneId] ?? []) {
    const word = bookContent().words.get(spot.word);
    // A person who stands in front of a painted thing hides it.
    if (word && !people.some((p) => covered(spot.rect, p.rect) > 0.6))
      things.push({ id: spotId(spot.word), rect: spot.rect, word });
  }
  return [
    // A small thing is on top of a large one: the door of the house.
    ...things
      .filter((t) => met(t.word.id))
      .sort((a, b) => area(b.rect) - area(a.rect))
      .map(({ id, word }) => ({ id, word })),
    ...people
      .filter((p) => speaks(p.id))
      .map((p) => ({ id: p.id, person: p.id, name: characterName(p.id) })),
  ];
}
