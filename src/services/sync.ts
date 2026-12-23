/**
 * Sync between the local copy (IndexedDB) and Supabase.
 *
 *   push: sends the outbox to the server.
 *   pull: downloads the player's rows and merges them into the local copy.
 *
 * The rules are in syncRules.ts. The short guide is docs/sync.md.
 * Nothing here throws to the caller: problems become a status in the sync store.
 */
import Dexie from 'dexie';
import type { Table } from 'dexie';
import {
  META,
  PROFILE_KEY,
  SYNC_TABLES,
  backupDbName,
  clearLocalData,
  collectibleKey,
  copyDatabase,
  countOutbox,
  createDb,
  enqueueOutbox,
  getMeta,
  isDeadEntry,
  notifyOutboxChanged,
  profileFromRow,
  setMeta,
  subscribeOutbox,
} from '@/store/db';
import type { MapaDb, OutboxEntry, OutboxOp, OutboxPayloadMap, SyncTable } from '@/store/db';
import { useSyncStore } from '@/store/syncStore';
import type { SyncState, SyncStore } from '@/store/syncStore';
import { REMOTE_TABLES, fromRemote, timeOf, toRemote } from './syncMappers';
import type { RemoteRow } from './syncMappers';
import type { RemoteError, RemoteResult, SyncRemote } from './syncRemote';
import { MERGE_RULES } from './syncRules';

// --- Public types -------------------------------------------------------------

export type SyncFailureReason =
  /** Not signed in, or Supabase is not set up. */
  | 'local'
  /** The request did not reach the server. */
  | 'offline'
  /** The login is no longer valid. */
  | 'auth'
  /** The server answered with an error, or refused a row. */
  | 'error';

export type PushResult =
  { ok: true; sent: number } | { ok: false; reason: SyncFailureReason; sent: number };

/** What happened to the data on the device when a user id was seen. */
export type OwnerChange =
  /** The data already belonged to this user. */
  | 'none'
  /** Guest data (or an empty device) now belongs to this user. */
  | 'adopted'
  /** The device held another user's data. It was moved to a backup database. */
  | 'switched';

export type PullResult =
  | {
      ok: true;
      ownerChange: OwnerChange;
      /** The device had player data before this download. */
      hadLocalData: boolean;
      /** The account had player data. */
      hadRemoteData: boolean;
      /** Tables whose local rows changed. The app must read them again. */
      changedTables: SyncTable[];
    }
  | { ok: false; reason: SyncFailureReason };

export interface LocalChange {
  tables: SyncTable[];
  ownerChange: OwnerChange;
}

export interface SyncServiceOptions {
  db: MapaDb;
  /** `null` when Supabase is not set up: the service then does nothing. */
  client: SyncRemote | null;
  /** The id of the signed-in user, or `null`. */
  getUserId: () => string | null | Promise<string | null>;
  now?: () => Date;
  isOnline?: () => boolean;
  /** Where the status goes. Default: the store of the game. */
  store?: SyncStore;
  /** Called after sync changed rows on this device, so the app can read them again. */
  onLocalChange?: (change: LocalChange) => void;
  /** Wait after a write before the push starts. */
  debounceMs?: number;
  /** How often to try again while changes wait. */
  intervalMs?: number;
  /** First wait after a failed sync. It doubles after each failure. */
  backoffBaseMs?: number;
  backoffMaxMs?: number;
  /** A tab that becomes visible downloads again when the last download is older than this. */
  pullMaxAgeMs?: number;
}

export interface SyncService {
  /** Starts the automatic sync. Runs a first full sync when a user is signed in. */
  start(): void;
  stop(): void;
  /** Sends the outbox. */
  push(): Promise<PushResult>;
  /** Downloads and merges. */
  pull(): Promise<PullResult>;
  /**
   * Download, merge, then send. Call it after sign-in, after sign-out (it sets
   * the status to `local`), and for the "Sync now" button.
   */
  syncNow(): Promise<PullResult>;
  getState(): SyncState;
}

/** The server returns at most this many rows for one request. */
export const PULL_PAGE_SIZE = 1000;
/** Rows in one upload request. */
export const PUSH_BATCH_SIZE = 500;

// --- Local tables ---------------------------------------------------------------

interface LocalAccess<T extends SyncTable> {
  table(db: MapaDb): Table;
  keyOf(row: OutboxPayloadMap[T]): string;
  readAll(db: MapaDb): Promise<OutboxPayloadMap[T][]>;
  read(db: MapaDb, like: OutboxPayloadMap[T]): Promise<OutboxPayloadMap[T] | undefined>;
  write(db: MapaDb, rows: OutboxPayloadMap[T][]): Promise<unknown>;
}

const LOCAL: { readonly [T in SyncTable]: LocalAccess<T> } = {
  profiles: {
    table: (db) => db.profile,
    keyOf: () => PROFILE_KEY,
    readAll: async (db) => {
      const row = await db.profile.get(PROFILE_KEY);
      return row ? [profileFromRow(row)] : [];
    },
    read: async (db) => (await LOCAL.profiles.readAll(db))[0],
    write: (db, rows) => db.profile.bulkPut(rows.map((row) => ({ ...row, id: PROFILE_KEY }))),
  },
  word_progress: {
    table: (db) => db.wordProgress,
    keyOf: (row) => row.wordId,
    readAll: (db) => db.wordProgress.toArray(),
    read: (db, like) => db.wordProgress.get(like.wordId),
    write: (db, rows) => db.wordProgress.bulkPut(rows),
  },
  review_log: {
    table: (db) => db.reviewLog,
    keyOf: (row) => row.id,
    readAll: (db) => db.reviewLog.toArray(),
    read: (db, like) => db.reviewLog.get(like.id),
    write: (db, rows) => db.reviewLog.bulkPut(rows),
  },
  quest_progress: {
    table: (db) => db.questProgress,
    keyOf: (row) => row.questId,
    readAll: (db) => db.questProgress.toArray(),
    read: (db, like) => db.questProgress.get(like.questId),
    write: (db, rows) => db.questProgress.bulkPut(rows),
  },
  collectibles: {
    table: (db) => db.collectibles,
    keyOf: collectibleKey,
    readAll: (db) => db.collectibles.toArray(),
    read: (db, like) => db.collectibles.get([like.kind, like.itemId]),
    write: (db, rows) => db.collectibles.bulkPut(rows),
  },
  sessions: {
    table: (db) => db.sessions,
    keyOf: (row) => row.id,
    readAll: (db) => db.sessions.toArray(),
    read: (db, like) => db.sessions.get(like.id),
    write: (db, rows) => db.sessions.bulkPut(rows),
  },
};

/** Tables where the server keeps the row with the newer `updated_at`. */
const KEEP_NEWEST_TABLES: ReadonlySet<SyncTable> = new Set([
  'profiles',
  'word_progress',
  'quest_progress',
]);

function updatedAtOf(row: unknown): number {
  return timeOf((row as { updatedAt?: string }).updatedAt);
}

// --- Failures -------------------------------------------------------------------

type FailureKind = 'network' | 'auth' | 'transient' | 'permanent';

interface Failure {
  kind: FailureKind;
  message: string;
}

/** Sorts an error answer of the server into: try later, sign in again, or "this row is bad". */
export function classifyFailure(status: number, error: RemoteError | null): FailureKind {
  const message = error?.message ?? '';
  const code = error?.code ?? '';
  if (status === 401 || code === 'PGRST301' || code === 'PGRST303' || /jwt/i.test(message)) {
    return 'auth';
  }
  if (!status) return 'network';
  if (status === 408 || status === 429 || status >= 500) return 'transient';
  return 'permanent';
}

function reasonOf(kind: FailureKind): SyncFailureReason {
  if (kind === 'network') return 'offline';
  if (kind === 'auth') return 'auth';
  return 'error';
}

type CallResult<Row> = { ok: true; rows: Row[] } | { ok: false; failure: Failure };

async function call<Row>(request: () => Promise<RemoteResult<Row>>): Promise<CallResult<Row>> {
  try {
    const result = await request();
    if (result.error || result.status >= 400) {
      return {
        ok: false,
        failure: {
          kind: classifyFailure(result.status, result.error),
          message: result.error?.message ?? `HTTP ${result.status}`,
        },
      };
    }
    return { ok: true, rows: result.data ?? [] };
  } catch (error) {
    // A thrown error is a request that did not complete.
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, failure: { kind: 'network', message } };
  }
}

// --- The service ------------------------------------------------------------------

export function createSyncService(options: SyncServiceOptions): SyncService {
  const { db, client, getUserId, onLocalChange } = options;
  const now = options.now ?? (() => new Date());
  const isOnline =
    options.isOnline ?? (() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const store: SyncStore = options.store ?? useSyncStore;
  const debounceMs = options.debounceMs ?? 1500;
  const intervalMs = options.intervalMs ?? 30_000;
  const backoffBaseMs = options.backoffBaseMs ?? 2000;
  const backoffMaxMs = options.backoffMaxMs ?? 5 * 60_000;
  const pullMaxAgeMs = options.pullMaxAgeMs ?? 5 * 60_000;

  let started = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timerAt = 0;
  let lastPullAt = 0;
  let unsubscribeOutbox: (() => void) | undefined;
  let chain: Promise<unknown> = Promise.resolve();

  /** Runs one sync operation at a time. */
  function exclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task, task);
    chain = run.catch(() => undefined);
    return run;
  }

  async function refreshCounts(): Promise<number> {
    const counts = await countOutbox(db);
    store.setState({ pendingCount: counts.pending, deadLetterCount: counts.dead });
    return counts.pending;
  }

  function reportFailure(reason: SyncFailureReason): void {
    if (reason === 'local') store.setState({ status: 'local', needsSignIn: false });
    else if (reason === 'offline') store.setState({ status: 'offline' });
    else store.setState({ status: 'error', needsSignIn: reason === 'auth' });
  }

  async function currentUserId(): Promise<string | null> {
    if (!client) return null;
    try {
      return (await getUserId()) ?? null;
    } catch {
      return null;
    }
  }

  // --- Owner of the local data ---------------------------------------------------

  /**
   * Makes sure the data on this device belongs to `userId`.
   * Guest data becomes the user's data (UX decision D3). Data of ANOTHER user
   * is never merged: it is moved to a backup database on this device, and this
   * user starts from an empty local copy (or from their own earlier backup).
   */
  async function ensureOwner(userId: string): Promise<OwnerChange> {
    const owner = await getMeta<string>(db, META.ownerUserId);
    if (owner === userId) return 'none';
    if (owner === undefined) {
      await setMeta(db, META.ownerUserId, userId);
      return 'adopted';
    }

    const backup = createDb(backupDbName(db, owner));
    try {
      await copyDatabase(db, backup);
    } finally {
      backup.close();
    }
    await db.transaction('rw', db.tables, async () => {
      await clearLocalData(db);
      await setMeta(db, META.ownerUserId, userId);
    });

    const ownBackupName = backupDbName(db, userId);
    if (await Dexie.exists(ownBackupName)) {
      const ownBackup = createDb(ownBackupName);
      try {
        await copyDatabase(ownBackup, db);
        await setMeta(db, META.ownerUserId, userId);
      } finally {
        ownBackup.close();
      }
      await Dexie.delete(ownBackupName);
    }
    return 'switched';
  }

  // --- Pull -------------------------------------------------------------------------

  async function fetchAll<T extends SyncTable>(
    remote: SyncRemote,
    table: T,
    userId: string,
  ): Promise<CallResult<RemoteRow<T>>> {
    const rows: RemoteRow<T>[] = [];
    for (;;) {
      const from = rows.length;
      const page = await call(() =>
        remote.selectPage(table, userId, from, from + PULL_PAGE_SIZE - 1),
      );
      if (!page.ok) return page;
      rows.push(...page.rows);
      // A project can have a lower row limit than 1000, so a short page is not
      // proof of the end. Only an empty page is. `profiles` has one row.
      if (page.rows.length === 0 || table === 'profiles') return { ok: true, rows };
    }
  }

  /** Merges server rows of one table into the local table. Runs inside a transaction. */
  async function mergeTable<T extends SyncTable>(
    table: T,
    remoteRows: RemoteRow<T>[],
    stamp: string,
  ): Promise<{ changed: boolean; queued: number; remoteCount: number }> {
    const local = LOCAL[table];
    const merge = MERGE_RULES[table];
    const convert = fromRemote[table];

    const localByKey = new Map<string, OutboxPayloadMap[T]>();
    for (const row of await local.readAll(db)) localByKey.set(local.keyOf(row), row);

    const remoteByKey = new Map<string, OutboxPayloadMap[T]>();
    let remoteCount = 0;
    for (const raw of remoteRows) {
      const row = convert(raw);
      if (!row) continue;
      remoteByKey.set(local.keyOf(row), row);
      // A profile row that no device has saved yet is not player data.
      if (table !== 'profiles' || updatedAtOf(row) > 0) remoteCount += 1;
    }

    const pendingByKey = new Map<string, OutboxEntry>();
    await db.outbox
      .where('[table+key]')
      .between([table, Dexie.minKey], [table, Dexie.maxKey])
      .each((entry) => {
        pendingByKey.set(entry.key, entry);
      });

    const toWrite: OutboxPayloadMap[T][] = [];
    let queued = 0;
    const keys = new Set([...localByKey.keys(), ...remoteByKey.keys()]);
    for (const key of keys) {
      const localRow = localByKey.get(key);
      const result = merge(localRow, remoteByKey.get(key));
      if (!result) continue;
      if (
        result.writeLocal &&
        (!localRow || JSON.stringify(localRow) !== JSON.stringify(result.row))
      ) {
        toWrite.push(result.row);
      }
      if (result.push) {
        const pending = pendingByKey.get(key);
        const alreadyQueued =
          pending !== undefined &&
          !isDeadEntry(pending) &&
          pending.op === result.push &&
          JSON.stringify(pending.payload) === JSON.stringify(result.row);
        if (!alreadyQueued) {
          await enqueueOutbox(db, table, result.push, key, result.row, stamp);
          queued += 1;
        }
      }
    }
    if (toWrite.length > 0) await local.write(db, toWrite);
    return { changed: toWrite.length > 0, queued, remoteCount };
  }

  async function doPull(userId: string, remote: SyncRemote): Promise<PullResult> {
    if (!isOnline()) return { ok: false, reason: 'offline' };

    const ownerChange = await ensureOwner(userId);

    // 1. Download everything first. A failure leaves the local copy as it was.
    const downloaded: { [T in SyncTable]?: RemoteRow<T>[] } = {};
    const download = async <T extends SyncTable>(table: T): Promise<Failure | null> => {
      const result = await fetchAll(remote, table, userId);
      if (!result.ok) return result.failure;
      (downloaded as Record<SyncTable, unknown>)[table] = result.rows;
      return null;
    };
    for (const table of SYNC_TABLES) {
      const failure = await download(table);
      if (failure) {
        if (ownerChange === 'switched') onLocalChange?.({ tables: [...SYNC_TABLES], ownerChange });
        return { ok: false, reason: reasonOf(failure.kind) };
      }
    }

    // 2. Merge in one transaction: all tables change together or not at all.
    const stamp = now().toISOString();
    const changedTables: SyncTable[] = [];
    let hadLocalData = false;
    let hadRemoteData = false;
    let queued = 0;
    const mergeOne = async <T extends SyncTable>(table: T): Promise<void> => {
      if ((await LOCAL[table].table(db).count()) > 0) hadLocalData = true;
      const result = await mergeTable(table, downloaded[table] ?? [], stamp);
      if (result.changed) changedTables.push(table);
      if (result.remoteCount > 0) hadRemoteData = true;
      queued += result.queued;
    };
    await db.transaction('rw', db.tables, async () => {
      for (const table of SYNC_TABLES) await mergeOne(table);
      await setMeta(db, META.lastPulledAt, stamp);
    });

    lastPullAt = Date.now();
    if (queued > 0) notifyOutboxChanged(db);
    if (changedTables.length > 0 || ownerChange === 'switched') {
      onLocalChange?.({
        tables: ownerChange === 'switched' ? [...SYNC_TABLES] : changedTables,
        ownerChange,
      });
    }
    return { ok: true, ownerChange, hadLocalData, hadRemoteData, changedTables };
  }

  // --- Push -------------------------------------------------------------------------

  /**
   * The server answered with rows that differ from the rows that were sent:
   * another device saved a newer row, or the server corrected a time from the
   * future. Repairs the local rows. No new outbox entry, except when the quest
   * rules produce a row that the server does not have.
   */
  async function repairFromServer<T extends SyncTable>(
    table: T,
    entries: OutboxEntry<T>[],
    returned: RemoteRow<T>[],
    stamp: string,
  ): Promise<boolean> {
    const local = LOCAL[table];
    const sentByKey = new Map(entries.map((entry) => [entry.key, entry.payload]));
    let changed = false;
    let queued = false;

    for (const raw of returned) {
      const serverRow = fromRemote[table](raw);
      if (!serverRow) continue;
      const key = local.keyOf(serverRow);
      const sent = sentByKey.get(key);
      if (!sent || updatedAtOf(sent) === updatedAtOf(serverRow)) continue;

      await db.transaction('rw', local.table(db), db.outbox, async () => {
        const current = await local.read(db, serverRow);
        // The player changed the row again in the meantime: the next push handles it.
        if (!current || updatedAtOf(current) !== updatedAtOf(sent)) return;

        if (updatedAtOf(serverRow) < updatedAtOf(sent)) {
          // The server moved a time from the future back. Take the server's row.
          await local.write(db, [serverRow]);
          changed = true;
          return;
        }
        const result = MERGE_RULES[table](current, serverRow);
        if (!result) return;
        if (result.writeLocal) {
          await local.write(db, [result.row]);
          changed = true;
        }
        if (result.push) {
          await enqueueOutbox(db, table, result.push, key, result.row, stamp);
          queued = true;
        }
      });
    }
    if (queued) notifyOutboxChanged(db);
    return changed;
  }

  async function sendEntries<T extends SyncTable>(
    remote: SyncRemote,
    userId: string,
    table: T,
    op: OutboxOp,
    entries: OutboxEntry<T>[],
    changedTables: Set<SyncTable>,
  ): Promise<Failure | null> {
    // One request must not hold the same key twice. The last entry is the newest.
    const byKey = new Map<string, OutboxEntry<T>>();
    for (const entry of entries) byKey.set(entry.key, entry);
    const unique = [...byKey.values()];
    const rows = unique.map((entry) => toRemote[table](entry.payload, userId));

    const result = await call(() =>
      remote.upsert(table, rows, {
        onConflict: REMOTE_TABLES[table].onConflict,
        ignoreDuplicates: op === 'insert',
      }),
    );
    if (!result.ok) return result.failure;

    if (KEEP_NEWEST_TABLES.has(table)) {
      const changed = await repairFromServer(table, unique, result.rows, now().toISOString());
      if (changed) changedTables.add(table);
    }
    await db.outbox.bulkDelete(
      entries.flatMap((entry) => (entry.id === undefined ? [] : [entry.id])),
    );
    return null;
  }

  async function markRefused(entry: OutboxEntry, failure: Failure): Promise<void> {
    if (entry.id === undefined) return;
    await db.outbox.update(entry.id, {
      attempts: entry.attempts + 1,
      lastError: failure.message,
    });
    console.warn(
      `Sync: the server refused a ${entry.table} row (${entry.attempts + 1} time(s)): ${failure.message}`,
    );
  }

  async function doPush(userId: string, remote: SyncRemote): Promise<PushResult> {
    if (!isOnline()) return { ok: false, reason: 'offline', sent: 0 };

    // Never send rows of one user into the account of another.
    const owner = await getMeta<string>(db, META.ownerUserId);
    if (owner !== userId) {
      const pulled = await doPull(userId, remote);
      if (!pulled.ok) return { ok: false, reason: pulled.reason, sent: 0 };
    }

    const all = await db.outbox.orderBy(':id').toArray();
    const groups = new Map<string, { table: SyncTable; op: OutboxOp; entries: OutboxEntry[] }>();
    for (const entry of all) {
      if (isDeadEntry(entry)) continue;
      const groupKey = `${entry.table}|${entry.op}`;
      let group = groups.get(groupKey);
      if (!group) {
        group = { table: entry.table, op: entry.op, entries: [] };
        groups.set(groupKey, group);
      }
      group.entries.push(entry);
    }

    const changedTables = new Set<SyncTable>();
    let sent = 0;
    let refused = 0;
    let stop: Failure | null = null;

    const send = (table: SyncTable, op: OutboxOp, entries: OutboxEntry[]) =>
      sendEntries(remote, userId, table, op, entries, changedTables);

    outer: for (const { table, op, entries } of groups.values()) {
      for (let i = 0; i < entries.length; i += PUSH_BATCH_SIZE) {
        const batch = entries.slice(i, i + PUSH_BATCH_SIZE);
        const failure = await send(table, op, batch);
        if (!failure) {
          sent += batch.length;
          continue;
        }
        if (failure.kind !== 'permanent') {
          stop = failure;
          break outer;
        }
        // The server refused the batch. Send the rows one by one to find the
        // bad row, so the good rows still arrive.
        for (const entry of batch) {
          const single = batch.length === 1 ? failure : await send(table, op, [entry]);
          if (!single) {
            sent += 1;
          } else if (single.kind === 'permanent') {
            refused += 1;
            await markRefused(entry, single);
          } else {
            stop = single;
            break outer;
          }
        }
      }
    }

    if (changedTables.size > 0) {
      onLocalChange?.({ tables: [...changedTables], ownerChange: 'none' });
    }
    if (stop) return { ok: false, reason: reasonOf(stop.kind), sent };
    if (refused > 0) return { ok: false, reason: 'error', sent };
    return { ok: true, sent };
  }

  // --- Running and reporting --------------------------------------------------------

  function schedule(delayMs: number): void {
    if (!started) return;
    const at = Date.now() + delayMs;
    if (timer !== undefined && timerAt <= at) return;
    if (timer !== undefined) clearTimeout(timer);
    timerAt = at;
    timer = setTimeout(() => {
      timer = undefined;
      void push();
    }, delayMs);
  }

  /** After a sync: set the status, and plan the next try when one is needed. */
  async function finish(result: { ok: boolean; reason?: SyncFailureReason }): Promise<void> {
    const pending = await refreshCounts();
    if (result.ok) {
      failures = 0;
      store.setState({
        status: 'idle',
        needsSignIn: false,
        ...(pending === 0 ? { lastSyncedAt: now().toISOString() } : {}),
      });
      if (pending > 0) schedule(Math.min(debounceMs, intervalMs));
      return;
    }
    const reason = result.reason ?? 'error';
    reportFailure(reason);
    if (reason === 'local') return;
    failures += 1;
    schedule(Math.min(backoffBaseMs * 2 ** (failures - 1), backoffMaxMs));
  }

  async function guarded<T extends { ok: boolean; reason?: SyncFailureReason }>(
    fallback: (reason: SyncFailureReason) => T,
    task: (userId: string, remote: SyncRemote) => Promise<T>,
  ): Promise<T> {
    let result: T;
    try {
      const userId = await currentUserId();
      if (!client || userId === null) {
        result = fallback('local');
      } else {
        if (isOnline()) store.setState({ status: 'syncing' });
        result = await task(userId, client);
      }
    } catch (error) {
      console.error('Sync failed.', error);
      result = fallback('error');
    }
    try {
      await finish(result);
    } catch (error) {
      console.error('Sync could not report its status.', error);
    }
    return result;
  }

  function push(): Promise<PushResult> {
    return exclusive(() =>
      guarded<PushResult>((reason) => ({ ok: false, reason, sent: 0 }), doPush),
    );
  }

  function pull(): Promise<PullResult> {
    return exclusive(() => guarded<PullResult>((reason) => ({ ok: false, reason }), doPull));
  }

  function syncNow(): Promise<PullResult> {
    return exclusive(() =>
      guarded<PullResult>(
        (reason) => ({ ok: false, reason }),
        async (userId, remote) => {
          const pulled = await doPull(userId, remote);
          if (!pulled.ok) return pulled;
          const pushed = await doPush(userId, remote);
          return pushed.ok ? pulled : { ok: false, reason: pushed.reason };
        },
      ),
    );
  }

  // --- Events ---------------------------------------------------------------------

  const onOnline = () => {
    failures = 0;
    void syncNow();
  };
  const onOffline = () => {
    if (client && store.getState().status !== 'local') store.setState({ status: 'offline' });
  };
  const onVisible = () => {
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
    if (Date.now() - lastPullAt > pullMaxAgeMs) void syncNow();
  };

  return {
    start() {
      // Without Supabase the service does nothing at all. The status stays `local`.
      if (started || !client) return;
      started = true;
      unsubscribeOutbox = subscribeOutbox(db, () => schedule(debounceMs));
      if (typeof window !== 'undefined') {
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisible);
      }
      void syncNow();
    },
    stop() {
      if (!started) return;
      started = false;
      unsubscribeOutbox?.();
      unsubscribeOutbox = undefined;
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisible);
      }
    },
    push,
    pull,
    syncNow,
    getState: () => store.getState(),
  };
}
