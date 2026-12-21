/**
 * The small part of Supabase that sync needs. The sync service talks to this
 * interface only, so tests can use a fake server (tests/unit/services).
 */
import type { SyncTable } from '@/store/db';
import { REMOTE_TABLES } from './syncMappers';
import type { RemoteInsert, RemoteRow } from './syncMappers';
import type { AppSupabaseClient } from './supabase';

export interface RemoteError {
  message: string;
  /** Postgres or PostgREST error code, for example `23514` or `PGRST301`. */
  code?: string;
}

export interface RemoteResult<Row> {
  data: Row[] | null;
  error: RemoteError | null;
  /** HTTP status. 0 when the request did not reach the server. */
  status: number;
}

export interface UpsertOptions {
  /** Columns of the primary key, separated by commas. */
  onConflict: string;
  /** True: rows that the server already has are left as they are. */
  ignoreDuplicates: boolean;
}

export interface SyncRemote {
  /**
   * Writes rows and returns the rows that are now on the server. Because of the
   * keep-newest trigger a returned row can be newer than the row that was sent.
   */
  upsert<T extends SyncTable>(
    table: T,
    rows: RemoteInsert<T>[],
    options: UpsertOptions,
  ): Promise<RemoteResult<RemoteRow<T>>>;
  /**
   * Reads the user's rows number `from` to `to` (both included), in a fixed order.
   * The server returns at most 1000 rows for one request.
   */
  selectPage<T extends SyncTable>(
    table: T,
    userId: string,
    from: number,
    to: number,
  ): Promise<RemoteResult<RemoteRow<T>>>;
}

interface LooseResponse {
  data: unknown;
  error: { message: string; code?: string } | null;
  status: number;
}
interface LooseFilter extends PromiseLike<LooseResponse> {
  eq(column: string, value: string): LooseFilter;
  order(column: string, options: { ascending: boolean }): LooseFilter;
  range(from: number, to: number): LooseFilter;
}
interface LooseTable {
  upsert(
    rows: unknown[],
    options: { onConflict: string; ignoreDuplicates: boolean },
  ): { select(columns: string): PromiseLike<LooseResponse> };
  select(columns: string): LooseFilter;
}

function toResult<Row>(response: LooseResponse): RemoteResult<Row> {
  return {
    data: Array.isArray(response.data) ? (response.data as Row[]) : null,
    error: response.error ? { message: response.error.message, code: response.error.code } : null,
    status: response.status,
  };
}

/** Sync over the real Supabase client. */
export function createSupabaseRemote(client: AppSupabaseClient): SyncRemote {
  // The typed query builder cannot be used with a table name that is a type
  // parameter. The rows are typed by `RemoteInsert` / `RemoteRow` at this border.
  const from = (table: SyncTable): LooseTable =>
    (client as unknown as { from(name: string): LooseTable }).from(table);

  return {
    async upsert(table, rows, options) {
      const response = await from(table).upsert(rows, options).select('*');
      return toResult(response);
    },
    async selectPage(table, userId, start, end) {
      const info = REMOTE_TABLES[table];
      let query = from(table).select('*').eq(info.userColumn, userId);
      for (const column of info.orderBy) query = query.order(column, { ascending: true });
      const response = await query.range(start, end);
      return toResult(response);
    },
  };
}
