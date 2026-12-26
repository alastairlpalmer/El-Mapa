/**
 * Unlock rules. Pure functions over content and player data.
 * Rules: design/PLAN.md "Unlock rules".
 *
 * Decisions:
 * - A quest with status "planned" (no quest file yet) is never available.
 * - A quest id that is not in the zone file is never available and never complete.
 * - The boss needs every main quest of the zone, and its own `requires`.
 * - Next zone: `listeningCheck: null` in zone.json means "not decided yet". The condition
 *   is then not passed, and it is reported as 'not_defined'.
 * - The known share for the next zone counts fading words (see src/learner/mastery.ts).
 * - Culture lessons are free play. `nextQuest` skips them; La Galería in Rosa's book offers them.
 * - Favours (kind "side") are free play too. `nextQuest` skips them, the boss and the map
 *   pieces do not count them, and the map page lists them under the stops.
 */
import type { Quest, WordId, ZoneFile, ZoneQuestEntry } from '@/content/schema';
import type { QuestProgress, WordProgress } from '@/engine/contracts';
import { indexProgress, knownShare } from '@/learner/mastery';

/** Guards against float noise such as 0.7999999999999999 for 80%. */
const EPSILON = 1e-9;

function atLeast(value: number, needed: number): boolean {
  return value + EPSILON >= needed;
}

function findEntry(zoneFile: ZoneFile, questId: string): ZoneQuestEntry | undefined {
  return zoneFile.quests.find((q) => q.id === questId);
}

export function isQuestComplete(questId: string, questProgress: readonly QuestProgress[]): boolean {
  return questProgress.some((p) => p.questId === questId && p.status === 'completed');
}

/** True when the quest is ready (its file exists) and all quests in `requires` are complete. */
export function isQuestAvailable(
  questId: string,
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
): boolean {
  const entry = findEntry(zoneFile, questId);
  if (!entry || entry.status !== 'ready') return false;
  return entry.requires.every((id) => isQuestComplete(id, questProgress));
}

/** Accuracy is 0–1: tasks correct on try 1 ÷ tasks with a check. */
export function questPassed(accuracy: number, quest: Pick<Quest, 'passAccuracy'>): boolean {
  return Number.isFinite(accuracy) && atLeast(accuracy, quest.passAccuracy);
}

/**
 * The first quest, in play order, that is available and not complete.
 * Culture lessons are free play: the door does not offer them (La Galería does).
 */
export function nextQuest(
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
): ZoneQuestEntry | null {
  return (
    zoneFile.quests.find(
      (q) =>
        q.kind !== 'culture' &&
        q.kind !== 'side' &&
        q.kind !== 'pack' &&
        !isQuestComplete(q.id, questProgress) &&
        isQuestAvailable(q.id, zoneFile, questProgress),
    ) ?? null
  );
}

/** The zone boss opens when all main quests of the zone are complete. */
export function isBossAvailable(
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
): boolean {
  const mainDone = zoneFile.quests
    .filter((q) => q.kind === 'main')
    .every((q) => isQuestComplete(q.id, questProgress));
  return mainDone && isQuestAvailable(zoneFile.unlock.bossQuest, zoneFile, questProgress);
}

export interface NextZoneCheck {
  open: boolean;
  conditions: {
    /** The zone boss is complete. */
    boss: boolean;
    /** Share of the zone's core words Known or Mastered. */
    knownShare: { value: number; needed: number; ok: boolean };
    /** The listening check is complete. 'not_defined': zone.json has no listening check yet. */
    listeningCheck: boolean | 'not_defined';
  };
}

/** The next zone opens when all three conditions are true. */
export function canOpenNextZone(
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
  wordProgress: readonly WordProgress[],
  coreWordIds: readonly WordId[],
  now: Date,
): NextZoneCheck {
  const { bossQuest, minKnownShare, listeningCheck } = zoneFile.unlock;
  const boss = isQuestComplete(bossQuest, questProgress);
  const value = knownShare(coreWordIds, indexProgress(wordProgress), now);
  const share = { value, needed: minKnownShare, ok: atLeast(value, minKnownShare) };
  const listening: boolean | 'not_defined' =
    listeningCheck === null ? 'not_defined' : isQuestComplete(listeningCheck, questProgress);
  return {
    open: boss && share.ok && listening === true,
    conditions: { boss, knownShare: share, listeningCheck: listening },
  };
}

/** Each complete main quest gives one map piece. All pieces make the region visible. */
export function mapPieces(
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
): { earned: number; total: number; complete: boolean } {
  const main = zoneFile.quests.filter((q) => q.kind === 'main');
  const earned = main.filter((q) => isQuestComplete(q.id, questProgress)).length;
  return { earned, total: main.length, complete: main.length > 0 && earned === main.length };
}

/** How many favours or culture lessons are open and not played yet: the marks on the home screen. */
export function openExtras(
  kind: 'side' | 'culture',
  zoneFiles: readonly ZoneFile[],
  questProgress: readonly QuestProgress[],
): number {
  return zoneFiles
    .flatMap((zone) => zone.quests.filter((q) => q.kind === kind).map((q) => ({ zone, q })))
    .filter(
      ({ zone, q }) =>
        !isQuestComplete(q.id, questProgress) && isQuestAvailable(q.id, zone, questProgress),
    ).length;
}

/** A favour (side quest) on the map page: done, open now, or locked. */
export interface SideQuestView {
  questId: string;
  title: ZoneQuestEntry['title'];
  place: string;
  status: 'done' | 'open' | 'locked';
}

/** The ready favours of a zone, in play order, each with its state. */
export function sideQuests(
  zoneFile: ZoneFile,
  questProgress: readonly QuestProgress[],
  kind: 'side' | 'pack' = 'side',
): SideQuestView[] {
  return zoneFile.quests
    .filter((q) => q.kind === kind && q.status === 'ready')
    .map((q) => {
      let status: SideQuestView['status'] = 'locked';
      if (isQuestComplete(q.id, questProgress)) status = 'done';
      else if (isQuestAvailable(q.id, zoneFile, questProgress)) status = 'open';
      return { questId: q.id, title: q.title, place: q.place, status };
    });
}
