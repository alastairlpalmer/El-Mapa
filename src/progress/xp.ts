/**
 * XP and levels. Pure functions over the player's data.
 *
 * XP is not saved. It is worked out from the sessions and the finished quests, which the game
 * saves and syncs already. So old progress counts, two devices agree, and XP never goes down.
 *
 * XP opens clothes and things for the house only. A quest or a region opens when the player
 * shows what they know (design/PLAN.md, "Progression and unlock rules"), never with XP.
 */
import type { ZoneQuestEntry } from '@/content/schema';
import type { QuestProgress, SessionRecord } from '@/engine/contracts';

export type QuestKind = ZoneQuestEntry['kind'];

export const XP = {
  /** For each full minute in a quest or a game. */
  minute: 2,
  /** For each new word in a session. */
  newWord: 3,
  /** For each word or message that the player practised again. */
  practised: 2,
  /** A quest, a review or a game that the player finished. */
  finish: 15,
  /** At the end of a session with 90% or more correct on the first try. */
  accurate: 5,
  /** The first time that a quest is complete. */
  quest: { prologue: 100, main: 100, boss: 250, culture: 80, side: 60, pack: 60 },
  /** The first time that a quest has 90% or more. It is a reason to play a quest again. */
  star: 25,
} as const satisfies Record<string, number | Record<QuestKind, number>>;

/** Minutes that count in one session. A game that stays open on a table does not make XP. */
export const MAX_MINUTES = 20;
/** The accuracy for `accurate` and `star`. */
export const HIGH_ACCURACY = 0.9;

const isHigh = (accuracy: number | null) => accuracy !== null && accuracy + 1e-6 >= HIGH_ACCURACY;

/** Where the XP comes from. The names are the keys of the English text. */
export type XpSource = 'time' | 'words' | 'finish' | 'quest' | 'star';
export type XpParts = Partial<Record<XpSource, number>>;

export const sumXp = (parts: XpParts): number =>
  Object.values(parts).reduce((sum, value) => sum + value, 0);

export function sessionMinutes(session: Pick<SessionRecord, 'startedAt' | 'endedAt'>): number {
  if (session.endedAt === null) return 0;
  const minutes = (Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 60_000;
  return Number.isFinite(minutes) ? Math.min(Math.max(Math.floor(minutes), 0), MAX_MINUTES) : 0;
}

/** A session with no accuracy is one that the player left before the end: only the time counts. */
export function sessionXp(session: SessionRecord): XpParts {
  const finished = session.accuracy !== null;
  return {
    time: sessionMinutes(session) * XP.minute,
    words: session.newWords * XP.newWord + session.reviewedWords * XP.practised,
    finish: finished ? XP.finish + (isHigh(session.accuracy) ? XP.accurate : 0) : 0,
  };
}

/** The XP of one quest, however often the player plays it. An unknown quest counts as a favour. */
export function questXp(
  row: Pick<QuestProgress, 'questId' | 'status' | 'bestAccuracy'>,
  kinds: ReadonlyMap<string, QuestKind>,
): XpParts {
  if (row.status !== 'completed') return {};
  return {
    quest: XP.quest[kinds.get(row.questId) ?? 'side'],
    star: isHigh(row.bestAccuracy) ? XP.star : 0,
  };
}

export function sessionsXp(sessions: readonly SessionRecord[]): number {
  return sessions.reduce((sum, session) => sum + sumXp(sessionXp(session)), 0);
}

export function questsXp(
  rows: readonly QuestProgress[],
  kinds: ReadonlyMap<string, QuestKind>,
): number {
  return rows.reduce((sum, row) => sum + sumXp(questXp(row, kinds)), 0);
}

// --- Levels -------------------------------------------------------------------------

/** From level 1 to level 2. */
const FIRST_STEP = 100;
/** Each level needs this much more than the one before. */
const STEP_GROWTH = 25;

/** All XP that a level needs. There is no last level. */
export function xpForLevel(level: number): number {
  const steps = Math.max(0, level - 1);
  return FIRST_STEP * steps + (STEP_GROWTH * steps * (steps - 1)) / 2;
}

export interface LevelView {
  level: number;
  xp: number;
  /** XP since the start of this level, and the XP that this level needs. */
  into: number;
  needed: number;
}

export function levelView(xp: number): LevelView {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level += 1;
  const start = xpForLevel(level);
  return { level, xp, into: xp - start, needed: xpForLevel(level + 1) - start };
}
