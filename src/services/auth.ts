/**
 * Login with email (no password): the email holds a 6-digit code and a link.
 * The code works on any device (owner decision 2026-12-23).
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
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return 'Too many emails. Wait a minute, then try again.';
  }
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return 'This email address does not look right.';
  }
  if (error.code === 'signup_disabled') {
    return 'New accounts are closed at the moment.';
  }
  // `status` is missing (or 0) when the request did not reach the server.
  if (error.name === 'AuthRetryableFetchError' || !error.status) return NO_CONNECTION;
  return GENERIC_ERROR;
}

/** Sends the login email. The link brings the player back to this site. */
export async function signInWithMagicLink(email: string): Promise<AuthResult> {
  const address = email.trim();
  if (!/^\S+@\S+\.\S+$/.test(address)) {
    return { ok: false, message: 'Please enter your email address.' };
  }
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: window.location.origin, shouldCreateUser: true },
    });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/** Sends the login email with the code. Same call as the magic link. */
export const sendLoginCode = signInWithMagicLink;

/** The length of the code in the login email (Supabase setting "Email OTP length"). */
export const LOGIN_CODE_LENGTH = 6;

/** Checks the code from the email. On success the player is logged in on this device. */
export async function verifyLoginCode(email: string, code: string): Promise<AuthResult> {
  const address = email.trim();
  const token = code.replace(/\s+/g, '');
  if (!/^\d+$/.test(token) || token.length !== LOGIN_CODE_LENGTH) {
    return { ok: false, message: `Type the ${LOGIN_CODE_LENGTH} numbers from the email.` };
  }
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };
  try {
    const { error } = await supabase.auth.verifyOtp({ email: address, token, type: 'email' });
    if (!error) return { ok: true };
    if (error.code === 'otp_expired' || error.status === 403) {
      return {
        ok: false,
        message: 'This code is not right or is too old. Check it, or send a new one.',
      };
    }
    return { ok: false, message: messageFor(error) };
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
