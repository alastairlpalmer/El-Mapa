/** Helpers for the sync tests: devices, a clock, and rows. */
import Dexie from 'dexie';
import type {
  Collectible,
  LearnerRepo,
  QuestProgress,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';
import { createSyncService } from '@/services/sync';
import type { LocalChange, SyncService } from '@/services/sync';
import type { SyncRemote } from '@/services/syncRemote';
import { createDb } from '@/store/db';
import type { MapaDb } from '@/store/db';
import { createLearnerRepo } from '@/store/learnerRepo';
import { createSyncStore } from '@/store/syncStore';
import type { SyncStore } from '@/store/syncStore';

export const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

/** A clock that tests move by hand. */
export class TestClock {
  private ms: number;
  constructor(start = '2026-12-21T10:00:00.000Z') {
    this.ms = Date.parse(start);
  }
  now = (): Date => new Date(this.ms);
  iso = (): string => new Date(this.ms).toISOString();
  /** Moves the clock forward and returns the new time. */
  tick(ms = 1000): string {
    this.ms += ms;
    return this.iso();
  }
}

let counter = 0;
const openNames: string[] = [];
const openDbs: MapaDb[] = [];

/** A database with a name that no other test uses. */
export function freshDb(label = 'db'): MapaDb {
  counter += 1;
  const name = `test-${label}-${counter}-${Math.random().toString(36).slice(2)}`;
  const database = createDb(name);
  openNames.push(name);
  openDbs.push(database);
  return database;
}

/** Call in `afterEach`: closes and deletes the databases of the test. */
export async function cleanupDbs(): Promise<void> {
  for (const database of openDbs.splice(0)) database.close();
  const names = await Dexie.getDatabaseNames();
  const mine = openNames.splice(0);
  await Promise.all(
    names
      .filter((name) => mine.some((own) => name.startsWith(own)))
      .map((name) => Dexie.delete(name)),
  );
}

export interface Device {
  db: MapaDb;
  repo: LearnerRepo;
  sync: SyncService;
  store: SyncStore;
  /** Change it to sign in or out. */
  user: { id: string | null };
  /** Change it to go offline. */
  network: { online: boolean };
  changes: LocalChange[];
}

export function makeDevice(options: {
  clock: TestClock;
  /** A function, so a test can give each user their own client. */
  client: ((userId: string) => SyncRemote) | null;
  userId?: string | null;
  label?: string;
  db?: MapaDb;
  debounceMs?: number;
}): Device {
  const database = options.db ?? freshDb(options.label);
  const user = { id: options.userId === undefined ? USER_A : options.userId };
  const network = { online: true };
  const store = createSyncStore();
  const changes: LocalChange[] = [];
  const makeClient = options.client;
  // The client follows the signed-in user, like the real Supabase client does.
  const client: SyncRemote | null = makeClient
    ? {
        upsert: (table, rows, upsertOptions) =>
          makeClient(user.id ?? 'nobody').upsert(table, rows, upsertOptions),
        selectPage: (table, userId, from, to) =>
          makeClient(user.id ?? 'nobody').selectPage(table, userId, from, to),
      }
    : null;
  const sync = createSyncService({
    db: database,
    client,
    getUserId: () => user.id,
    now: options.clock.now,
    isOnline: () => network.online,
    store,
    onLocalChange: (change) => changes.push(change),
    debounceMs: options.debounceMs ?? 5,
    intervalMs: 20,
    backoffBaseMs: 5,
    backoffMaxMs: 40,
  });
  return {
    db: database,
    repo: createLearnerRepo(database, { now: options.clock.now }),
    sync,
    store,
    user,
    network,
    changes,
  };
}

// --- Rows ---------------------------------------------------------------------

export function word(
  wordId: string,
  updatedAt: string,
  extra: Partial<WordProgress> = {},
): WordProgress {
  return {
    wordId,
    fsrsState: { due: updatedAt, stability: 1, reps: 1 },
    dueAt: updatedAt,
    stability: 1,
    lookups: 0,
    updatedAt,
    ...extra,
  };
}

let reviewCounter = 0;
export function review(wordId: string, reviewedAt: string, id?: string): ReviewLogEntry {
  reviewCounter += 1;
  return {
    id: id ?? `00000000-0000-4000-8000-${String(reviewCounter).padStart(12, '0')}`,
    wordId,
    taskType: 'listen_choose',
    rating: 3,
    correct: true,
    reviewedAt,
  };
}

export function quest(
  questId: string,
  status: QuestProgress['status'],
  updatedAt: string,
  extra: Partial<QuestProgress> = {},
): QuestProgress {
  return {
    questId,
    status,
    bestAccuracy: null,
    completedAt: status === 'completed' ? updatedAt : null,
    updatedAt,
    ...extra,
  };
}

export function collectible(
  itemId: string,
  unlockedAt: string,
  kind: Collectible['kind'] = 'map_piece',
): Collectible {
  return { kind, itemId, unlockedAt };
}

export function session(
  id: string,
  startedAt: string,
  extra: Partial<SessionRecord> = {},
): SessionRecord {
  return { id, startedAt, endedAt: null, newWords: 0, reviewedWords: 0, accuracy: null, ...extra };
}

/** All player data of a device, in a fixed order, to compare two devices. */
export async function snapshot(database: MapaDb): Promise<Record<string, unknown>> {
  const profile = await database.profile.get('me');
  return {
    profile: profile ?? null,
    words: await database.wordProgress.orderBy('wordId').toArray(),
    reviews: await database.reviewLog.orderBy('id').toArray(),
    quests: await database.questProgress.orderBy('questId').toArray(),
    collectibles: await database.collectibles.orderBy('[kind+itemId]').toArray(),
    sessions: await database.sessions.orderBy('id').toArray(),
  };
}
