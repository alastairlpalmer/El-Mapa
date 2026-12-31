import type { TalkFile } from '@/content';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { SCENE_DEFS } from '@/scenes/defs';
import { fromFile, fromPack, type Chat } from '@/talk/talk';

export const talkFile = (): TalkFile | null => getContent().bundle.talk?.data ?? null;

/** The painted places of the quests that the player finished, by region. */
function knownScenes(done: ReadonlySet<string>): Map<number, Set<string>> {
  return new Map(
    getContent().bundle.zones.map((zone) => [
      zone.dirZone,
      new Set(
        zone.quests
          .filter((q) => done.has(q.data.id))
          .flatMap((q) => q.data.steps)
          .flatMap((step) => ('scene' in step && step.scene ? [step.scene] : [])),
      ),
    ]),
  );
}

/**
 * Where the player can meet this person: the known places with their figure. Some people have
 * no figure in a scene yet: they are at their home of the messenger game.
 */
function scenesOf(who: string, known: ReadonlySet<string>): string[] {
  const painted = [...known].filter((id) =>
    SCENE_DEFS[id]?.objects.some((o) => o.kind === 'character' && o.id === who),
  );
  if (painted.length > 0) return painted;
  const home = getContent().bundle.messages?.data.homes.find((h) => h.who === who)?.scene;
  return home && known.has(home) ? [home] : [];
}

export interface TalkRegion {
  zone: number;
  chats: Chat[];
  /** The places of each person. */
  scenes: ReadonlyMap<string, string[]>;
}

/** The regions where the player can talk with someone. The newest is first. */
export function talkRegions(questProgress: readonly QuestProgress[]): TalkRegion[] {
  const { talk, packChats = [] } = getContent().bundle;
  if (!talk) return [];
  const done = new Set(questProgress.filter((q) => q.status === 'completed').map((q) => q.questId));
  // The talks with choices come first, so a person starts with those.
  const open = [...talk.data.chats.map(fromFile), ...packChats.map(fromPack)].filter((c) =>
    done.has(c.after),
  );
  const known = knownScenes(done);
  return [...known]
    .map(([zone, places]) => {
      const here = open.filter((c) => c.region === zone);
      const scenes = new Map(
        [...new Set(here.map((c) => c.who))].map((who) => [who, scenesOf(who, places)] as const),
      );
      return { zone, scenes, chats: here.filter((c) => scenes.get(c.who)!.length > 0) };
    })
    .filter((region) => region.chats.length > 0)
    .sort((a, b) => b.zone - a.zone);
}
