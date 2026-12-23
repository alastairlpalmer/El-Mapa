/**
 * The conflict rules of sync, as pure functions.
 *
 * Each function gets the row on this device (`local`) and the row on the
 * server (`remote`) and says which row is kept, whether the device must save
 * it, and whether it must be sent to the server.
 *
 * The rules are symmetric: two devices that merge the same two rows get the
 * same result. That is what makes all devices end in the same state.
 */
import type {
  Collectible,
  PlayerProfile,
  QuestProgress,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';
import type { OutboxOp, OutboxPayloadMap, SyncTable } from '@/store/db';
import { timeOf } from './syncMappers';

export interface MergeResult<T> {
  /** The row that is kept. */
  row: T;
  /** The device must save `row`. */
  writeLocal: boolean;
  /** The server does not have `row`: put it in the outbox with this operation. */
  push: OutboxOp | null;
}

/** `real` columns in Postgres keep about 7 digits. Smaller differences are not differences. */
const ACCURACY_EPSILON = 1e-6;

function sameAccuracy(a: number | null, b: number | null): boolean {
  if (a === null || b === null) return a === b;
  return Math.abs(a - b) < ACCURACY_EPSILON;
}

function sameTime(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return timeOf(a) === timeOf(b);
}

const keepLocal = <T>(row: T): MergeResult<T> => ({ row, writeLocal: false, push: 'upsert' });
const takeRemote = <T>(row: T): MergeResult<T> => ({ row, writeLocal: true, push: null });

/**
 * Rule for `profiles` and `word_progress`: the row with the newer `updatedAt`
 * wins as a whole. Same time: the server row wins.
 */
export function mergeNewest<T extends { updatedAt: string }>(
  local: T | undefined,
  remote: T | undefined,
): MergeResult<T> | null {
  if (!local && !remote) return null;
  if (!remote) return keepLocal(local as T);
  if (!local) return takeRemote(remote);
  return timeOf(local.updatedAt) > timeOf(remote.updatedAt) ? keepLocal(local) : takeRemote(remote);
}

/** A profile that no device has saved yet has the time 0 on the server. It counts as "no row". */
export function mergeProfile(
  local: PlayerProfile | undefined,
  remote: PlayerProfile | undefined,
): MergeResult<PlayerProfile> | null {
  const realRemote = remote && timeOf(remote.updatedAt) > 0 ? remote : undefined;
  return mergeNewest(local, realRemote);
}

export function mergeWordProgress(
  local: WordProgress | undefined,
  remote: WordProgress | undefined,
): MergeResult<WordProgress> | null {
  return mergeNewest(local, remote);
}

/**
 * Rule for `quest_progress`: the newer `updatedAt` wins, with two exceptions.
 *   1. `completed` is never replaced by `in_progress` or `available`.
 *   2. The best `bestAccuracy` of the two rows is kept.
 * When an exception changes the newer row, the result gets a time 1 ms after
 * the newer row, so the server accepts it over both.
 */
export function mergeQuestProgress(
  local: QuestProgress | undefined,
  remote: QuestProgress | undefined,
): MergeResult<QuestProgress> | null {
  if (!local || !remote) return mergeNewest(local, remote);

  const localIsNewer = timeOf(local.updatedAt) > timeOf(remote.updatedAt);
  const newer = localIsNewer ? local : remote;
  const older = localIsNewer ? remote : local;
  const merged: QuestProgress = { ...newer };

  if (older.status === 'completed') {
    const olderDate = older.completedAt ?? older.updatedAt;
    if (newer.status !== 'completed') {
      merged.status = 'completed';
      merged.completedAt = olderDate;
    } else if (newer.completedAt === null || timeOf(olderDate) < timeOf(newer.completedAt)) {
      // Both completed: keep the date of the first completion.
      merged.completedAt = olderDate;
    }
  }
  if (
    older.bestAccuracy !== null &&
    (newer.bestAccuracy === null || older.bestAccuracy > newer.bestAccuracy + ACCURACY_EPSILON)
  ) {
    merged.bestAccuracy = older.bestAccuracy;
  }

  const changed =
    merged.status !== newer.status ||
    !sameTime(merged.completedAt, newer.completedAt) ||
    !sameAccuracy(merged.bestAccuracy, newer.bestAccuracy);
  if (changed) {
    merged.updatedAt = new Date(timeOf(newer.updatedAt) + 1).toISOString();
  }

  return {
    row: merged,
    writeLocal: changed || !localIsNewer,
    push: changed || localIsNewer ? 'upsert' : null,
  };
}

/**
 * Rule for `collectibles`: an item that either side has is unlocked (union).
 * The earliest `unlockedAt` is kept.
 */
export function mergeCollectible(
  local: Collectible | undefined,
  remote: Collectible | undefined,
): MergeResult<Collectible> | null {
  if (!local && !remote) return null;
  // `insert`: do not replace a date that another device may have sent in the meantime.
  if (!remote) return { row: local as Collectible, writeLocal: false, push: 'insert' };
  if (!local) return takeRemote(remote);
  const localTime = timeOf(local.unlockedAt);
  const remoteTime = timeOf(remote.unlockedAt);
  if (localTime < remoteTime) return keepLocal(local);
  return { row: remote, writeLocal: remoteTime < localTime, push: null };
}

/** Rule for `review_log`: rows are only added. The same id is the same answer. */
export function mergeReview(
  local: ReviewLogEntry | undefined,
  remote: ReviewLogEntry | undefined,
): MergeResult<ReviewLogEntry> | null {
  if (!local && !remote) return null;
  if (!remote) return { row: local as ReviewLogEntry, writeLocal: false, push: 'insert' };
  if (!local) return takeRemote(remote);
  return { row: local, writeLocal: false, push: null };
}

function sameSession(a: SessionRecord, b: SessionRecord): boolean {
  return (
    sameTime(a.startedAt, b.startedAt) &&
    sameTime(a.endedAt, b.endedAt) &&
    a.newWords === b.newWords &&
    a.reviewedWords === b.reviewedWords &&
    sameAccuracy(a.accuracy, b.accuracy)
  );
}

/**
 * Rule for `sessions`: all sessions of both sides are kept (union by id).
 * One device writes a session, so two different copies of one id are an older
 * and a later state of it. The later state is: ended, or else the one with
 * more words. Same on both counts: the server row.
 */
export function mergeSession(
  local: SessionRecord | undefined,
  remote: SessionRecord | undefined,
): MergeResult<SessionRecord> | null {
  if (!local && !remote) return null;
  if (!remote) return keepLocal(local as SessionRecord);
  if (!local) return takeRemote(remote);
  if (sameSession(local, remote)) return { row: local, writeLocal: false, push: null };

  const localEnded = local.endedAt !== null;
  const remoteEnded = remote.endedAt !== null;
  if (localEnded !== remoteEnded) return localEnded ? keepLocal(local) : takeRemote(remote);
  const localWords = local.newWords + local.reviewedWords;
  const remoteWords = remote.newWords + remote.reviewedWords;
  return localWords > remoteWords ? keepLocal(local) : takeRemote(remote);
}

export const MERGE_RULES: {
  readonly [T in SyncTable]: (
    local: OutboxPayloadMap[T] | undefined,
    remote: OutboxPayloadMap[T] | undefined,
  ) => MergeResult<OutboxPayloadMap[T]> | null;
} = {
  profiles: mergeProfile,
  word_progress: mergeWordProgress,
  review_log: mergeReview,
  quest_progress: mergeQuestProgress,
  collectibles: mergeCollectible,
  sessions: mergeSession,
};
