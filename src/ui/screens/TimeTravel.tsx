/**
 * The time-travel effect (Phase 5, PLAN "The time-travel effect").
 * A page of an old book turns, ink draws the new place, colour washes in. About 2.5 s,
 * shorter with reduced motion. The player can skip it.
 */
import { useEffect, useRef } from 'react';
import { assetUrl } from '@/ui/asset';
import { ZONE_COPY as Z } from '@/ui/zoneCopy';
import './time-travel.css';

export function TimeTravel({
  name,
  era,
  picture,
  onDone,
}: {
  /** The zone name in Spanish, from content. */
  name: string;
  /** The place and time in English, from content. */
  era: string;
  /** The painting of the place, under `assets/`. */
  picture: string;
  onDone: () => void;
}) {
  const skipRef = useRef<HTMLButtonElement>(null);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  useEffect(() => {
    skipRef.current?.focus();
  }, []);

  return (
    <div
      className="time-travel"
      role="dialog"
      aria-modal="true"
      aria-label={Z.travelling(name)}
      data-testid="time-travel"
    >
      <div className="time-travel__page" aria-hidden="true">
        <img className="time-travel__picture" src={assetUrl(picture)} alt="" />
        <svg className="time-travel__ink" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid meet">
          <path d="M10 200 Q 80 120 140 170 T 260 140 T 390 180" />
          <path d="M40 210 L 120 90 L 170 160 L 230 60 L 300 150 L 360 100" />
          <path d="M60 225 Q 200 190 340 225" />
        </svg>
      </div>
      <div className="time-travel__wash" aria-hidden="true" onAnimationEnd={finish} />
      <p className="time-travel__title">
        <span lang="es">{name}</span>
        <span className="time-travel__era">{era}</span>
      </p>
      <button
        ref={skipRef}
        type="button"
        className="button button--small time-travel__skip"
        onClick={finish}
      >
        {Z.skip}
      </button>
    </div>
  );
}
