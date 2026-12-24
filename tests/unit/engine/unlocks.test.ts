import { describe, expect, it } from 'vitest';
import type { ZoneFile, ZoneQuestEntry } from '@/content/schema';
import { ZoneFileSchema } from '@/content/schema';
import type { QuestProgress, WordProgress } from '@/engine/contracts';
import {
  canOpenNextZone,
  isBossAvailable,
  isQuestAvailable,
  isQuestComplete,
  mapPieces,
  nextQuest,
  questPassed,
  openExtras,
  sideQuests,
} from '@/engine/unlocks';
import { createProgress, reviewProgress } from '@/learner/srs';
import zone1Json from '@content/zones/zone1/zone.json';

const NOW = new Date('2026-03-01T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;

function entry(
  id: string,
  kind: ZoneQuestEntry['kind'],
  requires: string[],
  status: ZoneQuestEntry['status'] = 'ready',
): ZoneQuestEntry {
  return { id, kind, title: { es: id, en: id }, place: 'plaza', requires, status };
}

function zone(quests: ZoneQuestEntry[], listeningCheck: string | null = null): ZoneFile {
  return {
    review: 'not_reviewed',
    id: 'z1',
    zone: 1,
    name: { es: 'Zona', en: 'Test zone' },
    cefr: 'A1',
    description: 'A test zone.',
    characters: [],
    quests,
    unlock: { zone: 1, bossQuest: 'z1.boss', minKnownShare: 0.8, listeningCheck },
  };
}

function progress(questId: string, status: QuestProgress['status'] = 'completed'): QuestProgress {
  return {
    questId,
    status,
    bestAccuracy: status === 'completed' ? 1 : null,
    completedAt: status === 'completed' ? NOW.toISOString() : null,
    updatedAt: NOW.toISOString(),
  };
}

const done = (...ids: string[]): QuestProgress[] => ids.map((id) => progress(id));

/** Prologue → q1 → q2 → boss. A culture quest hangs on q1. All ready. */
const READY = zone(
  [
    entry('z1.p', 'prologue', []),
    entry('z1.q1', 'main', ['z1.p']),
    entry('z1.c1', 'culture', ['z1.q1']),
    entry('z1.q2', 'main', ['z1.q1']),
    entry('z1.listen', 'main', ['z1.q2']),
    entry('z1.boss', 'boss', ['z1.q1', 'z1.q2', 'z1.listen']),
  ],
  'z1.listen',
);

function word(wordId: string, stability: number, dueInDays = 5): WordProgress {
  const rated = reviewProgress(createProgress(wordId, NOW), 'good', NOW);
  const dueAt = new Date(NOW.getTime() + dueInDays * DAY_MS).toISOString();
  return { ...rated, stability, dueAt, fsrsState: { ...rated.fsrsState, stability, due: dueAt } };
}

const CORE = [
  'z1.w1',
  'z1.w2',
  'z1.w3',
  'z1.w4',
  'z1.w5',
  'z1.w6',
  'z1.w7',
  'z1.w8',
  'z1.w9',
  'z1.w10',
];
/** The first `known` core words are Known. The others are Learning. */
function words(known: number): WordProgress[] {
  return CORE.map((id, i) => word(id, i < known ? 10 : 2));
}

describe('isQuestComplete', () => {
  it('needs the status completed', () => {
    expect(isQuestComplete('z1.p', done('z1.p'))).toBe(true);
    expect(isQuestComplete('z1.p', [progress('z1.p', 'in_progress')])).toBe(false);
    expect(isQuestComplete('z1.p', [progress('z1.p', 'available')])).toBe(false);
    expect(isQuestComplete('z1.p', [])).toBe(false);
  });
});

describe('isQuestAvailable', () => {
  it('a quest with no requires is available from the start', () => {
    expect(isQuestAvailable('z1.p', READY, [])).toBe(true);
  });

  it('a quest opens when the quest before it is complete', () => {
    expect(isQuestAvailable('z1.q1', READY, [])).toBe(false);
    expect(isQuestAvailable('z1.q1', READY, [progress('z1.p', 'in_progress')])).toBe(false);
    expect(isQuestAvailable('z1.q1', READY, done('z1.p'))).toBe(true);
  });

  it('needs ALL quests in requires', () => {
    expect(isQuestAvailable('z1.boss', READY, done('z1.p', 'z1.q1', 'z1.q2'))).toBe(false);
    expect(isQuestAvailable('z1.boss', READY, done('z1.p', 'z1.q1', 'z1.q2', 'z1.listen'))).toBe(
      true,
    );
  });

  it('stays available when it is complete (replay)', () => {
    expect(isQuestAvailable('z1.p', READY, done('z1.p'))).toBe(true);
  });

  it('an unknown quest id is never available', () => {
    expect(isQuestAvailable('z1.nothing', READY, done('z1.p', 'z1.q1'))).toBe(false);
    expect(isQuestAvailable('', READY, [])).toBe(false);
  });

  it('a planned quest is never available', () => {
    const z = zone([entry('z1.p', 'prologue', []), entry('z1.q1', 'main', ['z1.p'], 'planned')]);
    expect(isQuestAvailable('z1.q1', z, done('z1.p'))).toBe(false);
    const open = zone([entry('z1.q1', 'main', [], 'planned')]);
    expect(isQuestAvailable('z1.q1', open, [])).toBe(false);
  });

  it('a quest that requires an unknown quest is not available', () => {
    const z = zone([entry('z1.q1', 'main', ['z1.ghost'])]);
    expect(isQuestAvailable('z1.q1', z, [])).toBe(false);
  });

  it('ignores progress rows of other quests', () => {
    expect(isQuestAvailable('z1.q2', READY, done('z1.p', 'z1.c1'))).toBe(false);
  });
});

describe('questPassed', () => {
  const quest = { passAccuracy: 0.7 };
  it.each([
    [0, false],
    [0.5, false],
    [0.699, false],
    [0.7, true],
    [0.71, true],
    [1, true],
  ])('accuracy %f with 70%% needed → %s', (accuracy, passed) => {
    expect(questPassed(accuracy, quest)).toBe(passed);
  });

  it('79.9% does not pass 80%, and 80% does', () => {
    expect(questPassed(0.799, { passAccuracy: 0.8 })).toBe(false);
    expect(questPassed(0.8, { passAccuracy: 0.8 })).toBe(true);
  });

  it('counts real fractions with no float error', () => {
    expect(questPassed(7 / 10, quest)).toBe(true);
    expect(questPassed(0.1 * 7, quest)).toBe(true);
    expect(questPassed(4 / 5, { passAccuracy: 0.8 })).toBe(true);
    expect(questPassed(6 / 9, quest)).toBe(false);
  });

  it('a pass mark of 0 always passes, and NaN never passes', () => {
    expect(questPassed(0, { passAccuracy: 0 })).toBe(true);
    expect(questPassed(Number.NaN, quest)).toBe(false);
  });
});

describe('nextQuest', () => {
  it('starts with the first quest', () => {
    expect(nextQuest(READY, [])?.id).toBe('z1.p');
  });

  it('follows the play order', () => {
    expect(nextQuest(READY, done('z1.p'))?.id).toBe('z1.q1');
    expect(nextQuest(READY, done('z1.p', 'z1.q1'))?.id).toBe('z1.q2');
  });

  it('never offers a culture lesson (free play in La Galería)', () => {
    expect(nextQuest(READY, done('z1.p', 'z1.q1'))?.id).not.toBe('z1.c1');
    expect(isQuestAvailable('z1.c1', READY, done('z1.p', 'z1.q1'))).toBe(true);
  });

  it('gives a quest that is in progress', () => {
    expect(nextQuest(READY, [...done('z1.p'), progress('z1.q1', 'in_progress')])?.id).toBe('z1.q1');
  });

  it('gives the boss last, then null', () => {
    const beforeBoss = done('z1.p', 'z1.q1', 'z1.q2', 'z1.listen');
    expect(nextQuest(READY, beforeBoss)?.id).toBe('z1.boss');
    expect(nextQuest(READY, [...beforeBoss, progress('z1.boss')])).toBeNull();
  });

  it('gives null when the next quests are only planned', () => {
    const z = zone([entry('z1.p', 'prologue', []), entry('z1.q1', 'main', ['z1.p'], 'planned')]);
    expect(nextQuest(z, done('z1.p'))).toBeNull();
  });

  it('skips a planned quest when a later quest is open', () => {
    const z = zone([
      entry('z1.p', 'prologue', []),
      entry('z1.q1', 'main', ['z1.p'], 'planned'),
      entry('z1.q2', 'main', ['z1.p']),
    ]);
    expect(nextQuest(z, done('z1.p'))?.id).toBe('z1.q2');
  });
});

describe('side quests (favours)', () => {
  /** Two favours: one opens after q1, one after the boss. */
  const WITH_SIDE = zone([
    entry('z1.p', 'prologue', []),
    entry('z1.q1', 'main', ['z1.p']),
    entry('z1.f1', 'side', ['z1.q1']),
    entry('z1.q2', 'main', ['z1.q1']),
    entry('z1.boss', 'boss', ['z1.q1', 'z1.q2']),
    entry('z1.f2', 'side', ['z1.boss']),
    entry('z1.f3', 'side', ['z1.boss'], 'planned'),
  ]);

  it('never offers a favour as the next quest', () => {
    expect(nextQuest(WITH_SIDE, done('z1.p', 'z1.q1'))?.id).toBe('z1.q2');
    expect(nextQuest(WITH_SIDE, done('z1.p', 'z1.q1', 'z1.q2', 'z1.boss'))).toBeNull();
  });

  it('the boss does not need the favours', () => {
    expect(isBossAvailable(WITH_SIDE, done('z1.p', 'z1.q1', 'z1.q2'))).toBe(true);
  });

  it('favours do not count as map pieces', () => {
    expect(mapPieces(WITH_SIDE, done('z1.p', 'z1.q1', 'z1.f1'))).toEqual({
      earned: 1,
      total: 2,
      complete: false,
    });
  });

  it('lists ready favours in order, each with its state', () => {
    expect(sideQuests(WITH_SIDE, done('z1.p'))).toEqual([
      expect.objectContaining({ questId: 'z1.f1', status: 'locked' }),
      expect.objectContaining({ questId: 'z1.f2', status: 'locked' }),
    ]);
    const afterBoss = done('z1.p', 'z1.q1', 'z1.q2', 'z1.boss', 'z1.f1');
    expect(sideQuests(WITH_SIDE, afterBoss).map((s) => [s.questId, s.status])).toEqual([
      ['z1.f1', 'done'],
      ['z1.f2', 'open'],
    ]);
  });

  it('counts the favours and lessons that are open and not played', () => {
    expect(openExtras('side', [WITH_SIDE], done('z1.p'))).toBe(0);
    const afterBoss = ['z1.p', 'z1.q1', 'z1.q2', 'z1.boss'];
    const open = openExtras('side', [WITH_SIDE], done(...afterBoss));
    expect(open).toBeGreaterThan(0);
    expect(openExtras('side', [WITH_SIDE], done(...afterBoss, 'z1.f1'))).toBe(open - 1);
    expect(openExtras('culture', [WITH_SIDE], done(...afterBoss))).toBe(0);
  });

  it('a zone with no favours gives an empty list', () => {
    expect(sideQuests(READY, [])).toEqual([]);
  });
});

describe('isBossAvailable', () => {
  const allMain = done('z1.p', 'z1.q1', 'z1.q2', 'z1.listen');

  it('opens when all main quests are complete', () => {
    expect(isBossAvailable(READY, allMain)).toBe(true);
  });

  it('does not need culture quests', () => {
    expect(isQuestComplete('z1.c1', allMain)).toBe(false);
    expect(isBossAvailable(READY, allMain)).toBe(true);
  });

  it('stays closed when one main quest is missing', () => {
    expect(isBossAvailable(READY, done('z1.p', 'z1.q1', 'z1.q2'))).toBe(false);
    expect(isBossAvailable(READY, [])).toBe(false);
  });

  it('needs every main quest, also one that is not in the boss requires', () => {
    const z = zone([
      entry('z1.q1', 'main', []),
      entry('z1.q2', 'main', []),
      entry('z1.boss', 'boss', ['z1.q1']),
    ]);
    expect(isBossAvailable(z, done('z1.q1'))).toBe(false);
    expect(isBossAvailable(z, done('z1.q1', 'z1.q2'))).toBe(true);
  });

  it('stays closed when a main quest is in progress', () => {
    expect(
      isBossAvailable(READY, [
        ...done('z1.p', 'z1.q1', 'z1.q2'),
        progress('z1.listen', 'in_progress'),
      ]),
    ).toBe(false);
  });

  it('a planned boss is not available', () => {
    const z = zone([entry('z1.q1', 'main', []), entry('z1.boss', 'boss', ['z1.q1'], 'planned')]);
    expect(isBossAvailable(z, done('z1.q1'))).toBe(false);
  });

  it('a zone with no boss entry has no boss', () => {
    const z = zone([entry('z1.q1', 'main', [])]);
    expect(isBossAvailable(z, done('z1.q1'))).toBe(false);
  });
});

describe('canOpenNextZone', () => {
  const allQuests = done('z1.p', 'z1.q1', 'z1.q2', 'z1.listen', 'z1.boss');

  it('opens when all three conditions are true', () => {
    const result = canOpenNextZone(READY, allQuests, words(8), CORE, NOW);
    expect(result).toEqual({
      open: true,
      conditions: {
        boss: true,
        knownShare: { value: 0.8, needed: 0.8, ok: true },
        listeningCheck: true,
      },
    });
  });

  it('stays closed without the boss', () => {
    const result = canOpenNextZone(
      READY,
      done('z1.p', 'z1.q1', 'z1.q2', 'z1.listen'),
      words(10),
      CORE,
      NOW,
    );
    expect(result.open).toBe(false);
    expect(result.conditions.boss).toBe(false);
    expect(result.conditions.knownShare.ok).toBe(true);
    expect(result.conditions.listeningCheck).toBe(true);
  });

  it('stays closed with the boss in progress', () => {
    const quests = [...done('z1.listen'), progress('z1.boss', 'in_progress')];
    expect(canOpenNextZone(READY, quests, words(10), CORE, NOW).conditions.boss).toBe(false);
  });

  it('stays closed at 70% known words', () => {
    const result = canOpenNextZone(READY, allQuests, words(7), CORE, NOW);
    expect(result.open).toBe(false);
    expect(result.conditions.knownShare.value).toBeCloseTo(0.7, 9);
    expect(result.conditions.knownShare).toMatchObject({ needed: 0.8, ok: false });
  });

  it('79.9% is not enough, 80% is', () => {
    const ids = Array.from({ length: 1000 }, (_, i) => `z1.n${i}`);
    const known = (n: number) => ids.map((id, i) => word(id, i < n ? 10 : 2));
    const low = canOpenNextZone(READY, allQuests, known(799), ids, NOW);
    expect(low.conditions.knownShare.value).toBeCloseTo(0.799, 9);
    expect(low.open).toBe(false);
    expect(canOpenNextZone(READY, allQuests, known(800), ids, NOW).open).toBe(true);
  });

  it('counts mastered words too', () => {
    const all = CORE.map((id, i) => word(id, i < 8 ? 40 : 2));
    expect(canOpenNextZone(READY, allQuests, all, CORE, NOW).open).toBe(true);
  });

  it('counts only core words', () => {
    const extra = [...words(7), word('z1.extra1', 30), word('z1.extra2', 30)];
    expect(canOpenNextZone(READY, allQuests, extra, CORE, NOW).conditions.knownShare.ok).toBe(
      false,
    );
  });

  it('counts a core word with no progress as not known', () => {
    const result = canOpenNextZone(READY, allQuests, words(8).slice(0, 8), CORE, NOW);
    expect(result.conditions.knownShare).toMatchObject({ value: 0.8, ok: true });
    expect(canOpenNextZone(READY, allQuests, [], CORE, NOW).conditions.knownShare.value).toBe(0);
  });

  it('still counts known words that are fading', () => {
    const all = CORE.map((id, i) => word(id, i < 8 ? 10 : 2, -20));
    expect(canOpenNextZone(READY, allQuests, all, CORE, NOW).open).toBe(true);
  });

  it('stays closed with no core words', () => {
    expect(canOpenNextZone(READY, allQuests, words(10), [], NOW).open).toBe(false);
  });

  it('stays closed without the listening check', () => {
    const result = canOpenNextZone(READY, done('z1.boss'), words(10), CORE, NOW);
    expect(result.open).toBe(false);
    expect(result.conditions).toMatchObject({ boss: true, listeningCheck: false });
  });

  it('a listening check that is not defined is not passed', () => {
    const z = zone(READY.quests, null);
    const result = canOpenNextZone(z, allQuests, words(10), CORE, NOW);
    expect(result.open).toBe(false);
    expect(result.conditions.listeningCheck).toBe('not_defined');
    expect(result.conditions.boss).toBe(true);
    expect(result.conditions.knownShare.ok).toBe(true);
  });
});

describe('mapPieces', () => {
  it('gives one piece for each complete main quest', () => {
    expect(mapPieces(READY, [])).toEqual({ earned: 0, total: 3, complete: false });
    expect(mapPieces(READY, done('z1.p', 'z1.q1', 'z1.c1'))).toEqual({
      earned: 1,
      total: 3,
      complete: false,
    });
    expect(mapPieces(READY, done('z1.q1', 'z1.q2', 'z1.listen'))).toEqual({
      earned: 3,
      total: 3,
      complete: true,
    });
  });

  it('a quest in progress gives no piece', () => {
    expect(mapPieces(READY, [progress('z1.q1', 'in_progress')]).earned).toBe(0);
  });

  it('a zone with no main quest is never complete', () => {
    expect(mapPieces(zone([entry('z1.p', 'prologue', [])]), done('z1.p')).complete).toBe(false);
  });
});

describe('with the real zone 1 file', () => {
  const zone1 = ZoneFileSchema.parse(zone1Json);
  const prologue = zone1.quests.find((q) => q.kind === 'prologue');
  const firstMain = zone1.quests.find((q) => q.kind === 'main');

  it('starts with the prologue', () => {
    expect(prologue).toBeDefined();
    expect(nextQuest(zone1, [])?.id).toBe(prologue?.id);
  });

  it('the first main quest needs the prologue', () => {
    expect(firstMain).toBeDefined();
    expect(isQuestAvailable(firstMain!.id, zone1, [])).toBe(false);
  });

  it('planned quests are closed, also with all quests complete', () => {
    const everything = zone1.quests.map((q) => progress(q.id));
    for (const q of zone1.quests.filter((x) => x.status === 'planned')) {
      expect(isQuestAvailable(q.id, zone1, everything)).toBe(false);
    }
  });

  it('the next zone is closed for a new player', () => {
    const result = canOpenNextZone(zone1, [], [], ['z1.la-mesa'], NOW);
    expect(result.open).toBe(false);
    expect(result.conditions.knownShare.needed).toBe(zone1.unlock.minKnownShare);
  });
});
