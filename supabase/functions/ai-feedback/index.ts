/**
 * ai-feedback: feedback on the player's Spanish writing (Phase 4).
 *
 * POST JSON: a WritingRequest (see ../_shared/writingCore.ts).
 * Needs the player's login (Authorization: Bearer <access token>).
 *
 * Steps:
 * 1. Check the login and the request.
 * 2. Count the call with claim_ai_call(): a daily limit controls cost.
 * 3. Ask the model. AI_MODEL=stand-in uses the stand-in model (no API key).
 * 4. Check the answer (at most 3 corrections, one tip, reply word rule).
 *
 * Secrets (Edge Function secrets only, never in Git or the browser):
 *   ANTHROPIC_API_KEY   Claude API key
 *   AI_MODEL            optional: model id, or "stand-in"
 *   AI_DAILY_LIMIT      optional: calls for each player each day (default 50)
 * SUPABASE_URL and SUPABASE_ANON_KEY are set by Supabase.
 */
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import {
  LIMITS,
  RESULT_JSON_SCHEMA,
  SYSTEM_PROMPT,
  buildUserMessage,
  checkRequest,
  checkResult,
  standInResult,
  type WritingRequest,
  type WritingResult,
} from '../_shared/writingCore.ts';

const DEFAULT_MODEL = 'claude-opus-5-6';
/** The plan: feedback in less than 5 seconds. One retry fits in the time. */
const TIMEOUT_MS = 4500;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

let client: Anthropic | null = null;

async function askClaude(request: WritingRequest, model: string): Promise<unknown> {
  client ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  const response = await client.beta.messages.create({
    model,
    max_tokens: 2000,
    // Short, simple answers: low effort keeps the answer fast.
    output_config: { effort: 'low', format: { type: 'json_schema', schema: RESULT_JSON_SCHEMA } },
    // If the first model declines, the API tries a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserMessage(request) }],
  });
  if (response.stop_reason !== 'end_turn') {
    throw new Error(`model_stopped:${response.stop_reason ?? 'unknown'}`);
  }
  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');
  return JSON.parse(text);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const authHeader = req.headers.get('Authorization') ?? '';
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    },
  );
  const { data: userData, error: userError } = await supabase.auth.getUser(
    authHeader.replace(/^Bearer\s+/i, ''),
  );
  if (userError || !userData.user) return json(401, { error: 'not_logged_in' });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }
  const checked = checkRequest(body);
  if (!checked.ok) return json(400, { error: checked.error });
  const request = checked.value;

  const model = Deno.env.get('AI_MODEL')?.trim() || DEFAULT_MODEL;
  const standIn = model === 'stand-in';
  if (!standIn && !Deno.env.get('ANTHROPIC_API_KEY')) return json(503, { error: 'not_configured' });

  const limit = Number(Deno.env.get('AI_DAILY_LIMIT') ?? LIMITS.dailyCalls) || LIMITS.dailyCalls;
  const { data: left, error: limitError } = await supabase.rpc('claim_ai_call', { p_limit: limit });
  if (limitError) return json(500, { error: 'limit_check_failed' });
  if (typeof left !== 'number' || left < 0) return json(429, { error: 'daily_limit' });

  const started = Date.now();
  let result: WritingResult;
  try {
    const raw = standIn ? standInResult(request) : await askClaude(request, model);
    const good = checkResult(raw, request);
    if (!good.ok) return json(502, { error: 'bad_model_answer' });
    result = good.value;
  } catch (error) {
    console.error('ai-feedback failed', error instanceof Error ? error.message : error);
    return json(502, { error: 'model_failed' });
  }
  return json(200, { result, callsLeft: left, ms: Date.now() - started });
});
