import { create } from 'zustand';

export interface AuthUser {
  id: string;
  email: string | null;
}

/** `loading`: the first session check is not complete. */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'local';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** The player came back from the "new password" email and must choose one now. */
  recovery: boolean;
  setRecovery: (recovery: boolean) => void;
  setUser: (user: AuthUser | null) => void;
  /** The player chose to play without an account, or Supabase is not set up. */
  playLocal: () => void;
}

/** Remembers "Play on this device only", so the email step does not come back at each visit. */
const LOCAL_KEY = 'elmapa.playLocal';

function remembered(): boolean {
  try {
    return globalThis.localStorage?.getItem(LOCAL_KEY) === '1';
  } catch {
    return false;
  }
}

function remember(on: boolean): void {
  try {
    if (on) globalThis.localStorage?.setItem(LOCAL_KEY, '1');
    else globalThis.localStorage?.removeItem(LOCAL_KEY);
  } catch {
    // Private mode: the choice is asked again next time. Not a problem.
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  recovery: false,
  setRecovery: (recovery) => set({ recovery }),
  setUser: (user) => {
    if (user) remember(false);
    set((state) => ({
      user,
      status: user ? 'signedIn' : state.status === 'local' || remembered() ? 'local' : 'signedOut',
    }));
  },
  playLocal: () => {
    remember(true);
    set({ status: 'local', user: null });
  },
}));
