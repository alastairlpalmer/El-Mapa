/** What the game does when an answer gets feedback: one sound and one face. */
import type { QuestView } from '@/engine/questRunner';
import type { CharacterMood } from '@/scenes/types';
import type { SoundId } from '@/ui/sfx';

export interface FeedbackCue {
  /** A new key = new feedback. The same key = the same feedback, drawn again. */
  key: string;
  sound: SoundId | null;
  mood: CharacterMood | null;
}

export function feedbackCue(view: QuestView | null): FeedbackCue | null {
  if (view?.kind !== 'task' || !view.feedback) return null;
  const { kind, optionId } = view.feedback;
  const key = [view.stepId, view.pass, kind, optionId ?? '', view.hint.level].join(':');
  switch (kind) {
    case 'correct':
    case 'correct_with_note':
      return { key, sound: 'correct', mood: 'happy' };
    case 'almost':
    case 'not_yet':
    case 'only_one_left':
      return { key, sound: 'not_yet', mood: 'puzzled' };
    // Nothing was wrong: the game did not hear, or the player asked for the answer.
    case 'not_caught':
    case 'answer_shown':
      return { key, sound: null, mood: null };
  }
}
