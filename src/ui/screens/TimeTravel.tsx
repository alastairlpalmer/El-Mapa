/**
 * The time-travel effect (Phase 5, PLAN "The time-travel effect"). Five styles:
 * - page: a page of an old book turns, ink draws the new place, colour washes in.
 * - tiles: star tiles unfold from the middle, then they open on the new place (Toledo).
 * - water: rings of water go out from the middle, and the new place appears in them.
 * - ink: drops of ink spread on the paper and draw the new place, then colour comes (La Biblioteca).
 * - static: a radio looks for its station. The picture is noise, then it is clear (El Mundo Hoy).
 * About 2.5 s, shorter with reduced motion. The player can skip it.
 */
import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { assetUrl } from '@/ui/asset';
import { useModal } from '@/ui/useModal';
import { ZONE_COPY as Z } from '@/ui/zoneCopy';
import './time-travel.css';

export type TravelStyle = 'page' | 'tiles' | 'water' | 'ink' | 'static';

export function TimeTravel({
  name,
  era,
  picture,
  style = 'page',
  onDone,
}: {
  /** The zone name in Spanish, from content. */
  name: string;
  /** The place and time in English, from content. */
  era: string;
  /** The painting of the place, under `assets/`. */
  picture: string;
  style?: TravelStyle;
  onDone: () => void;
}) {
  const skipRef = useRef<HTMLButtonElement>(null);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  // The book behind is off while the effect plays.
  const rootRef = useRef<HTMLDivElement>(null);
  useModal(rootRef);
  useEffect(() => {
    skipRef.current?.focus();
  }, []);
  // Escape skips the effect. It must not reach the book: that would close it and stop the journey.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      finish();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // On the page itself: inside the open book, the effect would only fill the page of the book.
  return createPortal(
    <div
      ref={rootRef}
      className="time-travel"
      role="dialog"
      aria-modal="true"
      aria-label={Z.travelling(name)}
      data-testid="time-travel"
      data-style={style}
    >
      <div className="time-travel__page" aria-hidden="true">
        {/* A larger copy goes in front of the picture: the place seen through water. */}
        {style === 'water' && (
          <img
            className="time-travel__picture time-travel__picture--bent"
            src={assetUrl(picture)}
            alt=""
          />
        )}
        {style === 'ink' && <InkSpread picture={assetUrl(picture)} />}
        {style === 'static' && <RadioStatic picture={assetUrl(picture)} />}
        {style !== 'ink' && style !== 'static' && (
          <img className="time-travel__picture" src={assetUrl(picture)} alt="" />
        )}
        {style === 'tiles' && <StarTiles />}
        {style === 'water' && <Ripples />}
        {style === 'page' && <InkLines />}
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
    </div>,
    document.body,
  );
}

/** The first ink lines of the new place. */
function InkLines() {
  return (
    <svg className="time-travel__ink" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid meet">
      <path d="M10 200 Q 80 120 140 170 T 260 140 T 390 180" />
      <path d="M40 210 L 120 90 L 170 160 L 230 60 L 300 150 L 360 100" />
      <path d="M60 225 Q 200 190 340 225" />
    </svg>
  );
}

/** Drops of ink: place, size and order. Together they cover the page. */
const DROPS = [
  { x: 800, y: 560, size: 620, order: 0 },
  { x: 360, y: 300, size: 520, order: 1 },
  { x: 1260, y: 330, size: 540, order: 2 },
  { x: 300, y: 800, size: 520, order: 3 },
  { x: 1300, y: 820, size: 540, order: 2.5 },
  { x: 820, y: 90, size: 500, order: 3.5 },
  { x: 40, y: 540, size: 420, order: 4 },
  { x: 1580, y: 560, size: 420, order: 4 },
];

/** The uneven edge of a drop of ink, around (0, 0), with size 1. */
function blot(turn: number): string {
  const points = Array.from({ length: 72 }, (_, i) => {
    const angle = (i / 72) * Math.PI * 2;
    const reach =
      0.86 +
      0.07 * Math.sin(angle * 5 + turn) +
      0.05 * Math.sin(angle * 11 + turn * 2) +
      0.03 * Math.sin(angle * 23 + turn * 3);
    return `${(Math.cos(angle) * reach).toFixed(3)} ${(Math.sin(angle) * reach).toFixed(3)}`;
  });
  return `M${points.join('L')}Z`;
}
const BLOTS = DROPS.map((_, i) => blot(i * 1.7));

function InkSpread({ picture }: { picture: string }) {
  const mask = useId();
  const drops = (part: string) =>
    DROPS.map((drop, i) => (
      <g key={i} transform={`translate(${drop.x} ${drop.y}) scale(${drop.size})`}>
        <path className={part} d={BLOTS[i]} style={{ '--drop': drop.order } as CSSProperties} />
      </g>
    ));
  const image = { href: picture, width: 1600, height: 1000, preserveAspectRatio: 'xMidYMid slice' };
  return (
    <svg
      className="time-travel__spread"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
    >
      <mask id={mask}>{drops('time-travel__drop time-travel__drop--clear')}</mask>
      {drops('time-travel__drop')}
      <g mask={`url(#${mask})`}>
        <image className="time-travel__lines" {...image} />
        <image className="time-travel__colour" {...image} />
      </g>
    </svg>
  );
}

/** The bands of the picture that slide before the station is clear. */
const BANDS = [0, 1, 2, 3, 4, 5];

function RadioStatic({ picture }: { picture: string }) {
  const noise = useId();
  return (
    <>
      {BANDS.map((i) => (
        <img
          key={i}
          className="time-travel__picture time-travel__band"
          style={{ '--band': i, '--side': i % 2 ? 1 : -1 } as CSSProperties}
          src={picture}
          alt=""
        />
      ))}
      <svg className="time-travel__noise">
        <filter id={noise}>
          <feTurbulence type="fractalNoise" baseFrequency="0.7 0.35" numOctaves={2} seed={4} />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope={0} intercept={1} />
          </feComponentTransfer>
        </filter>
        <rect width="100%" height="100%" filter={`url(#${noise})`} />
      </svg>
      <div className="time-travel__dial">
        <span className="time-travel__needle" />
      </div>
    </>
  );
}

const RIPPLES = [0, 1, 2, 3, 4];

/** Rings on the water. Each ring has a light edge and a dark edge. */
function Ripples() {
  return (
    <svg
      className="time-travel__ripples"
      viewBox="-600 -400 1200 800"
      preserveAspectRatio="xMidYMid slice"
    >
      {RIPPLES.map((i) => (
        <g key={i} className="time-travel__ripple" style={{ '--ripple': i } as CSSProperties}>
          <ellipse className="time-travel__ripple-low" rx={700} ry={500} cy={9} />
          <ellipse className="time-travel__ripple-top" rx={700} ry={500} />
        </g>
      ))}
    </svg>
  );
}

const COLUMNS = 12;
const ROWS = 8;
/** The size of one tile in the drawing. */
const TILE = 100;

/** A star with eight points around the middle of its tile. */
function star(size: number): string {
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    const reach = i % 2 ? size * 0.765 : size;
    return `${(Math.sin(angle) * reach).toFixed(1)} ${(-Math.cos(angle) * reach).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}
const STAR = star(48);
const RING = star(30);
const HEART = star(17);

const TILES = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const column = i % COLUMNS;
  const row = Math.floor(i / COLUMNS);
  const reach = Math.hypot(column + 0.5 - COLUMNS / 2, row + 0.5 - ROWS / 2);
  return {
    x: (column + 0.5) * TILE,
    y: (row + 0.5) * TILE,
    /** 0 for the tiles in the middle, 1 for the corners. */
    far: reach / Math.hypot(COLUMNS / 2, ROWS / 2),
    tone: (column + row) % 2 ? 'a' : 'b',
  };
});

/** The tiles of Toledo. Each tile turns in, waits, then turns away. */
function StarTiles() {
  return (
    <svg
      className="time-travel__tiles"
      viewBox={`0 0 ${COLUMNS * TILE} ${ROWS * TILE}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {TILES.map((tile) => (
        <g key={`${tile.x}-${tile.y}`} transform={`translate(${tile.x} ${tile.y})`}>
          <g
            className="time-travel__tile"
            data-tone={tile.tone}
            style={{ '--tile-far': tile.far.toFixed(2) } as CSSProperties}
          >
            <rect x={-TILE / 2 - 1} y={-TILE / 2 - 1} width={TILE + 2} height={TILE + 2} />
            <path className="time-travel__star" d={STAR} />
            <path className="time-travel__ring" d={RING} />
            <path className="time-travel__heart" d={HEART} />
          </g>
        </g>
      ))}
    </svg>
  );
}
