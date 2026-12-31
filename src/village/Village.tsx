/**
 * The home page: a map of Villaluz. Each part of the game is a place. The player taps a place,
 * hears its Spanish name, and their character walks there. Then the place opens.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { getContent } from '@/content';
import { wantsStill } from '@/opening/openingStore';
import { Avatar } from '@/player/Avatar';
import { PLAYER_COPY } from '@/player/playerCopy';
import { usePlayerLook } from '@/player/usePlayer';
import { readMoment } from '@/scenes/world/clock';
import { assetUrl } from '@/ui/asset';
import { playSpanish } from '@/ui/audio';
import { bookContent } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import {
  PLACE_IDS,
  PLANS,
  RESIDENT_IDS,
  stopPoint,
  walk,
  walkLength,
  type PlaceId,
  type Point,
  type ResidentId,
  type Shape,
  type VillagePlan,
} from '@/village/plan';
import cutouts from '@/village/cutouts.json';
import type { PlaceState } from '@/village/usePlaces';
import { useShape } from '@/village/useShape';
import { VILLAGE_COPY as C } from '@/village/villageCopy';
import '@/village/village.css';

const ART = 'art/village/';
/** How long a short message stays. */
const SAY_MS = 4500;
/** A walk is never so long that the player has to wait for it. */
const WALK = { least: 250, most: 850, perWidth: 1300 };

/** The place where the character stands. It stays while the player is in another screen. */
let standsAt: PlaceId = 'home';

interface Said {
  at: Point;
  es: string;
  en: string;
}

const spot = (plan: VillagePlan, [x, y]: Point) =>
  ({
    '--x': x / plan.width,
    '--y': y / plan.height,
  }) as CSSProperties;
/** The picture for the hour. The morning is the day with a warm tint. */
const picture = (shape: Shape, time: string) =>
  assetUrl(`${ART}${shape}-${time === 'evening' || time === 'night' ? time : 'day'}.webp`);

/**
 * A place is a part of the big picture, seen through its own outline. So a place can fade, light up
 * or hide a character behind it, and it is still one picture with the ground.
 */
function outline(shape: Shape, id: PlaceId): CSSProperties {
  const plan = PLANS[shape];
  const [px, py] = plan.places[id];
  const [x = 0, y = 0, width = 0, height = 0] = cutouts[shape][id];
  const share = (n: number) => n / plan.width;
  return {
    '--cut-x': share(x - px),
    '--cut-y': share(y - py),
    '--cut-width': share(width),
    '--cut-height': share(height),
    '--ground-x': share(x + plan.bleed[0]),
    '--ground-y': share(y + plan.bleed[1]),
    '--cut': `url("${assetUrl(`${ART}${shape}-${id}.webp`)}")`,
    '--depth': depth(py),
  } as CSSProperties;
}
function smokeAt(shape: Shape, id: 'home' | 'workshop'): CSSProperties {
  const plan = PLANS[shape];
  const [x = 0, y = 0] = cutouts[shape].smoke[id];
  const [px, py] = plan.places[id];
  return {
    '--smoke-x': (x - px) / plan.width,
    '--smoke-y': (y - py) / plan.width,
  } as CSSProperties;
}
/** What is nearer to the player stands in front. Under every name (--z-scrim). */
const depth = (y: number) => Math.round(y / 20);

/** The character moves with a transform. The units are shares of the map (container units). */
const moved = (plan: VillagePlan, [x, y]: Point) =>
  `translate(${(x / plan.width) * 100}cqw, ${(y / plan.height) * 100}cqh)`;

export interface VillageProps {
  /** How much of the colour is back, 0 to 1: the words of the region that the player knows. */
  colour: number;
  places: Record<PlaceId, PlaceState>;
  /** The place of the best next step. It has the gold marker. */
  next: PlaceId;
  /** The test ids of open places. */
  testIds: Partial<Record<PlaceId, string>>;
  onOpen: (place: PlaceId) => void;
  /** The player taps their own character. */
  onSelf: () => void;
}

export function Village({ colour, places, next, testIds, onOpen, onSelf }: VillageProps) {
  const shape = useShape();
  const plan = PLANS[shape];
  // From the far row to the near row: the order of the painting, and of the Tab key.
  const order = useMemo(
    () => [...PLACE_IDS].sort((a, b) => plan.places[a][1] - plan.places[b][1]),
    [plan],
  );
  const names = getContent().bundle.village?.data;
  const look = usePlayerLook();
  const [time] = useState(() => readMoment(new Date(), window.location.search).time);
  const [at, setAt] = useState<PlaceId>(standsAt);
  const [target, setTarget] = useState<PlaceId | null>(null);
  const [turned, setTurned] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const [hops, setHops] = useState<Partial<Record<ResidentId, number>>>({});
  const figure = useRef<HTMLButtonElement>(null);
  const marked = useRef<HTMLButtonElement>(null);
  const stopWalk = useRef<(() => void) | null>(null);
  /** The current callback: the walk ends some moments after the tap. */
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });

  // On a small screen the map scrolls. The next step is in view from the start.
  useEffect(() => {
    marked.current?.scrollIntoView?.({ block: 'nearest' });
  }, [shape]);
  // A walk ends when the player leaves the map, or turns the phone.
  useEffect(() => () => stopWalk.current?.(), [shape]);
  useEffect(() => {
    if (!said) return;
    const timer = window.setTimeout(() => setSaid(null), SAY_MS);
    return () => window.clearTimeout(timer);
  }, [said]);

  const arrive = useCallback((place: PlaceId, opens: boolean) => {
    stopWalk.current = null;
    standsAt = place;
    setAt(place);
    setTarget(null);
    // The page opens after an animation, not in the tap itself. `flushSync` makes it complete at
    // once, so that an early Escape key closes it.
    if (opens) flushSync(() => open.current(place));
  }, []);

  function goTo(place: PlaceId) {
    const es = names?.places[place] ?? '';
    const again = target === place;
    // A second tap goes there at once. A tap on another place starts from the first one.
    stopWalk.current?.();
    if (again) return arrive(place, true);
    const from = target ?? at;
    setSaid(null);
    void playSpanish({ speak: es });
    const closed = places[place].closed;
    if (closed) {
      setTarget(null);
      setSaid({ at: plan.places[place], es, en: closed });
      return;
    }
    const points = walk(plan, from, place);
    const length = walkLength(points);
    const node = figure.current;
    if (length === 0 || !node?.animate || wantsStill()) return arrive(place, true);

    const duration = Math.min(
      WALK.most,
      Math.max(WALK.least, (length / plan.width) * WALK.perWidth),
    );
    let gone = 0;
    const animation = node.animate(
      points.map((point, i) => {
        if (i > 0) gone += walkLength([points[i - 1]!, point]);
        return {
          transform: moved(plan, point),
          zIndex: depth(point[1]),
          offset: Math.min(1, gone / length),
        };
      }),
      { duration, easing: 'ease-in-out', fill: 'forwards' },
    );
    animation.onfinish = () => {
      animation.cancel();
      arrive(place, true);
    };
    stopWalk.current = () => {
      animation.onfinish = null;
      animation.cancel();
      stopWalk.current = null;
      standsAt = place;
      setAt(place);
      setTarget(null);
    };
    setTurned(points.at(-1)![0] < points[0]![0]);
    setTarget(place);
  }

  function greet(id: ResidentId) {
    const es = names?.residents[id] ?? '';
    const en = [...bookContent().words.values()].find((w) => w.es === es)?.en ?? '';
    setHops((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 }));
    setSaid({ at: plan.residents[id], es, en });
    void playSpanish({ speak: es });
  }

  if (!names) return null;
  return (
    <div className="village" data-shape={shape} data-time={time} data-testid="village">
      <div className="village__view">
        <div className="village__field">
          <nav
            className="village__map"
            aria-label={C.map}
            style={
              {
                '--map-width': plan.width,
                '--map-height': plan.height,
                '--bleed-x': plan.bleed[0] / plan.width,
                '--bleed-y': plan.bleed[1] / plan.height,
                '--place-size': plan.size / plan.width,
                '--village-colour': colour,
                '--ground': `url("${picture(shape, time)}")`,
              } as CSSProperties
            }
          >
            <img className="village__ground" src={picture(shape, time)} alt="" draggable={false} />
            {time === 'morning' && <span className="village__dawn" aria-hidden="true" />}
            {order.map((id) => {
              const { opens, closed, mark } = places[id];
              const isNext = id === next && !closed;
              return (
                <button
                  key={id}
                  ref={isNext ? marked : undefined}
                  type="button"
                  className="place"
                  data-place={id}
                  data-testid={closed ? undefined : testIds[id]}
                  data-next={isNext || undefined}
                  data-target={target === id || undefined}
                  aria-disabled={closed ? true : undefined}
                  style={{ ...spot(plan, plan.places[id]), ...outline(shape, id) }}
                  onClick={() => goTo(id)}
                >
                  <span className="place__picture" aria-hidden="true">
                    <span className="place__cut" />
                    {(id === 'home' || id === 'workshop') && (
                      <span className="place__smoke" style={smokeAt(shape, id)}>
                        <i />
                        <i />
                        <i />
                      </span>
                    )}
                  </span>
                  {isNext && (
                    <span className="place__next">
                      <Icon name="star" />
                      <span className="visually-hidden">{C.next}: </span>
                    </span>
                  )}
                  <span className="place__label">
                    <span className="place__es" lang="es">
                      {names.places[id]}
                    </span>
                    <span className="visually-hidden">, </span>
                    <span className="place__en">
                      {closed && <Icon name="lock" />}
                      {opens}
                    </span>
                    {closed && (
                      <span className="visually-hidden">
                        . {C.closed}. {closed}
                      </span>
                    )}
                    {mark && (
                      <span className="place__mark">
                        <span aria-hidden="true">{mark.short}</span>
                        <span className="visually-hidden">. {mark.full}</span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
            {RESIDENT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="resident"
                data-resident={id}
                style={{ ...spot(plan, plan.residents[id]), zIndex: depth(plan.residents[id][1]) }}
                onClick={() => greet(id)}
              >
                <span
                  key={hops[id] ?? 0}
                  className="resident__picture"
                  data-hop={hops[id] ? '' : undefined}
                >
                  {id !== 'mill' ? (
                    <img src={assetUrl(`${ART}${id}.webp`)} alt="" draggable={false} />
                  ) : (
                    <img
                      className="resident__sails"
                      src={assetUrl(`${ART}sails.webp`)}
                      alt=""
                      draggable={false}
                    />
                  )}
                </span>
                <span className="visually-hidden" lang="es">
                  {names.residents[id]}
                </span>
              </button>
            ))}
            <button
              ref={figure}
              type="button"
              className="walker"
              data-testid="open-character"
              data-walks={target !== null || undefined}
              aria-label={PLAYER_COPY.tapFigure}
              style={{
                transform: moved(plan, stopPoint(plan, at)),
                zIndex: depth(stopPoint(plan, at)[1]),
              }}
              onClick={onSelf}
            >
              <span className="walker__turn" data-turned={turned || undefined}>
                <Avatar look={look} view="figure" face={target ? 'happy' : 'rest'} lively />
              </span>
            </button>
            <div role="status">
              {said && (
                <p className="village__says" style={spot(plan, said.at)}>
                  <strong lang="es">{said.es}</strong>
                  <small>{said.en}</small>
                </p>
              )}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
