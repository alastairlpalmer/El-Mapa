/**
 * An in-memory fake of the Supabase side of sync, for unit tests.
 *
 * It imitates the rules of supabase/migrations/*_initial_schema.sql:
 *   - rows belong to a user; a request can touch only the rows of its user (RLS);
 *   - the keep-newest trigger on profiles, word_progress and quest_progress
 *     (a stale `updated_at` is ignored and the stored row is returned; a time
 *     more than 5 minutes in the future is set to the server time);
 *   - review_log is append-only (no update privilege);
 *   - a request that breaks a constraint fails as a whole (HTTP 400);
 *   - a select returns at most `maxRows` rows (1000);
 *   - timestamps come back in the server's text format ("+00:00"), and `real`
 *     columns come back with single precision (about 7 digits).
 * Failures can be injected: `offline`, `failNext(...)`.
 */
import { REMOTE_TABLES } from '@/services/syncMappers';
import type { RemoteInsert, RemoteRow } from '@/services/syncMappers';
import type { RemoteResult, SyncRemote, UpsertOptions } from '@/services/syncRemote';
import type { SyncTable } from '@/store/db';

type AnyRow = Record<string, unknown>;

const PRIMARY_KEY: Record<SyncTable, string[]> = {
  profiles: ['id'],
  word_progress: ['user_id', 'word_id'],
  review_log: ['id'],
  quest_progress: ['user_id', 'quest_id'],
  collectibles: ['user_id', 'kind', 'item_id'],
  sessions: ['id'],
};
const KEEP_NEWEST: SyncTable[] = ['profiles', 'word_progress', 'quest_progress'];
const TIME_COLUMNS = [
  'updated_at',
  'created_at',
  'due_at',
  'reviewed_at',
  'completed_at',
  'unlocked_at',
  'started_at',
  'ended_at',
];
const REAL_COLUMNS = ['best_accuracy', 'accuracy'];
const FIVE_MINUTES = 5 * 60_000;

/** "2026-12-21T10:00:00.000Z" -> "2026-12-21T10:00:00+00:00", like PostgREST. */
function serverTime(value: string): string {
  return new Date(value)
    .toISOString()
    .replace(/\.000Z$/, 'Z')
    .replace('Z', '+00:00');
}

function constraintError(table: SyncTable, row: AnyRow): string | null {
  switch (table) {
    case 'profiles': {
      const name = row.player_name;
      if (typeof name === 'string' && (name.trim().length < 1 || name.trim().length > 40)) {
        return 'profiles_player_name_length';
      }
      return null;
    }
    case 'word_progress':
      return (row.stability as number) < 0 ? 'word_progress_stability_not_negative' : null;
    case 'review_log': {
      const rating = row.rating as number;
      return rating < 1 || rating > 4 ? 'review_log_rating_range' : null;
    }
    case 'quest_progress': {
      if (!['available', 'in_progress', 'completed'].includes(row.status as string)) {
        return 'quest_progress_status_valid';
      }
      if (row.status === 'completed' && (row.completed_at ?? null) === null) {
        return 'quest_progress_completed_has_date';
      }
      return null;
    }
    case 'collectibles':
      return ['map_piece', 'postcard', 'tool_card', 'room'].includes(row.kind as string)
        ? null
        : 'collectibles_kind_valid';
    case 'sessions':
      return (row.new_words as number) < 0 ? 'sessions_new_words_not_negative' : null;
  }
}

export interface RequestLog {
  kind: 'upsert' | 'select';
  table: SyncTable;
  userId: string;
  rows: number;
  from?: number;
  to?: number;
  options?: UpsertOptions;
}

interface PlannedFailure {
  status: number;
  message: string;
  code?: string;
  /** Throw instead of returning an error object. */
  throws?: boolean;
  /** Only requests for this table fail. */
  table?: SyncTable;
}

export class FakeSyncServer {
  /** The clock of the server. */
  now: () => Date;
  /** True: every request fails like a browser without a connection. */
  offline = false;
  /** The row limit of one select. */
  maxRows = 1000;
  readonly requests: RequestLog[] = [];
  /** Runs after the server has handled an upsert and before the answer arrives. Used once. */
  beforeAnswer: (() => Promise<void>) | null = null;

  private readonly tables: Record<SyncTable, Map<string, AnyRow>> = {
    profiles: new Map(),
    word_progress: new Map(),
    review_log: new Map(),
    quest_progress: new Map(),
    collectibles: new Map(),
    sessions: new Map(),
  };
  private planned: PlannedFailure[] = [];

  constructor(now: () => Date = () => new Date()) {
    this.now = now;
  }

  /** The next request (or the next request for `table`) fails. Call it N times for N failures. */
  failNext(failure: PlannedFailure): void {
    this.planned.push(failure);
  }

  /** All stored rows of one table for one user (server format). */
  rows<T extends SyncTable>(table: T, userId: string): RemoteRow<T>[] {
    const column = REMOTE_TABLES[table].userColumn;
    return [...this.tables[table].values()]
      .filter((row) => row[column] === userId)
      .map((row) => ({ ...row })) as RemoteRow<T>[];
  }

  /** Writes a row directly, as if another device had synced it. No trigger, no checks. */
  seed<T extends SyncTable>(table: T, row: RemoteInsert<T>): void {
    this.store(table, this.withDefaults(table, row as AnyRow));
  }

  /** The login user is created: the trigger adds the empty profile row. */
  createUser(userId: string): void {
    if (this.tables.profiles.has(userId)) return;
    this.store('profiles', this.withDefaults('profiles', { id: userId }));
  }

  /** The client of a signed-in user. */
  as(userId: string): SyncRemote {
    this.createUser(userId);
    return {
      upsert: (table, rows, options) => this.upsert(userId, table, rows, options),
      selectPage: (table, _userId, from, to) => this.selectPage(userId, table, from, to),
    };
  }

  // --- Internals ---------------------------------------------------------------

  private keyOf(table: SyncTable, row: AnyRow): string {
    return PRIMARY_KEY[table].map((column) => String(row[column])).join('|');
  }

  private store(table: SyncTable, row: AnyRow): void {
    this.tables[table].set(this.keyOf(table, row), row);
  }

  private withDefaults(table: SyncTable, input: AnyRow): AnyRow {
    const nowIso = this.now().toISOString();
    const row: AnyRow = { ...input };
    if (table === 'profiles') {
      row.player_name ??= null;
      row.address_form ??= null;
      row.settings ??= {};
      row.created_at ??= nowIso;
      row.updated_at ??= '1970-01-01T00:00:00.000Z';
    }
    if (table === 'word_progress') {
      row.stability ??= 0;
      row.lookups ??= 0;
    }
    if (table === 'review_log') row.reviewed_at ??= nowIso;
    if (table === 'quest_progress') {
      row.status ??= 'in_progress';
      row.best_accuracy ??= null;
      row.completed_at ??= null;
    }
    if (table === 'collectibles') row.unlocked_at ??= nowIso;
    if (table === 'sessions') {
      row.started_at ??= nowIso;
      row.ended_at ??= null;
      row.new_words ??= 0;
      row.reviewed_words ??= 0;
      row.accuracy ??= null;
    }
    for (const column of TIME_COLUMNS) {
      if (typeof row[column] === 'string') row[column] = serverTime(row[column] as string);
    }
    for (const column of REAL_COLUMNS) {
      if (typeof row[column] === 'number') {
        // Postgres prints a `real` with the shortest text that gives the same single-precision value.
        row[column] = Number(Math.fround(row[column] as number).toPrecision(7));
      }
    }
    return row;
  }

  private takeFailure<Row>(table: SyncTable): RemoteResult<Row> | null {
    if (this.offline) {
      return { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 };
    }
    const index = this.planned.findIndex((f) => f.table === undefined || f.table === table);
    if (index === -1) return null;
    const [failure] = this.planned.splice(index, 1);
    if (!failure) return null;
    if (failure.throws) throw new TypeError(failure.message);
    return {
      data: null,
      error: { message: failure.message, code: failure.code },
      status: failure.status,
    };
  }

  private async upsert<T extends SyncTable>(
    userId: string,
    table: T,
    rows: RemoteInsert<T>[],
    options: UpsertOptions,
  ): Promise<RemoteResult<RemoteRow<T>>> {
    await Promise.resolve();
    this.requests.push({ kind: 'upsert', table, userId, rows: rows.length, options });
    const failure = this.takeFailure<RemoteRow<T>>(table);
    if (failure) return failure;

    const refuse = (status: number, code: string, message: string): RemoteResult<RemoteRow<T>> => ({
      data: null,
      error: { message, code },
      status,
    });
    if (options.onConflict.replace(/\s/g, '') !== PRIMARY_KEY[table].join(',')) {
      return refuse(400, '42P10', 'no unique constraint matches the ON CONFLICT specification');
    }

    // The request is one statement: work on a copy, save it only when every row is fine.
    const draft = new Map(this.tables[table]);
    const returned: AnyRow[] = [];
    const seen = new Set<string>();
    const userColumn = REMOTE_TABLES[table].userColumn;
    const serverNow = this.now().getTime();

    for (const input of rows as AnyRow[]) {
      const row = this.withDefaults(table, input);
      if (row[userColumn] !== userId) {
        return refuse(
          403,
          '42501',
          `new row violates row-level security policy for table "${table}"`,
        );
      }
      const broken = constraintError(table, row);
      if (broken) {
        return refuse(400, '23514', `new row violates check constraint "${broken}"`);
      }
      const key = this.keyOf(table, row);
      const existing = draft.get(key);
      const keepNewest = KEEP_NEWEST.includes(table);

      if (keepNewest && Date.parse(row.updated_at as string) > serverNow + FIVE_MINUTES) {
        row.updated_at = serverTime(new Date(serverNow).toISOString());
      }

      if (!existing) {
        draft.set(key, row);
        returned.push(row);
        seen.add(key);
        continue;
      }
      if (existing[userColumn] !== userId) {
        // The row of another user is not visible: the update finds no row to change.
        return refuse(
          403,
          '42501',
          `new row violates row-level security policy for table "${table}"`,
        );
      }
      if (options.ignoreDuplicates) continue;
      if (seen.has(key)) {
        return refuse(
          500,
          '21000',
          'ON CONFLICT DO UPDATE command cannot affect row a second time',
        );
      }
      seen.add(key);
      if (table === 'review_log') {
        return refuse(403, '42501', 'permission denied for table review_log');
      }
      if (
        keepNewest &&
        Date.parse(row.updated_at as string) <= Date.parse(existing.updated_at as string)
      ) {
        returned.push(existing);
        continue;
      }
      const updated = { ...existing, ...row };
      draft.set(key, updated);
      returned.push(updated);
    }

    this.tables[table] = draft;
    const hook = this.beforeAnswer;
    this.beforeAnswer = null;
    if (hook) await hook();
    return {
      data: returned.map((row) => ({ ...row })) as RemoteRow<T>[],
      error: null,
      status: 201,
    };
  }

  private async selectPage<T extends SyncTable>(
    userId: string,
    table: T,
    from: number,
    to: number,
  ): Promise<RemoteResult<RemoteRow<T>>> {
    await Promise.resolve();
    this.requests.push({ kind: 'select', table, userId, rows: 0, from, to });
    const failure = this.takeFailure<RemoteRow<T>>(table);
    if (failure) return failure;

    const order = REMOTE_TABLES[table].orderBy;
    const all = (this.rows(table, userId) as AnyRow[]).sort((a, b) => {
      for (const column of order) {
        const left = String(a[column]);
        const right = String(b[column]);
        if (left !== right) return left < right ? -1 : 1;
      }
      return 0;
    });
    const end = Math.min(to + 1, from + this.maxRows);
    return { data: all.slice(from, end) as RemoteRow<T>[], error: null, status: 200 };
  }
}
