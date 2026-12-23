import { useEffect, useRef } from 'react';
import type { WordCardView } from '@/engine/questRunner';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { playSpanish } from '@/ui/audio';
import { COPY } from '@/ui/copy';
import { assetUrl } from '@/ui/asset';

export interface WordCardProps {
  word: WordCardView;
  /** Show the English line (first meeting). */
  showEnglish?: boolean;
  /** "Got it". Leave out for a card with no button. */
  onDone?: () => void;
  /** Play the word one time when the card opens. */
  autoPlay?: boolean;
  compact?: boolean;
}

/** Rosa's paper label: picture, sound, Spanish, English (task-components 7.4). */
export function WordCard({ word, showEnglish = true, onDone, autoPlay, compact }: WordCardProps) {
  const doneRef = useRef<HTMLButtonElement>(null);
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
        {showEnglish && <p className="word-card__en">{word.en}</p>}
        {word.gender && (
          <p className="word-card__note">
            {word.gender === 'f' ? COPY.dock.feminine : COPY.dock.masculine}
          </p>
        )}
        {word.note && <p className="word-card__note">{word.note}</p>}
      </div>
      {onDone && (
        <button ref={doneRef} type="button" className="button word-card__done" onClick={onDone}>
          {COPY.dock.gotIt}
        </button>
      )}
    </section>
  );
}
