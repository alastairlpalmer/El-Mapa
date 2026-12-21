/**
 * Row Level Security tests, through the real API of LOCAL Supabase.
 *
 *   npm run db:start && npm run db:reset
 *   npx vitest run -c vitest.db.config.ts
 *
 * Two test users are created with a random email and password (the local
 * stack has email confirmation off). The tests prove that:
 *   (a) user B cannot read, change or delete user A's rows, in every table;
 *   (b) a visitor who is not logged in cannot read anything;
 *   (c) review_log is append-only;
 *   (d) an upsert with an older updated_at does not overwrite a newer row.
 *
 * When local Supabase is not running, the whole file is skipped.
 * The same rules are also checked in pure SQL: tests/db/plain-postgres/.
 */
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findLocalSupabase } from './localSupabase';
import type { LocalSupabase } from './localSupabase';

const lookup = await findLocalSupabase();
if (!lookup.available) {
  console.warn(`\n[db tests] SKIPPED: ${lookup.reason}\n`);
}

type Row = Record<string, unknown>;

interface TableCase {
  table: string;
  /** Column that holds the owner's user id. */
  ownerColumn: 'id' | 'user_id';
  /** A valid row owned by `userId`. `null` = the row already exists (profiles). */
  ownRow: ((userId: string) => Row) | null;
  /** A harmless change that an attacker could try. */
  patch: Row;
  /** Is the owner allowed to update / delete their own row? */
  ownerCanUpdate: boolean;
  ownerCanDelete: boolean;
}

const T0 = '2026-01-01T10:00:00.000Z'; // first save
const T_OLDER = '2026-01-01T09:00:00.000Z';
const T_NEWER = '2026-01-01T12:00:00.000Z';

const TABLES: TableCase[] = [
  {
    table: 'profiles',
    ownerColumn: 'id',
    ownRow: null,
    patch: { player_name: 'Hacked', updated_at: '2026-06-01T00:00:00.000Z' },
    ownerCanUpdate: true,
    ownerCanDelete: false,
  },
  {
    table: 'word_progress',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({
      user_id: userId,
      word_id: 'z1.la-mesa',
      fsrs_state: { reps: 1 },
      due_at: '2026-01-02T10:00:00.000Z',
      stability: 1.5,
      lookups: 0,
      updated_at: T0,
    }),
    patch: { lookups: 99, updated_at: '2026-06-01T00:00:00.000Z' },
    ownerCanUpdate: true,
    ownerCanDelete: true,
  },
  {
    table: 'review_log',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({
      id: randomUUID(),
      user_id: userId,
      word_id: 'z1.la-mesa',
      task_type: 'name_object',
      rating: 3,
      correct: true,
      reviewed_at: T0,
    }),
    patch: { rating: 1 },
    ownerCanUpdate: false,
    ownerCanDelete: false,
  },
  {
    table: 'quest_progress',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({
      user_id: userId,
      quest_id: 'z1.p-llegada',
      status: 'in_progress',
      updated_at: T0,
    }),
    patch: { status: 'available', updated_at: '2026-06-01T00:00:00.000Z' },
    ownerCanUpdate: true,
    ownerCanDelete: true,
  },
  {
    table: 'collectibles',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({
      user_id: userId,
      kind: 'postcard',
      item_id: 'z1.postal-1',
      unlocked_at: T0,
    }),
    patch: { unlocked_at: '2026-06-01T00:00:00.000Z' },
    ownerCanUpdate: true,
    ownerCanDelete: true,
  },
  {
    table: 'sessions',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({ id: randomUUID(), user_id: userId, started_at: T0, new_words: 3 }),
    patch: { new_words: 99 },
    ownerCanUpdate: true,
    ownerCanDelete: true,
  },
  {
    table: 'journal_entries',
    ownerColumn: 'user_id',
    ownRow: (userId) => ({ id: randomUUID(), user_id: userId, text: 'Hola. Me llamo Ana.' }),
    patch: { text: 'Hacked' },
    ownerCanUpdate: true,
    ownerCanDelete: true,
  },
];

interface TestUser {
  id: string;
  client: SupabaseClient;
}

function newClient(config: LocalSupabase, key = config.publishableKey): SupabaseClient {
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function createTestUser(config: LocalSupabase, label: string): Promise<TestUser> {
  const client = newClient(config);
  const { data, error } = await client.auth.signUp({
    email: `rls-${label}-${randomUUID()}@example.test`,
    password: `${randomUUID()}-Aa1`, // random, used once, never stored
  });
  if (error) throw new Error(`could not create test user ${label}: ${error.message}`);
  if (!data.user || !data.session) {
    throw new Error(
      `test user ${label} has no session. Local Supabase must have [auth.email] enable_confirmations = false.`,
    );
  }
  return { id: data.user.id, client };
}

describe.skipIf(!lookup.available)('Row Level Security (local Supabase)', () => {
  let config: LocalSupabase;
  let userA: TestUser;
  let userB: TestUser;
  let anonymous: SupabaseClient;

  /** User A's rows in `table`, as A sees them. */
  async function rowsOfA(testCase: TableCase): Promise<Row[]> {
    const { data, error } = await userA.client
      .from(testCase.table)
      .select('*')
      .eq(testCase.ownerColumn, userA.id);
    expect(error).toBeNull();
    return (data ?? []) as Row[];
  }

  beforeAll(async () => {
    if (!lookup.available) return;
    config = lookup.config;
    anonymous = newClient(config);
    userA = await createTestUser(config, 'a');
    userB = await createTestUser(config, 'b');

    // User A gets one row in every table.
    const save = await userA.client
      .from('profiles')
      .upsert(
        { id: userA.id, player_name: 'Ana', address_form: 'f', updated_at: T0 },
        { onConflict: 'id' },
      )
      .select()
      .single();
    expect(save.error).toBeNull();
    expect(save.data).toMatchObject({ player_name: 'Ana', address_form: 'f' });

    for (const testCase of TABLES) {
      if (!testCase.ownRow) continue;
      const { error } = await userA.client.from(testCase.table).insert(testCase.ownRow(userA.id));
      expect(error, `insert into ${testCase.table} as owner`).toBeNull();
    }
  });

  afterAll(async () => {
    // Remove the test users (and, by cascade, their rows) when the local secret key is known.
    if (!lookup.available || !config?.secretKey) return;
    const admin = newClient(config, config.secretKey);
    for (const user of [userA, userB]) {
      if (user) await admin.auth.admin.deleteUser(user.id);
    }
  });

  it('creates a profile row automatically for a new user', async () => {
    const { data, error } = await userB.client.from('profiles').select('*');
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data?.[0]).toMatchObject({ id: userB.id, player_name: null, address_form: null });
  });

  it('lets the owner read their own row in every table', async () => {
    for (const testCase of TABLES) {
      expect(await rowsOfA(testCase), testCase.table).toHaveLength(1);
    }
  });

  describe('(a) user B and user A rows', () => {
    it.each(TABLES)('$table: B cannot read A rows', async (testCase) => {
      const all = await userB.client.from(testCase.table).select('*');
      expect(all.error).toBeNull();
      for (const row of (all.data ?? []) as Row[]) {
        expect(row[testCase.ownerColumn]).toBe(userB.id);
      }

      const targeted = await userB.client
        .from(testCase.table)
        .select('*')
        .eq(testCase.ownerColumn, userA.id);
      expect(targeted.error).toBeNull();
      expect(targeted.data).toEqual([]);
    });

    it.each(TABLES)('$table: B cannot update A rows', async (testCase) => {
      const before = await rowsOfA(testCase);
      const result = await userB.client
        .from(testCase.table)
        .update(testCase.patch)
        .eq(testCase.ownerColumn, userA.id)
        .select();
      // Either refused with an error, or "0 rows changed". Never a changed row.
      expect(result.data ?? []).toEqual([]);
      expect(await rowsOfA(testCase)).toEqual(before);
    });

    it.each(TABLES)('$table: B cannot delete A rows', async (testCase) => {
      const before = await rowsOfA(testCase);
      const result = await userB.client
        .from(testCase.table)
        .delete()
        .eq(testCase.ownerColumn, userA.id)
        .select();
      expect(result.data ?? []).toEqual([]);
      expect(await rowsOfA(testCase)).toEqual(before);
      expect(before).toHaveLength(1);
    });

    it.each(TABLES.filter((testCase) => testCase.ownRow !== null))(
      '$table: B cannot insert a row for A',
      async (testCase) => {
        const before = await rowsOfA(testCase);
        const row = {
          ...testCase.ownRow?.(userA.id),
          word_id: 'z1.intruso',
          quest_id: 'z1.intruso',
          item_id: 'z1.intruso',
        };
        // Keep only the columns this table has.
        const template = testCase.ownRow?.(userA.id) ?? {};
        const intruder = Object.fromEntries(
          Object.entries(row).filter(([column]) => column in template),
        );
        const { error } = await userB.client.from(testCase.table).insert(intruder);
        expect(error).not.toBeNull();
        expect(await rowsOfA(testCase)).toEqual(before);
      },
    );

    it('B cannot overwrite A rows with an upsert', async () => {
      const upsert = await userB.client
        .from('word_progress')
        .upsert(
          {
            user_id: userA.id,
            word_id: 'z1.la-mesa',
            fsrs_state: { hacked: true },
            due_at: T_NEWER,
            lookups: 99,
            updated_at: '2026-06-01T00:00:00.000Z',
          },
          { onConflict: 'user_id,word_id' },
        )
        .select();
      expect(upsert.error).not.toBeNull();

      const profile = await userB.client
        .from('profiles')
        .upsert(
          { id: userA.id, player_name: 'Hacked', updated_at: '2026-06-01T00:00:00.000Z' },
          { onConflict: 'id' },
        )
        .select();
      expect(profile.error).not.toBeNull();

      const [wordRow] = await rowsOfA(TABLES[1] as TableCase);
      expect(wordRow).toMatchObject({ lookups: 0, fsrs_state: { reps: 1 } });
      const [profileRow] = await rowsOfA(TABLES[0] as TableCase);
      expect(profileRow).toMatchObject({ player_name: 'Ana' });
    });

    it('B cannot give one of their own rows to A', async () => {
      const id = randomUUID();
      const insert = await userB.client
        .from('sessions')
        .insert({ id, user_id: userB.id, started_at: T0 });
      expect(insert.error).toBeNull();
      const move = await userB.client
        .from('sessions')
        .update({ user_id: userA.id })
        .eq('id', id)
        .select();
      expect(move.error).not.toBeNull();
      const { data } = await userA.client.from('sessions').select('id').eq('id', id);
      expect(data).toEqual([]);
    });
  });

  describe('(b) a visitor who is not logged in', () => {
    it.each(TABLES)('$table: cannot read anything', async (testCase) => {
      const { data } = await anonymous.from(testCase.table).select('*');
      // Refused with an error (data is null), or an empty list. Never a row.
      expect(data ?? []).toEqual([]);
    });

    it.each(TABLES.filter((testCase) => testCase.ownRow !== null))(
      '$table: cannot insert, update or delete',
      async (testCase) => {
        const before = await rowsOfA(testCase);
        const insert = await anonymous
          .from(testCase.table)
          .insert(testCase.ownRow?.(userA.id) ?? {});
        expect(insert.error).not.toBeNull();
        const update = await anonymous
          .from(testCase.table)
          .update(testCase.patch)
          .eq(testCase.ownerColumn, userA.id)
          .select();
        expect(update.data ?? []).toEqual([]);
        const remove = await anonymous
          .from(testCase.table)
          .delete()
          .eq(testCase.ownerColumn, userA.id)
          .select();
        expect(remove.data ?? []).toEqual([]);
        expect(await rowsOfA(testCase)).toEqual(before);
      },
    );
  });

  describe('(c) review_log is append-only', () => {
    const reviewLog = TABLES[2] as TableCase;

    it('the owner cannot update a review', async () => {
      const before = await rowsOfA(reviewLog);
      const result = await userA.client
        .from('review_log')
        .update({ rating: 1, correct: false })
        .eq('user_id', userA.id)
        .select();
      expect(result.data ?? []).toEqual([]);
      expect(await rowsOfA(reviewLog)).toEqual(before);
    });

    it('the owner cannot delete a review', async () => {
      const before = await rowsOfA(reviewLog);
      const result = await userA.client
        .from('review_log')
        .delete()
        .eq('user_id', userA.id)
        .select();
      expect(result.data ?? []).toEqual([]);
      expect(await rowsOfA(reviewLog)).toEqual(before);
      expect(before).toHaveLength(1);
    });

    it('uploading the same review twice does not change or duplicate it', async () => {
      const [existing] = await rowsOfA(reviewLog);
      expect(existing).toBeDefined();
      const again = { ...existing, rating: 1, correct: false };

      const plainInsert = await userA.client.from('review_log').insert(again);
      expect(plainInsert.error).not.toBeNull(); // primary key conflict

      // This is how the sync outbox sends reviews: "insert, ignore if already there".
      const ignoreDuplicate = await userA.client
        .from('review_log')
        .upsert(again, { onConflict: 'id', ignoreDuplicates: true });
      expect(ignoreDuplicate.error).toBeNull();

      expect(await rowsOfA(reviewLog)).toEqual([existing]);
    });
  });

  describe('(d) the row with the newer updated_at wins', () => {
    const wordRow = (lookups: number, updatedAt: string) => ({
      user_id: userA.id,
      word_id: 'z1.la-mesa',
      fsrs_state: { reps: lookups },
      due_at: '2026-01-05T10:00:00.000Z',
      lookups,
      updated_at: updatedAt,
    });

    async function currentWord(): Promise<Row | undefined> {
      const { data, error } = await userA.client
        .from('word_progress')
        .select('*')
        .eq('user_id', userA.id)
        .eq('word_id', 'z1.la-mesa');
      expect(error).toBeNull();
      return (data as Row[] | null)?.[0];
    }

    it('word_progress: a newer upsert overwrites, a stale upsert does not', async () => {
      const newer = await userA.client
        .from('word_progress')
        .upsert(wordRow(5, T_NEWER), { onConflict: 'user_id,word_id' })
        .select()
        .single();
      expect(newer.error).toBeNull();
      expect(newer.data).toMatchObject({ lookups: 5 });

      // An offline device syncs an older change. The response is the row that won.
      const stale = await userA.client
        .from('word_progress')
        .upsert(wordRow(1, T_OLDER), { onConflict: 'user_id,word_id' })
        .select()
        .single();
      expect(stale.error).toBeNull();
      expect(stale.data).toMatchObject({ lookups: 5, fsrs_state: { reps: 5 } });

      const stored = await currentWord();
      expect(stored).toMatchObject({ lookups: 5, fsrs_state: { reps: 5 } });
      expect(Date.parse(String(stored?.updated_at))).toBe(Date.parse(T_NEWER));
    });

    it('word_progress: the same updated_at again changes nothing (repeated upload)', async () => {
      const repeat = await userA.client
        .from('word_progress')
        .upsert(wordRow(7, T_NEWER), { onConflict: 'user_id,word_id' });
      expect(repeat.error).toBeNull();
      expect(await currentWord()).toMatchObject({ lookups: 5 });
    });

    it('word_progress: a stale plain update is ignored too', async () => {
      const update = await userA.client
        .from('word_progress')
        .update({ lookups: 8, updated_at: T_OLDER })
        .eq('user_id', userA.id)
        .eq('word_id', 'z1.la-mesa');
      expect(update.error).toBeNull();
      expect(await currentWord()).toMatchObject({ lookups: 5 });
    });

    it('quest_progress: a stale upsert does not undo a completed quest', async () => {
      const quest = (status: string, updatedAt: string, completedAt: string | null) => ({
        user_id: userA.id,
        quest_id: 'z1.p-llegada',
        status,
        best_accuracy: status === 'completed' ? 0.9 : null,
        completed_at: completedAt,
        updated_at: updatedAt,
      });
      const done = await userA.client
        .from('quest_progress')
        .upsert(quest('completed', T_NEWER, T_NEWER), { onConflict: 'user_id,quest_id' });
      expect(done.error).toBeNull();
      const stale = await userA.client
        .from('quest_progress')
        .upsert(quest('in_progress', T_OLDER, null), { onConflict: 'user_id,quest_id' });
      expect(stale.error).toBeNull();

      const { data } = await userA.client
        .from('quest_progress')
        .select('*')
        .eq('user_id', userA.id);
      expect(data).toHaveLength(1);
      expect(data?.[0]).toMatchObject({ status: 'completed' });
    });

    it('profiles: a stale save does not overwrite a newer one', async () => {
      const newer = await userA.client
        .from('profiles')
        .upsert(
          { id: userA.id, player_name: 'Ana María', address_form: 'f', updated_at: T_NEWER },
          { onConflict: 'id' },
        );
      expect(newer.error).toBeNull();
      const stale = await userA.client
        .from('profiles')
        .upsert(
          { id: userA.id, player_name: 'Old name', address_form: 'm', updated_at: T_OLDER },
          { onConflict: 'id' },
        )
        .select()
        .single();
      expect(stale.error).toBeNull();
      expect(stale.data).toMatchObject({ player_name: 'Ana María', address_form: 'f' });
    });

    it('a timestamp from the future is clamped to the server time', async () => {
      const farFuture = new Date(Date.now() + 10 * 365 * 24 * 3600 * 1000).toISOString();
      const result = await userA.client
        .from('word_progress')
        .upsert(wordRow(6, farFuture), { onConflict: 'user_id,word_id' })
        .select()
        .single();
      expect(result.error).toBeNull();
      expect(result.data).toMatchObject({ lookups: 6 });
      const storedAt = Date.parse(String((result.data as Row).updated_at));
      expect(storedAt).toBeLessThanOrEqual(Date.now() + 5 * 60 * 1000);
    });
  });

  describe('the owner and their own rows', () => {
    it.each(TABLES.filter((testCase) => testCase.ownerCanDelete))(
      '$table: the owner can delete their own row',
      async (testCase) => {
        const result = await userA.client
          .from(testCase.table)
          .delete()
          .eq(testCase.ownerColumn, userA.id)
          .select();
        expect(result.error).toBeNull();
        expect(result.data).toHaveLength(1);
      },
    );

    it('database constraints refuse bad values', async () => {
      const bad = await Promise.all([
        userA.client
          .from('collectibles')
          .insert({ user_id: userA.id, kind: 'trophy', item_id: 'x' }),
        userA.client
          .from('quest_progress')
          .insert({ user_id: userA.id, quest_id: 'z1.x', status: 'done', updated_at: T0 }),
        userA.client
          .from('quest_progress')
          .insert({ user_id: userA.id, quest_id: 'z1.x', status: 'completed', updated_at: T0 }),
        userA.client.from('review_log').insert({
          user_id: userA.id,
          word_id: 'z1.x',
          task_type: 'name_object',
          rating: 5,
          correct: true,
        }),
        userA.client.from('sessions').insert({ user_id: userA.id, accuracy: 1.5 }),
        userA.client
          .from('profiles')
          .update({ address_form: 'x', updated_at: new Date().toISOString() })
          .eq('id', userA.id),
      ]);
      for (const result of bad) expect(result.error).not.toBeNull();
    });
  });
});
