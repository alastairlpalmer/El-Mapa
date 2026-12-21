/**
 * The one Supabase client for the browser.
 *
 * The game is local-first: it must run with no backend at all. When the two
 * environment variables are missing, `supabase` is `null` and
 * `isSupabaseConfigured` is `false`. Every caller must handle that case.
 *
 * Only the publishable key (`sb_publishable_...`) may be used here. It is safe
 * in browser code because Row Level Security protects every table. A secret
 * key must never reach this file.
 */
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

export type AppSupabaseClient = SupabaseClient<Database>;

function readEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** True for keys that must never be in browser code. */
function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  // Legacy JWT keys: the payload names the role.
  const payload = key.split('.')[1];
  if (!key.startsWith('eyJ') || payload === undefined) return false;
  try {
    return atob(payload.replace(/-/g, '+').replace(/_/g, '/')).includes('service_role');
  } catch {
    return false;
  }
}

function createBrowserClient(): AppSupabaseClient | null {
  const url = readEnv(import.meta.env.VITE_SUPABASE_URL);
  const key = readEnv(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  if (url === '' || key === '') return null;

  if (isSecretKey(key)) {
    console.error(
      'VITE_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key (sb_publishable_...). Supabase is turned off.',
    );
    return null;
  }

  try {
    return createClient<Database>(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Reads the login tokens from the URL when the player returns from the magic link.
        detectSessionInUrl: true,
      },
    });
  } catch (error) {
    // For example: VITE_SUPABASE_URL is not a valid URL. The game still runs locally.
    console.error('Supabase could not start. The game runs in local mode.', error);
    return null;
  }
}

/** The Supabase client, or `null` when the game runs without a backend. */
export const supabase: AppSupabaseClient | null = createBrowserClient();

/** False when the environment variables are missing: the game runs local-only. */
export const isSupabaseConfigured: boolean = supabase !== null;
