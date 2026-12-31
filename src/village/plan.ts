/**
 * The plan of the village map: where each place stands, and the roads between the places.
 * Pure data and functions. The game and the painting (scripts/art/sources/village.mjs) use the
 * same plan, so the character always walks on the painted road.
 */

export const PLACE_IDS = [
  'plaza',
  'fountain',
  'garden',
  'home',
  'post',
  'workshop',
  'well',
  'lamp',
  'painting',
  'museum',
  'library',
  'school',
  'tower',
  'world',
] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

/** Small living things. They move and say their name. They open nothing. */
export const RESIDENT_IDS = ['donkey', 'sheep', 'cat', 'mill'] as const;
export type ResidentId = (typeof RESIDENT_IDS)[number];

export type Point = readonly [x: number, y: number];
/** A road from one stop to another. `bend` moves its middle to the side, as a share of its length. */
export type Road = readonly [from: string, to: string, bend: number];

export interface VillagePlan {
  width: number;
  height: number;
  /** How far the painting goes on past each edge, so that no screen shows an empty side. */
  bleed: Point;
  /** The size of a normal building. The plaza is larger. */
  size: number;
  /** The middle of the foot of each building. The character stops just below it. */
  places: Readonly<Record<PlaceId, Point>>;
  residents: Readonly<Record<ResidentId, Point>>;
  /** Where roads meet. No building stands here. */
  corners: Readonly<Record<string, Point>>;
  /** The river, from the hills to the edge of the painting. */
  river: readonly Point[];
  roads: readonly Road[];
}

export type Shape = 'wide' | 'tall';

export const PLANS: Readonly<Record<Shape, VillagePlan>> = {
  wide: {
    width: 1600,
    height: 900,
    bleed: [320, 300],
    size: 212,
    places: {
      world: [205, 268],
      tower: [462, 262],
      museum: [722, 250],
      library: [985, 262],
      school: [1240, 298],
      lamp: [1462, 262],
      post: [312, 478],
      plaza: [690, 545],
      fountain: [598, 775],
      painting: [1000, 530],
      workshop: [1268, 560],
      well: [1480, 520],
      home: [822, 822],
      garden: [1110, 800],
    },
    residents: {
      donkey: [1330, 775],
      sheep: [1490, 730],
      cat: [962, 850],
      mill: [1172, 100],
    },
    corners: { north: [850, 345], west: [505, 400], east: [1120, 410], south: [910, 655] },
    river: [
      [1360, 96],
      [1376, 200],
      [1350, 310],
      [1352, 430],
      [1392, 540],
      [1404, 680],
      [1450, 830],
      [1530, 980],
      [1660, 1220],
    ],
    roads: [
      ['world', 'west', -0.12],
      ['tower', 'west', 0.1],
      ['west', 'post', -0.1],
      ['west', 'plaza', 0.1],
      ['museum', 'north', 0.15],
      ['library', 'north', -0.15],
      ['north', 'plaza', 0.12],
      ['north', 'east', -0.08],
      ['east', 'school', 0.1],
      ['school', 'lamp', 0.12],
      ['east', 'painting', 0.12],
      ['east', 'workshop', -0.1],
      ['workshop', 'well', 0.15],
      ['plaza', 'south', 0.12],
      ['plaza', 'fountain', 0.1],
      ['fountain', 'home', 0.12],
      ['painting', 'south', 0.12],
      ['south', 'home', -0.12],
      ['south', 'garden', 0.12],
    ],
  },
  tall: {
    width: 900,
    height: 1560,
    bleed: [345, 340],
    size: 232,
    places: {
      tower: [160, 270],
      museum: [450, 252],
      world: [740, 272],
      library: [160, 572],
      lamp: [450, 535],
      school: [740, 572],
      garden: [160, 872],
      plaza: [450, 868],
      painting: [740, 866],
      post: [160, 1172],
      home: [450, 1168],
      well: [740, 1168],
      workshop: [160, 1470],
      fountain: [455, 1462],
    },
    residents: {
      donkey: [655, 1345],
      sheep: [840, 1510],
      cat: [590, 1190],
      mill: [610, 85],
    },
    corners: {
      north: [300, 345],
      northeast: [606, 332],
      west: [312, 640],
      east: [588, 625],
      southwest: [298, 938],
      southeast: [604, 950],
      south: [310, 1240],
    },
    river: [
      [1250, 1290],
      [1040, 1322],
      [880, 1352],
      [760, 1420],
      [690, 1530],
      [680, 1680],
      [740, 1900],
    ],
    roads: [
      ['tower', 'north', 0.14],
      ['museum', 'north', -0.1],
      ['museum', 'northeast', 0.14],
      ['world', 'northeast', -0.08],
      ['north', 'west', 0.14],
      ['northeast', 'east', 0.12],
      ['library', 'west', 0.16],
      ['lamp', 'west', -0.1],
      ['lamp', 'east', 0.16],
      ['school', 'east', -0.1],
      ['west', 'southwest', 0.12],
      ['east', 'southeast', -0.14],
      ['garden', 'southwest', 0.1],
      ['plaza', 'southwest', -0.16],
      ['plaza', 'southeast', 0.1],
      ['painting', 'southeast', -0.16],
      ['southeast', 'well', -0.12],
      ['southwest', 'south', -0.13],
      ['post', 'south', 0.16],
      ['home', 'south', -0.1],
      ['south', 'workshop', 0.14],
      ['south', 'fountain', -0.12],
    ],
  },
};

/** The share of a building's size between its foot and the place where the character stops. */
const DOORSTEP = 0.13;

export function stopPoint(plan: VillagePlan, stop: string): Point {
  const place = plan.places[stop as PlaceId];
  if (place) return [place[0], place[1] + plan.size * DOORSTEP];
  const corner = plan.corners[stop];
  if (!corner) throw new Error(`No stop "${stop}" on the village map`);
  return corner;
}

/** The middle control point of a road (a quadratic curve). */
export function roadBend(a: Point, b: Point, bend: number): Point {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return [(a[0] + b[0]) / 2 - dy * bend * 2, (a[1] + b[1]) / 2 + dx * bend * 2];
}

const STEPS = 10;

/** Points along one road, with both ends. */
export function roadPoints(plan: VillagePlan, [from, to, bend]: Road): Point[] {
  const [a, b] = [stopPoint(plan, from), stopPoint(plan, to)];
  const c = roadBend(a, b, bend);
  return Array.from({ length: STEPS + 1 }, (_, i): Point => {
    const t = i / STEPS;
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return [a[0] * p + c[0] * q + b[0] * r, a[1] * p + c[1] * q + b[1] * r];
  });
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const walkLength = (points: readonly Point[]): number =>
  points.reduce((sum, point, i) => (i === 0 ? 0 : sum + distance(points[i - 1]!, point)), 0);

/** The shortest walk on the roads between two stops. One point when they are the same stop. */
export function walk(plan: VillagePlan, from: string, to: string): Point[] {
  interface Way {
    length: number;
    points: Point[];
  }
  const ways = new Map<string, Way>([[from, { length: 0, points: [stopPoint(plan, from)] }]]);
  const done = new Set<string>();
  for (;;) {
    let here: string | null = null;
    for (const [stop, way] of ways) {
      if (!done.has(stop) && (here === null || way.length < ways.get(here)!.length)) here = stop;
    }
    if (here === null) throw new Error(`No road from "${from}" to "${to}"`);
    const way = ways.get(here)!;
    if (here === to) return way.points;
    done.add(here);
    for (const road of plan.roads) {
      if (road[0] !== here && road[1] !== here) continue;
      const next = road[0] === here ? road[1] : road[0];
      const points = roadPoints(plan, road);
      if (road[1] === here) points.reverse();
      const length = way.length + walkLength(points);
      if (length < (ways.get(next)?.length ?? Infinity)) {
        ways.set(next, { length, points: [...way.points, ...points.slice(1)] });
      }
    }
  }
}
