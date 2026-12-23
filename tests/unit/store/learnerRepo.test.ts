import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanupDbs,
  collectible,
  freshDb,
  quest,
  review,
  session,
  TestClock,
  word,
} from '../services/syncTestKit';
import { MAX_OUTBOX_ATTEMPTS, countOutbox, subscribeOutbox } from '@/store/db';
import type { MapaDb } from '@/store/db';
import { DEFAULT_SETTINGS, EPOCH_ISO, createLearnerRepo } from '@/store/learnerRepo';
import type { LearnerRepo } from '@/engine/contracts';

let db: MapaDb;
let repo: LearnerRepo;
let clock: TestClock;

beforeEach(() => {
  clock = new TestClock();
  db = freshDb('repo');
  repo = createLearnerRepo(db, { now: clock.now });
});
afterEach(cleanupDbs);

describe('profile', () => {
  it('returns the defaults when no profile is saved', async () => {
    const profile = await repo.getProfile();
    expect(profile).toEqual({
      playerName: null,
      addressForm: null,
      settings: {
        newWordsPerDay: 15,
        englishHints: 'onRequest',
        audioRate: 1,
        captions: 'afterAnswer',
        reducedMotion: false,
        highContrast: false,
        textSize: 'standard',
      },
      updatedAt: EPOCH_ISO,
    });
    expect(await db.outbox.count()).toBe(0);
  });

  it('saveProfile merges settings deeply and sets updatedAt', async () => {
    await repo.saveProfile({ playerName: 'Ana', settings: { textSize: 'large' } });
    const at = clock.tick();
    const saved = await repo.saveProfile({ addressForm: 'f', settings: { reducedMotion: true } });

    expect(saved).toEqual({
      playerName: 'Ana',
      addressForm: 'f',
      settings: { ...DEFAULT_SETTINGS, textSize: 'large', reducedMotion: true },
      updatedAt: at,
    });
    expect(await repo.getProfile()).toEqual(saved);
  });

  it('an undefined value in a patch does not erase a value', async () => {
    await repo.saveProfile({ playerName: 'Ana', settings: { audioRate: 0.75 } });
    const saved = await repo.saveProfile({
      playerName: undefined,
      settings: { audioRate: undefined },
    });
    expect(saved.playerName).toBe('Ana');
    expect(saved.settings.audioRate).toBe(0.75);
  });

  it('saves and clears the resume point', async () => {
    await repo.saveProfile({ settings: { resume: { questId: 'z1.q1', runState: { step: 3 } } } });
    expect((await repo.getProfile()).settings.resume).toEqual({
      questId: 'z1.q1',
      runState: { step: 3 },
    });
    await repo.saveProfile({ settings: { resume: null } });
    expect((await repo.getProfile()).settings.resume).toBeNull();
  });

  it('keeps one outbox entry for the profile, with the last state', async () => {
    await repo.saveProfile({ playerName: 'Ana' });
    clock.tick();
    await repo.saveProfile({ playerName: 'Anita' });
    const entries = await db.outbox.toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      table: 'profiles',
      op: 'upsert',
      key: 'me',
      attempts: 0,
      payload: { playerName: 'Anita', updatedAt: clock.iso() },
    });
  });
});

describe('writes and the outbox', () => {
  it('every kind of write adds its outbox entry', async () => {
    const t = clock.iso();
    await repo.putWordProgress(word('z1.la-mesa', t));
    await repo.addReview(review('z1.la-mesa', t, 'r-1'));
    await repo.putQuestProgress(quest('z1.q1', 'in_progress', t));
    await repo.addCollectible(collectible('plaza', t));
    await repo.putSession(session('s-1', t));

    const entries = await db.outbox.orderBy(':id').toArray();
    expect(entries.map((e) => [e.table, e.op, e.key])).toEqual([
      ['word_progress', 'upsert', 'z1.la-mesa'],
      ['review_log', 'insert', 'r-1'],
      ['quest_progress', 'upsert', 'z1.q1'],
      ['collectibles', 'insert', 'map_piece:plaza'],
      ['sessions', 'upsert', 's-1'],
    ]);
    expect(entries.every((e) => e.createdAt === t && e.attempts === 0)).toBe(true);

    expect(await repo.getWordProgress('z1.la-mesa')).toEqual(word('z1.la-mesa', t));
    expect(await repo.getAllWordProgress()).toHaveLength(1);
    expect(await repo.getAllQuestProgress()).toEqual([quest('z1.q1', 'in_progress', t)]);
    expect(await repo.getCollectibles()).toEqual([collectible('plaza', t)]);
    expect(await repo.getSessions()).toEqual([session('s-1', t)]);
    expect(await db.reviewLog.count()).toBe(1);
  });

  it('the row and the outbox entry are saved together or not at all', async () => {
    const add = vi.spyOn(db.outbox, 'add').mockRejectedValueOnce(new Error('disk full'));
    await expect(repo.putWordProgress(word('z1.la-mesa', clock.iso()))).rejects.toThrow();
    add.mockRestore();

    expect(await db.wordProgress.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);

    // And the other way round: a failed row write leaves no outbox entry.
    const put = vi.spyOn(db.questProgress, 'put').mockRejectedValueOnce(new Error('broken'));
    await expect(
      repo.putQuestProgress(quest('z1.q1', 'in_progress', clock.iso())),
    ).rejects.toThrow();
    put.mockRestore();
    expect(await db.questProgress.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('a newer change to the same row replaces the pending entry and moves to the end', async () => {
    await repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await repo.putWordProgress(word('z1.la-silla', clock.iso()));
    const later = clock.tick();
    await repo.putWordProgress(word('z1.la-mesa', later, { lookups: 2 }));

    const entries = await db.outbox.orderBy(':id').toArray();
    expect(entries.map((e) => e.key)).toEqual(['z1.la-silla', 'z1.la-mesa']);
    expect(entries[1]?.payload).toMatchObject({ updatedAt: later, lookups: 2 });
  });

  it('answers are never replaced by other answers', async () => {
    for (let i = 0; i < 5; i += 1) {
      await repo.addReview(review('z1.la-mesa', clock.tick()));
    }
    expect(
      await db.outbox
        .where('[table+key]')
        .between(['review_log', ''], ['review_log', '\uffff'])
        .count(),
    ).toBe(5);
  });

  it('updates of one session share one entry, other sessions keep theirs', async () => {
    await repo.putSession(session('s-1', clock.iso()));
    await repo.putSession(session('s-2', clock.iso()));
    await repo.putSession(session('s-1', clock.iso(), { reviewedWords: 4, endedAt: clock.tick() }));

    const entries = await db.outbox.orderBy(':id').toArray();
    expect(entries.map((e) => e.key)).toEqual(['s-2', 's-1']);
    expect(entries[1]?.payload).toMatchObject({ reviewedWords: 4 });
  });

  it('a collectible is unlocked once and keeps its earliest date', async () => {
    const first = clock.iso();
    await repo.addCollectible(collectible('plaza', first));
    await repo.addCollectible(collectible('plaza', clock.tick()));
    expect(await repo.getCollectibles()).toEqual([collectible('plaza', first)]);
    expect(await db.outbox.count()).toBe(1);

    const earlier = '2026-12-01T00:00:00.000Z';
    await repo.addCollectible(collectible('plaza', earlier));
    expect(await repo.getCollectibles()).toEqual([collectible('plaza', earlier)]);
    const entries = await db.outbox.toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ op: 'upsert', payload: { unlockedAt: earlier } });
  });

  it('a new change replaces a dead entry for the same row', async () => {
    await repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    const entry = (await db.outbox.toArray())[0];
    await db.outbox.update(entry?.id ?? -1, { attempts: MAX_OUTBOX_ATTEMPTS });
    expect(await countOutbox(db)).toEqual({ pending: 0, dead: 1 });

    await repo.putWordProgress(word('z1.la-mesa', clock.tick()));
    expect(await countOutbox(db)).toEqual({ pending: 1, dead: 0 });
  });
});

describe('outbox listeners', () => {
  it('are called after each write, and not after unsubscribe', async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeOutbox(db, listener);

    await repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await repo.addReview(review('z1.la-mesa', clock.iso()));
    await repo.saveProfile({ playerName: 'Ana' });
    expect(listener).toHaveBeenCalledTimes(3);

    // No change, no call.
    await repo.addCollectible(collectible('plaza', clock.iso()));
    await repo.addCollectible(collectible('plaza', clock.tick()));
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    await repo.putSession(session('s-1', clock.iso()));
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('the entry is already saved when the listener runs', async () => {
    const counts: number[] = [];
    subscribeOutbox(db, () => {
      void db.outbox.count().then((n) => counts.push(n));
    });
    await repo.putWordProgress(word('z1.la-mesa', clock.iso()));
    await vi.waitFor(() => expect(counts).toEqual([1]));
  });

  it('one failing listener does not stop the others or the write', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const second = vi.fn();
    subscribeOutbox(db, () => {
      throw new Error('boom');
    });
    subscribeOutbox(db, second);
    await expect(repo.putWordProgress(word('z1.la-mesa', clock.iso()))).resolves.toBeUndefined();
    expect(second).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });
});
