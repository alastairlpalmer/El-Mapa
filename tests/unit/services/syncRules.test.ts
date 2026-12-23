import { describe, expect, it } from 'vitest';
import type { PlayerProfile } from '@/engine/contracts';
import { fromRemote, settingsFromJson, toIso, toRemote } from '@/services/syncMappers';
import {
  mergeCollectible,
  mergeNewest,
  mergeProfile,
  mergeQuestProgress,
  mergeReview,
  mergeSession,
} from '@/services/syncRules';
import { DEFAULT_SETTINGS, EPOCH_ISO } from '@/store/learnerRepo';
import { collectible, quest, review, session, USER_A, word } from './syncTestKit';

const T1 = '2026-12-21T10:00:00.000Z';
const T2 = '2026-12-21T11:00:00.000Z';
const T3 = '2026-12-21T12:00:00.000Z';

describe('newer updated_at wins (profiles, word_progress)', () => {
  it('nothing on both sides', () => {
    expect(mergeNewest(undefined, undefined)).toBeNull();
  });
  it('only local: keep it and send it', () => {
    const local = word('w', T1);
    expect(mergeNewest(local, undefined)).toEqual({
      row: local,
      writeLocal: false,
      push: 'upsert',
    });
  });
  it('only on the server: save it locally', () => {
    const remote = word('w', T1);
    expect(mergeNewest(undefined, remote)).toEqual({ row: remote, writeLocal: true, push: null });
  });
  it('local newer: local wins and is sent', () => {
    const local = word('w', T2, { lookups: 5 });
    expect(mergeNewest(local, word('w', T1))).toEqual({
      row: local,
      writeLocal: false,
      push: 'upsert',
    });
  });
  it('server newer: server wins, nothing is sent', () => {
    const remote = word('w', T2, { lookups: 5 });
    expect(mergeNewest(word('w', T1), remote)).toEqual({
      row: remote,
      writeLocal: true,
      push: null,
    });
  });
  it('same time: the server row wins', () => {
    const remote = word('w', T1, { lookups: 9 });
    expect(mergeNewest(word('w', T1), remote)?.row).toBe(remote);
  });
  it('compares times, not text: the server format is understood', () => {
    const local = word('w', '2026-12-21T10:00:00.500Z');
    const remote = word('w', '2026-12-21T10:00:00+00:00');
    expect(mergeNewest(local, remote)?.row).toBe(local);
  });
});

describe('profile', () => {
  const profile = (updatedAt: string, playerName: string | null): PlayerProfile => ({
    playerName,
    addressForm: null,
    settings: { ...DEFAULT_SETTINGS },
    updatedAt,
  });

  it('the empty server profile (time 0) counts as no row', () => {
    expect(mergeProfile(undefined, profile(EPOCH_ISO, null))).toBeNull();
    const local = profile(T1, 'Ana');
    expect(mergeProfile(local, profile(EPOCH_ISO, null))).toEqual({
      row: local,
      writeLocal: false,
      push: 'upsert',
    });
  });
  it('newer wins in both directions', () => {
    expect(mergeProfile(profile(T2, 'Ana'), profile(T1, 'Eva'))?.row.playerName).toBe('Ana');
    expect(mergeProfile(profile(T1, 'Ana'), profile(T2, 'Eva'))?.row.playerName).toBe('Eva');
  });
});

describe('quest_progress', () => {
  it('newer wins when no exception applies (both directions)', () => {
    const older = quest('q', 'available', T1);
    const newer = quest('q', 'in_progress', T2);
    expect(mergeQuestProgress(newer, older)).toEqual({
      row: newer,
      writeLocal: false,
      push: 'upsert',
    });
    expect(mergeQuestProgress(older, newer)).toEqual({ row: newer, writeLocal: true, push: null });
  });

  it('local completed is not replaced by a newer in_progress from the server', () => {
    const local = quest('q', 'completed', T1, { bestAccuracy: 0.9 });
    const remote = quest('q', 'in_progress', T2);
    const result = mergeQuestProgress(local, remote);
    expect(result?.row).toEqual({
      questId: 'q',
      status: 'completed',
      bestAccuracy: 0.9,
      completedAt: T1,
      updatedAt: '2026-12-21T11:00:00.001Z',
    });
    expect(result).toMatchObject({ writeLocal: true, push: 'upsert' });
  });

  it('server completed is not replaced by a newer local in_progress', () => {
    const local = quest('q', 'in_progress', T2);
    const remote = quest('q', 'completed', T1, { bestAccuracy: 0.8 });
    const result = mergeQuestProgress(local, remote);
    expect(result?.row).toMatchObject({
      status: 'completed',
      completedAt: T1,
      bestAccuracy: 0.8,
      updatedAt: '2026-12-21T11:00:00.001Z',
    });
    expect(result).toMatchObject({ writeLocal: true, push: 'upsert' });
  });

  it('completed is not replaced by available either', () => {
    expect(
      mergeQuestProgress(quest('q', 'available', T3), quest('q', 'completed', T1))?.row.status,
    ).toBe('completed');
  });

  it('both devices compute the same row', () => {
    const a = quest('q', 'completed', T1, { bestAccuracy: 0.7 });
    const b = quest('q', 'in_progress', T2, { bestAccuracy: 0.95 });
    expect(mergeQuestProgress(a, b)?.row).toEqual(mergeQuestProgress(b, a)?.row);
  });

  it('keeps the best accuracy in both directions', () => {
    const low = quest('q', 'completed', T2, { bestAccuracy: 0.6 });
    const high = quest('q', 'completed', T1, { bestAccuracy: 0.9 });
    for (const [local, remote] of [
      [low, high],
      [high, low],
    ] as const) {
      const result = mergeQuestProgress(local, remote);
      expect(result?.row.bestAccuracy).toBe(0.9);
      expect(result?.row.updatedAt).toBe('2026-12-21T11:00:00.001Z');
      expect(result?.push).toBe('upsert');
    }
  });

  it('a newer row with the better accuracy just wins', () => {
    const local = quest('q', 'completed', T1, { bestAccuracy: 0.6 });
    const remote = quest('q', 'completed', T2, { bestAccuracy: 0.9, completedAt: T1 });
    expect(mergeQuestProgress(local, remote)).toEqual({
      row: remote,
      writeLocal: true,
      push: null,
    });
  });

  it('null accuracy never replaces a number', () => {
    const result = mergeQuestProgress(
      quest('q', 'in_progress', T2),
      quest('q', 'in_progress', T1, { bestAccuracy: 0.5 }),
    );
    expect(result?.row.bestAccuracy).toBe(0.5);
  });

  it('keeps the date of the first completion', () => {
    const local = quest('q', 'completed', T3, { completedAt: T3 });
    const remote = quest('q', 'completed', T2, { completedAt: T1 });
    expect(mergeQuestProgress(local, remote)?.row.completedAt).toBe(T1);
  });

  it('the single precision of the server is not a difference (no endless re-sending)', () => {
    const local = quest('q', 'completed', T1, { bestAccuracy: 5 / 6 });
    const remote = { ...local, bestAccuracy: Math.fround(5 / 6) };
    expect(mergeQuestProgress(local, remote)).toEqual({
      row: remote,
      writeLocal: true,
      push: null,
    });
  });
});

describe('collectibles', () => {
  it('union: a row on one side only is kept', () => {
    const c = collectible('plaza', T1);
    expect(mergeCollectible(c, undefined)).toEqual({ row: c, writeLocal: false, push: 'insert' });
    expect(mergeCollectible(undefined, c)).toEqual({ row: c, writeLocal: true, push: null });
  });
  it('keeps the earliest unlocked_at in both directions', () => {
    const early = collectible('plaza', T1);
    const late = collectible('plaza', T2);
    expect(mergeCollectible(early, late)).toEqual({
      row: early,
      writeLocal: false,
      push: 'upsert',
    });
    expect(mergeCollectible(late, early)).toEqual({ row: early, writeLocal: true, push: null });
  });
  it('same date: nothing to do', () => {
    const c = collectible('plaza', T1);
    expect(mergeCollectible(c, { ...c, unlockedAt: '2026-12-21T10:00:00+00:00' })).toMatchObject({
      writeLocal: false,
      push: null,
    });
  });
});

describe('review_log', () => {
  it('union by id; the same id is the same answer', () => {
    const r = review('w', T1, 'r-1');
    expect(mergeReview(r, undefined)).toEqual({ row: r, writeLocal: false, push: 'insert' });
    expect(mergeReview(undefined, r)).toEqual({ row: r, writeLocal: true, push: null });
    expect(mergeReview(r, { ...r })).toEqual({ row: r, writeLocal: false, push: null });
  });
});

describe('sessions', () => {
  it('union by id', () => {
    const s = session('s', T1);
    expect(mergeSession(s, undefined)).toEqual({ row: s, writeLocal: false, push: 'upsert' });
    expect(mergeSession(undefined, s)).toEqual({ row: s, writeLocal: true, push: null });
  });
  it('the ended state wins over the open state in both directions', () => {
    const open = session('s', T1, { reviewedWords: 9 });
    const ended = session('s', T1, { endedAt: T2, reviewedWords: 5 });
    expect(mergeSession(ended, open)).toEqual({ row: ended, writeLocal: false, push: 'upsert' });
    expect(mergeSession(open, ended)).toEqual({ row: ended, writeLocal: true, push: null });
  });
  it('else the state with more words wins', () => {
    const few = session('s', T1, { reviewedWords: 2 });
    const many = session('s', T1, { reviewedWords: 3, newWords: 1 });
    expect(mergeSession(many, few)?.row).toBe(many);
    expect(mergeSession(few, many)?.row).toBe(many);
  });
  it('the same session in server format is not a difference', () => {
    const local = session('s', T1, { endedAt: T2, accuracy: 5 / 6 });
    const remote = {
      ...local,
      startedAt: '2026-12-21T10:00:00+00:00',
      accuracy: Math.fround(5 / 6),
    };
    expect(mergeSession(local, remote)).toMatchObject({ writeLocal: false, push: null });
  });
});

describe('mappers', () => {
  it('local -> server -> local gives the same row for every table', () => {
    const w = word('z1.la-mesa', T1, { lookups: 2, stability: 3.5 });
    expect(
      fromRemote.word_progress({
        ...toRemote.word_progress(w, USER_A),
        lookups: 2,
        stability: 3.5,
      }),
    ).toEqual(w);
    expect(toRemote.word_progress(w, USER_A)).toMatchObject({
      user_id: USER_A,
      word_id: 'z1.la-mesa',
      updated_at: T1,
    });

    const q = quest('z1.q1', 'completed', T1, { bestAccuracy: 0.5 });
    expect(
      fromRemote.quest_progress({
        user_id: USER_A,
        quest_id: 'z1.q1',
        status: 'completed',
        best_accuracy: 0.5,
        completed_at: T1,
        updated_at: T1,
      }),
    ).toEqual(q);
    expect(toRemote.quest_progress(q, USER_A)).toEqual({
      user_id: USER_A,
      quest_id: 'z1.q1',
      status: 'completed',
      best_accuracy: 0.5,
      completed_at: T1,
      updated_at: T1,
    });

    const r = review('z1.la-mesa', T1, 'r-1');
    expect(toRemote.review_log(r, USER_A)).toEqual({
      id: 'r-1',
      user_id: USER_A,
      word_id: 'z1.la-mesa',
      task_type: 'listen_choose',
      rating: 3,
      correct: true,
      reviewed_at: T1,
    });
    expect(
      fromRemote.review_log({ ...toRemote.review_log(r, USER_A), id: 'r-1', reviewed_at: T1 }),
    ).toEqual(r);

    const c = collectible('plaza', T1, 'postcard');
    expect(toRemote.collectibles(c, USER_A)).toEqual({
      user_id: USER_A,
      kind: 'postcard',
      item_id: 'plaza',
      unlocked_at: T1,
    });
    expect(
      fromRemote.collectibles({
        user_id: USER_A,
        kind: 'postcard',
        item_id: 'plaza',
        unlocked_at: T1,
      }),
    ).toEqual(c);

    const s = session('s-1', T1, { endedAt: T2, newWords: 3, reviewedWords: 7, accuracy: 0.5 });
    expect(
      fromRemote.sessions({
        id: 's-1',
        user_id: USER_A,
        started_at: T1,
        ended_at: T2,
        new_words: 3,
        reviewed_words: 7,
        accuracy: 0.5,
      }),
    ).toEqual(s);
  });

  it('the profile goes to the row of the user and never sends created_at', () => {
    const row = toRemote.profiles(
      { playerName: 'Ana', addressForm: 'f', settings: { ...DEFAULT_SETTINGS }, updatedAt: T1 },
      USER_A,
    );
    expect(row).toEqual({
      id: USER_A,
      player_name: 'Ana',
      address_form: 'f',
      settings: { ...DEFAULT_SETTINGS },
      updated_at: T1,
    });
  });

  it('server times become ISO text with Z', () => {
    expect(toIso('2026-12-21T10:00:00+00:00')).toBe(T1);
    expect(toIso('2026-12-21T10:00:00.123456+00:00')).toBe('2026-12-21T10:00:00.123Z');
    expect(toIso('not a date')).toBe(EPOCH_ISO);
  });

  it('settings from the server: wrong or missing values become defaults', () => {
    expect(settingsFromJson({})).toEqual({ ...DEFAULT_SETTINGS });
    expect(settingsFromJson(null)).toEqual({ ...DEFAULT_SETTINGS });
    expect(
      settingsFromJson({
        newWordsPerDay: 99,
        textSize: 'huge',
        audioRate: 0.75,
        highContrast: true,
      }),
    ).toEqual({ ...DEFAULT_SETTINGS, audioRate: 0.75, highContrast: true });
    expect(
      settingsFromJson({ resume: { questId: 'z1.q1', runState: { step: 2 } } }).resume,
    ).toEqual({
      questId: 'z1.q1',
      runState: { step: 2 },
    });
    expect(settingsFromJson({ resume: null }).resume).toBeNull();
    expect('resume' in settingsFromJson({ resume: 'bad' })).toBe(false);
  });

  it('the journal, the letters and the zone come back from the server', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      journal: { 'mi-familia': { text: 'Mi madre es alta.', updatedAt: T1 } },
      letters: { 'a-javi': { text: 'Hola, Javi.', sentAt: T1 } },
      zone: 2,
      visitedZones: [2],
    };
    expect(settingsFromJson(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    expect(settingsFromJson({ ...settings, journal: 'bad', zone: 99 })).toEqual({
      ...DEFAULT_SETTINGS,
      letters: settings.letters,
      visitedZones: [2],
    });
  });

  it('a setting of a newer version of the game is kept', () => {
    expect(settingsFromJson({ somethingNew: { a: 1 } })).toEqual({
      ...DEFAULT_SETTINGS,
      somethingNew: { a: 1 },
    });
  });

  it('rows that this version cannot use are skipped', () => {
    expect(
      fromRemote.quest_progress({
        user_id: USER_A,
        quest_id: 'q',
        status: 'paused',
        best_accuracy: null,
        completed_at: null,
        updated_at: T1,
      }),
    ).toBeNull();
    expect(
      fromRemote.collectibles({ user_id: USER_A, kind: 'hat', item_id: 'x', unlocked_at: T1 }),
    ).toBeNull();
    expect(
      fromRemote.review_log({
        id: 'r',
        user_id: USER_A,
        word_id: 'w',
        task_type: 'x',
        rating: 9,
        correct: true,
        reviewed_at: T1,
      }),
    ).toBeNull();
    expect(
      fromRemote.word_progress({
        user_id: USER_A,
        word_id: 'w',
        fsrs_state: [],
        due_at: T1,
        stability: 0,
        lookups: 0,
        updated_at: T1,
      }),
    ).toBeNull();
    expect(
      fromRemote.profiles({
        id: USER_A,
        player_name: null,
        address_form: 'x',
        settings: {},
        created_at: T1,
        updated_at: T1,
      })?.addressForm,
    ).toBeNull();
  });
});
