/** "Quick pace": after a right choice, the game goes on by itself. Kept on this device. */
import { useEffect } from 'react';
import { create } from 'zustand';
import type { QuestAction, QuestView } from '@/engine/questRunner';
import { useVoice } from '@/ui/audio';

const STORE_KEY = 'el-mapa.quick-pace';
/** Time to see the result, after the voice ends. */
const LOOK_MS = 1100;

function readOn(): boolean {
  try {
    return localStorage.getItem(STORE_KEY) === 'on';
  } catch {
    return false;
  }
}

export const useQuickPaceStore = create<{ on: boolean; setOn: (on: boolean) => void }>()((set) => ({
  on: readOn(),
  setOn: (on) => {
    try {
      localStorage.setItem(STORE_KEY, on ? 'on' : 'off');
    } catch {
      // Private mode: the switch works until the page closes.
    }
    set({ on });
  },
}));

/**
 * Only an easy step goes on alone: a choice that was right on the first try, with no note to
 * read and no new word card to look at.
 */
export function goesOnAlone(view: QuestView | null): boolean {
  return (
    view?.kind === 'task' &&
    view.canContinue &&
    view.response.mode === 'options' &&
    view.feedback?.kind === 'correct' &&
    view.result?.firstTryCorrect === true &&
    view.newWords.length === 0
  );
}

export function useQuickPace(view: QuestView | null, dispatch: (a: QuestAction) => void): void {
  const on = useQuickPaceStore((s) => s.on);
  const speaking = useVoice((s) => s.playing);
  const ready = on && !speaking && goesOnAlone(view);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => dispatch({ type: 'continue' }), LOOK_MS);
    return () => window.clearTimeout(timer);
  }, [ready, dispatch]);
}
