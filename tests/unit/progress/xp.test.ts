import { describe, expect, it } from 'vitest';
import { getContent } from '@/content';
import type { QuestProgress, SessionRecord } from '@/engine/contracts';
import {
  levelView,
  MAX_MINUTES,
  questsXp,
  questXp,
  sessionMinutes,
  sessionXp,
  sessionsXp,
  sumXp,
  XP,
  xpForLevel,
  type QuestKind,
} from '@/progress/xp';

const session = (patch: Partial<SessionRecord> = {}): SessionRecord => ({
  id: 's',
  startedAt: '2026-12-24T10:00:00.000Z',
  endedAt: '2026-12-24T10:08:30.000Z',
  newWords: 10,
  reviewedWords: 5,
  accuracy: 0.8,
  ...patch,
});
const quest = (questId: string, patch: Partial<QuestProgress> = {}): QuestProgress => ({
  questId,
  status: 'completed',
  bestAccuracy: 0.8,
  completedAt: '2026-12-24T10:00:00.000Z',
  updatedAt: '2026-12-24T10:00:00.000Z',
  ...patch,
});
const kinds = new Map<string, QuestKind>(
  getContent().bundle.zones.flatMap((z) =>
    (z.zone?.data.quests ?? []).map((q): [string, QuestKind] => [q.id, q.kind]),
  ),
);

describe('XP of a session', () => {
  it('counts full minutes, words and the end', () => {
    expect(sessionXp(session())).toEqual({ time: 16, words: 40, finish: 15 });
    expect(sessionXp(session({ accuracy: 0.9 })).finish).toBe(20);
  });

  it('counts only the time of a session that the player left', () => {
    const left = session({ newWords: 0, reviewedWords: 0, accuracy: null });
    expect(sumXp(sessionXp(left))).toBe(8 * XP.minute);
  });

  it('does not count a game that stays open, an open session, or a wrong clock', () => {
    expect(sessionMinutes(session({ endedAt: '2026-12-25T10:00:00.000Z' }))).toBe(MAX_MINUTES);
    expect(sessionMinutes(session({ endedAt: null }))).toBe(0);
    expect(sessionMinutes(session({ endedAt: '2026-12-24T09:00:00.000Z' }))).toBe(0);
    expect(sessionMinutes(session({ endedAt: 'damaged' }))).toBe(0);
  });
});

describe('XP of a quest', () => {
  it('counts one time, by the kind of quest', () => {
    expect(questXp(quest('z1.boss-fiesta'), kinds)).toEqual({ quest: 250, star: 0 });
    expect(questXp(quest('z1.q1-plaza', { bestAccuracy: 0.95 }), kinds)).toEqual({
      quest: 100,
      star: 25,
    });
    expect(questXp(quest('z1.q1-plaza', { status: 'in_progress' }), kinds)).toEqual({});
  });

  it('still counts a quest that this version does not know', () => {
    expect(sumXp(questXp(quest('z99.q1-new'), kinds))).toBe(XP.quest.side);
  });
});

describe('levels', () => {
  it('starts at level 1 with nothing', () => {
    expect(levelView(0)).toEqual({ level: 1, xp: 0, into: 0, needed: 100 });
  });

  it('changes exactly at the limit, and each level needs more', () => {
    for (let level = 2; level < 80; level += 1) {
      const limit = xpForLevel(level);
      expect(levelView(limit).level).toBe(level);
      expect(levelView(limit - 1).level).toBe(level - 1);
      expect(xpForLevel(level + 1) - limit).toBeGreaterThan(limit - xpForLevel(level - 1));
    }
  });

  it('gives the first new level after the first quest', () => {
    const xp =
      questsXp([quest('z1.p-llegada')], kinds) +
      sessionsXp([session({ newWords: 8, reviewedWords: 0 })]);
    expect(levelView(xp).level).toBe(2);
  });

  it('leaves levels for later when every quest of the game is complete', () => {
    const rows = [...kinds.keys()].map((id) => quest(id, { bestAccuracy: 0.95 }));
    const { level } = levelView(questsXp(rows, kinds) + sessionsXp(rows.map(() => session())));
    expect(level).toBeGreaterThan(20);
    // About 660 quests, most of them word packs (30 XP each, short and optional).
    expect(level).toBeLessThan(100);
  });
});
