import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSyncService } from '@/services/sync';
import { createSupabaseRemote } from '@/services/syncRemote';
import type { AppSupabaseClient } from '@/services/supabase';
import { INITIAL_SYNC_STATE, useSyncStore } from '@/store/syncStore';
import { FakeSyncServer } from './syncFakeServer';
import { USER_A, TestClock, cleanupDbs, freshDb, makeDevice, review, word } from './syncTestKit';
import type { Device } from './syncTestKit';

let clock: TestClock;
let server: FakeSyncServer;
const running: Device[] = [];

beforeEach(() => {
  clock = new TestClock();
  server = new FakeSyncServer(clock.now);
});
afterEach(async () => {
  for (const d of running.splice(0)) d.sync.stop();
  await cleanupDbs();
});

function startedDevice(userId: string | null = USER_A, debounceMs?: number): Device {
  const d = makeDevice({ clock, client: (id) => server.as(id), userId, debounceMs });
  running.push(d);
  return d;
}

const upserts = () => server.requests.filter((r) => r.kind === 'upsert');
const selects = () => server.requests.filter((r) => r.kind === 'select');
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('automatic sync (start / stop)', () => {
  it('start: downloads and sends what is waiting', async () => {
    const d = startedDevice();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));

    d.sync.start();

    await vi.waitFor(() => expect(server.rows('word_progress', USER_A)).toHaveLength(1));
    expect(selects().length).toBeGreaterThan(0);
    await vi.waitFor(() =>
      expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 }),
    );
  });

  it('sends after each write, without a call from the game', async () => {
    const d = startedDevice();
    d.sync.start();
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));

    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await d.repo.addReview(review('z1.la-mesa', clock.iso()));

    await vi.waitFor(() => expect(server.rows('review_log', USER_A)).toHaveLength(1));
    expect(server.rows('word_progress', USER_A)).toHaveLength(1);
    await vi.waitFor(() =>
      expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 }),
    );
    expect(d.store.getState().lastSyncedAt).toBe(clock.iso());
  });

  it('writes that come close together are sent in one request', async () => {
    const d = startedDevice(USER_A, 250);
    d.sync.start();
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));

    for (let i = 0; i < 5; i += 1) {
      await d.repo.putWordProgress(word('z1.la-mesa', clock.tick(), { lookups: i }));
    }
    await vi.waitFor(() => expect(server.rows('word_progress', USER_A)[0]?.lookups).toBe(4));
    expect(upserts()).toHaveLength(1);
  });

  it('offline: tries again by itself and recovers, with no call from the game', async () => {
    const d = startedDevice();
    d.sync.start();
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));

    server.offline = true;
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await vi.waitFor(() =>
      expect(d.store.getState()).toMatchObject({ status: 'offline', pendingCount: 1 }),
    );
    const failed = upserts().length;
    await vi.waitFor(() => expect(upserts().length).toBeGreaterThan(failed + 1)); // it keeps trying

    server.offline = false;
    await vi.waitFor(() => expect(server.rows('word_progress', USER_A)).toHaveLength(1));
    await vi.waitFor(() =>
      expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 }),
    );
  });

  it('the browser events `offline` and `online` change the status and start a sync', async () => {
    const d = startedDevice();
    d.sync.start();
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));

    d.network.online = false;
    window.dispatchEvent(new Event('offline'));
    expect(d.store.getState().status).toBe('offline');
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await wait(30);
    expect(upserts()).toHaveLength(0);

    d.network.online = true;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(server.rows('word_progress', USER_A)).toHaveLength(1));
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));
  });

  it('stop: nothing is sent any more', async () => {
    const d = startedDevice();
    d.sync.start();
    await vi.waitFor(() => expect(d.store.getState().status).toBe('idle'));

    d.sync.stop();
    const before = server.requests.length;
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    window.dispatchEvent(new Event('online'));
    await wait(60);
    expect(server.requests.length).toBe(before);
    expect(await d.db.outbox.count()).toBe(1);
  });

  it('signed out: the status is `local` and no request is made', async () => {
    const d = startedDevice(null);
    d.sync.start();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await wait(40);
    expect(server.requests).toHaveLength(0);
    expect(d.store.getState()).toMatchObject({ status: 'local', pendingCount: 1 });

    // Sign-in: the app calls syncNow.
    d.user.id = USER_A;
    await d.sync.syncNow();
    expect(server.rows('word_progress', USER_A)).toHaveLength(1);
    expect(d.store.getState()).toMatchObject({ status: 'idle', pendingCount: 0 });
  });
});

describe('without Supabase', () => {
  it('the service is inert: no listeners, no timers, status `local`, the game still saves', async () => {
    const addWindow = vi.spyOn(window, 'addEventListener');
    const addDocument = vi.spyOn(document, 'addEventListener');
    const getUserId = vi.fn(() => USER_A);
    const d = makeDevice({ clock, client: null });
    const sync = createSyncService({
      db: d.db,
      client: null,
      getUserId,
      store: d.store,
      debounceMs: 1,
    });

    sync.start();
    await d.repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await wait(20);

    expect(addWindow).not.toHaveBeenCalled();
    expect(addDocument).not.toHaveBeenCalled();
    expect(getUserId).not.toHaveBeenCalled();
    expect(sync.getState()).toEqual(INITIAL_SYNC_STATE);
    expect(await sync.push()).toEqual({ ok: false, reason: 'local', sent: 0 });
    expect(await sync.pull()).toEqual({ ok: false, reason: 'local' });
    expect(await sync.syncNow()).toEqual({ ok: false, reason: 'local' });
    expect(sync.getState().status).toBe('local');
    expect(await d.repo.getWordProgress('z1.la-mesa')).toBeDefined();
    sync.stop();
    addWindow.mockRestore();
    addDocument.mockRestore();
  });

  it('uses the store of the game by default', async () => {
    const database = freshDb();
    const sync = createSyncService({ db: database, client: null, getUserId: () => null });
    await sync.push();
    expect(useSyncStore.getState()).toEqual(INITIAL_SYNC_STATE);
    expect(sync.getState()).toBe(useSyncStore.getState());
  });
});

describe('the Supabase adapter', () => {
  function fakeClient(response: {
    data: unknown;
    error: { message: string; code?: string } | null;
    status: number;
  }) {
    const calls: unknown[][] = [];
    const filter = {
      eq: (...args: unknown[]) => (calls.push(['eq', ...args]), filter),
      order: (...args: unknown[]) => (calls.push(['order', ...args]), filter),
      range: (...args: unknown[]) => (calls.push(['range', ...args]), filter),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(response).then(resolve),
    };
    const client = {
      from: (table: string) => {
        calls.push(['from', table]);
        return {
          upsert: (...args: unknown[]) => {
            calls.push(['upsert', ...args]);
            return {
              select: (columns: string) => {
                calls.push(['select', columns]);
                return Promise.resolve(response);
              },
            };
          },
          select: (columns: string) => (calls.push(['select', columns]), filter),
        };
      },
    };
    return { client: client as unknown as AppSupabaseClient, calls };
  }

  it('upsert: sends the rows and asks for the stored rows back', async () => {
    const row = { user_id: USER_A, kind: 'postcard', item_id: 'p-1', unlocked_at: clock.iso() };
    const { client, calls } = fakeClient({ data: [row], error: null, status: 201 });
    const remote = createSupabaseRemote(client);

    const result = await remote.upsert('collectibles', [row], {
      onConflict: 'user_id,kind,item_id',
      ignoreDuplicates: true,
    });

    expect(result).toEqual({ data: [row], error: null, status: 201 });
    expect(calls).toEqual([
      ['from', 'collectibles'],
      ['upsert', [row], { onConflict: 'user_id,kind,item_id', ignoreDuplicates: true }],
      ['select', '*'],
    ]);
  });

  it('selectPage: filters by the user, orders by the key, asks for one range', async () => {
    const { client, calls } = fakeClient({ data: [], error: null, status: 200 });
    const remote = createSupabaseRemote(client);

    await remote.selectPage('collectibles', USER_A, 1000, 1999);
    await remote.selectPage('profiles', USER_A, 0, 999);

    expect(calls).toEqual([
      ['from', 'collectibles'],
      ['select', '*'],
      ['eq', 'user_id', USER_A],
      ['order', 'kind', { ascending: true }],
      ['order', 'item_id', { ascending: true }],
      ['range', 1000, 1999],
      ['from', 'profiles'],
      ['select', '*'],
      ['eq', 'id', USER_A],
      ['order', 'id', { ascending: true }],
      ['range', 0, 999],
    ]);
  });

  it('passes errors on as data', async () => {
    const { client } = fakeClient({
      data: null,
      error: { message: 'TypeError: Failed to fetch' },
      status: 0,
    });
    const result = await createSupabaseRemote(client).selectPage('sessions', USER_A, 0, 999);
    expect(result).toEqual({
      data: null,
      error: { message: 'TypeError: Failed to fetch', code: undefined },
      status: 0,
    });
  });
});
