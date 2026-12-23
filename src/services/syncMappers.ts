/**
 * The one place that maps local rows (camelCase, see src/engine/contracts.ts)
 * to Supabase rows (snake_case, with the user id) and back.
 */
import { z } from 'zod';
import type {
  Collectible,
  CollectibleKind,
  PlayerProfile,
  PlayerSettings,
  QuestProgress,
  QuestStatus,
  ReviewLogEntry,
  SessionRecord,
  WordProgress,
} from '@/engine/contracts';
import type { TaskType } from '@/content/schema';
import type { OutboxPayloadMap, SyncTable } from '@/store/db';
import { DEFAULT_SETTINGS, EPOCH_ISO } from '@/store/learnerRepo';
import { PLAYER_CONTENT_SETTINGS } from '@/store/saveMigration';
import type { Database, Json } from '@/types/database';

type PublicTables = Database['public']['Tables'];
export type RemoteRow<T extends SyncTable> = PublicTables[T]['Row'];
export type RemoteInsert<T extends SyncTable> = PublicTables[T]['Insert'];

export interface RemoteTableInfo {
  /** Columns of the primary key, for `onConflict`. */
  onConflict: string;
  /** The column that holds the user id. */
  userColumn: 'id' | 'user_id';
  /** A fixed order for paging. Must name a unique set of columns. */
  orderBy: readonly string[];
}

export const REMOTE_TABLES: { readonly [T in SyncTable]: RemoteTableInfo } = {
  profiles: { onConflict: 'id', userColumn: 'id', orderBy: ['id'] },
  word_progress: { onConflict: 'user_id,word_id', userColumn: 'user_id', orderBy: ['word_id'] },
  review_log: { onConflict: 'id', userColumn: 'user_id', orderBy: ['id'] },
  quest_progress: { onConflict: 'user_id,quest_id', userColumn: 'user_id', orderBy: ['quest_id'] },
  collectibles: {
    onConflict: 'user_id,kind,item_id',
    userColumn: 'user_id',
    orderBy: ['kind', 'item_id'],
  },
  sessions: { onConflict: 'id', userColumn: 'user_id', orderBy: ['id'] },
};

// --- Small helpers ------------------------------------------------------------

/** Milliseconds of an ISO time. Text that is not a date counts as "never" (0). */
export function timeOf(value: string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}

/** The server writes "+00:00" and microseconds. Local rows use `toISOString()` text. */
export function toIso(value: string): string {
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? EPOCH_ISO : new Date(ms).toISOString();
}

function toIsoOrNull(value: string | null): string | null {
  return value === null ? null : toIso(value);
}

const SettingsSchema = z.object({
  newWordsPerDay: z.number().int().min(5).max(30).catch(DEFAULT_SETTINGS.newWordsPerDay),
  englishHints: z.enum(['always', 'onRequest']).catch(DEFAULT_SETTINGS.englishHints),
  audioRate: z.number().positive().max(2).catch(DEFAULT_SETTINGS.audioRate),
  captions: z.enum(['afterAnswer', 'always']).catch(DEFAULT_SETTINGS.captions),
  reducedMotion: z.boolean().catch(DEFAULT_SETTINGS.reducedMotion),
  highContrast: z.boolean().catch(DEFAULT_SETTINGS.highContrast),
  textSize: z.enum(['small', 'standard', 'large']).catch(DEFAULT_SETTINGS.textSize),
  resume: z
    .object({ questId: z.string(), runState: z.unknown() })
    .nullable()
    .optional()
    .catch(undefined),
});

const PlayerContentSchema = z.object(PLAYER_CONTENT_SETTINGS);
type PlayerContentKey = keyof typeof PLAYER_CONTENT_SETTINGS;
const CONTENT_KEYS = Object.keys(PLAYER_CONTENT_SETTINGS) as PlayerContentKey[];

/**
 * Settings from the server are JSON that any version of the game may have
 * written. A missing or wrong value becomes the default. A field that this version
 * does not know stays: a device with an old version must not delete new data.
 */
export function settingsFromJson(json: unknown): PlayerSettings {
  const source = typeof json === 'object' && json !== null && !Array.isArray(json) ? json : {};
  const { resume, ...known } = SettingsSchema.parse(source);
  const settings: Record<string, unknown> = { ...source, ...known };
  if (resume === undefined) delete settings.resume;
  else settings.resume = resume;
  for (const key of CONTENT_KEYS) {
    if (!(key in settings)) continue;
    const value = PlayerContentSchema.shape[key].safeParse(settings[key]);
    if (value.success && value.data !== undefined) settings[key] = value.data;
    else delete settings[key];
  }
  return settings as unknown as PlayerSettings;
}

const QUEST_STATUSES: readonly QuestStatus[] = ['available', 'in_progress', 'completed'];
const COLLECTIBLE_KINDS: readonly CollectibleKind[] = [
  'map_piece',
  'postcard',
  'tool_card',
  'room',
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// --- Local row -> server row --------------------------------------------------

export const toRemote: {
  readonly [T in SyncTable]: (row: OutboxPayloadMap[T], userId: string) => RemoteInsert<T>;
} = {
  profiles: (row, userId) => ({
    id: userId,
    player_name: row.playerName,
    address_form: row.addressForm,
    settings: row.settings as unknown as Json,
    updated_at: row.updatedAt,
  }),
  word_progress: (row, userId) => ({
    user_id: userId,
    word_id: row.wordId,
    fsrs_state: row.fsrsState as Json,
    due_at: row.dueAt,
    stability: row.stability,
    lookups: row.lookups,
    updated_at: row.updatedAt,
  }),
  review_log: (row, userId) => ({
    id: row.id,
    user_id: userId,
    word_id: row.wordId,
    task_type: row.taskType,
    rating: row.rating,
    correct: row.correct,
    reviewed_at: row.reviewedAt,
  }),
  quest_progress: (row, userId) => ({
    user_id: userId,
    quest_id: row.questId,
    status: row.status,
    best_accuracy: row.bestAccuracy,
    completed_at: row.completedAt,
    updated_at: row.updatedAt,
  }),
  collectibles: (row, userId) => ({
    user_id: userId,
    kind: row.kind,
    item_id: row.itemId,
    unlocked_at: row.unlockedAt,
  }),
  sessions: (row, userId) => ({
    id: row.id,
    user_id: userId,
    started_at: row.startedAt,
    ended_at: row.endedAt,
    new_words: row.newWords,
    reviewed_words: row.reviewedWords,
    accuracy: row.accuracy,
  }),
};

// --- Server row -> local row --------------------------------------------------

/** `null` means: this server row cannot be used by this version of the game. It is skipped. */
export const fromRemote: {
  readonly [T in SyncTable]: (row: RemoteRow<T>) => OutboxPayloadMap[T] | null;
} = {
  profiles: (row): PlayerProfile => ({
    playerName: row.player_name,
    addressForm: row.address_form === 'm' || row.address_form === 'f' ? row.address_form : null,
    settings: settingsFromJson(row.settings),
    updatedAt: toIso(row.updated_at),
  }),
  word_progress: (row): WordProgress | null => {
    if (!isObject(row.fsrs_state)) return null;
    return {
      wordId: row.word_id,
      fsrsState: row.fsrs_state,
      dueAt: toIso(row.due_at),
      stability: row.stability,
      lookups: row.lookups,
      updatedAt: toIso(row.updated_at),
    };
  },
  review_log: (row): ReviewLogEntry | null => {
    const rating = row.rating;
    if (rating !== 1 && rating !== 2 && rating !== 3 && rating !== 4) return null;
    return {
      id: row.id,
      wordId: row.word_id,
      taskType: row.task_type as TaskType,
      rating,
      correct: row.correct,
      reviewedAt: toIso(row.reviewed_at),
    };
  },
  quest_progress: (row): QuestProgress | null => {
    const status = QUEST_STATUSES.find((s) => s === row.status);
    if (!status) return null;
    return {
      questId: row.quest_id,
      status,
      bestAccuracy: row.best_accuracy,
      completedAt: toIsoOrNull(row.completed_at),
      updatedAt: toIso(row.updated_at),
    };
  },
  collectibles: (row): Collectible | null => {
    const kind = COLLECTIBLE_KINDS.find((k) => k === row.kind);
    if (!kind) return null;
    return { kind, itemId: row.item_id, unlockedAt: toIso(row.unlocked_at) };
  },
  sessions: (row): SessionRecord => ({
    id: row.id,
    startedAt: toIso(row.started_at),
    endedAt: toIsoOrNull(row.ended_at),
    newWords: row.new_words,
    reviewedWords: row.reviewed_words,
    accuracy: row.accuracy,
  }),
};
