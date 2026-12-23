import { describe, expect, it } from 'vitest';
import { feedbackCue } from '@/app/feedbackCue';
import type { FeedbackView, QuestView } from '@/engine/questRunner';

function task(kind: FeedbackView['kind'] | null, extra: { optionId?: string; hint?: number } = {}) {
  return {
    kind: 'task',
    stepId: 'p1',
    pass: 0,
    hint: { level: extra.hint ?? 0 },
    feedback: kind && { kind, optionId: extra.optionId ?? null },
  } as unknown as QuestView;
}

describe('feedbackCue', () => {
  it('is silent with no task and with no feedback', () => {
    expect(feedbackCue(null)).toBeNull();
    expect(feedbackCue(task(null))).toBeNull();
  });

  it('is happy for a correct answer and friendly for a wrong one', () => {
    expect(feedbackCue(task('correct'))).toMatchObject({ sound: 'correct', mood: 'happy' });
    expect(feedbackCue(task('not_yet'))).toMatchObject({ sound: 'not_yet', mood: 'puzzled' });
  });

  it('has no sound when the player did nothing wrong', () => {
    expect(feedbackCue(task('not_caught'))).toMatchObject({ sound: null, mood: null });
    expect(feedbackCue(task('answer_shown'))).toMatchObject({ sound: null, mood: null });
  });

  it('has a new key for a new wrong answer, and the same key for the same feedback', () => {
    const first = feedbackCue(task('not_yet', { optionId: 'a' }))?.key;
    expect(feedbackCue(task('not_yet', { optionId: 'a' }))?.key).toBe(first);
    expect(feedbackCue(task('not_yet', { optionId: 'b' }))?.key).not.toBe(first);
    expect(feedbackCue(task('not_yet', { optionId: 'a', hint: 1 }))?.key).not.toBe(first);
  });
});
