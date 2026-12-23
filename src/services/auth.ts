/**
 * Login with email and password (owner decision 2, 2026-12-23).
 * No emails, no links, no sign-up: the owner makes the one account in the
 * Supabase dashboard, and new sign-ups are off.
 *
 * Every function is safe to call when Supabase is not configured: the game
 * then behaves as "nobody is logged in".
 */
import type { AuthError, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string | null;
}

export type AuthResult = { ok: true } | { ok: false; message: string };

const NOT_CONFIGURED = 'Login is not set up yet. Your progress is saved on this device only.';
const NO_CONNECTION = 'No connection. Check your internet and try again.';
const GENERIC_ERROR = 'Something went wrong. Please try again.';

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? null };
}

function messageFor(error: AuthError): string {
  if (error.code === 'invalid_credentials' || error.status === 400) {
    return 'The email or the password is not right. Check them and try again.';
  }
  if (error.status === 429 || error.code === 'over_request_rate_limit') {
    return 'Too many tries. Wait a minute, then try again.';
  }
  if (error.code === 'user_banned') return 'This account is blocked.';
  // `status` is missing (or 0) when the request did not reach the server.
  if (error.name === 'AuthRetryableFetchError' || !error.status) return NO_CONNECTION;
  return GENERIC_ERROR;
}

/** Logs in on this device. The device remembers the login until "Log out". */
export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const address = email.trim();
  if (!/^\S+@\S+\.\S+$/.test(address)) {
    return { ok: false, message: 'Please enter your email address.' };
  }
  if (password === '') return { ok: false, message: 'Please enter your password.' };
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };

  try {
    const { error } = await supabase.auth.signInWithPassword({ email: address, password });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/** Logs out on this device only. Progress in the local copy is not touched. */
export async function signOut(): Promise<AuthResult> {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: GENERIC_ERROR };
  }
}

/**
 * The logged-in user, or `null`.
 * Reads the session saved in the browser, so it also works offline.
 * (The database checks the real token on every request. This value is for the UI.)
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return toAuthUser(data.session?.user);
  } catch {
    return null;
  }
}

/**
 * Calls `callback` now-ish with the current user, and again at each login or logout.
 * Returns a function that stops the calls.
 */
export function onAuthChange(callback: (user: AuthUser | null) => void): () => void {
  if (!supabase) return () => {};

  let lastKey: string | undefined;
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = toAuthUser(session?.user);
    // Token refreshes fire the event again. Tell the app only about real changes.
    const key = user ? `${user.id}|${user.email ?? ''}` : '';
    if (key === lastKey) return;
    lastKey = key;
    callback(user);
  });
  return () => data.subscription.unsubscribe();
}
