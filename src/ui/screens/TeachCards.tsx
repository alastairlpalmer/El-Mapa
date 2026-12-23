import { useEffect, useRef } from 'react';
import type { WordCardView } from '@/engine/questRunner';
import { WordCard } from '@/ui/components/WordCard';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { COPY } from '@/ui/copy';

/** Silence between two words, so that each one is heard on its own. */
const PAUSE_MS = 400;

/**
 * The new words before a listening task: all cards at one time, and the voice
 * says each word once. The player sees and hears a word before the game tests it.
 */
export function TeachCards({
  words,
  onDone,
}: {
  words: readonly WordCardView[];
  onDone: () => void;
}) {
  const doneRef = useRef<HTMLButtonElement>(null);
  const key = words.map((word) => word.wordId).join();
  const wordsRef = useRef(words);
  useEffect(() => {
    let stopped = false;
    const say = async (): Promise<void> => {
      for (const word of wordsRef.current) {
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
        if (stopped) return;
        // No sound (no voice, or blocked): do not try the other words.
        if (!(await playSpanish(word))) return;
      }
    };
    void say();
    doneRef.current?.focus({ preventScroll: true });
    return () => {
      stopped = true;
      stopSpanish();
    };
  }, [key]);

  return (
    <>
      <div className="task__cards task__cards--teach">
        {words.map((word) => (
          <WordCard key={word.wordId} word={word} compact />
        ))}
      </div>
      <button
        ref={doneRef}
        type="button"
        className="button dock__primary teach__ready"
        onClick={onDone}
      >
        {COPY.dock.wordsReady}
      </button>
    </>
  );
}
