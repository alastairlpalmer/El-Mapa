/** Draws the gold route and the sparks of the opening film, in front of the globe. */
import {
  BEATS,
  FLOOD,
  project,
  routeAt,
  routeShare,
  span,
  splashesAt,
  STOPS,
  stopSprites,
  toVector,
  VILLALUZ,
  WORD_FLIGHTS,
  type Camera,
  type Vector,
} from '@/opening/film';

export interface OverlayFrame {
  time: number;
  camera: Camera;
  x: number;
  y: number;
  radius: number;
}
export interface OverlayColours {
  gold: string;
  glow: string;
  pin: string;
  pinEdge: string;
}

const TURN = Math.PI * 2;
/** Always the same "random" number for the same spark. */
const chance = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const SPARKS = 26;
const SPARK_MS = 750;
const WAVE_SPARKS = 70;

export function drawOverlay(
  pen: CanvasRenderingContext2D,
  { time, camera, x, y, radius }: OverlayFrame,
  colours: OverlayColours,
): void {
  pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
  const unit = radius / 300;
  const see = (point: Vector) => {
    const [px, py, pz] = project(point, camera);
    // A point high above the ground also shows beside the globe.
    const hidden = pz < 0 && Math.hypot(px, py) < camera.scale;
    return { x: x + px * radius, y: y - py * radius, hidden };
  };
  const dot = (px: number, py: number, size: number, colour: string) => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.arc(px, py, Math.max(0, size), 0, TURN);
    pen.fill();
  };

  const share = routeShare(time);
  const legs = share > 0 ? routeAt(time) : [];
  if (legs.length > 0) {
    pen.globalAlpha = share;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    for (const [width, colour, alpha] of [
      [11, colours.glow, 0.25],
      [6, colours.gold, 1],
    ] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = width * unit;
      pen.globalAlpha = share * alpha;
      for (const leg of legs) {
        pen.beginPath();
        let down = false;
        for (const point of leg.map(see)) {
          if (point.hidden) down = false;
          else if (down) pen.lineTo(point.x, point.y);
          else {
            pen.moveTo(point.x, point.y);
            down = true;
          }
        }
        pen.stroke();
      }
    }

    // A line from each pin to its picture, then the pins.
    const sprites = stopSprites(time);
    STOPS.forEach((stop, i) => {
      if (time < stop.at) return;
      const pin = see(toVector(stop));
      const sprite = sprites[i]!;
      pen.globalAlpha = share;
      pen.strokeStyle = colours.pinEdge;
      pen.lineWidth = 2 * unit;
      pen.beginPath();
      pen.moveTo(pin.x, pin.y);
      pen.lineTo(x + sprite.x * radius, y - sprite.y * radius);
      pen.stroke();
      dot(pin.x, pin.y, 7 * unit, colours.pinEdge);
      dot(pin.x, pin.y, 4.6 * unit, colours.pin);
    });

    // The head of the route: a small light.
    const head = see(legs.at(-1)!.at(-1)!);
    if (!head.hidden && time < STOPS.at(-1)!.at + 200) {
      for (const [size, alpha] of [
        [20, 0.18],
        [12, 0.35],
        [6, 1],
      ] as const) {
        pen.globalAlpha = share * alpha;
        dot(head.x, head.y, size * unit, colours.glow);
      }
    }
  }

  // Sparks: where the route arrives, and where a word touches the globe.
  const bursts = [
    ...STOPS.map((stop) => ({ at: stop.at, place: stop, size: 0.6 })),
    ...WORD_FLIGHTS.map((word) => ({ at: word.lands, place: word, size: 1 })),
  ];
  bursts.forEach(({ at, place, size }, b) => {
    const age = span(time, at, at + SPARK_MS);
    if (age <= 0 || age >= 1) return;
    const from = see(toVector(place));
    if (from.hidden) return;
    for (let i = 0; i < SPARKS; i += 1) {
      const angle = chance(i, b) * TURN;
      const reach = (0.12 + chance(i, b + 9) * 0.4) * size * (1 - (1 - age) ** 3);
      pen.globalAlpha = (1 - age) ** 1.4;
      dot(
        from.x + Math.cos(angle) * reach * radius,
        from.y + Math.sin(angle) * reach * radius + age * age * 30 * unit,
        (1.5 + chance(i, b + 5) * 3.5) * unit * (1 - age * 0.5),
        i % 3 ? colours.gold : colours.glow,
      );
    }
  });

  // Sparks on the edge of the big wave.
  if (time > FLOOD.from && time < FLOOD.to) {
    const reach = splashesAt(time)[0]!.reach;
    const fade = Math.sin(Math.PI * span(time, FLOOD.from, FLOOD.to));
    for (let i = 0; i < WAVE_SPARKS; i += 1) {
      const far = reach + (chance(i, 1) - 0.6) * 0.22;
      if (far <= 0 || far >= Math.PI) continue;
      const point = see(
        around(toVector(VILLALUZ), far, chance(i, 2) * TURN, 1.01 + chance(i, 3) * 0.07),
      );
      if (point.hidden) continue;
      pen.globalAlpha = fade * (0.4 + 0.6 * chance(i, 4));
      dot(point.x, point.y, (1.2 + chance(i, 5) * 3.2) * unit, i % 3 ? colours.gold : colours.glow);
    }
  }

  // The end: a pin falls on Villaluz. The story starts there.
  const fall = span(time, BEATS.title, BEATS.title + 450);
  if (fall > 0) {
    const pin = see(toVector(VILLALUZ));
    const high = (1 - fall) ** 2 * 120 * unit;
    const ring = span(time, BEATS.title + 400, BEATS.title + 1300);
    if (ring > 0 && ring < 1) {
      pen.globalAlpha = 1 - ring;
      pen.strokeStyle = colours.glow;
      pen.lineWidth = 3 * unit;
      pen.beginPath();
      pen.arc(pin.x, pin.y, ring * 60 * unit, 0, TURN);
      pen.stroke();
    }
    pen.globalAlpha = fall;
    const [top, size] = [pin.y - high - 26 * unit, 11 * unit];
    pen.fillStyle = colours.pin;
    pen.beginPath();
    pen.arc(pin.x, top, size, Math.PI * 0.9, TURN + Math.PI * 0.1);
    pen.lineTo(pin.x, pin.y - high);
    pen.closePath();
    pen.fill();
    dot(pin.x, top, 4.5 * unit, colours.pinEdge);
  }
  pen.globalAlpha = 1;
}

/** The point at `far` radians from the middle, in one direction, at one height. */
function around(m: Vector, far: number, direction: number, height: number): Vector {
  const flat = Math.hypot(m[0], m[2]);
  const east: Vector = [m[2] / flat, 0, -m[0] / flat];
  const north: Vector = [m[1] * east[2], flat, -m[1] * east[0]];
  const [c, s] = [Math.cos(far), Math.sin(far)];
  const [e, n] = [Math.cos(direction) * s, Math.sin(direction) * s];
  return [0, 1, 2].map(
    (i) => (m[i]! * c + east[i]! * e + north[i]! * n) * height,
  ) as unknown as Vector;
}
