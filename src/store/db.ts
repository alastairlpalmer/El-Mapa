/**
 * The local copy of the player's data (IndexedDB, through Dexie).
 *
 * Every change is written here first. The same transaction adds a row to the
 * `outbox`. The sync service (src/services/sync.ts) sends the outbox to
 * Supabase later. The game never waits for the network.
 */
import Dexie from 'dexie';
import type { Table } from 'dexie';
import type {
  Collectible,
  PlayerProfile,
  QuestProgress,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';

/** The synced tables, by their name in Supabase. */
export const SYNC_TABLES = [
  'profiles',
  'word_progress',
  'review_log',
  'quest_progress',
  'collectibles',
  'sessions',
] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];

/** The local row that an outbox entry carries, per table. */
export interface OutboxPayloadMap {
  profiles: PlayerProfile;
  word_progress: WordProgress;
  review_log: ReviewLogEntry;
  quest_progress: QuestProgress;
  collectibles: Collectible;
  sessions: SessionRecord;
}

/**
 * `upsert`: the row replaces the server row (the server keeps the newer one).
 * `insert`: the row is added only when the server does not have it yet.
 */
export type OutboxOp = 'upsert' | 'insert';

export interface OutboxEntry<T extends SyncTable = SyncTable> {
  /** Set by IndexedDB. Entries are sent in this order. */
  id?: number;
  table: T;
  op: OutboxOp;
  /** The key of the row in its local table, as text. */
  key: string;
  /** A copy of the local row at the time of the change. */
  payload: OutboxPayloadMap[T];
  createdAt: string;
  /** How many times the server refused this entry. */
  attempts: number;
  /** The last refusal, for the developer. */
  lastError?: string;
}

/** After this many refusals an entry is "dead": it stays in the outbox but is not sent again. */
export const MAX_OUTBOX_ATTEMPTS = 3;

/** The one profile row has this key. */
export const PROFILE_KEY = 'me';
export type ProfileRow = PlayerProfile & { id: typeof PROFILE_KEY };

/** The stored profile row without its local key. */
export function profileFromRow(row: ProfileRow): PlayerProfile {
  return {
    playerName: row.playerName,
    addressForm: row.addressForm,
    settings: row.settings,
    updatedAt: row.updatedAt,
  };
}

export interface MetaRow {
  key: string;
  value: unknown;
}

/** Keys of the `meta` table. */
export const META = {
  /** The Supabase user id that the data on this device belongs to. Missing = guest data. */
  ownerUserId: 'ownerUserId',
  /** ISO time of the last complete download. */
  lastPulledAt: 'lastPulledAt',
  /** Version of the save format (see saveMigration.ts). */
  saveVersion: 'saveVersion',
} as const;

export const DEFAULT_DB_NAME = 'el-mapa';

export class MapaDb extends Dexie {
  profile!: Table<ProfileRow, string>;
  wordProgress!: Table<WordProgress, string>;
  reviewLog!: Table<ReviewLogEntry, string>;
  questProgress!: Table<QuestProgress, string>;
  collectibles!: Table<Collectible, [string, string]>;
  sessions!: Table<SessionRecord, string>;
  outbox!: Table<OutboxEntry, number>;
  meta!: Table<MetaRow, string>;

  constructor(name: string = DEFAULT_DB_NAME) {
    super(name);
    // A change to the tables or indexes needs a new `version(n)` block below.
    this.version(1).stores({
      profile: 'id',
      wordProgress: 'wordId, dueAt',
      reviewLog: 'id, wordId, reviewedAt',
      questProgress: 'questId',
      collectibles: '[kind+itemId]',
      sessions: 'id, startedAt',
      outbox: '++id, [table+key]',
      meta: 'key',
    });
  }
}

/** Makes a database. Tests pass a name to get a separate database. */
export function createDb(name: string = DEFAULT_DB_NAME): MapaDb {
  return new MapaDb(name);
}

/** The database of the game. It opens at the first read or write. */
export const db: MapaDb = createDb();

// --- Keys -------------------------------------------------------------------

export function collectibleKey(c: Pick<Collectible, 'kind' | 'itemId'>): string {
  return `${c.kind}:${c.itemId}`;
}

// --- Outbox -----------------------------------------------------------------

/**
 * Adds an entry to the outbox. Call it inside a Dexie transaction that
 * includes `db.outbox` and the table of the row, so both are saved or neither.
 *
 * A pending entry for the same table and key is replaced (only the last state
 * of a row needs to be sent). `review_log` keys are unique ids, so answers are
 * never replaced by other answers.
 */
export async function enqueueOutbox<T extends SyncTable>(
  database: MapaDb,
  table: T,
  op: OutboxOp,
  key: string,
  payload: OutboxPayloadMap[T],
  createdAt: string,
): Promise<void> {
  await database.outbox.where('[table+key]').equals([table, key]).delete();
  const entry: OutboxEntry<T> = { table, op, key, payload, createdAt, attempts: 0 };
  await database.outbox.add(entry as unknown as OutboxEntry);
}

/**
 * Fills an EMPTY outbox with many rows in one write (a save file, for example).
 * It does not look for older entries: call it after `outbox.clear()`. One write
 * for each row takes more than a minute for a full save on a slow device.
 */
export async function fillOutbox(
  database: MapaDb,
  entries: readonly Pick<OutboxEntry, 'table' | 'op' | 'key' | 'payload'>[],
  createdAt: string,
): Promise<void> {
  const last = new Map(entries.map((entry) => [`${entry.table}|${entry.key}`, entry]));
  await database.outbox.bulkAdd(
    [...last.values()].map((entry) => ({ ...entry, createdAt, attempts: 0 }) as OutboxEntry),
  );
}

export function isDeadEntry(entry: Pick<OutboxEntry, 'attempts'>): boolean {
  return entry.attempts >= MAX_OUTBOX_ATTEMPTS;
}

export interface OutboxCounts {
  /** Entries that still wait to be sent. */
  pending: number;
  /** Entries that the server refused too many times. */
  dead: number;
}

export async function countOutbox(database: MapaDb): Promise<OutboxCounts> {
  let dead = 0;
  let pending = 0;
  await database.outbox.each((entry) => {
    if (isDeadEntry(entry)) dead += 1;
    else pending += 1;
  });
  return { pending, dead };
}

type OutboxListener = () => void;
const outboxListeners = new WeakMap<MapaDb, Set<OutboxListener>>();

/**
 * Calls `listener` after each write that added something to the outbox.
 * Returns a function that stops the calls.
 */
export function subscribeOutbox(database: MapaDb, listener: OutboxListener): () => void {
  let set = outboxListeners.get(database);
  if (!set) {
    set = new Set();
    outboxListeners.set(database, set);
  }
  set.add(listener);
  return () => {
    outboxListeners.get(database)?.delete(listener);
  };
}

/** Tells the listeners that the outbox has new entries. Call it after the transaction. */
export function notifyOutboxChanged(database: MapaDb): void {
  const set = outboxListeners.get(database);
  if (!set) return;
  for (const listener of [...set]) {
    try {
      listener();
    } catch (error) {
      console.error('An outbox listener failed.', error);
    }
  }
}

// --- Meta -------------------------------------------------------------------

export async function getMeta<T = unknown>(database: MapaDb, key: string): Promise<T | undefined> {
  const row = await database.meta.get(key);
  return row?.value as T | undefined;
}

export async function setMeta(database: MapaDb, key: string, value: unknown): Promise<void> {
  await database.meta.put({ key, value });
}

// --- Whole-database helpers ---------------------------------------------------

/** The tables that hold player data (not the outbox, not meta). */
export function playerTables(database: MapaDb): Table[] {
  return [
    database.profile,
    database.wordProgress,
    database.reviewLog,
    database.questProgress,
    database.collectibles,
    database.sessions,
  ];
}

/** Removes all player data, the outbox and meta from this device. The server is not touched. */
export async function clearLocalData(database: MapaDb): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
  });
}

/** Removes all data of one player from this device, with the backup that sync made of it. */
export async function eraseDevice(database: MapaDb, userId: string): Promise<void> {
  await clearLocalData(database);
  await Dexie.delete(backupDbName(database, userId));
}

/** Copies every table of `source` into `target`. `target` is emptied first. */
export async function copyDatabase(source: MapaDb, target: MapaDb): Promise<void> {
  const dump = await source.transaction('r', source.tables, async () => ({
    profile: await source.profile.toArray(),
    wordProgress: await source.wordProgress.toArray(),
    reviewLog: await source.reviewLog.toArray(),
    questProgress: await source.questProgress.toArray(),
    collectibles: await source.collectibles.toArray(),
    sessions: await source.sessions.toArray(),
    outbox: await source.outbox.toArray(),
    meta: await source.meta.toArray(),
  }));
  await target.transaction('rw', target.tables, async () => {
    await Promise.all(target.tables.map((table) => table.clear()));
    await target.profile.bulkPut(dump.profile);
    await target.wordProgress.bulkPut(dump.wordProgress);
    await target.reviewLog.bulkPut(dump.reviewLog);
    await target.questProgress.bulkPut(dump.questProgress);
    await target.collectibles.bulkPut(dump.collectibles);
    await target.sessions.bulkPut(dump.sessions);
    await target.outbox.bulkPut(dump.outbox);
    await target.meta.bulkPut(dump.meta);
  });
}

/** Name of the database that keeps the data of another player on this device. */
export function backupDbName(database: MapaDb, userId: string): string {
  return `${database.name}--backup--${userId}`;
}
