import { useEffect } from 'react';
import { SetupCheck } from '@/app/SetupCheck';
import { GameCanvas } from '@/scenes/GameCanvas';
import { getCurrentUser, onAuthChange } from '@/services/auth';
import { isSupabaseConfigured } from '@/services/supabase';
import { useAuthStore } from '@/store/authStore';

export function App() {
  const setUser = useAuthStore((s) => s.setUser);
  const playLocal = useAuthStore((s) => s.playLocal);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      playLocal();
      return;
    }
    let active = true;
    void getCurrentUser().then((user) => {
      if (active) setUser(user);
    });
    const unsubscribe = onAuthChange((user) => setUser(user));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [setUser, playLocal]);

  return (
    <div className="app">
      <GameCanvas />
      <main className="overlay">
        <SetupCheck />
      </main>
    </div>
  );
}
