/**
 * Writing feedback in the browser (Phase 4).
 *
 * The browser never calls the Claude API. In mode "on" it calls the
 * ai-feedback Edge Function with the player's login. The API key is only in
 * the Edge Function secrets.
 *
 * Modes (VITE_AI_FEEDBACK):
 * - "off" (default): the feature is hidden.
 * - "on": the Edge Function. Needs Supabase and a login.
 * - "stand-in": the stand-in model runs in the browser. For tests.
 */
import {
  checkRequest,
  checkResult,
  standInResult,
  type WritingRequest,
  type WritingResult,
} from '../../supabase/functions/_shared/writingCore';
import { isSupabaseConfigured, supabase } from './supabase';

export type { WritingRequest, WritingResult } from '../../supabase/functions/_shared/writingCore';

export type FeedbackMode = 'off' | 'on' | 'stand-in';

export type FeedbackFailure = 'off' | 'offline' | 'not_logged_in' | 'daily_limit' | 'failed';

export type FeedbackOutcome =
  { ok: true; result: WritingResult } | { ok: false; reason: FeedbackFailure };

/** Reads the mode. "on" without Supabase is "off". */
export function feedbackMode(
  value: unknown = import.meta.env.VITE_AI_FEEDBACK,
  supabaseReady: boolean = isSupabaseConfigured,
): FeedbackMode {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (v === 'stand-in') return 'stand-in';
  if (v === 'on') return supabaseReady ? 'on' : 'off';
  return 'off';
}

/** What the Edge Function call needs. Injected so that tests need no network. */
export interface FeedbackDeps {
  mode: FeedbackMode;
  online: () => boolean;
  /** Calls the Edge Function. Returns the HTTP status and the JSON body. */
  invoke: (body: WritingRequest) => Promise<{ status: number; body: unknown }>;
}

async function invokeEdgeFunction(
  body: WritingRequest,
): Promise<{ status: number; body: unknown }> {
  if (supabase === null) return { status: 503, body: null };
  const { data: session } = await supabase.auth.getSession();
  if (session.session === null) return { status: 401, body: null };
  const { data, error } = await supabase.functions.invoke('ai-feedback', { body });
  if (error === null) return { status: 200, body: data };
  const context = (error as { context?: unknown }).context;
  const status = context instanceof Response ? context.status : 500;
  return { status, body: null };
}

export const defaultFeedbackDeps: FeedbackDeps = {
  mode: feedbackMode(),
  online: () => (typeof navigator === 'undefined' ? true : navigator.onLine),
  invoke: invokeEdgeFunction,
};

/** Asks for feedback. Never throws. */
export async function requestFeedback(
  request: WritingRequest,
  deps: FeedbackDeps = defaultFeedbackDeps,
): Promise<FeedbackOutcome> {
  const checked = checkRequest(request);
  if (!checked.ok) return { ok: false, reason: 'failed' };
  if (deps.mode === 'off') return { ok: false, reason: 'off' };
  if (deps.mode === 'stand-in') {
    const result = checkResult(standInResult(checked.value), checked.value);
    return result.ok ? { ok: true, result: result.value } : { ok: false, reason: 'failed' };
  }
  if (!deps.online()) return { ok: false, reason: 'offline' };
  try {
    const { status, body } = await deps.invoke(checked.value);
    if (status === 401) return { ok: false, reason: 'not_logged_in' };
    if (status === 429) return { ok: false, reason: 'daily_limit' };
    if (status !== 200 || typeof body !== 'object' || body === null) {
      return { ok: false, reason: 'failed' };
    }
    // Check the answer again: the browser shows only a well-formed result.
    const result = checkResult((body as { result?: unknown }).result, checked.value);
    return result.ok ? { ok: true, result: result.value } : { ok: false, reason: 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
