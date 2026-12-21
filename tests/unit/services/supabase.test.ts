import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadModule() {
  vi.resetModules();
  return import('../../../src/services/supabase');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('services/supabase', () => {
  it('is off when the environment variables are missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    const { supabase, isSupabaseConfigured } = await loadModule();
    expect(supabase).toBeNull();
    expect(isSupabaseConfigured).toBe(false);
  });

  it('is off when only one of the two values is set', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '   ');
    const { supabase, isSupabaseConfigured } = await loadModule();
    expect(supabase).toBeNull();
    expect(isSupabaseConfigured).toBe(false);
  });

  it('creates a client when both values are set', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit_test_only');
    const { supabase, isSupabaseConfigured } = await loadModule();
    expect(isSupabaseConfigured).toBe(true);
    expect(supabase).not.toBeNull();
    expect(typeof supabase?.from).toBe('function');
    expect(typeof supabase?.auth.signInWithOtp).toBe('function');
  });

  it('refuses a secret key and stays off', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_secret_unit_test_placeholder');
    const { supabase, isSupabaseConfigured } = await loadModule();
    expect(supabase).toBeNull();
    expect(isSupabaseConfigured).toBe(false);
    expect(consoleError).toHaveBeenCalledOnce();
  });

  it('refuses a legacy service_role key and stays off', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const legacyKey = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'service_role' }))}.placeholder`;
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', legacyKey);
    const { supabase } = await loadModule();
    expect(supabase).toBeNull();
    expect(consoleError).toHaveBeenCalledOnce();
  });

  it('stays off (does not crash the game) when the URL is not valid', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('VITE_SUPABASE_URL', 'not a url');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_unit_test_only');
    const { supabase, isSupabaseConfigured } = await loadModule();
    expect(supabase).toBeNull();
    expect(isSupabaseConfigured).toBe(false);
    expect(consoleError).toHaveBeenCalled();
  });
});
