/**
 * Starts the services one time: local save, sync, login state, game store.
 * Call `bootstrap()` from the app shell before the first screen.
 */
import { getCurrentUser, onAuthChange, openedForRecovery } from '@/services/auth';
import voiceFiles from '@/content/voiceFiles.json';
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
      // Only with a valid link: an old link gives no login.
      if (openedForRecovery && useAuthStore.getState().user) auth.setRecovery(true);
      onAuthChange(
        (user) => {
          useAuthStore.getState().setUser(user);
          void sync.syncNow();
        },
        () => useAuthStore.getState().setRecovery(true),
      );
    } else {
      auth.playLocal();
    }
    // The voice files play in every browser. With no files and no Spanish voice in the
    // browser, the listening tasks show their text (plan: "Speech: important limits").
    if (Object.keys(voiceFiles).length === 0) {
      void getTtsSupport().then((support) => useGameStore.getState().setVoice(support === 'ready'));
    }
    await useGameStore.getState().init({ repo });
    sync.start();
  })();
  return started;
}
