import { useEffect, useState } from 'react';
import { isSpeechSupported, listenOnce, stopListening, type SpeechResult } from '@/services/speech';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';

export interface MicButtonProps {
  /** Called with the guesses of the browser. */
  onHeard: (transcripts: string[]) => void;
  /** Nothing was heard (counts as "not caught", never as a wrong try). */
  onNotCaught: () => void;
  disabled?: boolean;
}

/**
 * "Say it": listens once in Castilian Spanish. Hidden when the browser has no
 * speech recognition: the typed answer is always there (PLAN rule).
 */
export function MicButton({ onHeard, onNotCaught, disabled }: MicButtonProps) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const supported = isSpeechSupported();

  useEffect(() => () => stopListening(), []);

  if (!supported) return null;

  async function listen() {
    if (listening) {
      stopListening();
      return;
    }
    setProblem(null);
    setListening(true);
    const result: SpeechResult = await listenOnce();
    setListening(false);
    if (result.ok) onHeard(result.transcripts);
    else if (result.reason === 'no_speech') onNotCaught();
    else if (result.reason === 'denied') setProblem(COPY.dock.micDenied);
    else setProblem(COPY.dock.micError);
  }

  return (
    <span className="mic">
      <button
        type="button"
        className="button button--quiet mic__button"
        data-listening={listening ? 'true' : undefined}
        aria-pressed={listening}
        disabled={disabled}
        onClick={() => void listen()}
      >
        <Icon name="mic" />
        {listening ? COPY.dock.listening : COPY.dock.speak}
      </button>
      {problem && (
        <span className="mic__problem" role="status">
          {problem}
        </span>
      )}
    </span>
  );
}
