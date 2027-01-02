/**
 * The save file: one JSON object with all player data and a version number.
 *
 * When the format changes: raise `CURRENT_SAVE_VERSION`, change the schema,
 * and add one step to `SAVE_MIGRATIONS` that turns the old format into the new
 * one. Old save files then still load.
 *
 * The buttons "Export save" and "Import save" come in Phase 3. These are the
 * functions behind them.
 */
import { z } from 'zod';
import type {
  Collectible,
  PlayerProfile,
  QuestProgress,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';
import type { TaskType } from '@/content/schema';
import {
  META,
  PROFILE_KEY,
  collectibleKey,
  fillOutbox,
  notifyOutboxChanged,
  playerTables,
  profileFromRow,
  setMeta,
} from './db';
import type { MapaDb } from './db';

export const CURRENT_SAVE_VERSION = 1;

export interface ExportedSave {
  version: typeof CURRENT_SAVE_VERSION;
  exportedAt: string;
  /** `null`: the player has not saved a profile yet. */
  profile: PlayerProfile | null;
  wordProgress: WordProgress[];
  reviewLog: ReviewLogEntry[];
  questProgress: QuestProgress[];
  collectibles: Collectible[];
  sessions: SessionRecord[];
}

/** The file is not a save of this game, or it is damaged, or it is from a newer game. */
export class SaveFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveFormatError';
  }
}

// --- Schema of the current version -------------------------------------------------

const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
  message: 'Not a date',
});
const share = z.number().min(0).max(1);
const count = z.number().int().min(0);
const contentId = z.string().min(1).max(120);
const studyKind = z.enum(['review', 'new', 'listen', 'speak']);
const lookId = z.string().min(1).max(40);

/** Writing feedback (Phase 4). Loose on purpose: the result was checked when it arrived. */
const WritingResultSchema = z.object({
  corrected: z.string().max(5000),
  corrections: z.array(z.object({ from: z.string(), to: z.string(), why: z.string() })).max(10),
  tip: z.string(),
  praise: z.string(),
  reply: z
    .object({
      lines: z.array(z.string()).max(10),
      newWords: z.array(z.object({ es: z.string(), en: z.string() })).max(5),
    })
    .optional(),
});

const SavedFeedbackSchema = z.object({
  forText: z.string().max(5000),
  at: isoDate,
  result: WritingResultSchema,
});

/**
 * What the player made or where the player is, inside the settings. All optional.
 * The save file and the sync (syncMappers.ts) both read it, so a field is never in one only.
 */
export const PLAYER_CONTENT_SETTINGS = {
  journal: z
    .record(
      z.string(),
      z.object({
        text: z.string().max(5000),
        updatedAt: isoDate,
        feedback: SavedFeedbackSchema.optional(),
      }),
    )
    .optional(),
  zone: z.number().int().min(1).max(12).optional(),
  lantern: z.object({ lights: count, walks: count, pagesRead: count }).optional(),
  messages: z
    .object({
      stamps: count,
      runs: count,
      clean: z.array(z.string().max(60)).max(1000),
      storiesRead: count,
    })
    .optional(),
  talk: z.object({ talks: count, done: z.array(z.string().max(60)).max(2000) }).optional(),
  workshop: z
    .object({
      rounds: count,
      stars: z.record(z.string().max(60), z.union([z.literal(1), z.literal(2), z.literal(3)])),
    })
    .optional(),
  challenges: z
    .record(
      contentId,
      z.object({
        best: share,
        stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        at: isoDate,
      }),
    )
    .optional(),
  levels: z.object({ seen: count, hidden: z.array(lookId).max(100) }).optional(),
  fluency: z
    .object({
      goal: z.enum(['B1', 'B2', 'C1', 'C2']),
      minutesADay: z.number().int().min(1).max(600),
      finishBy: z.iso.date().optional(),
      from: z.iso.date().optional(),
    })
    .optional(),
  study: z
    .object({
      kinds: z.array(z.object({ id: z.string().max(60), kind: studyKind })).max(1000),
      outside: z
        .array(
          z.object({
            id: z.string().max(60),
            day: z.iso.date(),
            kind: studyKind,
            minutes: z.number().int().min(1).max(600),
          }),
        )
        .max(5000),
    })
    .optional(),
  reviewScores: z
    .object({
      best: z.number().int().min(0).max(1000),
      rounds: z
        .array(
          z.object({
            at: isoDate,
            score: z.number().int().min(0).max(1000),
            accuracy: share,
            speed: share,
            seconds: z.number().min(0).nullable(),
            streak: count,
            answers: count,
          }),
        )
        .max(1000),
    })
    .optional(),
  seals: z.array(z.string().max(100)).max(1000).optional(),
  // The ids are not checked: another version of the game can have more choices (src/player/look.ts).
  character: z
    .object({
      skin: lookId,
      hair: lookId,
      hairColour: lookId,
      beard: lookId,
      glasses: lookId,
      outfit: lookId,
      outfitColour: lookId,
      // Newer than the rest: a look from before the levels has no hat.
      hat: lookId.default('none'),
      keepsake: lookId,
    })
    .optional(),
  visitedZones: z.array(z.number().int().min(1).max(12)).max(12).optional(),
  letters: z
    .record(
      z.string(),
      z.object({
        text: z.string().max(5000),
        sentAt: isoDate,
        feedback: SavedFeedbackSchema.optional(),
      }),
    )
    .optional(),
};

const SettingsSchema = z.object({
  newWordsPerDay: z.number().int().min(5).max(30),
  englishHints: z.enum(['always', 'onRequest']),
  audioRate: z.number().positive(),
  captions: z.enum(['afterAnswer', 'always']),
  reducedMotion: z.boolean(),
  highContrast: z.boolean(),
  textSize: z.enum(['small', 'standard', 'large']),
  resume: z.object({ questId: z.string(), runState: z.unknown() }).nullable().optional(),
  ...PLAYER_CONTENT_SETTINGS,
});

const ProfileSchema = z.object({
  playerName: z.string().nullable(),
  addressForm: z.enum(['m', 'f']).nullable(),
  settings: SettingsSchema,
  updatedAt: isoDate,
});

const WordProgressSchema = z.object({
  wordId: contentId,
  fsrsState: z.record(z.string(), z.unknown()),
  dueAt: isoDate,
  stability: z.number().min(0),
  lookups: count,
  updatedAt: isoDate,
});

const ReviewSchema = z.object({
  id: z.string().min(1),
  wordId: contentId,
  // A save can hold a task type that a later version of the game renamed. Only the format is checked.
  taskType: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  correct: z.boolean(),
  reviewedAt: isoDate,
});

const QuestProgressSchema = z.object({
  questId: contentId,
  status: z.enum(['available', 'in_progress', 'completed']),
  bestAccuracy: share.nullable(),
  completedAt: isoDate.nullable(),
  updatedAt: isoDate,
});

const CollectibleSchema = z.object({
  kind: z.enum(['map_piece', 'postcard', 'tool_card', 'room']),
  itemId: contentId,
  unlockedAt: isoDate,
});

const SessionSchema = z.object({
  id: z.string().min(1),
  startedAt: isoDate,
  endedAt: isoDate.nullable(),
  newWords: count,
  reviewedWords: count,
  accuracy: share.nullable(),
});

export const ExportedSaveSchema = z.object({
  version: z.literal(CURRENT_SAVE_VERSION),
  exportedAt: isoDate,
  profile: ProfileSchema.nullable(),
  wordProgress: z.array(WordProgressSchema),
  reviewLog: z.array(ReviewSchema),
  questProgress: z.array(QuestProgressSchema),
  collectibles: z.array(CollectibleSchema),
  sessions: z.array(SessionSchema),
});

// --- Migration -----------------------------------------------------------------------

/** One step: takes a save of version N and returns a save of version N + 1. */
export type SaveMigrationStep = (save: Record<string, unknown>) => Record<string, unknown>;

/**
 * The key is the version that the step reads. Example for the future:
 *   1: (save) => ({ ...save, journal: [] }),   // version 1 -> 2
 * A step does not need to set `version`: `migrateSave` does that.
 */
export const SAVE_MIGRATIONS: Readonly<Record<number, SaveMigrationStep>> = {};

export interface MigrateOptions {
  /** For tests: other steps than `SAVE_MIGRATIONS`. */
  migrations?: Readonly<Record<number, SaveMigrationStep>>;
}

/**
 * Turns any older save into the current format and checks it.
 * Throws `SaveFormatError` when that is not possible. The input is not changed.
 */
export function migrateSave(raw: unknown, options: MigrateOptions = {}): ExportedSave {
  const migrations = options.migrations ?? SAVE_MIGRATIONS;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SaveFormatError('This is not a save file of the game.');
  }
  let save: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  const startVersion = save.version;
  if (typeof startVersion !== 'number' || !Number.isInteger(startVersion) || startVersion < 0) {
    throw new SaveFormatError('The save file has no version number.');
  }
  if (startVersion > CURRENT_SAVE_VERSION) {
    throw new SaveFormatError(
      'This save file is from a newer version of the game. Update the game, then try again.',
    );
  }

  for (let version = startVersion; version < CURRENT_SAVE_VERSION; version += 1) {
    const step = migrations[version];
    if (!step) {
      throw new SaveFormatError(`The game cannot read a save file of version ${version}.`);
    }
    try {
      save = { ...step(save), version: version + 1 };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new SaveFormatError(
        `The save file of version ${version} could not be updated: ${detail}`,
      );
    }
  }

  const parsed = ExportedSaveSchema.safeParse(save);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue ? `${issue.path.join('.')}: ${issue.message}` : 'unknown problem';
    throw new SaveFormatError(`The save file is damaged (${where}).`);
  }
  const data = parsed.data;
  return {
    ...data,
    reviewLog: data.reviewLog.map((entry) => ({ ...entry, taskType: entry.taskType as TaskType })),
  };
}

// --- Export and import ---------------------------------------------------------------

/** Reads all player data of this device into one save object. */
export async function exportSave(
  db: MapaDb,
  options: { now?: () => Date } = {},
): Promise<ExportedSave> {
  const now = options.now ?? (() => new Date());
  return db.transaction('r', playerTables(db), async () => {
    const profileRow = await db.profile.get(PROFILE_KEY);
    const profile: PlayerProfile | null = profileRow ? profileFromRow(profileRow) : null;
    return {
      version: CURRENT_SAVE_VERSION,
      exportedAt: now().toISOString(),
      profile,
      wordProgress: await db.wordProgress.toArray(),
      reviewLog: await db.reviewLog.toArray(),
      questProgress: await db.questProgress.toArray(),
      collectibles: await db.collectibles.toArray(),
      sessions: await db.sessions.toArray(),
    };
  });
}

/**
 * Replaces the player data on this device with the save.
 *
 * The save is checked (and updated from an older version) BEFORE anything is
 * removed. A bad file throws `SaveFormatError` and the device keeps its data.
 * Every imported row goes into the outbox. If the player is signed in, the
 * usual sync rules then apply: the server keeps its row when that one is newer.
 */
export async function importSave(
  db: MapaDb,
  raw: unknown,
  options: MigrateOptions & { now?: () => Date } = {},
): Promise<ExportedSave> {
  const save = migrateSave(raw, options);
  const stamp = (options.now ?? (() => new Date()))().toISOString();

  await db.transaction('rw', [...playerTables(db), db.outbox, db.meta], async () => {
    await Promise.all(playerTables(db).map((table) => table.clear()));
    await db.outbox.clear();

    if (save.profile) await db.profile.put({ ...save.profile, id: PROFILE_KEY });
    await db.wordProgress.bulkPut(save.wordProgress);
    await db.reviewLog.bulkPut(save.reviewLog);
    await db.questProgress.bulkPut(save.questProgress);
    await db.collectibles.bulkPut(save.collectibles);
    await db.sessions.bulkPut(save.sessions);

    const upsert = 'upsert' as const;
    const insert = 'insert' as const;
    await fillOutbox(
      db,
      [
        ...(save.profile
          ? [{ table: 'profiles' as const, op: upsert, key: PROFILE_KEY, payload: save.profile }]
          : []),
        ...save.wordProgress.map((row) => ({
          table: 'word_progress' as const,
          op: upsert,
          key: row.wordId,
          payload: row,
        })),
        ...save.reviewLog.map((row) => ({
          table: 'review_log' as const,
          op: insert,
          key: row.id,
          payload: row,
        })),
        ...save.questProgress.map((row) => ({
          table: 'quest_progress' as const,
          op: upsert,
          key: row.questId,
          payload: row,
        })),
        ...save.collectibles.map((row) => ({
          table: 'collectibles' as const,
          op: insert,
          key: collectibleKey(row),
          payload: row,
        })),
        ...save.sessions.map((row) => ({
          table: 'sessions' as const,
          op: upsert,
          key: row.id,
          payload: row,
        })),
      ],
      stamp,
    );
    await setMeta(db, META.saveVersion, save.version);
  });
  notifyOutboxChanged(db);
  return save;
}
