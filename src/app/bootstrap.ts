/**
 * Starts the services one time: local save, sync, login state, game store.
 * Call `bootstrap()` from the app shell before the first screen.
 */
import { getCurrentUser, onAuthChange } from '@/services/auth';
import { getTtsSupport } from '@/services/tts';
import { supabase } from '@/services/supabase';
import { createSyncService } from '@/services/sync';
import { createSupabaseRemote } from '@/services/syncRemote';
import { useAuthStore } from '@/store/authStore';
import { db } from '@/store/db';
import { useGameStore } from '@/store/gameStore';
import { createLearnerRepo } from '@/store/learnerRepo';

export const repo = createLearnerRepo(db);

export const sync = createSyncService({
  db,
  client: supabase ? createSupabaseRemote(supabase) : null,
  getUserId: () => useAuthStore.getState().user?.id ?? null,
  // Sync changed the local copy (for example after login on a second device).
  onLocalChange: () => void useGameStore.getState().reload(),
});

let started: Promise<void> | null = null;

export function bootstrap(): Promise<void> {
  started ??= (async () => {
    const auth = useAuthStore.getState();
    if (supabase) {
      auth.setUser(await getCurrentUser());
      onAuthChange((user) => {
        useAuthStore.getState().setUser(user);
        void sync.syncNow();
      });
    } else {
      auth.playLocal();
    }
    // With no Spanish voice, the listening tasks show their text (plan: "Speech: important limits").
    void getTtsSupport().then((support) => useGameStore.getState().setVoice(support === 'ready'));
    await useGameStore.getState().init({ repo });
    sync.start();
  })();
  return started;
}
