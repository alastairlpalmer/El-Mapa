/**
 * The local-first store for the player's data (the `LearnerRepo` contract).
 *
 * Every write is ONE IndexedDB transaction: it saves the row and adds the
 * outbox entry. So a crash can never leave a saved row that will not sync.
 */
import type {
  Collectible,
  LearnerRepo,
  PlayerProfile,
  PlayerSettings,
  QuestProgress,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';
import type { WordId } from '@/content/schema';
import {
  PROFILE_KEY,
  collectibleKey,
  enqueueOutbox,
  notifyOutboxChanged,
  profileFromRow,
} from './db';
import type { MapaDb } from './db';

/** `updatedAt` of a profile that was never saved. The same value as the server default. */
export const EPOCH_ISO = '1970-01-01T00:00:00.000Z';

export const DEFAULT_SETTINGS: Readonly<PlayerSettings> = Object.freeze({
  newWordsPerDay: 15,
  englishHints: 'onRequest',
  audioRate: 1,
  captions: 'afterAnswer',
  reducedMotion: false,
  highContrast: false,
  textSize: 'standard',
});

/** The profile of a player who has not chosen anything yet. */
export function defaultProfile(): PlayerProfile {
  return {
    playerName: null,
    addressForm: null,
    settings: { ...DEFAULT_SETTINGS },
    updatedAt: EPOCH_ISO,
  };
}

export interface LearnerRepoOptions {
  /** The clock. Tests pass a fixed one. */
  now?: () => Date;
}

/** Removes keys with the value `undefined`, so a patch cannot erase a setting by accident. */
function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function createLearnerRepo(db: MapaDb, options: LearnerRepoOptions = {}): LearnerRepo {
  const now = options.now ?? (() => new Date());
  const stamp = () => now().toISOString();

  async function readProfile(): Promise<PlayerProfile> {
    const row = await db.profile.get(PROFILE_KEY);
    if (!row) return defaultProfile();
    const profile = profileFromRow(row);
    return { ...profile, settings: { ...DEFAULT_SETTINGS, ...profile.settings } };
  }

  return {
    getProfile: readProfile,

    async saveProfile(patch) {
      const saved = await db.transaction('rw', db.profile, db.outbox, async () => {
        const current = await readProfile();
        const { settings: settingsPatch, ...rest } = patch;
        const next: PlayerProfile = {
          ...current,
          ...withoutUndefined(rest),
          settings: { ...current.settings, ...withoutUndefined(settingsPatch ?? {}) },
          updatedAt: stamp(),
        };
        await db.profile.put({ ...next, id: PROFILE_KEY });
        await enqueueOutbox(db, 'profiles', 'upsert', PROFILE_KEY, next, next.updatedAt);
        return next;
      });
      notifyOutboxChanged(db);
      return saved;
    },

    getAllWordProgress(): Promise<WordProgress[]> {
      return db.wordProgress.toArray();
    },

    getWordProgress(wordId: WordId): Promise<WordProgress | undefined> {
      return db.wordProgress.get(wordId);
    },

    async putWordProgress(progress: WordProgress): Promise<void> {
      await db.transaction('rw', db.wordProgress, db.outbox, async () => {
        await db.wordProgress.put(progress);
        await enqueueOutbox(db, 'word_progress', 'upsert', progress.wordId, progress, stamp());
      });
      notifyOutboxChanged(db);
    },

    async addReview(entry: ReviewLogEntry): Promise<void> {
      await db.transaction('rw', db.reviewLog, db.outbox, async () => {
        await db.reviewLog.put(entry);
        await enqueueOutbox(db, 'review_log', 'insert', entry.id, entry, stamp());
      });
      notifyOutboxChanged(db);
    },

    getReviews(): Promise<ReviewLogEntry[]> {
      return db.reviewLog.toArray();
    },

    getAllQuestProgress(): Promise<QuestProgress[]> {
      return db.questProgress.toArray();
    },

    async putQuestProgress(progress: QuestProgress): Promise<void> {
      await db.transaction('rw', db.questProgress, db.outbox, async () => {
        await db.questProgress.put(progress);
        await enqueueOutbox(db, 'quest_progress', 'upsert', progress.questId, progress, stamp());
      });
      notifyOutboxChanged(db);
    },

    getCollectibles(): Promise<Collectible[]> {
      return db.collectibles.toArray();
    },

    async addCollectible(collectible: Collectible): Promise<void> {
      const changed = await db.transaction('rw', db.collectibles, db.outbox, async () => {
        const existing = await db.collectibles.get([collectible.kind, collectible.itemId]);
        // An item is unlocked once. The earliest date is kept.
        if (existing && Date.parse(existing.unlockedAt) <= Date.parse(collectible.unlockedAt)) {
          return false;
        }
        await db.collectibles.put(collectible);
        await enqueueOutbox(
          db,
          'collectibles',
          // `upsert` moves a date that the server may already hold to the earlier one.
          existing ? 'upsert' : 'insert',
          collectibleKey(collectible),
          collectible,
          stamp(),
        );
        return true;
      });
      if (changed) notifyOutboxChanged(db);
    },

    async putSession(session: SessionRecord): Promise<void> {
      await db.transaction('rw', db.sessions, db.outbox, async () => {
        await db.sessions.put(session);
        // A later state of the same session replaces the pending one.
        await enqueueOutbox(db, 'sessions', 'upsert', session.id, session, stamp());
      });
      notifyOutboxChanged(db);
    },

    getSessions(): Promise<SessionRecord[]> {
      return db.sessions.orderBy('startedAt').toArray();
    },
  };
}
