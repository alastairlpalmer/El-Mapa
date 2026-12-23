import { describe, expect, it, vi } from 'vitest';
import { feedbackMode, requestFeedback, type FeedbackDeps } from '@/services/writingFeedback';

const request = {
  kind: 'journal' as const,
  text: 'me llamo Ana',
  task: 'Write your name.',
  knownWords: ['me llamo'],
};
const result = {
  corrected: 'Me llamo Ana.',
  corrections: [{ from: 'me', to: 'Me', why: 'Capital letter.' }],
  tip: 'Add a sentence.',
  praise: 'Good.',
  reply: null,
};

function deps(over: Partial<FeedbackDeps> = {}): FeedbackDeps {
  return {
    mode: 'on',
    online: () => true,
    invoke: vi.fn(async () => ({ status: 200, body: { result } })),
    ...over,
  };
}

describe('feedbackMode', () => {
  it('is off unless set', () => {
    expect(feedbackMode(undefined, true)).toBe('off');
    expect(feedbackMode('yes', true)).toBe('off');
    expect(feedbackMode(' ON ', true)).toBe('on');
    expect(feedbackMode('stand-in', false)).toBe('stand-in');
  });

  it('is off when "on" has no Supabase', () => {
    expect(feedbackMode('on', false)).toBe('off');
  });
});

describe('requestFeedback', () => {
  it('returns the checked result', async () => {
    const outcome = await requestFeedback(request, deps());
    expect(outcome).toEqual({
      ok: true,
      result: {
        corrected: 'Me llamo Ana.',
        corrections: result.corrections,
        tip: 'Add a sentence.',
        praise: 'Good.',
      },
    });
  });

  it('does not call the server when off or offline', async () => {
    const off = deps({ mode: 'off' });
    expect(await requestFeedback(request, off)).toEqual({ ok: false, reason: 'off' });
    const offline = deps({ online: () => false });
    expect(await requestFeedback(request, offline)).toEqual({ ok: false, reason: 'offline' });
    expect(off.invoke).not.toHaveBeenCalled();
    expect(offline.invoke).not.toHaveBeenCalled();
  });

  it('uses the stand-in model with no network', async () => {
    const d = deps({ mode: 'stand-in' });
    const outcome = await requestFeedback(request, d);
    expect(outcome.ok && outcome.result.corrected).toBe('Me llamo Ana.');
    expect(d.invoke).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'not_logged_in'],
    [429, 'daily_limit'],
    [500, 'failed'],
    [502, 'failed'],
  ])('maps status %i to %s', async (status, reason) => {
    const d = deps({ invoke: async () => ({ status, body: null }) });
    expect(await requestFeedback(request, d)).toEqual({ ok: false, reason });
  });

  it('refuses a bad answer and a thrown error', async () => {
    const bad = deps({ invoke: async () => ({ status: 200, body: { result: { tip: 'x' } } }) });
    expect(await requestFeedback(request, bad)).toEqual({ ok: false, reason: 'failed' });
    const thrown = deps({
      invoke: async () => {
        throw new Error('network');
      },
    });
    expect(await requestFeedback(request, thrown)).toEqual({ ok: false, reason: 'failed' });
  });

  it('refuses a bad request before any call', async () => {
    const d = deps();
    expect(await requestFeedback({ ...request, text: '' }, d)).toEqual({
      ok: false,
      reason: 'failed',
    });
    expect(d.invoke).not.toHaveBeenCalled();
  });
});
