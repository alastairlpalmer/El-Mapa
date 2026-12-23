import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PULL_PAGE_SIZE, classifyFailure } from '@/services/sync';
import { MAX_OUTBOX_ATTEMPTS, META, backupDbName, createDb, getMeta } from '@/store/db';
import { FakeSyncServer } from './syncFakeServer';
import {
  USER_A,
  USER_B,
  TestClock,
  cleanupDbs,
  collectible,
  makeDevice,
  quest,
  review,
  session,
  snapshot,
  word,
} from './syncTestKit';
import type { Device } from './syncTestKit';

let clock: TestClock;
let server: FakeSyncServer;
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  clock = new TestClock();
  server = new FakeSyncServer(clock.now);
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  warn.mockRestore();
  await cleanupDbs();
});

const device = (label?: string, userId: string | null = USER_A): Device =>
  makeDevice({ clock, client: (id) => server.as(id), userId, label });

/** A device that has synced with the account before (the first sync of a device is a download). */
async function knownDevice(): Promise<Device> {
  const d = device();
  await d.sync.pull();
  d.changes.length = 0;
  return d;
}

describe('push', () => {
  it('sends every kind of row, with the user id, and empties the outbox', async () => {
    const d = device();
    const t = clock.iso();
    await d.repo.saveProfile({
      playerName: 'Ana',
      addressForm: 'f',
      settings: { textSize: 'large' },
    });
    await d.repo.putWordProgress(word('z1.la-mesa', t));
    await d.repo.addReview(review('z1.la-mesa', t, 'r-1'));
    await d.repo.putQuestProgress(quest('z1.q1', 'completed', t, { bestAccuracy: 0.9 }));
    await d.repo.addCollectible(collectible('plaza', t));
    await d.repo.putSession(session('s-1', t, { reviewedWords: 1 }));

    const result = await d.sync.push();

    expect(result).toEqual({ ok: true, sent: 6 });
    expect(await d.db.outbox.count()).toBe(0);
    expect(server.rows('profiles', USER_A)[0]).toMatchObject({
      id: USER_A,
      player_name: 'Ana',
      address_form: 'f',
      settings: { textSize: 'large', newWordsPerDay: 15 },
    });
    expect(server.rows('word_progress', USER_A)).toHaveLength(1);
    expect(server.rows('review_log', USER_A)[0]).toMatchObject({
      id: 'r-1',
      user_id: USER_A,
      rating: 3,
    });
    expect(server.rows('quest_progress', USER_A)[0]).toMatchObject({
      quest_id: 'z1.q1',
      status: 'completed',
    });
    expect(server.rows('collectibles', USER_A)[0]).toMatchObject({
      kind: 'map_piece',
      item_id: 'plaza',
    });
    expect(server.rows('sessions', USER_A)[0]).toMatchObject({ id: 's-1', reviewed_words: 1 });
    expect(d.store.getState()).toMatchObject({
      status: 'idle',
      pendingCount: 0,
      deadLetterCount: 0,
      lastSyncedAt: clock.iso(),
    });
  });

  it('sends one request for each table, with the primary key as conflict target', async () => {
    const d = device();
    for (let i = 0; i < 3; i += 1) {
      await d.repo.putWordProgress(word(`z1.w${i}`, clock.iso()));
      await d.repo.addReview(review(`z1.w${i}`, clock.iso()));
    }
    await d.sync.push();

    const upserts = server.requests.filter((r) => r.kind === 'upsert');
    expect(upserts.map((r) => [r.table, r.rows, r.options])).toEqual([
      ['word_progress', 3, { onConflict: 'user_id,word_id', ignoreDuplicates: false }],
      ['review_log', 3, { onConflict: 'id', ignoreDuplicates: true }],
    ]);
  });

  it('does nothing and reports `local` when nobody is signed in', async () => {
    const d = device('guest', null);
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));

    expect(await d.sync.push()).toEqual({ ok: false, reason: 'local', sent: 0 });
    expect(server.requests).toHaveLength(0);
    expect(d.store.getState()).toMatchObject({ status: 'local', pendingCount: 1 });
  });

  it('offline: keeps the queue, reports `offline`, and recovers later', async () => {
    const d = device();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.repo.addReview(review('z1.la-mesa', clock.iso()));

    // 1. The browser knows it is offline: no request at all.
    d.network.online = false;
    expect(await d.sync.push()).toEqual({ ok: false, reason: 'offline', sent: 0 });
    expect(server.requests).toHaveLength(0);
    expect(d.store.getState()).toMatchObject({ status: 'offline', pendingCount: 2 });

    // 2. The browser thinks it is online, but the request fails.
    d.network.online = true;
    server.offline = true;
    expect(await d.sync.push()).toMatchObject({ ok: false, reason: 'offline' });
    expect(await d.db.outbox.count()).toBe(2);
    expect((await d.db.outbox.toArray()).every((e) => e.attempts === 0)).toBe(true);

    // 3. A request that throws is the same.
    server.offline = false;
    server.failNext({ status: 0, message: 'Failed to fetch', throws: true });
    expect(await d.sync.push()).toMatchObject({ ok: false, reason: 'offline' });
    expect(d.store.getState().status).toBe('offline');

    // 4. Back online.
    expect(await d.sync.push()).toEqual({ ok: true, sent: 2 });
    expect(await d.db.outbox.count()).toBe(0);
    expect(server.rows('word_progress', USER_A)).toHaveLength(1);
    expect(server.rows('review_log', USER_A)).toHaveLength(1);
    expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 });
  });

  it('a server error (5xx) keeps the queue and does not count against the rows', async () => {
    const d = device();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    server.failNext({ status: 503, message: 'Service unavailable' });

    expect(await d.sync.push()).toMatchObject({ ok: false, reason: 'error' });
    expect(d.store.getState()).toMatchObject({
      status: 'error',
      pendingCount: 1,
      deadLetterCount: 0,
    });
    expect((await d.db.outbox.toArray())[0]?.attempts).toBe(0);

    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });
  });

  it('an expired login keeps the queue and asks for a new sign-in', async () => {
    const d = device();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    server.failNext({ status: 401, message: 'JWT expired', code: 'PGRST303' });

    expect(await d.sync.push()).toMatchObject({ ok: false, reason: 'auth' });
    expect(d.store.getState()).toMatchObject({
      status: 'error',
      needsSignIn: true,
      pendingCount: 1,
    });
    expect((await d.db.outbox.toArray())[0]?.attempts).toBe(0);

    await d.sync.push();
    expect(d.store.getState()).toMatchObject({
      status: 'idle',
      needsSignIn: false,
      pendingCount: 0,
    });
  });

  it('a row that the server refuses does not block the other rows', async () => {
    const d = device();
    await d.repo.putQuestProgress(quest('z1.q1', 'in_progress', clock.iso()));
    // Breaks the constraint "completed needs a date".
    await d.repo.putQuestProgress(quest('z1.bad', 'completed', clock.iso(), { completedAt: null }));
    await d.repo.putQuestProgress(quest('z1.q3', 'in_progress', clock.iso()));
    await d.repo.addReview(review('z1.la-mesa', clock.iso()));

    const first = await d.sync.push();

    expect(first).toEqual({ ok: false, reason: 'error', sent: 3 });
    expect(
      server
        .rows('quest_progress', USER_A)
        .map((r) => r.quest_id)
        .sort(),
    ).toEqual(['z1.q1', 'z1.q3']);
    expect(server.rows('review_log', USER_A)).toHaveLength(1);
    const left = await d.db.outbox.toArray();
    expect(left).toHaveLength(1);
    expect(left[0]).toMatchObject({ key: 'z1.bad', attempts: 1 });
    expect(left[0]?.lastError).toContain('quest_progress_completed_has_date');
    expect(d.store.getState()).toMatchObject({
      status: 'error',
      pendingCount: 1,
      deadLetterCount: 0,
    });

    // After N refusals the row is dead: kept, counted, not sent again.
    for (let i = 1; i < MAX_OUTBOX_ATTEMPTS; i += 1) await d.sync.push();
    expect(d.store.getState()).toMatchObject({ pendingCount: 0, deadLetterCount: 1 });
    expect((await d.db.outbox.toArray())[0]?.attempts).toBe(MAX_OUTBOX_ATTEMPTS);

    const requestsBefore = server.requests.length;
    await d.repo.putQuestProgress(quest('z1.q4', 'in_progress', clock.iso()));
    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });
    expect(server.requests.length).toBe(requestsBefore + 1);
    expect(d.store.getState()).toMatchObject({
      status: 'idle',
      pendingCount: 0,
      deadLetterCount: 1,
    });
    // The local row is still there. Nothing was lost on the device.
    expect(await d.db.questProgress.get('z1.bad')).toBeDefined();
  });

  it('a corrected row replaces the dead entry and is sent', async () => {
    const d = device();
    await d.repo.putQuestProgress(quest('z1.q1', 'completed', clock.iso(), { completedAt: null }));
    for (let i = 0; i < MAX_OUTBOX_ATTEMPTS; i += 1) await d.sync.push();
    expect(d.store.getState().deadLetterCount).toBe(1);

    await d.repo.putQuestProgress(quest('z1.q1', 'completed', clock.tick()));
    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });
    expect(d.store.getState()).toMatchObject({ pendingCount: 0, deadLetterCount: 0 });
  });

  it('the server has a newer row: the local row is repaired, with no new outbox entry', async () => {
    const d = await knownDevice();
    const localTime = '2026-12-21T09:00:00.000Z';
    const serverTime = '2026-12-21T09:30:00.000Z';
    server.createUser(USER_A);
    server.seed('word_progress', {
      ...{ user_id: USER_A, word_id: 'z1.la-mesa', fsrs_state: { reps: 7 }, due_at: serverTime },
      stability: 9,
      lookups: 4,
      updated_at: serverTime,
    });
    await d.repo.putWordProgress(word('z1.la-mesa', localTime));

    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });

    expect(await d.repo.getWordProgress('z1.la-mesa')).toEqual({
      wordId: 'z1.la-mesa',
      fsrsState: { reps: 7 },
      dueAt: serverTime,
      stability: 9,
      lookups: 4,
      updatedAt: serverTime,
    });
    expect(await d.db.outbox.count()).toBe(0);
    expect(server.rows('word_progress', USER_A)[0]?.lookups).toBe(4);
    expect(d.changes).toEqual([{ tables: ['word_progress'], ownerChange: 'none' }]);
  });

  it('the repair does not undo a change that the player made during the push', async () => {
    const d = await knownDevice();
    server.seed('word_progress', {
      ...{
        user_id: USER_A,
        word_id: 'z1.la-mesa',
        fsrs_state: {},
        due_at: '2026-12-21T09:30:00.000Z',
      },
      updated_at: '2026-12-21T09:30:00.000Z',
    });
    await d.repo.putWordProgress(word('z1.la-mesa', '2026-12-21T09:00:00.000Z'));

    // The player answers again while the request is on its way.
    const newest = word('z1.la-mesa', '2026-12-21T09:45:00.000Z', { lookups: 8 });
    server.beforeAnswer = () => d.repo.putWordProgress(newest);
    await d.sync.push();

    expect(await d.repo.getWordProgress('z1.la-mesa')).toEqual(newest);
    expect(await d.db.outbox.count()).toBe(1);
    await d.sync.push();
    expect(server.rows('word_progress', USER_A)[0]?.lookups).toBe(8);
    expect(await d.db.outbox.count()).toBe(0);
  });

  it('a newer in_progress on the server does not undo a completed quest (push answer)', async () => {
    const d = await knownDevice();
    server.seed('quest_progress', {
      ...{ user_id: USER_A, quest_id: 'z1.q1', status: 'in_progress' },
      updated_at: '2026-12-21T09:30:00.000Z',
    });
    const done = quest('z1.q1', 'completed', '2026-12-21T09:00:00.000Z', { bestAccuracy: 0.9 });
    await d.repo.putQuestProgress(done);

    await d.sync.push();
    expect((await d.repo.getAllQuestProgress())[0]).toMatchObject({
      status: 'completed',
      completedAt: done.completedAt,
      updatedAt: '2026-12-21T09:30:00.001Z',
    });
    await d.sync.push();
    expect(server.rows('quest_progress', USER_A)[0]).toMatchObject({ status: 'completed' });
    expect(await d.db.outbox.count()).toBe(0);
  });

  it('a time from the future is corrected by the server and the device follows', async () => {
    const d = device();
    await d.repo.putWordProgress(word('z1.la-mesa', '2027-06-01T00:00:00.000Z'));

    await d.sync.push();

    expect((await d.repo.getWordProgress('z1.la-mesa'))?.updatedAt).toBe(clock.iso());
    expect(await d.db.outbox.count()).toBe(0);
    // The next download must not send the row again and again.
    await d.sync.pull();
    expect(await d.db.outbox.count()).toBe(0);
  });

  it('the same answer sent twice is harmless', async () => {
    const d = device();
    const entry = review('z1.la-mesa', clock.iso(), 'r-dup');
    await d.repo.addReview(entry);
    await d.sync.push();
    await d.repo.addReview(entry);

    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });
    expect(server.rows('review_log', USER_A)).toHaveLength(1);
    expect(await d.db.reviewLog.count()).toBe(1);
    expect(d.store.getState()).toMatchObject({
      status: 'idle',
      pendingCount: 0,
      deadLetterCount: 0,
    });
  });

  it('an answer whose upload "failed" after it reached the server is sent again with no harm', async () => {
    const d = device();
    const entry = review('z1.la-mesa', clock.iso(), 'r-lost-answer');
    // The row is on the server, but the device never got the answer.
    server.createUser(USER_A);
    server.seed('review_log', {
      ...{ id: entry.id, user_id: USER_A, word_id: entry.wordId, task_type: entry.taskType },
      rating: entry.rating,
      correct: entry.correct,
      reviewed_at: entry.reviewedAt,
    });
    await d.repo.addReview(entry);

    expect(await d.sync.push()).toEqual({ ok: true, sent: 1 });
    expect(server.rows('review_log', USER_A)).toHaveLength(1);
  });

  it('sends large queues in batches', async () => {
    const d = device();
    const rows = Array.from({ length: 1201 }, (_, i) =>
      review('z1.la-mesa', clock.iso(), `r-${i}`),
    );
    await d.db.transaction('rw', d.db.reviewLog, d.db.outbox, async () => {
      await d.db.reviewLog.bulkPut(rows);
      await d.db.outbox.bulkAdd(
        rows.map((r) => ({
          table: 'review_log' as const,
          op: 'insert' as const,
          key: r.id,
          payload: r,
          createdAt: clock.iso(),
          attempts: 0,
        })),
      );
    });

    expect(await d.sync.push()).toEqual({ ok: true, sent: 1201 });
    expect(server.requests.filter((r) => r.kind === 'upsert').map((r) => r.rows)).toEqual([
      500, 500, 201,
    ]);
    expect(server.rows('review_log', USER_A)).toHaveLength(1201);
  });

  it('never throws, even when the local database fails', async () => {
    const d = device();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(d.db.outbox, 'orderBy').mockImplementationOnce(() => {
      throw new Error('IndexedDB is broken');
    });
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.db.meta.put({ key: META.ownerUserId, value: USER_A });

    await expect(d.sync.push()).resolves.toMatchObject({ ok: false, reason: 'error' });
    expect(d.store.getState().status).toBe('error');
    error.mockRestore();
  });
});

describe('pull', () => {
  it('first login on an empty device downloads everything', async () => {
    const first = device('first');
    const t = clock.iso();
    await first.repo.saveProfile({ playerName: 'Ana', addressForm: 'f' });
    await first.repo.putWordProgress(word('z1.la-mesa', t));
    await first.repo.addReview(review('z1.la-mesa', t, 'r-1'));
    await first.repo.putQuestProgress(quest('z1.q1', 'completed', t, { bestAccuracy: 5 / 6 }));
    await first.repo.addCollectible(collectible('plaza', t));
    await first.repo.putSession(session('s-1', t, { endedAt: t, accuracy: 5 / 6 }));
    await first.sync.push();

    const second = device('second');
    const result = await second.sync.pull();

    expect(result).toEqual({
      ok: true,
      ownerChange: 'adopted',
      hadLocalData: false,
      hadRemoteData: true,
      changedTables: [
        'profiles',
        'word_progress',
        'review_log',
        'quest_progress',
        'collectibles',
        'sessions',
      ],
    });
    expect(await second.repo.getProfile()).toMatchObject({ playerName: 'Ana', addressForm: 'f' });
    expect(await second.repo.getWordProgress('z1.la-mesa')).toEqual(word('z1.la-mesa', t));
    expect(await second.db.reviewLog.count()).toBe(1);
    expect((await second.repo.getAllQuestProgress())[0]?.status).toBe('completed');
    expect(await second.repo.getCollectibles()).toEqual([collectible('plaza', t)]);
    expect(await second.repo.getSessions()).toHaveLength(1);
    expect(await second.db.outbox.count()).toBe(0);
    expect(await getMeta(second.db, META.lastPulledAt)).toBe(clock.iso());
    expect(second.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 });

    // A second download changes nothing and sends nothing (also with single-precision numbers).
    const again = await second.sync.pull();
    expect(again).toMatchObject({ ok: true, ownerChange: 'none', changedTables: [] });
    expect(await second.db.outbox.count()).toBe(0);
  });

  it('a new account with an empty device: nothing to do', async () => {
    const d = device();
    expect(await d.sync.pull()).toEqual({
      ok: true,
      ownerChange: 'adopted',
      hadLocalData: false,
      hadRemoteData: false,
      changedTables: [],
    });
    expect(await d.db.profile.count()).toBe(0);
    expect(d.changes).toEqual([]);
  });

  it('downloads more rows than one page holds', async () => {
    server.createUser(USER_A);
    const total = PULL_PAGE_SIZE * 2 + 345;
    for (let i = 0; i < total; i += 1) {
      server.seed('review_log', {
        ...{ id: `r-${String(i).padStart(5, '0')}`, user_id: USER_A, word_id: 'z1.la-mesa' },
        task_type: 'listen_choose',
        rating: 3,
        correct: true,
        reviewed_at: clock.iso(),
      });
    }
    for (let i = 0; i < PULL_PAGE_SIZE + 1; i += 1) {
      server.seed('word_progress', {
        ...{ user_id: USER_A, word_id: `z1.w${i}`, fsrs_state: {}, due_at: clock.iso() },
        updated_at: clock.iso(),
      });
    }
    const d = device();

    expect(await d.sync.pull()).toMatchObject({ ok: true });

    expect(await d.db.reviewLog.count()).toBe(total);
    expect(await d.db.wordProgress.count()).toBe(PULL_PAGE_SIZE + 1);
    const pages = server.requests.filter((r) => r.kind === 'select' && r.table === 'review_log');
    expect(pages.map((r) => [r.from, r.to])).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
      [2345, 3344],
    ]);
    expect(await d.db.outbox.count()).toBe(0);
  });

  it('still gets every row when the project has a lower row limit', async () => {
    server.maxRows = 100;
    server.createUser(USER_A);
    for (let i = 0; i < 250; i += 1) {
      server.seed('collectibles', {
        ...{ user_id: USER_A, kind: 'postcard', item_id: `p-${i}` },
        unlocked_at: clock.iso(),
      });
    }
    const d = device();
    await d.sync.pull();
    expect(await d.db.collectibles.count()).toBe(250);
  });

  it('a failed download changes nothing on the device', async () => {
    const first = device('first');
    await first.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await first.repo.putQuestProgress(quest('z1.q1', 'in_progress', clock.iso()));
    await first.sync.push();

    const second = device('second');
    server.failNext({ status: 0, message: 'TypeError: Failed to fetch', table: 'quest_progress' });
    expect(await second.sync.pull()).toEqual({ ok: false, reason: 'offline' });
    expect(await second.db.wordProgress.count()).toBe(0);
    expect(second.store.getState().status).toBe('offline');
    expect(await getMeta(second.db, META.lastPulledAt)).toBeUndefined();

    server.failNext({ status: 500, message: 'boom' });
    expect(await second.sync.pull()).toEqual({ ok: false, reason: 'error' });
    expect(second.store.getState().status).toBe('error');

    expect(await second.sync.pull()).toMatchObject({ ok: true });
    expect(await second.db.wordProgress.count()).toBe(1);
  });

  describe('conflict rules, in both directions', () => {
    const OLD = '2026-12-21T08:00:00.000Z';
    const NEW = '2026-12-21T09:00:00.000Z';

    async function serverHas(d: Device, write: (other: Device) => Promise<void>): Promise<void> {
      const other = device('other');
      await write(other);
      expect(await other.sync.push()).toMatchObject({ ok: true });
      void d;
    }

    it('word_progress: the server row is newer', async () => {
      const d = device();
      await serverHas(d, (o) => o.repo.putWordProgress(word('w', NEW, { lookups: 9 })));
      await d.repo.putWordProgress(word('w', OLD, { lookups: 1 }));

      await d.sync.pull();
      expect((await d.repo.getWordProgress('w'))?.lookups).toBe(9);
      // The stale entry may still be in the outbox. The server ignores it.
      await d.sync.push();
      expect(server.rows('word_progress', USER_A)[0]?.lookups).toBe(9);
      expect(await d.db.outbox.count()).toBe(0);
    });

    it('word_progress: the local row is newer', async () => {
      const d = device();
      await serverHas(d, (o) => o.repo.putWordProgress(word('w', OLD, { lookups: 1 })));
      await d.repo.putWordProgress(word('w', NEW, { lookups: 9 }));
      await d.db.outbox.clear(); // even when the outbox lost the entry

      await d.sync.pull();
      expect((await d.repo.getWordProgress('w'))?.lookups).toBe(9);
      expect(await d.db.outbox.count()).toBe(1);
      await d.sync.push();
      expect(server.rows('word_progress', USER_A)[0]?.lookups).toBe(9);
    });

    it('profile: the server row is newer', async () => {
      const d = device();
      clock.tick(-3_600_000);
      await d.repo.saveProfile({ playerName: 'Old', settings: { textSize: 'small' } });
      clock.tick(3_600_000);
      await serverHas(d, async (o) => {
        await o.repo.saveProfile({ playerName: 'New', settings: { textSize: 'large' } });
      });

      await d.sync.pull();
      expect(await d.repo.getProfile()).toMatchObject({
        playerName: 'New',
        settings: { textSize: 'large' },
      });
    });

    it('profile: the journal and the zone are still there after the next app start', async () => {
      const d = device();
      const mine = {
        zone: 2,
        visitedZones: [2],
        journal: { familia: { text: 'Mi madre es alta.', updatedAt: clock.iso() } },
      };
      await d.repo.saveProfile({ settings: mine });
      await d.sync.syncNow();
      await d.sync.syncNow();
      expect((await d.repo.getProfile()).settings).toMatchObject(mine);
      expect(server.rows('profiles', USER_A)[0]?.settings).toMatchObject(mine);
    });

    it('profile: the local row is newer', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.saveProfile({ playerName: 'Old' });
      });
      clock.tick();
      await d.repo.saveProfile({ playerName: 'New' });

      await d.sync.syncNow();
      expect((await d.repo.getProfile()).playerName).toBe('New');
      expect(server.rows('profiles', USER_A)[0]?.player_name).toBe('New');
    });

    it('quest_progress: newer wins in both directions', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.putQuestProgress(quest('server-newer', 'in_progress', NEW));
        await o.repo.putQuestProgress(quest('local-newer', 'available', OLD));
      });
      await d.repo.putQuestProgress(quest('server-newer', 'available', OLD));
      await d.repo.putQuestProgress(quest('local-newer', 'in_progress', NEW));

      await d.sync.syncNow();
      const local = Object.fromEntries(
        (await d.repo.getAllQuestProgress()).map((q) => [q.questId, q.status]),
      );
      expect(local).toEqual({ 'server-newer': 'in_progress', 'local-newer': 'in_progress' });
      const remote = Object.fromEntries(
        server.rows('quest_progress', USER_A).map((q) => [q.quest_id, q.status]),
      );
      expect(remote).toEqual(local);
    });

    it('quest_progress: local completed survives a newer in_progress on the server', async () => {
      const d = device();
      await serverHas(d, (o) =>
        o.repo.putQuestProgress(quest('q', 'in_progress', NEW, { bestAccuracy: 0.4 })),
      );
      await d.repo.putQuestProgress(quest('q', 'completed', OLD, { bestAccuracy: 0.9 }));

      await d.sync.syncNow();
      expect((await d.repo.getAllQuestProgress())[0]).toMatchObject({
        status: 'completed',
        completedAt: OLD,
        bestAccuracy: 0.9,
      });
      expect(server.rows('quest_progress', USER_A)[0]).toMatchObject({ status: 'completed' });
      expect(await d.db.outbox.count()).toBe(0);
    });

    it('quest_progress: server completed survives a newer local in_progress', async () => {
      const d = device();
      await serverHas(d, (o) =>
        o.repo.putQuestProgress(quest('q', 'completed', OLD, { bestAccuracy: 0.9 })),
      );
      await d.repo.putQuestProgress(quest('q', 'in_progress', NEW, { bestAccuracy: 0.4 }));

      await d.sync.syncNow();
      expect((await d.repo.getAllQuestProgress())[0]).toMatchObject({
        status: 'completed',
        bestAccuracy: 0.9,
      });
      expect(server.rows('quest_progress', USER_A)[0]).toMatchObject({ status: 'completed' });
    });

    it('quest_progress: completed survives even when push runs before pull', async () => {
      const d = device();
      await serverHas(d, (o) =>
        o.repo.putQuestProgress(quest('q', 'completed', OLD, { bestAccuracy: 0.9 })),
      );
      await d.sync.pull();
      // An old tab that never saw the completion writes a newer in_progress row straight to the server.
      server.seed('quest_progress', {
        user_id: USER_A,
        quest_id: 'q',
        status: 'in_progress',
        updated_at: NEW,
      });

      await d.sync.syncNow();
      expect((await d.repo.getAllQuestProgress())[0]?.status).toBe('completed');
      expect(server.rows('quest_progress', USER_A)[0]?.status).toBe('completed');
    });

    it('quest_progress: the best accuracy is kept in both directions', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.putQuestProgress(
          quest('server-best', 'completed', OLD, { bestAccuracy: 0.95 }),
        );
        await o.repo.putQuestProgress(quest('local-best', 'completed', NEW, { bestAccuracy: 0.5 }));
      });
      await d.repo.putQuestProgress(quest('server-best', 'completed', NEW, { bestAccuracy: 0.5 }));
      await d.repo.putQuestProgress(quest('local-best', 'completed', OLD, { bestAccuracy: 0.95 }));

      await d.sync.syncNow();
      const local = await d.repo.getAllQuestProgress();
      expect(local.map((q) => q.bestAccuracy)).toEqual([0.95, 0.95]);
      expect(server.rows('quest_progress', USER_A).map((q) => q.best_accuracy?.toFixed(2))).toEqual(
        ['0.95', '0.95'],
      );
      // Stable: more syncs change nothing.
      await d.sync.syncNow();
      expect(await d.db.outbox.count()).toBe(0);
    });

    it('collectibles: union, and the earliest date wins in both directions', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.addCollectible(collectible('server-only', NEW));
        await o.repo.addCollectible(collectible('server-earlier', OLD));
        await o.repo.addCollectible(collectible('local-earlier', NEW));
      });
      await d.repo.addCollectible(collectible('local-only', NEW));
      await d.repo.addCollectible(collectible('server-earlier', NEW));
      await d.repo.addCollectible(collectible('local-earlier', OLD));

      await d.sync.syncNow();
      const local = Object.fromEntries(
        (await d.repo.getCollectibles()).map((c) => [c.itemId, c.unlockedAt]),
      );
      expect(local).toEqual({
        'server-only': NEW,
        'local-only': NEW,
        'server-earlier': OLD,
        'local-earlier': OLD,
      });
      const remote = Object.fromEntries(
        server
          .rows('collectibles', USER_A)
          .map((c) => [c.item_id, new Date(c.unlocked_at).toISOString()]),
      );
      expect(remote).toEqual(local);
      expect(await d.db.outbox.count()).toBe(0);
    });

    it('review_log: union by id', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.addReview(review('w', OLD, 'r-server'));
        await o.repo.addReview(review('w', OLD, 'r-both'));
      });
      await d.repo.addReview(review('w', OLD, 'r-both'));
      await d.repo.addReview(review('w', NEW, 'r-local'));
      await d.db.outbox.clear();

      await d.sync.syncNow();
      expect((await d.db.reviewLog.toArray()).map((r) => r.id).sort()).toEqual([
        'r-both',
        'r-local',
        'r-server',
      ]);
      expect(
        server
          .rows('review_log', USER_A)
          .map((r) => r.id)
          .sort(),
      ).toEqual(['r-both', 'r-local', 'r-server']);
    });

    it('sessions: union by id, and the later state of one session wins', async () => {
      const d = device();
      await serverHas(d, async (o) => {
        await o.repo.putSession(session('s-server', OLD, { endedAt: NEW }));
        await o.repo.putSession(session('s-open-on-server', OLD, { reviewedWords: 2 }));
        await o.repo.putSession(
          session('s-ended-on-server', OLD, { endedAt: NEW, reviewedWords: 5 }),
        );
      });
      await d.repo.putSession(session('s-local', NEW));
      await d.repo.putSession(session('s-open-on-server', OLD, { endedAt: NEW, reviewedWords: 6 }));
      await d.repo.putSession(session('s-ended-on-server', OLD, { reviewedWords: 3 }));
      await d.db.outbox.clear();

      await d.sync.syncNow();
      const local = Object.fromEntries(
        (await d.repo.getSessions()).map((s) => [s.id, s.reviewedWords]),
      );
      expect(local).toEqual({
        's-server': 0,
        's-local': 0,
        's-open-on-server': 6,
        's-ended-on-server': 5,
      });
      const remote = Object.fromEntries(
        server.rows('sessions', USER_A).map((s) => [s.id, s.reviewed_words]),
      );
      expect(remote).toEqual(local);
    });
  });
});

describe('two devices and one account', () => {
  async function settle(...devices: Device[]): Promise<void> {
    for (let round = 0; round < 3; round += 1) {
      for (const d of devices) expect(await d.sync.syncNow()).toMatchObject({ ok: true });
    }
  }

  it('reach the same state after play on both, with one of them offline for a while', async () => {
    const phone = device('phone');
    const laptop = device('laptop');
    await phone.sync.syncNow();
    await laptop.sync.syncNow();

    // Morning on the phone, online.
    await phone.repo.saveProfile({ playerName: 'Ana', addressForm: 'f' });
    await phone.repo.putWordProgress(word('z1.la-mesa', clock.tick()));
    await phone.repo.addReview(review('z1.la-mesa', clock.iso()));
    await phone.repo.putQuestProgress(quest('z1.q1', 'in_progress', clock.iso()));
    await phone.repo.putSession(
      session('s-phone-1', clock.iso(), { endedAt: clock.tick(), reviewedWords: 1 }),
    );
    await phone.sync.push();

    // The laptop goes offline with the morning state and plays on the train.
    await laptop.sync.syncNow();
    laptop.network.online = false;
    await laptop.repo.putWordProgress(word('z1.la-mesa', clock.tick(), { lookups: 1 }));
    await laptop.repo.putWordProgress(word('z1.la-silla', clock.tick()));
    await laptop.repo.addReview(review('z1.la-mesa', clock.iso()));
    await laptop.repo.addReview(review('z1.la-silla', clock.iso()));
    await laptop.repo.putQuestProgress(
      quest('z1.q1', 'completed', clock.tick(), { bestAccuracy: 0.8 }),
    );
    await laptop.repo.addCollectible(collectible('plaza', clock.iso()));
    await laptop.repo.putSession(
      session('s-laptop-1', clock.iso(), { endedAt: clock.tick(), reviewedWords: 2 }),
    );
    expect(await laptop.sync.push()).toMatchObject({ ok: false, reason: 'offline' });
    expect(laptop.store.getState()).toMatchObject({ status: 'offline', pendingCount: 7 });

    // Meanwhile the phone plays more, online. It still thinks the quest is in progress.
    await phone.repo.putWordProgress(word('z1.la-mesa', clock.tick(), { lookups: 5 }));
    await phone.repo.addReview(review('z1.la-mesa', clock.iso()));
    await phone.repo.putQuestProgress(
      quest('z1.q1', 'in_progress', clock.tick(), { bestAccuracy: 0.6 }),
    );
    await phone.repo.addCollectible(collectible('plaza', clock.tick()));
    await phone.repo.saveProfile({ settings: { textSize: 'large' } });
    await phone.sync.push();

    // The laptop comes back.
    laptop.network.online = true;
    await settle(laptop, phone);

    const a = await snapshot(phone.db);
    const b = await snapshot(laptop.db);
    expect(a).toEqual(b);
    expect(await phone.db.outbox.count()).toBe(0);
    expect(await laptop.db.outbox.count()).toBe(0);

    // And the state is the right one.
    expect(await phone.repo.getProfile()).toMatchObject({
      playerName: 'Ana',
      settings: { textSize: 'large' },
    });
    expect((await phone.repo.getWordProgress('z1.la-mesa'))?.lookups).toBe(5); // newest write
    expect(await phone.repo.getWordProgress('z1.la-silla')).toBeDefined();
    expect(await phone.db.reviewLog.count()).toBe(4);
    expect((await phone.repo.getAllQuestProgress())[0]).toMatchObject({
      status: 'completed',
      bestAccuracy: 0.8,
    });
    expect(await phone.repo.getCollectibles()).toHaveLength(1);
    expect(await phone.repo.getSessions()).toHaveLength(2);
    expect(server.rows('review_log', USER_A)).toHaveLength(4);
    expect(server.rows('quest_progress', USER_A)[0]?.status).toBe('completed');
  });

  it('both open at the same time: each one syncs after each task', async () => {
    const one = device('one');
    const two = device('two');
    await settle(one, two);

    for (let i = 0; i < 5; i += 1) {
      const active = i % 2 === 0 ? one : two;
      await active.repo.putWordProgress(word('z1.la-mesa', clock.tick(), { lookups: i }));
      await active.repo.addReview(review('z1.la-mesa', clock.iso()));
      await active.sync.push();
    }
    // `two` wrote an older row than the server holds: its push answer repaired it.
    await two.repo.putWordProgress(word('z1.la-mesa', clock.tick(-60_000), { lookups: 99 }));
    await two.sync.push();
    expect((await two.repo.getWordProgress('z1.la-mesa'))?.lookups).toBe(4);

    await settle(one, two);
    expect(await snapshot(one.db)).toEqual(await snapshot(two.db));
    expect(await one.db.reviewLog.count()).toBe(5);
  });
});

describe('guest first, then sign-in (UX decision D3)', () => {
  it('uploads the guest progress to a new account', async () => {
    const d = device('guest', null);
    await d.repo.saveProfile({ playerName: 'Ana', addressForm: 'f' });
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.repo.addReview(review('z1.la-mesa', clock.iso()));
    expect(await d.sync.syncNow()).toEqual({ ok: false, reason: 'local' });
    expect(server.requests).toHaveLength(0);

    d.user.id = USER_A;
    const result = await d.sync.syncNow();

    expect(result).toMatchObject({
      ok: true,
      ownerChange: 'adopted',
      hadLocalData: true,
      hadRemoteData: false,
    });
    expect(server.rows('profiles', USER_A)[0]?.player_name).toBe('Ana');
    expect(server.rows('word_progress', USER_A)).toHaveLength(1);
    expect(server.rows('review_log', USER_A)).toHaveLength(1);
    expect(await getMeta(d.db, META.ownerUserId)).toBe(USER_A);
    expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 });
  });

  it('merges guest progress with the progress of the account, silently', async () => {
    const old = device('old-device');
    await old.repo.saveProfile({ playerName: 'Ana', addressForm: 'f' });
    await old.repo.putWordProgress(word('z1.la-mesa', clock.iso(), { lookups: 3 }));
    await old.repo.putWordProgress(word('z1.la-silla', clock.iso()));
    await old.repo.putQuestProgress(
      quest('z1.q1', 'completed', clock.iso(), { bestAccuracy: 0.9 }),
    );
    await old.repo.addCollectible(collectible('plaza', clock.iso()));
    await old.repo.addReview(review('z1.la-mesa', clock.iso(), 'r-old'));
    await old.sync.syncNow();

    // Later, as a guest on a new device. Guest writes were never sent, and suppose the outbox is gone.
    const guest = device('new-device', null);
    clock.tick();
    await guest.repo.saveProfile({ playerName: 'Anita' });
    await guest.repo.putWordProgress(word('z1.la-mesa', clock.tick(), { lookups: 7 }));
    await guest.repo.putWordProgress(word('z1.el-gato', clock.iso()));
    await guest.repo.putQuestProgress(quest('z1.q1', 'in_progress', clock.iso()));
    await guest.repo.putQuestProgress(quest('z1.q2', 'in_progress', clock.iso()));
    await guest.repo.addCollectible(collectible('plaza', clock.iso()));
    await guest.repo.addCollectible(collectible('mercado', clock.iso()));
    await guest.repo.addReview(review('z1.el-gato', clock.iso(), 'r-guest'));

    guest.user.id = USER_A;
    const result = await guest.sync.syncNow();

    expect(result).toMatchObject({
      ok: true,
      ownerChange: 'adopted',
      hadLocalData: true,
      hadRemoteData: true,
    });
    expect((await guest.repo.getProfile()).playerName).toBe('Anita'); // newer
    expect((await guest.repo.getAllWordProgress()).map((w) => w.wordId).sort()).toEqual([
      'z1.el-gato',
      'z1.la-mesa',
      'z1.la-silla',
    ]);
    expect((await guest.repo.getWordProgress('z1.la-mesa'))?.lookups).toBe(7);
    const quests = Object.fromEntries(
      (await guest.repo.getAllQuestProgress()).map((q) => [q.questId, q.status]),
    );
    expect(quests).toEqual({ 'z1.q1': 'completed', 'z1.q2': 'in_progress' });
    expect(await guest.repo.getCollectibles()).toHaveLength(2);
    expect(await guest.db.reviewLog.count()).toBe(2);
    expect(await guest.db.outbox.count()).toBe(0);

    // The old device gets the same state.
    await old.sync.syncNow();
    await guest.sync.syncNow();
    await old.sync.syncNow();
    expect(await snapshot(old.db)).toEqual(await snapshot(guest.db));
  });

  it('after sign-out the data stays, and nothing is sent', async () => {
    const d = device();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.sync.syncNow();

    d.user.id = null;
    await d.sync.syncNow();
    expect(d.store.getState().status).toBe('local');
    const before = server.requests.length;
    await d.repo.putWordProgress(word('z1.la-silla', clock.tick()));
    await d.sync.push();
    expect(server.requests.length).toBe(before);
    expect(await d.db.wordProgress.count()).toBe(2);

    // The same player signs in again: the waiting row goes to the account.
    d.user.id = USER_A;
    expect(await d.sync.syncNow()).toMatchObject({ ok: true, ownerChange: 'none' });
    expect(server.rows('word_progress', USER_A)).toHaveLength(2);
  });
});

describe('another user signs in on the same device', () => {
  async function deviceOfUserA(): Promise<Device> {
    const d = device('shared');
    await d.repo.saveProfile({ playerName: 'Ana' });
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.sync.syncNow();
    // Not synced yet when the other person signs in:
    d.network.online = false;
    await d.repo.putWordProgress(word('z1.la-silla', clock.tick()));
    await d.repo.addReview(review('z1.la-silla', clock.iso(), 'r-a-unsynced'));
    await d.sync.push();
    d.network.online = true;
    return d;
  }

  it("does not mix the two players' data, in either direction", async () => {
    const other = device('b-home', USER_B);
    await other.repo.saveProfile({ playerName: 'Bea' });
    await other.repo.putWordProgress(word('z1.el-perro', clock.iso()));
    await other.sync.syncNow();

    const d = await deviceOfUserA();
    d.user.id = USER_B;
    const result = await d.sync.syncNow();

    expect(result).toMatchObject({
      ok: true,
      ownerChange: 'switched',
      hadLocalData: false,
      hadRemoteData: true,
    });
    // The device now shows B's data only.
    expect((await d.repo.getProfile()).playerName).toBe('Bea');
    expect((await d.repo.getAllWordProgress()).map((w) => w.wordId)).toEqual(['z1.el-perro']);
    expect(await d.db.reviewLog.count()).toBe(0);
    expect(await getMeta(d.db, META.ownerUserId)).toBe(USER_B);
    // B's account got nothing from A.
    expect(server.rows('word_progress', USER_B).map((r) => r.word_id)).toEqual(['z1.el-perro']);
    expect(server.rows('review_log', USER_B)).toHaveLength(0);
    // A's account got nothing new either (the unsynced rows were not sent as B).
    expect(server.rows('word_progress', USER_A).map((r) => r.word_id)).toEqual(['z1.la-mesa']);
    // The app is told to read everything again.
    expect(d.changes.at(-1)).toMatchObject({ ownerChange: 'switched' });
  });

  it("keeps the first player's data, also the unsynced part, in a named backup", async () => {
    const d = await deviceOfUserA();
    d.user.id = USER_B;
    await d.sync.syncNow();

    const name = backupDbName(d.db, USER_A);
    expect(await Dexie.exists(name)).toBe(true);
    const backup = createDb(name);
    expect((await backup.wordProgress.toArray()).map((w) => w.wordId).sort()).toEqual([
      'z1.la-mesa',
      'z1.la-silla',
    ]);
    expect((await backup.outbox.toArray()).map((e) => e.key).sort()).toEqual([
      'r-a-unsynced',
      'z1.la-silla',
    ]);
    expect(await getMeta(backup, META.ownerUserId)).toBe(USER_A);
    backup.close();
  });

  it('the first player signs in again: the backup comes back and the unsynced part is sent', async () => {
    const d = await deviceOfUserA();
    d.user.id = USER_B;
    await d.sync.syncNow();
    await d.repo.putWordProgress(word('z1.el-perro', clock.tick()));
    await d.sync.syncNow();

    d.user.id = USER_A;
    const result = await d.sync.syncNow();

    expect(result).toMatchObject({ ok: true, ownerChange: 'switched' });
    expect((await d.repo.getProfile()).playerName).toBe('Ana');
    expect((await d.repo.getAllWordProgress()).map((w) => w.wordId).sort()).toEqual([
      'z1.la-mesa',
      'z1.la-silla',
    ]);
    expect(
      server
        .rows('word_progress', USER_A)
        .map((r) => r.word_id)
        .sort(),
    ).toEqual(['z1.la-mesa', 'z1.la-silla']);
    expect(server.rows('review_log', USER_A).map((r) => r.id)).toEqual(['r-a-unsynced']);
    expect(server.rows('word_progress', USER_B).map((r) => r.word_id)).toEqual(['z1.el-perro']);
    expect(await Dexie.exists(backupDbName(d.db, USER_A))).toBe(false);
    expect(await Dexie.exists(backupDbName(d.db, USER_B))).toBe(true);
  });

  it('a push on its own never sends rows into the wrong account', async () => {
    const d = await deviceOfUserA();
    d.user.id = USER_B;

    expect(await d.sync.push()).toMatchObject({ ok: true });
    expect(server.rows('word_progress', USER_B)).toHaveLength(0);
    expect(server.rows('review_log', USER_B)).toHaveLength(0);
    expect(await getMeta(d.db, META.ownerUserId)).toBe(USER_B);
  });

  it('the fake server refuses rows of another user, like RLS does', async () => {
    const remote = server.as(USER_B);
    const result = await remote.upsert(
      'collectibles',
      [{ user_id: USER_A, kind: 'postcard', item_id: 'x' }],
      { onConflict: 'user_id,kind,item_id', ignoreDuplicates: true },
    );
    expect(result).toMatchObject({ status: 403, data: null });
    expect(classifyFailure(result.status, result.error)).toBe('permanent');
  });
});

describe('classifyFailure', () => {
  it.each([
    [0, 'TypeError: Failed to fetch', undefined, 'network'],
    [0, '', undefined, 'network'],
    [401, 'JWT expired', 'PGRST303', 'auth'],
    [403, 'row-level security', '42501', 'permanent'],
    [400, 'check constraint', '23514', 'permanent'],
    [409, 'conflict', '23505', 'permanent'],
    [408, 'timeout', undefined, 'transient'],
    [429, 'too many requests', undefined, 'transient'],
    [500, 'internal', undefined, 'transient'],
    [540, 'project paused', undefined, 'transient'],
  ] as const)('status %i "%s" is %s', (status, message, code, expected) => {
    expect(classifyFailure(status, { message, code })).toBe(expected);
  });
});
