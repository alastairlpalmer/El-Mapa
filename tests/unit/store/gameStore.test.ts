import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanupDbs, freshDb } from '../services/syncTestKit';
import { createLearnerRepo } from '@/store/learnerRepo';
import { resetGameStore, useGameStore } from '@/store/gameStore';
import { requireContent } from '@/content';
import type { Quest } from '@/content/schema';
import {
  createQuestRun,
  questReducer,
  type QuestContext,
  type QuestRunState,
} from '@/engine/questRunner';

beforeEach(resetGameStore);
afterEach(() => {
  resetGameStore();
  return cleanupDbs();
});

describe('the saved place in a quest', () => {
  it('fast play makes few writes, and the newest place is saved', async () => {
    const repo = createLearnerRepo(freshDb('store'));
    const saveProfile = vi.spyOn(repo, 'saveProfile');
    const store = useGameStore.getState();
    await store.init({ repo });
    await store.startQuest();
    await store.flush();
    saveProfile.mockClear();
    for (let i = 0; i < 4; i += 1) store.dispatch({ type: 'toggle_english' });
    const shown = useGameStore.getState().profile?.settings.resume?.runState as QuestRunState;
    await store.flush();

    expect(saveProfile).toHaveBeenCalledTimes(1);
    const saved = (await repo.getProfile()).settings.resume;
    expect(saved?.runState).toEqual(shown);
    expect(useGameStore.getState().canResume).toBe(true);
  });
});

describe('the recall round in a quest', () => {
  async function start(questId: string, makeOld: boolean) {
    const repo = createLearnerRepo(freshDb('recall'));
    const store = useGameStore.getState();
    await store.init({ repo });
    if (makeOld) {
      const quest = requireContent()
        .bundle.zones.flatMap((z) => z.quests)
        .find((q) => q.data.id === questId)?.data as Quest;
      const words = requireContent().bundle.zones.flatMap((z) => z.words?.data.words ?? []);
      const ctx: QuestContext = {
        quest,
        words: new Map(words.map((w) => [w.id, w])),
        letters: new Map(),
        checkAnswer: () => ({ verdict: 'correct' as const, expected: '' }),
      };
      let run = createQuestRun(ctx, { playerName: 'Alex', addressForm: 'm' }).state;
      run = questReducer(run, { type: 'continue' }, ctx).state;
      await repo.saveProfile({ settings: { resume: { questId, runState: run } } });
      await store.reload();
    }
    await store.startQuest(questId);
    return useGameStore.getState().profile?.settings.resume?.runState as QuestRunState;
  }

  it('a new run has the round', async () => {
    const run = await start('z1.q1-plaza', false);
    const quest = requireContent().bundle.zones[0]?.quests.find((q) => q.data.id === run.questId);
    expect(run.plan.length).toBeGreaterThan(quest?.data.steps.length ?? Infinity);
  });

  it('a run from before the round existed goes on at its place', async () => {
    const run = await start('z1.q1-plaza', true);
    const quest = requireContent().bundle.zones[0]?.quests.find((q) => q.data.id === run.questId);
    expect(run.pos).toBe(1);
    expect(run.plan.length).toBe(quest?.data.steps.length);
  });
});
