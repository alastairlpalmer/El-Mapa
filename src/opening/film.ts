/**
 * The plan of the opening film: what the camera, the colour and the route do at each moment.
 * Everything is a function of the time in milliseconds, so a slow phone shows the same film.
 * No drawing here: see globe.ts (the globe) and overlay.ts (the route and the sparks).
 */

export interface Place {
  longitude: number;
  latitude: number;
}
export type Vector = readonly [number, number, number];

/** When each part starts. `end` is the moment the film goes over to the game. */
export const BEATS = { lost: 0, follow: 3000, colour: 7000, title: 10_400, end: 12_600 } as const;
/** The last move: into the globe, and into the game. */
export const LEAVE_MS = 550;

const RADIANS = Math.PI / 180;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** 0 before `from`, 1 after `to`. */
export const span = (time: number, from: number, to: number) => clamp((time - from) / (to - from));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const drift = (t: number) => t;

// ---- Places ----------------------------------------------------------------------

/** Villaluz is not a real village. It stands in the middle of Castilla. */
export const VILLALUZ: Place = { longitude: -3.4, latitude: 39.4 };

/**
 * The journeys to the past, in the order of the years. `at` is when the route arrives.
 * `dx` and `dy` put the picture next to its pin (1 = the radius of the globe).
 */
export const STOPS = [
  { zone: 3, year: 1200, longitude: -4, latitude: 39.9, at: 3950, dx: 0.4, dy: 0.12 },
  { zone: 2, year: 1211, longitude: -8.5, latitude: 42.9, at: 4450, dx: -0.1, dy: 0.44 },
  { zone: 4, year: 1519, longitude: -99.1, latitude: 19.4, at: 5450, dx: 0.02, dy: 0.44 },
  { zone: 7, year: 1812, longitude: -6.3, latitude: 36.5, at: 6350, dx: 0.24, dy: -0.4 },
] as const;
const ROUTE_START = 3600;

/** The Spanish words: where they show, and where they touch the globe. */
export const WORD_FLIGHTS = [
  { shows: 7150, flies: 8000, lands: 8450, x: -0.62, y: 0.5, longitude: -55, latitude: -8 },
  { shows: 7450, flies: 8350, lands: 8800, x: 0.6, y: 0.22, longitude: 22, latitude: 8 },
  { shows: 7750, flies: 8700, lands: 9150, x: -0.05, y: -0.3, ...VILLALUZ },
] as const;
/** The last word starts the big wave of colour. */
export const FLOOD = { from: 9150, to: 10_500 } as const;

// ---- The camera ------------------------------------------------------------------

export interface Camera extends Place {
  /** 1 = the normal size of the globe. */
  scale: number;
  /** How far the globe leans, in radians. */
  roll: number;
}

const KEYS: readonly (Camera & { at: number; ease: (t: number) => number })[] = [
  { at: 0, longitude: 790, latitude: 8, scale: 0.12, roll: -0.5, ease: drift },
  { at: 2900, longitude: -8, latitude: 27, scale: 1, roll: -0.12, ease: easeOut },
  { at: 4500, longitude: -46, latitude: 22, scale: 1.04, roll: 0, ease: easeInOut },
  { at: 7000, longitude: -50, latitude: 22, scale: 1.04, roll: 0, ease: drift },
  { at: 8200, longitude: -14, latitude: 22, scale: 1, roll: 0, ease: easeInOut },
  { at: 9000, longitude: -12, latitude: 22, scale: 1, roll: 0, ease: drift },
  // One full turn, while the colour goes around the world.
  { at: 11_000, longitude: -364, latitude: 33, scale: 1.1, roll: 0, ease: easeInOut },
  { at: 12_600, longitude: -363, latitude: 34, scale: 1.13, roll: 0, ease: drift },
];

export function cameraAt(time: number): Camera {
  const next = KEYS.findIndex((key) => key.at > time);
  if (next === -1) return KEYS.at(-1)!;
  if (next === 0) return KEYS[0]!;
  const [a, b] = [KEYS[next - 1]!, KEYS[next]!];
  const t = b.ease(span(time, a.at, b.at));
  const mix = (key: keyof Camera) => a[key] + (b[key] - a[key]) * t;
  return {
    longitude: mix('longitude'),
    latitude: mix('latitude'),
    scale: mix('scale'),
    roll: mix('roll'),
  };
}

/** How fast the globe turns: the degrees that one picture of a film (1/60 s) sees. */
export const turnBlur = (time: number) =>
  Math.min(14, Math.abs(cameraAt(time + 8).longitude - cameraAt(time - 8).longitude));

// ---- Points on the globe ---------------------------------------------------------

/** A place as a point on a globe with radius 1. */
export function toVector({ longitude, latitude }: Place): Vector {
  const [l, p] = [longitude * RADIANS, latitude * RADIANS];
  return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)];
}

/** Where the camera sees a point: x to the right, y up, z to the player (below 0 = behind). */
export function project([x, y, z]: Vector, camera: Camera): Vector {
  const [l, p] = [camera.longitude * RADIANS, camera.latitude * RADIANS];
  const right = x * Math.cos(l) - z * Math.sin(l);
  const front = x * Math.sin(l) + z * Math.cos(l);
  const up = y * Math.cos(p) - front * Math.sin(p);
  const near = y * Math.sin(p) + front * Math.cos(p);
  const [c, s] = [Math.cos(camera.roll), Math.sin(camera.roll)];
  return [
    (right * c - up * s) * camera.scale,
    (right * s + up * c) * camera.scale,
    near * camera.scale,
  ];
}

/** A point on the way from a to b. A long way goes high above the ground. */
function flight(a: Vector, b: Vector, t: number): Vector {
  const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  if (angle < 1e-6) return a;
  const [p, q] = [Math.sin((1 - t) * angle), Math.sin(t * angle)];
  const height = (1 + Math.sin(Math.PI * t) * Math.min(0.3, angle * 0.22)) / Math.sin(angle);
  return [0, 1, 2].map((i) => (a[i]! * p + b[i]! * q) * height) as unknown as Vector;
}

const LEGS = STOPS.map((stop, i) => ({
  from: toVector(STOPS[i - 1] ?? VILLALUZ),
  to: toVector(stop),
  starts: STOPS[i - 1]?.at ?? ROUTE_START,
  ends: stop.at,
}));
const POINTS_PER_LEG = 48;

/** The route so far, one line for each journey. The last point of the last line is its head. */
export function routeAt(time: number): Vector[][] {
  return LEGS.filter((leg) => time > leg.starts).map((leg) => {
    const reach = easeInOut(span(time, leg.starts, leg.ends));
    const count = Math.max(1, Math.ceil(reach * POINTS_PER_LEG));
    return Array.from({ length: count + 1 }, (_, i) =>
      flight(leg.from, leg.to, (reach * i) / count),
    );
  });
}

/** How clear the route and its pictures are. They go away when the words come. */
export const routeShare = (time: number) => 1 - span(time, BEATS.colour - 150, BEATS.colour + 250);

// ---- Colour ----------------------------------------------------------------------

export interface Splash {
  centre: Vector;
  /** How far the colour goes, in radians. */
  reach: number;
}

/** Every place where the colour is back. The first one is the wave that goes around the world. */
export function splashesAt(time: number): Splash[] {
  return [
    { centre: toVector(VILLALUZ), reach: easeInOut(span(time, FLOOD.from, FLOOD.to)) * 3.6 },
    ...STOPS.map((stop) => ({
      centre: toVector(stop),
      reach: easeOut(span(time, stop.at, stop.at + 700)) * (stop.zone === 4 ? 0.3 : 0.13),
    })),
    ...WORD_FLIGHTS.map((word) => ({
      centre: toVector(word),
      reach: easeOut(span(time, word.lands, word.lands + 700)) * 0.42,
    })),
  ];
}

// ---- Things in front of the globe ------------------------------------------------

export interface Sprite {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

/** A soft arrival: a little too large, one time, then the right size. */
const pop = (t: number) => (t <= 0 ? 0 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

/** The picture of each stop, next to its pin. */
export function stopSprites(time: number): Sprite[] {
  const camera = cameraAt(time);
  return STOPS.map((stop) => {
    const [x, y] = project(toVector(stop), camera);
    const grown = pop(span(time, stop.at, stop.at + 420));
    return {
      x: x + stop.dx * grown,
      y: y + stop.dy * grown,
      scale: grown,
      opacity: Math.min(clamp(grown * 2), routeShare(time)),
    };
  });
}

/** The Spanish words: they show, they wait, they fly into the globe. */
export function wordSprites(time: number): Sprite[] {
  const camera = cameraAt(time);
  return WORD_FLIGHTS.map((word) => {
    const [x, y] = project(toVector(word), camera);
    const way = span(time, word.flies, word.lands) ** 2;
    return {
      x: word.x + (x - word.x) * way,
      y: word.y + (y - word.y) * way + Math.sin(Math.PI * way) * 0.18,
      scale: pop(span(time, word.shows, word.shows + 420)) * (1 - 0.8 * way),
      opacity: clamp((time - word.shows) / 200) * (1 - span(time, word.lands - 60, word.lands)),
    };
  });
}

/** Which line of text shows, 0 to 2. */
export const captionAt = (time: number) => (time < BEATS.follow ? 0 : time < BEATS.colour ? 1 : 2);
