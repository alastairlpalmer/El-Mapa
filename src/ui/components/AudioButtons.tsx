import { useState } from 'react';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import { playSpanish, type SpanishSound } from '@/ui/audio';

export interface AudioButtonsProps {
  sound: SpanishSound;
  /** `small` = one play button for bubbles, cards and the banner. */
  size?: 'normal' | 'small';
  /** Extra words for the accessible name, e.g. the option text. */
  labelSuffix?: string;
}

/** "Play" and "Play slowly" (task-components 7.2). Not recorded as support. */
export function AudioButtons({ sound, size = 'normal', labelSuffix }: AudioButtonsProps) {
  const [playing, setPlaying] = useState<'normal' | 'slow' | null>(null);

  function play(speed: 'normal' | 'slow') {
    setPlaying(speed);
    void playSpanish(sound, speed).finally(() => setPlaying(null));
  }

  const suffix = labelSuffix ? `: ${labelSuffix}` : '';
  return (
    <span className={`audio-buttons audio-buttons--${size}`}>
      <button
        type="button"
        className="icon-button"
        aria-label={`${COPY.dock.play}${suffix}`}
        aria-pressed={playing === 'normal'}
        data-audio="normal"
        onClick={(event) => {
          event.stopPropagation();
          play('normal');
        }}
      >
        <Icon name={playing === 'normal' ? 'stop' : 'play'} />
      </button>
      {size === 'normal' && (
        <button
          type="button"
          className="icon-button icon-button--labelled"
          aria-label={`${COPY.dock.playSlowly}${suffix}`}
          aria-pressed={playing === 'slow'}
          data-audio="slow"
          onClick={() => play('slow')}
        >
          <Icon name={playing === 'slow' ? 'stop' : 'turtle'} />
          <span className="icon-button__text" aria-hidden="true">
            {COPY.dock.slow}
          </span>
        </button>
      )}
    </span>
  );
}
