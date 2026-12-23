import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type AuthCallback = (
  event: string,
  session: { user: { id: string; email?: string } } | null,
) => void;

const mocks = vi.hoisted(() => {
  const auth = {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
  };
  const rpc = vi.fn();
  return { auth, rpc, holder: { client: null as { auth: typeof auth; rpc: typeof rpc } | null } };
});

vi.mock('../../../src/services/supabase', () => ({
  get supabase() {
    return mocks.holder.client;
  },
  get isSupabaseConfigured() {
    return mocks.holder.client !== null;
  },
}));

import {
  deleteAccount,
  getCurrentUser,
  onAuthChange,
  sendPasswordReset,
  setNewPassword,
  signInWithPassword,
  signOut,
  signUp,
  signUpOpen,
} from '../../../src/services/auth';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.holder.client = { auth: mocks.auth, rpc: mocks.rpc };
});

describe('auth when Supabase is not configured', () => {
  beforeEach(() => {
    mocks.holder.client = null;
  });

  it('signInWithPassword returns a clear message and does not throw', async () => {
    const result = await signInWithPassword('ana@example.com', 'secret');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/not set up/i);
  });

  it('signOut is a harmless no-op', async () => {
    await expect(signOut()).resolves.toEqual({ ok: true });
  });

  it('getCurrentUser returns null', async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('onAuthChange never calls back and returns a working unsubscribe', () => {
    const callback = vi.fn();
    const unsubscribe = onAuthChange(callback);
    expect(() => unsubscribe()).not.toThrow();
    expect(callback).not.toHaveBeenCalled();
  });
});

describe('signInWithPassword', () => {
  it('logs in with the email and password', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
    const result = await signInWithPassword('  ana@example.com ', 'secret pass');
    expect(result).toEqual({ ok: true });
    expect(mocks.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'secret pass',
    });
  });

  it('rejects a broken address or an empty password without a network call', async () => {
    for (const bad of ['', '   ', 'ana', 'ana@', 'ana@example']) {
      expect((await signInWithPassword(bad, 'secret')).ok).toBe(false);
    }
    expect((await signInWithPassword('ana@example.com', '')).ok).toBe(false);
    expect(mocks.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('says calmly that the email or password is not right', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { name: 'AuthApiError', status: 400, code: 'invalid_credentials', message: 'x' },
    });
    const result = await signInWithPassword('ana@example.com', 'wrong');
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/not right/i) });
  });

  it('explains the rate limit', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { name: 'AuthApiError', status: 429, code: 'over_request_rate_limit', message: 'x' },
    });
    const result = await signInWithPassword('ana@example.com', 'secret');
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/too many tries/i) });
  });

  it('reports "no connection" when the request does not reach the server', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' },
    });
    const first = await signInWithPassword('ana@example.com', 'secret');
    expect(first).toEqual({ ok: false, message: expect.stringMatching(/no connection/i) });

    mocks.auth.signInWithPassword.mockRejectedValue(new TypeError('Failed to fetch'));
    const second = await signInWithPassword('ana@example.com', 'secret');
    expect(second).toEqual({ ok: false, message: expect.stringMatching(/no connection/i) });
  });

  it('never shows the raw server error to the player', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: {
        name: 'AuthApiError',
        status: 500,
        code: 'unexpected_failure',
        message: 'pq: internal detail',
      },
    });
    const result = await signInWithPassword('ana@example.com', 'secret');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).not.toContain('pq:');
  });
});

describe('signUpOpen', () => {
  const answer = (body: unknown, ok = true) =>
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) }));
  afterEach(() => vi.unstubAllGlobals());

  it('is true only when the server says that sign-ups are open', async () => {
    answer({ disable_signup: false });
    await expect(signUpOpen()).resolves.toBe(true);
    answer({ disable_signup: true });
    await expect(signUpOpen()).resolves.toBe(false);
  });

  it('is false when the server does not answer, or answers something else', async () => {
    answer({});
    await expect(signUpOpen()).resolves.toBe(false);
    answer({ disable_signup: false }, false);
    await expect(signUpOpen()).resolves.toBe(false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(signUpOpen()).resolves.toBe(false);
  });
});

describe('signUp', () => {
  it('makes an account and says if an email must be confirmed', async () => {
    mocks.auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(signUp(' ana@example.com ', 'long password')).resolves.toEqual({
      ok: true,
      confirmEmail: false,
    });
    expect(mocks.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@example.com', password: 'long password' }),
    );
    mocks.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await expect(signUp('ana@example.com', 'long password')).resolves.toEqual({
      ok: true,
      confirmEmail: true,
    });
  });

  it('refuses a short password or a broken address without a network call', async () => {
    expect((await signUp('ana@example.com', '1234567')).ok).toBe(false);
    expect((await signUp('ana', 'long password')).ok).toBe(false);
    expect(mocks.auth.signUp).not.toHaveBeenCalled();
  });

  it.each([
    ['user_already_exists', 422, /already an account/i],
    ['signup_disabled', 422, /closed/i],
    ['weak_password', 422, /easy to guess/i],
    ['over_email_send_rate_limit', 429, /too many emails/i],
  ])('explains %s', async (code, status, text) => {
    mocks.auth.signUp.mockResolvedValue({
      data: { session: null },
      error: { name: 'AuthApiError', code, status, message: 'x' },
    });
    const result = await signUp('ana@example.com', 'long password');
    expect(result).toEqual({ ok: false, message: expect.stringMatching(text) });
  });
});

describe('a forgotten password', () => {
  it('sends the email, and the link comes back to the game', async () => {
    mocks.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    await expect(sendPasswordReset(' ana@example.com ')).resolves.toEqual({ ok: true });
    expect(mocks.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@example.com', {
      redirectTo: `${window.location.origin}/`,
    });
  });

  it('saves the new password, but not a short one', async () => {
    mocks.auth.updateUser.mockResolvedValue({ error: null });
    expect((await setNewPassword('short')).ok).toBe(false);
    expect(mocks.auth.updateUser).not.toHaveBeenCalled();
    await expect(setNewPassword('long password')).resolves.toEqual({ ok: true });
  });
});

describe('deleteAccount', () => {
  beforeEach(() => mocks.auth.signOut.mockResolvedValue({ error: null }));

  it('deletes nothing when the password is wrong', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({
      error: { name: 'AuthApiError', status: 400, code: 'invalid_credentials', message: 'x' },
    });
    expect((await deleteAccount('ana@example.com', 'wrong')).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('deletes the account, then logs out', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: null });
    await expect(deleteAccount('ana@example.com', 'right')).resolves.toEqual({ ok: true });
    expect(mocks.rpc).toHaveBeenCalledWith('delete_my_account');
    expect(mocks.auth.signOut).toHaveBeenCalled();
  });

  it('stays logged in and says so when the server refuses', async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: { code: 'PGRST202', message: 'x' } });
    const result = await deleteAccount('ana@example.com', 'right');
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/not deleted/i) });
    expect(mocks.auth.signOut).not.toHaveBeenCalled();
  });
});

describe('signOut', () => {
  it('logs out on this device', async () => {
    mocks.auth.signOut.mockResolvedValue({ error: null });
    await expect(signOut()).resolves.toEqual({ ok: true });
    expect(mocks.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('returns a message when Supabase reports an error, and does not throw', async () => {
    mocks.auth.signOut.mockResolvedValue({
      error: { name: 'AuthApiError', status: 500, message: 'x' },
    });
    expect((await signOut()).ok).toBe(false);
    mocks.auth.signOut.mockRejectedValue(new Error('boom'));
    expect((await signOut()).ok).toBe(false);
  });
});

describe('getCurrentUser', () => {
  it('returns id and email from the saved session', async () => {
    mocks.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-1', email: 'ana@example.com' } } },
      error: null,
    });
    await expect(getCurrentUser()).resolves.toEqual({ id: 'user-1', email: 'ana@example.com' });
  });

  it('returns null when nobody is logged in, or when reading the session fails', async () => {
    mocks.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(getCurrentUser()).resolves.toBeNull();
    mocks.auth.getSession.mockRejectedValue(new Error('storage is blocked'));
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('uses null for a missing email', async () => {
    mocks.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-1' } } },
      error: null,
    });
    await expect(getCurrentUser()).resolves.toEqual({ id: 'user-1', email: null });
  });
});

describe('onAuthChange', () => {
  function subscribe() {
    const unsubscribeSpy = vi.fn();
    let emit: AuthCallback = () => {};
    mocks.auth.onAuthStateChange.mockImplementation((cb: AuthCallback) => {
      emit = cb;
      return { data: { subscription: { unsubscribe: unsubscribeSpy } } };
    });
    const callback = vi.fn();
    const unsubscribe = onAuthChange(callback);
    return {
      callback,
      unsubscribe,
      unsubscribeSpy,
      emit: (...args: Parameters<AuthCallback>) => emit(...args),
    };
  }

  it('reports login and logout as simple user objects', () => {
    const { callback, emit } = subscribe();
    emit('INITIAL_SESSION', null);
    emit('SIGNED_IN', { user: { id: 'user-1', email: 'ana@example.com' } });
    emit('SIGNED_OUT', null);
    expect(callback.mock.calls).toEqual([
      [null],
      [{ id: 'user-1', email: 'ana@example.com' }],
      [null],
    ]);
  });

  it('does not call back again for a token refresh of the same user', () => {
    const { callback, emit } = subscribe();
    const session = { user: { id: 'user-1', email: 'ana@example.com' } };
    emit('SIGNED_IN', session);
    emit('TOKEN_REFRESHED', session);
    emit('SIGNED_IN', session);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('returns a function that unsubscribes', () => {
    const { unsubscribe, unsubscribeSpy } = subscribe();
    unsubscribe();
    expect(unsubscribeSpy).toHaveBeenCalledOnce();
  });
});
