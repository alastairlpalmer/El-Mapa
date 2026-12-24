import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanupDbs, freshDb } from '../services/syncTestKit';
import { createLearnerRepo } from '@/store/learnerRepo';
import { resetGameStore, useGameStore } from '@/store/gameStore';
import { DEFAULT_LOOK } from '@/player/look';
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

describe('the player', () => {
  it('saves the name, the form and the character, and keeps the other settings', async () => {
    const repo = createLearnerRepo(freshDb('player'));
    const store = useGameStore.getState();
    await store.init({ repo });
    await store.saveSettings({ zone: 2, newWordsPerDay: 20 });
    await store.savePlayer({ playerName: '  Alex ', addressForm: 'f', character: DEFAULT_LOOK });
    const saved = await repo.getProfile();
    expect(saved).toMatchObject({ playerName: 'Alex', addressForm: 'f' });
    expect(saved.settings).toMatchObject({ character: DEFAULT_LOOK, zone: 2, newWordsPerDay: 20 });
    expect(useGameStore.getState().profile?.settings.character).toEqual(DEFAULT_LOOK);
  });

  it('an empty name changes nothing', async () => {
    const repo = createLearnerRepo(freshDb('player-empty'));
    const store = useGameStore.getState();
    await store.init({ repo });
    await store.savePlayer({ playerName: 'Alex' });
    await store.savePlayer({ playerName: '   ' });
    expect((await repo.getProfile()).playerName).toBe('Alex');
  });

  it.each(['open', 'saved'])(
    'a quest that is %s uses the new form and keeps its place',
    async (when) => {
      const repo = createLearnerRepo(freshDb(`player-run-${when}`));
      const store = useGameStore.getState();
      await store.init({ repo });
      await store.savePlayer({ playerName: 'Alex', addressForm: 'm' });
      await store.startQuest('z1.q1-plaza');
      for (let i = 0; i < 2; i += 1) store.dispatch({ type: 'continue' });
      const before = useGameStore.getState().profile?.settings.resume?.runState as QuestRunState;
      if (when === 'saved') store.leaveQuest();
      await store.savePlayer({ playerName: 'Sam', addressForm: 'f' });
      const saved = (await repo.getProfile()).settings.resume?.runState as QuestRunState;
      expect(saved).toEqual({ ...before, playerName: 'Sam', addressForm: 'f' });
      await store.startQuest();
      const now = useGameStore.getState().profile?.settings.resume?.runState as QuestRunState;
      expect(now).toMatchObject({ pos: before.pos, playerName: 'Sam', addressForm: 'f' });
    },
  );
});
