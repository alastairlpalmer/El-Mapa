import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const single = vi.fn();
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const selectAfterUpsert = vi.fn(() => ({ single }));
  const upsert = vi.fn(() => ({ select: selectAfterUpsert }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ upsert, select }));
  const getSession = vi.fn();
  const client = { from, auth: { getSession } };
  return {
    single,
    maybeSingle,
    eq,
    selectAfterUpsert,
    upsert,
    select,
    from,
    getSession,
    client,
    holder: { client: null as typeof client | null },
  };
});

vi.mock('../../../src/services/supabase', () => ({
  get supabase() {
    return mocks.holder.client;
  },
  get isSupabaseConfigured() {
    return mocks.holder.client !== null;
  },
}));

import { loadProfile, saveProfile } from '../../../src/services/profile';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-21T10:00:00.000Z');

function signedIn() {
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: USER_ID } } }, error: null });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  mocks.holder.client = mocks.client;
  signedIn();
  return () => vi.useRealTimers();
});

describe('profile when Supabase is not configured', () => {
  beforeEach(() => {
    mocks.holder.client = null;
  });

  it('saveProfile returns not_configured and does not throw', async () => {
    const result = await saveProfile({ playerName: 'Ana', addressForm: 'f' });
    expect(result).toMatchObject({ ok: false, reason: 'not_configured' });
  });

  it('loadProfile returns not_configured and does not throw', async () => {
    const result = await loadProfile();
    expect(result).toMatchObject({ ok: false, reason: 'not_configured' });
    if (!result.ok) expect(result.message.length).toBeGreaterThan(0);
  });
});

describe('saveProfile', () => {
  it('upserts the current user row with a client updated_at', async () => {
    mocks.single.mockResolvedValue({
      data: {
        id: USER_ID,
        player_name: 'Ana',
        address_form: 'f',
        // Postgres returns the same instant in its own text format.
        updated_at: '2026-12-21T10:00:00+00:00',
      },
      error: null,
    });

    const result = await saveProfile({ playerName: '  Ana ', addressForm: 'f' });

    expect(mocks.from).toHaveBeenCalledWith('profiles');
    expect(mocks.upsert).toHaveBeenCalledWith(
      { id: USER_ID, player_name: 'Ana', address_form: 'f', updated_at: NOW.toISOString() },
      { onConflict: 'id' },
    );
    expect(result).toEqual({
      ok: true,
      serverWasNewer: false,
      profile: {
        id: USER_ID,
        playerName: 'Ana',
        addressForm: 'f',
        updatedAt: '2026-12-21T10:00:00+00:00',
      },
    });
  });

  it('does not send the settings column, so it cannot wipe saved settings', async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: 'x' } });
    await saveProfile({ playerName: 'Ana', addressForm: 'f' });
    const payload = mocks.upsert.mock.calls[0]?.[0 as never] as Record<string, unknown> | undefined;
    expect(payload).toBeDefined();
    expect(payload).not.toHaveProperty('settings');
    expect(payload).not.toHaveProperty('created_at');
  });

  it('reports when the database kept a newer row from another device', async () => {
    mocks.single.mockResolvedValue({
      data: {
        id: USER_ID,
        player_name: 'Anita',
        address_form: 'f',
        updated_at: '2026-12-21T10:05:00+00:00',
      },
      error: null,
    });
    const result = await saveProfile({ playerName: 'Ana', addressForm: 'f' });
    expect(result).toMatchObject({
      ok: true,
      serverWasNewer: true,
      profile: { playerName: 'Anita' },
    });
  });

  it('rejects an empty or too long name, or a wrong form of address, before any request', async () => {
    const bad = [
      { playerName: '   ', addressForm: 'f' as const },
      { playerName: 'x'.repeat(41), addressForm: 'm' as const },
      { playerName: 'Ana', addressForm: 'x' as unknown as 'm' },
    ];
    for (const input of bad) {
      expect(await saveProfile(input)).toMatchObject({ ok: false, reason: 'invalid_input' });
    }
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('returns not_signed_in when there is no session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    const result = await saveProfile({ playerName: 'Ana', addressForm: 'm' });
    expect(result).toMatchObject({ ok: false, reason: 'not_signed_in' });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it('returns an error result (no throw) when the database refuses', async () => {
    mocks.single.mockResolvedValue({
      data: null,
      error: { code: '42501', message: 'new row violates row-level security policy' },
    });
    const result = await saveProfile({ playerName: 'Ana', addressForm: 'm' });
    expect(result).toMatchObject({ ok: false, reason: 'error' });
    if (!result.ok) expect(result.message).not.toContain('row-level');
  });

  it('returns offline when the request cannot leave the device', async () => {
    mocks.single.mockResolvedValue({
      data: null,
      error: { message: 'TypeError: Failed to fetch' },
    });
    expect(await saveProfile({ playerName: 'Ana', addressForm: 'm' })).toMatchObject({
      ok: false,
      reason: 'offline',
    });

    mocks.single.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await saveProfile({ playerName: 'Ana', addressForm: 'm' })).toMatchObject({
      ok: false,
      reason: 'offline',
    });
  });
});

describe('loadProfile', () => {
  it('reads only the current user row', async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        id: USER_ID,
        player_name: 'Ana',
        address_form: 'm',
        updated_at: '2026-12-21T09:00:00+00:00',
      },
      error: null,
    });
    const result = await loadProfile();
    expect(mocks.from).toHaveBeenCalledWith('profiles');
    expect(mocks.eq).toHaveBeenCalledWith('id', USER_ID);
    expect(result).toEqual({
      ok: true,
      profile: {
        id: USER_ID,
        playerName: 'Ana',
        addressForm: 'm',
        updatedAt: '2026-12-21T09:00:00+00:00',
      },
    });
  });

  it('maps a fresh, empty profile row to nulls', async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        id: USER_ID,
        player_name: null,
        address_form: null,
        updated_at: '1970-01-01T00:00:00+00:00',
      },
      error: null,
    });
    expect(await loadProfile()).toMatchObject({
      ok: true,
      profile: { playerName: null, addressForm: null },
    });
  });

  it('returns profile null when no row exists', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await loadProfile()).toEqual({ ok: true, profile: null });
  });

  it('returns not_signed_in when there is no session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    expect(await loadProfile()).toMatchObject({ ok: false, reason: 'not_signed_in' });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('returns an error result (no throw) on a database error or a crash', async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: { code: 'PGRST301', message: 'JWT expired' },
    });
    expect(await loadProfile()).toMatchObject({ ok: false, reason: 'error' });
    mocks.maybeSingle.mockRejectedValue(new Error('boom'));
    expect(await loadProfile()).toMatchObject({ ok: false, reason: 'error' });
  });
});
