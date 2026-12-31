/**
 * The map of the world on the globe of the opening film (docs/opening.md).
 * The picture is flat: the left edge is 180° west, the top edge is the north pole.
 * The coast lines come from Natural Earth (public domain), made simpler: world-land.json,
 * one list for each piece of land: longitude, latitude, … in tenths of a degree.
 */
import { readFileSync } from 'node:fs';
import {
  C,
  circle,
  clip,
  dark,
  ell,
  g,
  lin,
  line,
  path,
  patches,
  rect,
  rng,
  svg,
} from '../lib.mjs';

const LAND = JSON.parse(readFileSync(new URL('./world-land.json', import.meta.url), 'utf8'));

const W = 3072;
const H = W / 2;
const x = (longitude) => ((longitude + 180) / 360) * W;
const y = (latitude) => ((90 - latitude) / 180) * H;

/** One piece of land. A piece that crosses the edge of the picture goes on past it. */
function coast(ring) {
  const points = [];
  let turn = 0;
  for (let i = 0; i < ring.length; i += 2) {
    if (i > 0 && ring[i] - ring[i - 2] > 1800) turn -= W;
    if (i > 0 && ring[i] - ring[i - 2] < -1800) turn += W;
    points.push([x(ring[i] / 10) + turn, y(ring[i + 1] / 10)]);
  }
  if (ring[0] - ring.at(-2) > 1800) turn -= W;
  if (ring[0] - ring.at(-2) < -1800) turn += W;
  // Antarctica goes around the pole: it closes below the picture.
  if (turn !== 0) points.push([points.at(-1)[0], H + 99], [points[0][0], H + 99]);
  return [-W, 0, W]
    .map(
      (dx) => `M${points.map(([px, py]) => `${(px + dx).toFixed(1)} ${py.toFixed(1)}`).join('L')}Z`,
    )
    .join('');
}
const COAST = LAND.map(coast).join('');

/** Mountain chains: [longitude, latitude, size]. */
const MOUNTAINS = [
  ...[
    [-125, 55],
    [-119, 51],
    [-114, 46],
    [-109, 41],
    [-106, 36],
    [-104, 26],
    [-99, 19],
  ],
  ...[
    [-76, 4],
    [-78, -3],
    [-75, -11],
    [-70, -17],
    [-68, -24],
    [-70, -32],
    [-71, -40],
  ],
  ...[
    [8, 46],
    [13, 47],
    [24, 46],
    [43, 42],
    [60, 58],
    [60, 64],
    [-6, 32],
    [2, 34],
  ],
  ...[
    [38, 9],
    [36, -3],
    [29, -29],
    [72, 37],
    [80, 32],
    [87, 29],
    [94, 30],
    [88, 43],
    [98, 47],
  ],
  ...[
    [128, 62],
    [140, 66],
    [138, 36],
    [148, -35],
    [141, -5],
    [14, 65],
    [-42, 70],
  ],
];

/** Dry land gets sand. Wet land gets a deeper green. */
const SAND = [
  [5, 24, 260, 90],
  [25, 24, 160, 85],
  [46, 23, 110, 80],
  [62, 30, 90, 50],
  [104, 42, 130, 45],
  [133, -25, 150, 80],
  [20, -23, 60, 60],
  [-111, 32, 70, 50],
  [-69, -24, 24, 70],
  [-4, 39, 26, 16],
];
const FOREST = [
  [-62, -5, 150, 90],
  [20, 1, 110, 65],
  [103, 2, 90, 60],
  [113, 0, 70, 50],
  [-90, 52, 260, 50],
  [40, 60, 260, 45],
  [110, 60, 330, 50],
  [-80, 38, 90, 55],
  [12, 51, 110, 40],
  [-7, 43, 22, 8],
];

function mountain(px, py, s) {
  return (
    path(`M${px - s} ${py}L${px} ${py - s * 1.25}L${px + s} ${py}Z`, '#A98A5E') +
    path(`M${px} ${py - s * 1.25}L${px + s} ${py}H${px + s * 0.1}Z`, '#775839') +
    path(
      `M${px - s * 0.36} ${py - s * 0.8}L${px} ${py - s * 1.25}L${px + s * 0.36} ${py - s * 0.8}L${px + s * 0.1} ${py - s * 0.66}L${px - s * 0.1} ${py - s * 0.84}Z`,
      '#FFF6E2',
    )
  );
}

function ship(px, py, s) {
  return g(
    path('M-34 6H34L22 26H-24Z', C.wood) +
      path('M-34 6H34L32 11H-32Z', C.gold) +
      line('M0 6V-52M-18 6V-34', dark(C.wood, 0.4), 4) +
      path('M3 -50Q38 -32 32 -4H3Z', '#FFF6E2') +
      path('M-15 -34Q4 -22 -1 -2H-15Z', '#F1D9AE') +
      path('M0 -52L18 -60L0 -64Z', C.geranium),
    `transform="translate(${px} ${py}) scale(${s})"`,
  );
}

function compass(px, py, s) {
  let out = circle(0, 0, 74, 'none', `stroke="${C.wood}" stroke-width="6"`);
  for (const [turn, reach] of [
    [45, 66],
    [135, 66],
    [225, 66],
    [315, 66],
    [0, 118],
    [90, 118],
    [180, 118],
    [270, 118],
  ])
    out += g(
      path(`M0 0L-15 -22L0 -${reach}Z`, C.terra) + path(`M0 0L15 -22L0 -${reach}Z`, '#2B2A4A'),
      `transform="rotate(${turn})"`,
    );
  return g(out + circle(0, 0, 13, C.gold), `transform="translate(${px} ${py}) scale(${s})"`);
}

function world() {
  const r = rng('world');
  const [ds, sea] = lin([
    [0, '#A9CDD0'],
    [0.3, '#4F9FAA'],
    [0.5, '#2F8A98'],
    [0.72, '#4596A5'],
    [1, '#A9CDD0'],
  ]);
  const [dl, land] = lin(
    [
      [0, '#F6F0E0'],
      [0.11, '#EFE8D2'],
      [0.17, '#A9B878'],
      [0.27, '#B9C072'],
      [0.34, '#EBCB82'],
      [0.42, '#E2B568'],
      [0.5, '#9DB162'],
      [0.6, '#C9BE6E'],
      [0.7, '#DDA45C'],
      [0.8, '#B9C072'],
      [0.86, '#F6F0E0'],
      [1, '#F6F0E0'],
    ],
    [0, 0, 0, 1],
  );
  let out = ds + rect(0, 0, W, H, sea);
  out += patches(r, 0, 0, W, H, ['#7FC3C4', '#1F7480', '#5FB0B4'], 170, [60, 210], [0.1, 0.24]);
  for (let i = 0; i < 150; i += 1) {
    const [px, py] = [r() * W, r.range(0.12, 0.86) * H];
    out += line(`M${px} ${py}q11 -11 22 0t22 0`, '#BFE6E0', 4.5, 'opacity="0.6"');
  }
  // Shallow water around the land, then the ink line of the coast.
  const edge = (colour, width, more = '') =>
    path(
      COAST,
      'none',
      `stroke="${colour}" stroke-width="${width}" stroke-linejoin="round" ${more}`,
    );
  out += edge('#9FDAD2', 34, 'opacity="0.35"') + edge('#D5F0E2', 17, 'opacity="0.5"');
  let inside = dl + rect(0, 0, W, H, land);
  inside += patches(
    r,
    0,
    H * 0.1,
    W,
    H * 0.75,
    ['#93A05A', '#F3DC9C', '#D08E4C'],
    420,
    [18, 80],
    [0.18, 0.4],
  );
  for (const [lon, lat, rx, ry] of SAND) {
    inside += ell(x(lon), y(lat), rx, ry, '#F2D48F', 'opacity="0.75"');
    inside += ell(
      x(lon) + rx * 0.2,
      y(lat) + ry * 0.2,
      rx * 0.6,
      ry * 0.5,
      '#E3A760',
      'opacity="0.5"',
    );
  }
  for (const [lon, lat, rx, ry] of FOREST) {
    inside += ell(x(lon), y(lat), rx, ry, '#7F9A4E', 'opacity="0.6"');
    inside += ell(x(lon) - rx * 0.2, y(lat), rx * 0.5, ry * 0.5, '#5F7F44', 'opacity="0.5"');
  }
  out += edge('#5B3A1E', 8) + clip(path(COAST), inside) + edge('#5B3A1E', 3.2);
  out += rect(0, y(-84.5), W, H, '#F6F0E0');
  for (const [lon, lat] of MOUNTAINS)
    for (const [dx, dy, s] of [
      [-17, -3, 14],
      [16, -2, 13],
      [0, 5, 19],
    ])
      out += mountain(x(lon) + dx, y(lat) + dy, s);
  for (let i = 1; i < 12; i += 1)
    out += line(`M${(i * W) / 12} 0V${H}`, '#F3DC9C', 2.5, 'opacity="0.35"');
  for (let i = 1; i < 6; i += 1)
    out += line(`M0 ${(i * H) / 6}H${W}`, '#F3DC9C', 2.5, 'opacity="0.35"');
  out += ship(x(-38), y(31), 1.35) + ship(x(78), y(-22), 1.2) + ship(x(-150), y(12), 1.2);
  out += compass(x(-28), y(-28), 0.95) + compass(x(-128), y(-25), 0.9);
  return svg(W, H, out);
}

export const worldArt = [
  {
    file: 'art/opening/world.webp',
    width: W,
    height: H,
    style: 'sprite',
    quality: 0.8,
    draw: world,
  },
];
