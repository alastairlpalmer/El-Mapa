/**
 * Login with email and password (owner decision 2, 2026-12-23).
 * New accounts: the game asks the server if sign-ups are open (`signUpOpen`).
 * The owner opens and closes them in the Supabase dashboard. No code change is needed.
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
const NO_EMAIL = 'Please enter your email address.';
const SHORT_PASSWORD = 'Use 8 characters or more for the password.';

function isEmail(address: string): boolean {
  return /^\S+@\S+\.\S+$/.test(address);
}

/** Where the links in the emails come back to: the address of this game. */
function homeUrl(): string {
  return `${window.location.origin}/`;
}

/** The part after # when the page opened. Supabase removes it later. */
const OPENED_WITH = typeof window === 'undefined' ? '' : window.location.hash;

/** True when the page opened from the "new password" email. */
export const openedForRecovery = /[#&]type=recovery(&|$)/.test(OPENED_WITH);

/** True when the page opened from an email link that is too old, or that was used before. */
export const openedWithOldLink = /[#&]error_code=otp_expired(&|$)/.test(OPENED_WITH);

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? null };
}

/** The shortest password that the game accepts. The server can ask for more. */
export const PASSWORD_MIN_LENGTH = 8;

function messageFor(error: AuthError): string {
  switch (error.code) {
    case 'weak_password':
      return 'This password is too easy to guess. Use a longer one.';
    case 'same_password':
      return 'This is your old password. Choose a different one.';
    case 'user_already_exists':
    case 'email_exists':
      return 'There is already an account with this email. Log in instead.';
    case 'signup_disabled':
      return 'New accounts are closed at the moment. You can play on this device.';
    case 'email_not_confirmed':
      return 'Open the email that we sent you and select the link. Then log in.';
    case 'email_address_invalid':
      return 'This email address does not work. Check it and try again.';
    case 'email_address_not_authorized':
      return 'We cannot send emails to this address at the moment. Try again later.';
    case 'over_email_send_rate_limit':
      return 'Too many emails were sent. Wait one hour, then try again.';
    case 'session_not_found':
    case 'session_expired':
      return 'The link is too old. Ask for a new one.';
    default:
  }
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
  if (!isEmail(address)) return { ok: false, message: NO_EMAIL };
  if (password === '') return { ok: false, message: 'Please enter your password.' };
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };

  try {
    const { error } = await supabase.auth.signInWithPassword({ email: address, password });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/**
 * True when the server accepts new accounts. False when it does not, or when it
 * does not answer: the login form then has no "Create an account".
 */
export async function signUpOpen(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) },
    });
    if (!response.ok) return false;
    const settings = (await response.json()) as { disable_signup?: unknown };
    return settings.disable_signup === false;
  } catch {
    return false;
  }
}

export type SignUpResult = { ok: true; confirmEmail: boolean } | { ok: false; message: string };

/** Makes a new account. `confirmEmail`: the player must select the link in an email first. */
export async function signUp(email: string, password: string): Promise<SignUpResult> {
  const address = email.trim();
  if (!isEmail(address)) return { ok: false, message: NO_EMAIL };
  if (password.length < PASSWORD_MIN_LENGTH) return { ok: false, message: SHORT_PASSWORD };
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };
  try {
    const { data, error } = await supabase.auth.signUp({
      email: address,
      password,
      options: { emailRedirectTo: homeUrl() },
    });
    if (error) return { ok: false, message: messageFor(error) };
    return { ok: true, confirmEmail: data.session === null };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/** Sends an email with a link to set a new password. */
export async function sendPasswordReset(email: string): Promise<AuthResult> {
  const address = email.trim();
  if (!isEmail(address)) return { ok: false, message: NO_EMAIL };
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: homeUrl(),
    });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/** Sets a new password for the player who came back from the email link. */
export async function setNewPassword(password: string): Promise<AuthResult> {
  if (password.length < PASSWORD_MIN_LENGTH) return { ok: false, message: SHORT_PASSWORD };
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };
  try {
    const { error } = await supabase.auth.updateUser({ password });
    return error ? { ok: false, message: messageFor(error) } : { ok: true };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

/**
 * Deletes the account and all its data on the server. It cannot be undone.
 * The password is checked first, so an open computer is not enough.
 */
export async function deleteAccount(email: string, password: string): Promise<AuthResult> {
  const checked = await signInWithPassword(email, password);
  if (!checked.ok) return checked;
  if (!supabase) return { ok: false, message: NOT_CONFIGURED };
  try {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return { ok: false, message: 'The account is not deleted. Please try again.' };
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
  // The login on this device is no longer valid. The server may answer with an error here.
  await signOut();
  return { ok: true };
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
export function onAuthChange(
  callback: (user: AuthUser | null) => void,
  /** The player came back from the "new password" email. */
  onRecovery?: () => void,
): () => void {
  if (!supabase) return () => {};

  let lastKey: string | undefined;
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') onRecovery?.();
    const user = toAuthUser(session?.user);
    // Token refreshes fire the event again. Tell the app only about real changes.
    const key = user ? `${user.id}|${user.email ?? ''}` : '';
    if (key === lastKey) return;
    lastKey = key;
    callback(user);
  });
  return () => data.subscription.unsubscribe();
}
