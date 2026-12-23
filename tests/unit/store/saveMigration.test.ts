import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { META, getMeta, setMeta } from '@/store/db';
import type { MapaDb } from '@/store/db';
import { createLearnerRepo } from '@/store/learnerRepo';
import {
  CURRENT_SAVE_VERSION,
  SAVE_MIGRATIONS,
  SaveFormatError,
  exportSave,
  importSave,
  migrateSave,
} from '@/store/saveMigration';
import type { ExportedSave, SaveMigrationStep } from '@/store/saveMigration';
import type { LearnerRepo } from '@/engine/contracts';
import { FakeSyncServer } from '../services/syncFakeServer';
import {
  USER_A,
  TestClock,
  cleanupDbs,
  collectible,
  freshDb,
  makeDevice,
  quest,
  review,
  session,
  snapshot,
  word,
} from '../services/syncTestKit';

let clock: TestClock;
let db: MapaDb;
let repo: LearnerRepo;

beforeEach(() => {
  clock = new TestClock();
  db = freshDb('save');
  repo = createLearnerRepo(db, { now: clock.now });
});
afterEach(cleanupDbs);

async function play(target: LearnerRepo): Promise<void> {
  const t = clock.iso();
  await target.saveProfile({
    playerName: 'Ana',
    addressForm: 'f',
    settings: {
      textSize: 'large',
      resume: { questId: 'z1.q2', runState: { step: 4 } },
      journal: {
        'mi-familia': {
          text: 'Tengo una hermana.',
          updatedAt: t,
          feedback: {
            forText: 'Tengo una hermana.',
            at: t,
            result: {
              corrected: 'Tengo una hermana.',
              corrections: [],
              tip: 'Tip.',
              praise: 'Good.',
            },
          },
        },
      },
      letters: {
        'carta-rosa-pueblo': {
          text: 'Querida Rosa: Estoy bien.',
          sentAt: t,
          feedback: {
            forText: 'Querida Rosa: Estoy bien.',
            at: t,
            result: {
              corrected: 'Querida Rosa: Estoy bien.',
              corrections: [],
              tip: 'Tip.',
              praise: 'Good.',
              reply: { lines: ['Hola.'], newWords: [{ es: 'el mar', en: 'the sea' }] },
            },
          },
        },
      },
    },
  });
  await target.putWordProgress(word('z1.la-mesa', t, { lookups: 2 }));
  await target.putWordProgress(word('z1.la-silla', t));
  await target.addReview(review('z1.la-mesa', t, 'r-1'));
  await target.addReview(review('z1.la-silla', t, 'r-2'));
  await target.putQuestProgress(quest('z1.q1', 'completed', t, { bestAccuracy: 0.9 }));
  await target.putQuestProgress(quest('z1.q2', 'in_progress', t));
  await target.addCollectible(collectible('plaza', t));
  await target.putSession(
    session('s-1', t, { endedAt: clock.tick(), newWords: 2, reviewedWords: 2, accuracy: 1 }),
  );
}

function emptySave(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: CURRENT_SAVE_VERSION,
    exportedAt: '2026-12-21T10:00:00.000Z',
    profile: null,
    wordProgress: [],
    reviewLog: [],
    questProgress: [],
    collectibles: [],
    sessions: [],
    ...extra,
  };
}

describe('migrateSave', () => {
  it('the current version is 1 and needs no step', () => {
    expect(CURRENT_SAVE_VERSION).toBe(1);
    expect(SAVE_MIGRATIONS).toEqual({});
    expect(migrateSave(emptySave())).toEqual(emptySave());
  });

  it('runs the step from an older version (fake v0 -> v1)', () => {
    // A made-up version 0: words were in `words` with `id`, and there were no sessions.
    const v0 = {
      version: 0,
      exportedAt: '2026-11-01T10:00:00.000Z',
      profile: null,
      words: [
        {
          id: 'z1.la-mesa',
          due: '2026-11-02T10:00:00.000Z',
          updatedAt: '2026-11-01T10:00:00.000Z',
        },
      ],
      reviewLog: [],
      questProgress: [],
      collectibles: [],
    };
    const calls: number[] = [];
    const migrations: Record<number, SaveMigrationStep> = {
      0: (save) => {
        calls.push(0);
        const { words, ...rest } = save as {
          words: { id: string; due: string; updatedAt: string }[];
        };
        return {
          ...rest,
          wordProgress: words.map((w) => ({
            wordId: w.id,
            fsrsState: {},
            dueAt: w.due,
            stability: 0,
            lookups: 0,
            updatedAt: w.updatedAt,
          })),
          sessions: [],
        };
      },
    };

    const save = migrateSave(v0, { migrations });

    expect(calls).toEqual([0]);
    expect(save.version).toBe(1);
    expect(save.wordProgress).toEqual([
      {
        wordId: 'z1.la-mesa',
        fsrsState: {},
        dueAt: '2026-11-02T10:00:00.000Z',
        stability: 0,
        lookups: 0,
        updatedAt: '2026-11-01T10:00:00.000Z',
      },
    ]);
    expect(save.sessions).toEqual([]);
    expect('words' in save).toBe(false);
    // The input is not changed.
    expect(v0.version).toBe(0);
    expect(v0.words).toHaveLength(1);
  });

  it('does not run steps for a save that is already current', () => {
    const migrations: Record<number, SaveMigrationStep> = {
      0: () => {
        throw new Error('must not run');
      },
    };
    expect(migrateSave(emptySave(), { migrations }).version).toBe(1);
  });

  it('refuses what it cannot read, with a clear error', () => {
    expect(() => migrateSave(null)).toThrow(SaveFormatError);
    expect(() => migrateSave('text')).toThrow(SaveFormatError);
    expect(() => migrateSave([])).toThrow(SaveFormatError);
    expect(() => migrateSave({})).toThrow(/no version number/);
    expect(() => migrateSave(emptySave({ version: '1' }))).toThrow(/no version number/);
    expect(() => migrateSave(emptySave({ version: 99 }))).toThrow(/newer version/);
    expect(() => migrateSave(emptySave({ version: 0 }))).toThrow(/version 0/);
  });

  it('a step that fails gives a SaveFormatError', () => {
    const migrations: Record<number, SaveMigrationStep> = {
      0: () => {
        throw new TypeError('words is not iterable');
      },
    };
    expect(() => migrateSave({ version: 0 }, { migrations })).toThrow(SaveFormatError);
    expect(() => migrateSave({ version: 0 }, { migrations })).toThrow(/words is not iterable/);
  });

  it('checks the result against the schema', () => {
    expect(() => migrateSave(emptySave({ wordProgress: 'none' }))).toThrow(/damaged/);
    expect(() =>
      migrateSave(emptySave({ questProgress: [{ ...quest('q', 'completed', 'yesterday') }] })),
    ).toThrow(/questProgress\.0/);
    expect(() =>
      migrateSave(
        emptySave({ reviewLog: [{ ...review('w', '2026-12-21T10:00:00.000Z'), rating: 7 }] }),
      ),
    ).toThrow(SaveFormatError);
    expect(() =>
      migrateSave(
        emptySave({
          collectibles: [{ kind: 'hat', itemId: 'x', unlockedAt: '2026-12-21T10:00:00.000Z' }],
        }),
      ),
    ).toThrow(SaveFormatError);
  });
});

describe('exportSave and importSave', () => {
  it('an empty device exports an empty save', async () => {
    expect(await exportSave(db, { now: clock.now })).toEqual(
      emptySave({ exportedAt: clock.iso() }),
    );
  });

  it('round trip: export, JSON text, import on another device gives the same data', async () => {
    await play(repo);
    const exported = await exportSave(db, { now: clock.now });
    expect(exported.version).toBe(CURRENT_SAVE_VERSION);
    expect(exported.wordProgress).toHaveLength(2);
    expect(exported.profile?.playerName).toBe('Ana');
    expect(exported.profile?.settings.journal?.['mi-familia']?.text).toBe('Tengo una hermana.');
    expect(exported.profile?.settings.journal?.['mi-familia']?.feedback?.result.tip).toBe('Tip.');
    expect(
      exported.profile?.settings.letters?.['carta-rosa-pueblo']?.feedback?.result.reply?.lines,
    ).toEqual(['Hola.']);

    const text = JSON.stringify(exported);
    const other = freshDb('other');
    const imported = await importSave(other, JSON.parse(text) as unknown, { now: clock.now });

    expect(imported).toEqual(exported);
    expect(await snapshot(other)).toEqual(await snapshot(db));
    expect(await getMeta(other, META.saveVersion)).toBe(CURRENT_SAVE_VERSION);
    const again: ExportedSave = await exportSave(other, { now: clock.now });
    expect(again).toEqual(exported);
  });

  it('import replaces the data of the device and keeps the owner', async () => {
    await play(repo);
    const exported = await exportSave(db);

    const other = freshDb('other');
    const otherRepo = createLearnerRepo(other, { now: clock.now });
    await setMeta(other, META.ownerUserId, USER_A);
    await otherRepo.putWordProgress(word('z1.el-gato', clock.iso()));
    await otherRepo.addCollectible(collectible('mercado', clock.iso()));

    await importSave(other, exported);

    expect((await otherRepo.getAllWordProgress()).map((w) => w.wordId).sort()).toEqual([
      'z1.la-mesa',
      'z1.la-silla',
    ]);
    expect((await otherRepo.getCollectibles()).map((c) => c.itemId)).toEqual(['plaza']);
    expect(await getMeta(other, META.ownerUserId)).toBe(USER_A);
  });

  it('a bad file changes nothing on the device', async () => {
    await play(repo);
    const before = await snapshot(db);
    const outboxBefore = await db.outbox.count();

    await expect(importSave(db, { version: 1, wordProgress: 'broken' })).rejects.toThrow(
      SaveFormatError,
    );
    await expect(importSave(db, '{"not":"a save"}')).rejects.toThrow(SaveFormatError);

    expect(await snapshot(db)).toEqual(before);
    expect(await db.outbox.count()).toBe(outboxBefore);
  });

  it('imported rows are queued, so a signed-in device sends them to the account', async () => {
    await play(repo);
    const exported = await exportSave(db);

    const server = new FakeSyncServer(clock.now);
    const device = makeDevice({ clock, client: (id) => server.as(id) });
    await device.sync.syncNow();
    await importSave(device.db, exported, { now: clock.now });
    expect(await device.db.outbox.count()).toBe(9);

    expect(await device.sync.syncNow()).toMatchObject({ ok: true });
    expect(server.rows('word_progress', USER_A)).toHaveLength(2);
    expect(server.rows('review_log', USER_A)).toHaveLength(2);
    expect(server.rows('quest_progress', USER_A)).toHaveLength(2);
    expect(server.rows('collectibles', USER_A)).toHaveLength(1);
    expect(server.rows('sessions', USER_A)).toHaveLength(1);
    expect(server.rows('profiles', USER_A)[0]?.player_name).toBe('Ana');
    expect(await device.db.outbox.count()).toBe(0);
  });

  it('imports an old save through the migration steps', async () => {
    const migrations: Record<number, SaveMigrationStep> = {
      0: (save) => ({ ...save, sessions: [] }),
    };
    const v0 = emptySave({ version: 0, wordProgress: [word('z1.la-mesa', clock.iso())] });
    delete v0.sessions;
    await importSave(db, v0, { migrations });
    expect(await repo.getWordProgress('z1.la-mesa')).toBeDefined();
  });
});
