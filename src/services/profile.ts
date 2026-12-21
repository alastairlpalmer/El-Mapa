/**
 * The player's row in the `profiles` table.
 *
 * Phase 0 proof that "a test row saves to Supabase". Expected problems (no
 * backend, not logged in, no connection) come back as result objects. These
 * functions do not throw.
 */
import type { Tables } from '../types/database';
import { supabase } from './supabase';

export type AddressForm = 'm' | 'f';

export interface Profile {
  id: string;
  /** `null` until the player has chosen a name. */
  playerName: string | null;
  /** `null` until the player has chosen. */
  addressForm: AddressForm | null;
  /** ISO time of the last change (set by the device that made it). */
  updatedAt: string;
}

export type ProfileErrorReason =
  | 'not_configured' // no Supabase: the game is in local mode
  | 'not_signed_in'
  | 'invalid_input'
  | 'offline'
  | 'error';

export interface ProfileFailure {
  ok: false;
  reason: ProfileErrorReason;
  message: string;
}

export type SaveProfileResult =
  | {
      ok: true;
      /** The row that is now in the database. */
      profile: Profile;
      /**
       * True when the database already held a newer row (saved later on another
       * device). The database kept that row; `profile` is that newer row.
       */
      serverWasNewer: boolean;
    }
  | ProfileFailure;

export type LoadProfileResult = { ok: true; profile: Profile | null } | ProfileFailure;

export const PLAYER_NAME_MAX_LENGTH = 40;

const PROFILE_COLUMNS = 'id, player_name, address_form, updated_at';
type ProfileRow = Pick<Tables<'profiles'>, 'id' | 'player_name' | 'address_form' | 'updated_at'>;

const MESSAGES: Record<ProfileErrorReason, string> = {
  not_configured: 'Online saving is not set up. Your progress is saved on this device only.',
  not_signed_in: 'Log in to save your progress online.',
  invalid_input: `Please enter a name (1 to ${PLAYER_NAME_MAX_LENGTH} letters).`,
  offline: 'No connection. Your progress is saved on this device.',
  error: 'Could not reach the save server. Please try again.',
};

function fail(reason: ProfileErrorReason): ProfileFailure {
  return { ok: false, reason, message: MESSAGES[reason] };
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    playerName: row.player_name,
    addressForm: row.address_form === 'm' || row.address_form === 'f' ? row.address_form : null,
    updatedAt: row.updated_at,
  };
}

function isOffline(error?: { message?: string } | null): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return /failed to fetch|network|load failed/i.test(error?.message ?? '');
}

/** The id of the logged-in user, from the session saved in the browser. */
async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Saves the player's name and form of address.
 *
 * Sends `updated_at` from this device's clock. The database keeps the row with
 * the newer `updated_at` (see the migration), so an old save from another
 * device cannot overwrite a newer one.
 */
export async function saveProfile(input: {
  playerName: string;
  addressForm: AddressForm;
}): Promise<SaveProfileResult> {
  if (!supabase) return fail('not_configured');

  const playerName = input.playerName.trim();
  if (
    playerName.length < 1 ||
    playerName.length > PLAYER_NAME_MAX_LENGTH ||
    (input.addressForm !== 'm' && input.addressForm !== 'f')
  ) {
    return fail('invalid_input');
  }

  try {
    const userId = await currentUserId();
    if (userId === null) return fail('not_signed_in');

    const updatedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          player_name: playerName,
          address_form: input.addressForm,
          updated_at: updatedAt,
        },
        { onConflict: 'id' },
      )
      .select(PROFILE_COLUMNS)
      .single();

    if (error || !data) return fail(isOffline(error) ? 'offline' : 'error');

    return {
      ok: true,
      profile: toProfile(data),
      serverWasNewer: Date.parse(data.updated_at) > Date.parse(updatedAt),
    };
  } catch (error) {
    return fail(isOffline(error instanceof Error ? error : null) ? 'offline' : 'error');
  }
}

/** Reads the player's profile. `profile` is `null` when no row exists yet. */
export async function loadProfile(): Promise<LoadProfileResult> {
  if (!supabase) return fail('not_configured');

  try {
    const userId = await currentUserId();
    if (userId === null) return fail('not_signed_in');

    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (error) return fail(isOffline(error) ? 'offline' : 'error');
    return { ok: true, profile: data ? toProfile(data) : null };
  } catch (error) {
    return fail(isOffline(error instanceof Error ? error : null) ? 'offline' : 'error');
  }
}
