import { useEffect, useRef, useState } from 'react';
import type { WordCardView } from '@/engine/questRunner';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { playSpanish } from '@/ui/audio';
import { useGameStore } from '@/store/gameStore';
import { COPY } from '@/ui/copy';
import { assetUrl } from '@/ui/asset';

export interface WordCardProps {
  word: WordCardView;
  /**
   * "ask" (default): the player thinks first, and a button shows the English.
   * "shown": the player has answered already.
   */
  english?: 'ask' | 'shown';
  /** "Got it". Leave out for a card with no button. */
  onDone?: () => void;
  /** Play the word one time when the card opens. */
  autoPlay?: boolean;
  compact?: boolean;
}

/** Rosa's paper label: picture, sound, Spanish, English (task-components 7.4). */
export function WordCard({ word, english = 'ask', onDone, autoPlay, compact }: WordCardProps) {
  const doneRef = useRef<HTMLButtonElement>(null);
  const always = useGameStore((s) => s.profile?.settings.englishHints === 'always');
  const [asked, setAsked] = useState(false);
  const showEnglish = english === 'shown' || always || asked;
  useEffect(() => {
    if (autoPlay) void playSpanish(word);
    doneRef.current?.focus();
  }, [autoPlay, word]);

  return (
    <section
      className={`word-card${compact ? ' word-card--compact' : ''}`}
      aria-label={`${COPY.dock.wordCard}: ${word.es}`}
      data-word-id={word.wordId}
    >
      {word.image && <img className="word-card__image" src={assetUrl(word.image)} alt="" />}
      <div className="word-card__text">
        <p className="word-card__es">
          <span lang="es">{word.es}</span>
          <AudioButtons sound={word} size="small" labelSuffix={word.es} />
        </p>
        {showEnglish ? (
          <p className="word-card__en" role={asked ? 'status' : undefined}>
            {word.en}
          </p>
        ) : (
          <button
            type="button"
            className="word-card__ask"
            aria-label={`${COPY.dock.english}: ${word.es}`}
            onClick={() => setAsked(true)}
          >
            <span className="lang-mark" aria-hidden="true">
              EN
            </span>
            {COPY.dock.english}
          </button>
        )}
        {word.gender && (
          <p className="word-card__note">
            {word.gender === 'f' ? COPY.dock.feminine : COPY.dock.masculine}
          </p>
        )}
        {word.note && showEnglish && <p className="word-card__note">{word.note}</p>}
      </div>
      {onDone && (
        <button ref={doneRef} type="button" className="button word-card__done" onClick={onDone}>
          {COPY.dock.gotIt}
        </button>
      )}
    </section>
  );
}
