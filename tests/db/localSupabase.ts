/**
 * Finds the LOCAL Supabase stack for the database tests.
 *
 * Order: environment variables first, then `npx supabase status -o env`.
 * Keys are read at run time only. Nothing is written to disk.
 */
import { execFileSync } from 'node:child_process';

export interface LocalSupabase {
  url: string;
  /** Publishable (or legacy anon) key: what the browser uses. */
  publishableKey: string;
  /** Secret key, if known. Used only to delete the test users afterwards. */
  secretKey: string | null;
}

export type LocalSupabaseLookup =
  { available: true; config: LocalSupabase } | { available: false; reason: string };

function parseEnvOutput(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) values[match[1]] = match[2];
  }
  return values;
}

function firstValue(source: Record<string, string | undefined>, names: string[]): string | null {
  for (const name of names) {
    const value = source[name]?.trim();
    if (value) return value;
  }
  return null;
}

function fromSource(source: Record<string, string | undefined>): LocalSupabase | null {
  const url = firstValue(source, ['SUPABASE_URL', 'API_URL', 'VITE_SUPABASE_URL']);
  const publishableKey = firstValue(source, [
    'SUPABASE_PUBLISHABLE_KEY',
    'PUBLISHABLE_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_ANON_KEY',
    'ANON_KEY',
  ]);
  if (url === null || publishableKey === null) return null;
  const secretKey = firstValue(source, [
    'SUPABASE_SECRET_KEY',
    'SECRET_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SERVICE_ROLE_KEY',
  ]);
  return { url: url.replace(/\/+$/, ''), publishableKey, secretKey };
}

function fromCli(): LocalSupabase | null {
  try {
    const output = execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'env'], {
      encoding: 'utf8',
      timeout: 30_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return fromSource(parseEnvOutput(output));
  } catch {
    return null; // Docker is not running, or the stack is stopped.
  }
}

function isLocalUrl(url: string): boolean {
  try {
    return ['127.0.0.1', 'localhost', '[::1]', 'host.docker.internal'].includes(
      new URL(url).hostname,
    );
  } catch {
    return false;
  }
}

async function isReachable(config: LocalSupabase): Promise<boolean> {
  try {
    const response = await fetch(`${config.url}/auth/v1/health`, {
      headers: { apikey: config.publishableKey },
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function findLocalSupabase(): Promise<LocalSupabaseLookup> {
  const config = fromSource(process.env) ?? fromCli();
  if (config === null) {
    return {
      available: false,
      reason: 'local Supabase is not running (start it with: npm run db:start)',
    };
  }
  // These tests create users and rows. Never run them against the real project.
  if (!isLocalUrl(config.url)) {
    return {
      available: false,
      reason: `${config.url} is not a local address; the tests run only against local Supabase`,
    };
  }
  if (!(await isReachable(config))) {
    return { available: false, reason: `local Supabase does not answer at ${config.url}` };
  }
  return { available: true, config };
}
