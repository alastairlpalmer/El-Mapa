/**
 * The arrival (art bible 13.1): four still places, one English line each, before the first
 * question of the Prologue. About 17 s. A touch goes on, and "Skip" is there from the first frame.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Rect } from '@/scenes/types';
import { useArrival } from '@/story/arrivalStore';
import { StillScene } from '@/story/StillScene';
import { STORY_COPY } from '@/story/storyCopy';
import { useModal } from '@/ui/useModal';
import './arrival.css';

const C = STORY_COPY.arrival;

/** Time to read one line. It is the same with reduced motion: only the pictures stand still. */
const BEAT_MS = 4200;

interface Beat {
  id: keyof typeof C.lines;
  scene: string;
  look: Rect;
  colour?: string;
}

/** The colour comes back a little with each picture: nothing, the door, the seal, the map. */
const BEATS: readonly Beat[] = [
  { id: 'village', scene: 'plaza.main', look: { x: 330, y: 40, width: 1100, height: 800 } },
  {
    id: 'house',
    scene: 'casa.outside',
    look: { x: 620, y: 80, width: 680, height: 660 },
    colour: 'outside.puerta',
  },
  {
    id: 'letter',
    scene: 'casa.hall',
    look: { x: 915, y: 365, width: 240, height: 190 },
    colour: 'hall.carta',
  },
  {
    id: 'map',
    scene: 'casa.hall',
    look: { x: 710, y: 70, width: 440, height: 360 },
    colour: 'hall.mapa',
  },
];

export function Arrival() {
  const end = useArrival((s) => s.end);
  const [at, setAt] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useModal(ref);
  useEffect(() => nextRef.current?.focus({ preventScroll: true }), []);

  const last = at === BEATS.length - 1;
  const next = () => (last ? end() : setAt(at + 1));

  useEffect(() => {
    const timer = setTimeout(() => (last ? end() : setAt(at + 1)), BEAT_MS);
    return () => clearTimeout(timer);
  }, [at, last, end]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') end();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [end]);

  return (
    <div
      ref={ref}
      className="arrival"
      role="dialog"
      aria-modal="true"
      aria-label={C.label}
      data-testid="arrival"
      style={{ '--beat': `${BEAT_MS}ms` } as CSSProperties}
      onClick={next}
    >
      <div aria-hidden="true">
        {/* All pictures are in the page from the start, so a change never waits for a file. */}
        {BEATS.map((beat, i) => (
          <div
            key={beat.id}
            className="arrival__picture"
            data-beat={beat.id}
            data-state={i === at ? 'now' : i < at ? 'past' : 'next'}
          >
            <StillScene scene={beat.scene} look={beat.look} colour={beat.colour} />
          </div>
        ))}
      </div>
      <div className="arrival__caption">
        <p key={at} className="arrival__line" role="status">
          {C.lines[BEATS[at]!.id]}
        </p>
        <div className="arrival__actions">
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={(event) => {
              event.stopPropagation();
              end();
            }}
          >
            {C.skip}
          </button>
          <button
            ref={nextRef}
            type="button"
            className="button button--small"
            onClick={(event) => {
              event.stopPropagation();
              next();
            }}
          >
            {C.next}
          </button>
        </div>
      </div>
    </div>
  );
}
