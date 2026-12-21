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
  setUser: (user: AuthUser | null) => void;
  /** The player chose to play without an account, or Supabase is not set up. */
  playLocal: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  setUser: (user) =>
    set((state) => ({
      user,
      status: user ? 'signedIn' : state.status === 'local' ? 'local' : 'signedOut',
    })),
  playLocal: () => set({ status: 'local', user: null }),
}));
