import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanupDbs, freshDb } from '../services/syncTestKit';
import { createLearnerRepo } from '@/store/learnerRepo';
import { resetGameStore, useGameStore } from '@/store/gameStore';
import type { QuestRunState } from '@/engine/questRunner';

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
