/**
 * Cádiz during the French siege, 1810–1812 (Zone 7, La Otra Cara).
 * Painted like the other zones, but in the light of Cádiz: white houses, a blue sea, the
 * shell stone of the walls and many watchtowers on the roofs. Warm daylight, short blue shadows
 * (art bible 2.1 and 6.1). No text in the pictures.
 */
import {
  blur,
  circle,
  clip,
  cloud,
  contact,
  dark,
  ell,
  g,
  leaves,
  light,
  lin,
  line,
  mix,
  paving,
  path,
  patches,
  pool,
  rect,
  rng,
  tiles,
  wood,
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { floorFade, vignette } from './zone2.mjs';
import { Z7, sheet } from './zone7-people.mjs';

const L = -320;
const R = 2240;
const W = R - L;
const n = (v) => Math.round(v * 10) / 10;

// ---- Parts --------------------------------------------------------------------------------

/** The clear sky over the bay, with a few high clouds. */
const daySky = () => {
  const r = rng('cadiz-sky');
  let out = sky('#3F8FD0', '#8EC3E6', '#E9F2EE', 0.45) + pool(1500, 260, 900, 500, '#FFF3D0', 0.7);
  for (const [x, y, w] of [
    [120, 60, 520],
    [1180, -10, 640],
    [1900, 120, 420],
    [620, 220, 300],
  ])
    out += cloud(r, x, y, w, { top: '#FFFFFF', bottom: '#BFD2E6' });
  return full(out);
};

/** A flat sea with small light lines, from y0 to y1. */
function sea(r, y0, y1, glints = 140) {
  const [d, f] = lin([
    [0, '#7FC3CF'],
    [0.35, Z7.bay],
    [1, Z7.sea],
  ]);
  let out = d + rect(L, y0, W, y1 - y0, f);
  for (let i = 0; i < glints; i += 1) {
    const y = r.range(y0 + 4, y1);
    const k = (y - y0) / (y1 - y0);
    const w = 10 + k * 60;
    out += line(
      `M${n(r.range(L, R))} ${n(y)}h${n(w)}`,
      r() < 0.6 ? '#FFFFFF' : '#CFEFF2',
      n(1.5 + k * 3),
      `opacity="${n(r.range(0.3, 0.8))}"`,
    );
  }
  return out;
}

/** A sailing ship, side on. (x, y) is the water line in the middle. */
function ship(x, y, s, { flag = 'spain', sails = '#F3EEDC', hull = '#4A3426' } = {}) {
  const k = (v) => n(v * s);
  let out =
    ell(x, y + k(6), k(170), k(10), '#1E5A82', 'opacity="0.35"') +
    path(
      `M${x - k(160)} ${y - k(40)}H${x + k(170)}L${x + k(130)} ${y + k(4)}H${x - k(140)}Z`,
      hull,
    ) +
    rect(x - k(150), y - k(30), k(300), k(8), '#E9D59A') +
    Array.from({ length: 9 }, (_, i) =>
      rect(x - k(120) + i * k(30), y - k(28), k(10), k(5), '#1E1614'),
    ).join('');
  for (const [mx, h] of [
    [-90, 230],
    [10, 270],
    [100, 210],
  ]) {
    out += line(`M${x + k(mx)} ${y - k(40)}V${y - k(40 + h)}`, '#3A2A20', k(5));
    for (let i = 0; i < 3; i += 1) {
      const top = y - k(40 + h * (0.92 - i * 0.3));
      const w = k(70 - i * 8) * (h / 230);
      out += path(
        `M${x + k(mx) - w} ${top}H${x + k(mx) + w}Q${x + k(mx) + w + k(8)} ${top + k(h * 0.13)} ${x + k(mx) + w * 0.9} ${top + k(h * 0.26)}H${x + k(mx) - w * 0.9}Q${x + k(mx) - w + k(4)} ${top + k(h * 0.13)} ${x + k(mx) - w} ${top}Z`,
        i === 2 ? sails : mix(sails, '#FFFFFF', 0.4),
      );
    }
  }
  out +=
    line(
      `M${x - k(160)} ${y - k(40)}L${x - k(90)} ${y - k(270)}L${x + k(10)} ${y - k(310)}L${x + k(100)} ${y - k(250)}L${x + k(210)} ${y - k(50)}`,
      '#3A2A20',
      k(2),
      'opacity="0.6"',
    ) + line(`M${x + k(170)} ${y - k(40)}L${x + k(240)} ${y - k(70)}`, '#3A2A20', k(4));
  const fx = x - k(160);
  const fy = y - k(70);
  out += line(`M${fx} ${y - k(40)}V${fy - k(10)}`, '#3A2A20', k(3));
  out +=
    flag === 'spain'
      ? rect(fx - k(50), fy - k(10), k(50), k(36), Z7.red) +
        rect(fx - k(50), fy - k(1), k(50), k(18), Z7.gold)
      : rect(fx - k(50), fy - k(10), k(50), k(36), '#1F3A78') +
        rect(fx - k(50), fy - k(10), k(24), k(16), '#C8C8D4');
  return out;
}

/** Far smoke of cannon fire across the bay: the siege. */
const smoke = (r, x, y, s) =>
  blur(
    s * 0.12,
    Array.from({ length: 6 }, (_, i) =>
      circle(
        x + i * s * 0.35 + r.range(-6, 6),
        y - i * s * 0.25,
        s * (0.35 + i * 0.1),
        r.pick(['#E4E2DC', '#CFCCC6', '#F1EEE6']),
        'opacity="0.7"',
      ),
    ).join(''),
  );

/** A tall window of Cádiz with green shutters and an iron balcony. */
function cadizWindow(x, y, w, h, { balcony = true, open = 0.3, wall = Z7.lime } = {}) {
  let out =
    rect(x - 10, y - 14, w + 20, h + 18, light(wall, 0.4)) +
    rect(x, y, w, h, '#2E3B5E') +
    rect(x + w * 0.1, y + h * 0.1, w * 0.3, h * 0.8, '#41587F', 'opacity="0.7"');
  // Green shutters, a little open.
  out +=
    rect(x - w * open, y, w * 0.5, h, Z7.shutter) +
    rect(x + w * (0.5 + open), y, w * 0.5, h, dark(Z7.shutter, 0.1));
  for (let i = 1; i < 10; i += 1) {
    const ly = y + (i * h) / 10;
    out += line(
      `M${n(x - w * open + 4)} ${n(ly)}h${n(w * 0.5 - 8)}M${n(x + w * (0.5 + open) + 4)} ${n(ly)}h${n(w * 0.5 - 8)}`,
      dark(Z7.shutter, 0.35),
      2,
    );
  }
  out +=
    rect(x - 14, y - 22, w + 28, 10, light(wall, 0.2)) +
    blur(3, rect(x - 10, y - 12, w + 20, 10, Z7.limeShade, 'opacity="0.6"'));
  if (balcony) {
    const b = y + h - h * 0.34;
    out +=
      rect(x - 22, y + h - 4, w + 44, 12, Z7.stone) +
      blur(3, rect(x - 18, y + h + 8, w + 36, 12, '#5B6FA3', 'opacity="0.35"')) +
      line(`M${x - 18} ${n(b)}H${x + w + 18}M${x - 18} ${y + h - 4}H${x + w + 18}`, '#2A2A30', 4) +
      line(
        Array.from(
          { length: Math.round(w / 12) + 3 },
          (_, i) => `M${n(x - 18 + i * 12)} ${n(b)}V${y + h - 4}`,
        ).join(''),
        '#2A2A30',
        2.2,
      );
  }
  return out;
}

/** A house of Cádiz: flat roof with a low wall, lime or a pale colour, tall windows. */
function house(r, x, w, top, { colour = Z7.lime, ground = 706, floors = 3, lit = 'right' } = {}) {
  const h = ground - top;
  const [d, f] = lin(
    [
      [0, mix(colour, Z7.limeShade, lit === 'right' ? 0.45 : 0)],
      [0.5, colour],
      [1, mix(colour, '#FFF6DE', lit === 'right' ? 0.35 : 0)],
    ],
    [0, 0, 1, 0.1],
  );
  let out =
    d +
    rect(x, top, w, h, f) +
    patches(
      r,
      x,
      top,
      w,
      h,
      [light(colour, 0.4), mix(colour, Z7.limeShade, 0.5)],
      18,
      [20, 70],
      [0.08, 0.2],
    ) +
    rect(x - 6, top - 26, w + 12, 26, light(colour, 0.25)) +
    rect(x - 6, top - 4, w + 12, 8, mix(colour, Z7.limeShade, 0.7)) +
    rect(x, h * 0 + ground - 40, w, 40, mix(colour, Z7.stone, 0.6));
  const cols = Math.max(1, Math.round(w / 170));
  const fh = (h - 60) / floors;
  for (let fl = 0; fl < floors; fl += 1)
    for (let c = 0; c < cols; c += 1) {
      const ww = Math.min(78, (w / cols) * 0.46);
      const wx = x + ((c + 0.5) * w) / cols - ww / 2;
      const wy = top + 40 + fl * fh;
      out += cadizWindow(wx, wy, ww, fh * 0.62, {
        balcony: fl > 0 && r() < 0.8,
        open: r.range(0.1, 0.4),
        wall: colour,
      });
    }
  return out;
}

/** A watchtower (torre mirador) on a roof. (x, base) is the middle of its foot. */
export function mirador(
  r,
  x,
  base,
  w,
  h,
  { colour = Z7.lime, turret = 'flat', scope = false } = {},
) {
  const top = base - h;
  const [d, f] = lin(
    [
      [0, mix(colour, Z7.limeShade, 0.55)],
      [0.55, colour],
      [1, light(colour, 0.3)],
    ],
    [0, 0, 1, 0],
  );
  let out = d + rect(x - w / 2, top, w, h, f);
  out +=
    rect(x - w / 2 - 6, top - 12, w + 12, 14, light(colour, 0.3)) +
    rect(x - w * 0.18, top + h * 0.18, w * 0.36, h * 0.24, '#2E3B5E', `rx="${n(w * 0.18)}"`) +
    rect(x - w * 0.12, top + h * 0.55, w * 0.24, h * 0.16, '#2E3B5E');
  if (turret === 'garita') {
    // A small sentry box at the corner, with a dome.
    out +=
      rect(x + w / 2 - w * 0.3, top - w * 0.42, w * 0.3, w * 0.42, light(colour, 0.15)) +
      path(
        `M${n(x + w / 2 - w * 0.32)} ${n(top - w * 0.42)}Q${n(x + w / 2 - w * 0.15)} ${n(top - w * 0.72)} ${n(x + w / 2 + 2)} ${n(top - w * 0.42)}Z`,
        Z7.ochre,
      );
  } else if (turret === 'balcony') {
    out += line(
      `M${n(x - w / 2 - 6)} ${n(top - 34)}H${n(x + w / 2 + 6)}` +
        Array.from(
          { length: 8 },
          (_, i) => `M${n(x - w / 2 + (i * w) / 7)} ${n(top - 34)}V${top - 12}`,
        ).join(''),
      '#2A2A30',
      3,
    );
  }
  if (scope)
    out +=
      line(`M${n(x - w * 0.2)} ${top - 14}L${n(x - w * 0.05)} ${top - 60}`, '#3A2A20', 4) +
      g(
        rect(-36, -7, 72, 14, '#8A6230', 'rx="5"') + rect(24, -9, 14, 18, '#D9B45A', 'rx="3"'),
        `transform="translate(${n(x - w * 0.05)} ${top - 66}) rotate(-12)"`,
      );
  return out;
}

/** The red and gold flag of Spain at sea (since 1785), on a pole. */
export function flag(x, y, w, h, wave = 1) {
  const q = w * 0.12 * wave;
  const bands = [
    [0, 0.25, Z7.red],
    [0.25, 0.75, Z7.gold],
    [0.75, 1, Z7.red],
  ];
  return (
    line(`M${x} ${y - 10}V${y + h * 3.2}`, '#4A3426', 7) +
    circle(x, y - 12, 7, '#D9B45A') +
    bands
      .map(([a, b, c]) =>
        path(
          `M${x} ${n(y + h * a)}Q${n(x + w * 0.5)} ${n(y + h * a - q)} ${n(x + w)} ${n(y + h * a)}V${n(y + h * b)}Q${n(x + w * 0.5)} ${n(y + h * b - q)} ${x} ${n(y + h * b)}Z`,
          c,
        ),
      )
      .join('') +
    path(
      `M${n(x + w * 0.5)} ${y}Q${n(x + w * 0.75)} ${n(y - q)} ${n(x + w)} ${y}V${y + h}Q${n(x + w * 0.75)} ${n(y + h - q)} ${n(x + w * 0.5)} ${y + h}Z`,
      '#2E3A66',
      'opacity="0.12"',
    )
  );
}

/** A garland of small flags across a street. */
const bunting = (x0, y0, x1, y1, sag, count) => {
  let out = line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag} ${x1} ${y1}`, '#5A4434', 3);
  for (let i = 1; i < count; i += 1) {
    const t = i / count;
    const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * ((x0 + x1) / 2) + t ** 2 * x1;
    const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag) + t ** 2 * y1;
    out += path(
      `M${n(x - 14)} ${n(y)}H${n(x + 14)}L${n(x)} ${n(y + 34)}Z`,
      i % 2 ? Z7.red : Z7.gold,
    );
  }
  return out;
};

const barrel = (x, y, s, c = '#9A6A3E') =>
  contact(x, y + 2, 48 * s, 9 * s, 0.4) +
  path(
    `M${n(x - 38 * s)} ${y}Q${n(x - 48 * s)} ${n(y - 55 * s)} ${n(x - 38 * s)} ${n(y - 110 * s)}H${n(x + 38 * s)}Q${n(x + 48 * s)} ${n(y - 55 * s)} ${n(x + 38 * s)} ${y}Z`,
    c,
  ) +
  path(
    `M${n(x + 10 * s)} ${y}Q${n(x + 20 * s)} ${n(y - 55 * s)} ${n(x + 10 * s)} ${n(y - 110 * s)}H${n(x + 38 * s)}Q${n(x + 48 * s)} ${n(y - 55 * s)} ${n(x + 38 * s)} ${y}Z`,
    light(c, 0.2),
  ) +
  [0.14, 0.4, 0.6, 0.86]
    .map((k) =>
      line(`M${n(x - 44 * s)} ${n(y - 110 * s * k)}H${n(x + 44 * s)}`, '#4A4448', n(6 * s)),
    )
    .join('') +
  ell(x, y - 110 * s, 38 * s, 8 * s, dark(c, 0.2));

const crate = (r, x, y, w, h) =>
  contact(x + w / 2, y + 2, w * 0.6, 8, 0.4) +
  wood(r, x, y - h, w, h, '#B98A56', { boards: 3 }) +
  line(`M${x} ${y - h}L${x + w} ${y}M${x} ${y}L${x + w} ${y - h}`, '#7A5232', 6) +
  rect(x, y - h, w, h, 'none', 'stroke="#7A5232" stroke-width="7"');

/** A wooden chair of the time, seen from the front. */
const chair = (x, y, s = 1, c = '#7B5234') =>
  rect(x - 34 * s, y - 170 * s, 8 * s, 170 * s, dark(c, 0.2)) +
  rect(x + 26 * s, y - 170 * s, 8 * s, 170 * s, c) +
  rect(x - 34 * s, y - 165 * s, 68 * s, 10 * s, c) +
  rect(x - 34 * s, y - 135 * s, 68 * s, 8 * s, c) +
  path(
    `M${x - 42 * s} ${y - 80 * s}H${x + 42 * s}L${x + 36 * s} ${y - 66 * s}H${x - 36 * s}Z`,
    '#C99A5E',
  ) +
  rect(x - 30 * s, y - 66 * s, 6 * s, 66 * s, dark(c, 0.3)) +
  rect(x + 24 * s, y - 66 * s, 6 * s, 66 * s, dark(c, 0.1));

/** A round marble café table with an iron foot, and a cup. */
const table = (x, y, s = 1, cup = true) =>
  contact(x, y + 2, 70 * s, 10 * s, 0.45) +
  line(
    `M${x} ${y - 110 * s}V${y - 10 * s}M${x - 40 * s} ${y}Q${x} ${y - 24 * s} ${x + 40 * s} ${y}`,
    '#2A2A30',
    n(8 * s),
  ) +
  ell(x, y - 114 * s, 86 * s, 18 * s, '#C9C4BC') +
  ell(x, y - 120 * s, 86 * s, 18 * s, '#F1EEE8') +
  ell(x + 20 * s, y - 124 * s, 40 * s, 7 * s, '#FFFFFF', 'opacity="0.6"') +
  (cup
    ? ell(x - 20 * s, y - 126 * s, 18 * s, 5 * s, '#E6E0D6') +
      path(
        `M${x - 32 * s} ${y - 150 * s}H${x - 8 * s}L${x - 11 * s} ${y - 128 * s}H${x - 29 * s}Z`,
        '#FFFFFF',
      ) +
      ell(x - 20 * s, y - 150 * s, 12 * s, 3 * s, '#5A3420') +
      line(`M${x - 8 * s} ${y - 146 * s}q10 2 0 12`, '#E6E0D6', n(3 * s))
    : '');

/** A hanging oil lamp. */
const oilLamp = (x, y, drop) =>
  line(`M${x} ${y - drop}V${y}`, '#3A3030', 3) +
  pool(x, y + 30, 120, 90, '#FFE3A8', 0.5) +
  path(`M${x - 24} ${y}H${x + 24}L${x + 16} ${y + 40}H${x - 16}Z`, '#D9B45A') +
  ell(x, y + 22, 9, 14, '#FFF6D0') +
  ell(x, y + 44, 18, 6, '#8A6230');

/** A wall map with simple coasts (no names): the bay of Cádiz. */
const wallChart = (x, y, w, h) =>
  rect(x - 10, y - 10, w + 20, h + 20, '#7B5234') +
  rect(x, y, w, h, '#EDE2C6') +
  path(
    `M${x} ${y + h * 0.3}Q${x + w * 0.3} ${y + h * 0.2} ${x + w * 0.5} ${y + h * 0.45}Q${x + w * 0.62} ${y + h * 0.6} ${x + w * 0.78} ${y + h * 0.5}Q${x + w * 0.9} ${y + h * 0.4} ${x + w} ${y + h * 0.45}V${y}H${x}Z`,
    '#D9C48E',
  ) +
  path(
    `M${x + w * 0.2} ${y + h}Q${x + w * 0.25} ${y + h * 0.7} ${x + w * 0.4} ${y + h * 0.75}L${x + w * 0.6} ${y + h * 0.66}Q${x + w * 0.66} ${y + h * 0.8} ${x + w * 0.72} ${y + h}Z`,
    '#D9C48E',
  ) +
  line(
    `M${x + w * 0.1} ${y + h * 0.62}Q${x + w * 0.4} ${y + h * 0.5} ${x + w * 0.82} ${y + h * 0.7}`,
    Z7.red,
    2.4,
    'stroke-dasharray="6 6"',
  ) +
  circle(x + w * 0.3, y + h * 0.78, 6, Z7.red) +
  circle(x + w * 0.85, y + h * 0.2, 14, 'none', 'stroke="#7A6A50" stroke-width="2"') +
  line(
    `M${x + w * 0.85} ${y + h * 0.2 - 18}v36M${x + w * 0.85 - 18} ${y + h * 0.2}h36`,
    '#7A6A50',
    2,
  );

const vignetteSoft = () => vignette(0.22);

// ---- El muelle: the quay -------------------------------------------------------------------
const muelle = () => {
  const r = rng('muelle');
  // The bay and the far coast across it, where the French guns are.
  let out = sea(r, 420, 650, 180);
  out +=
    path(`M${L} 430Q200 404 600 420T1400 412T${R} 424V440H${L}Z`, '#B9B48E') +
    path(`M${L} 436Q300 424 700 432T1500 428T${R} 434V444H${L}Z`, '#9AA27A', 'opacity="0.7"');
  for (const [x, s] of [
    [180, 40],
    [880, 30],
    [1620, 46],
  ])
    out += smoke(r, x, 404, s);
  out +=
    ship(1140, 520, 0.62, { flag: 'spain' }) +
    ship(1820, 470, 0.38, { flag: 'britain' }) +
    ship(330, 480, 0.3);
  // Small boats.
  for (const [x, y] of [
    [760, 590],
    [1560, 610],
  ])
    out +=
      path(`M${x - 60} ${y - 16}H${x + 60}L${x + 44} ${y}H${x - 44}Z`, '#7B5234') +
      line(`M${x} ${y - 16}V${y - 110}`, '#3A2A20', 3) +
      path(`M${x + 4} ${y - 106}L${x + 54} ${y - 26}H${x + 4}Z`, '#F1EAD6');
  // The city wall of shell stone on the left, with white houses and a watchtower above it.
  out +=
    house(r, -340, 300, 120, { colour: '#F2E3B8', ground: 420 }) +
    mirador(r, -130, 120, 80, 120, { turret: 'garita' }) +
    house(r, -60, 260, 210, { ground: 420, floors: 2 });
  out +=
    path(`M${L} 380H220L270 650H${L}Z`, Z7.stone) +
    patches(r, L, 380, 590, 270, ['#B8956A', '#E0C79A', '#A88460'], 70, [10, 40], [0.2, 0.5]) +
    path(`M220 380L270 650H236L196 380Z`, dark(Z7.stone, 0.25)) +
    line(`M${L} 380H222`, light(Z7.stone, 0.4), 8);
  for (let x = L; x < 210; x += 70)
    out += rect(x, 350, 40, 32, Z7.stone) + rect(x, 350, 40, 6, light(Z7.stone, 0.4));
  // The edge of the quay and its stones.
  out +=
    rect(L, 640, W, 30, dark(Z7.stone, 0.2)) +
    rect(L, 636, W, 10, light(Z7.stone, 0.35)) +
    paving(r, L, 668, W, 1260, { base: '#D2B88E', rows: 11 });
  // Bollards, rope, barrels and crates. The middle and the two places of the people stay clear.
  const bollard = (x) =>
    contact(x, 662, 36, 8, 0.5) +
    path(`M${x - 22} 662V610Q${x - 30} 596 ${x} 594Q${x + 30} 596 ${x + 22} 610V662Z`, '#3A3A40') +
    ell(x, 600, 28, 9, '#55565E') +
    line(`M${x - 14} 612V656`, '#6B6E78', 4);
  out += bollard(220) + bollard(1160) + bollard(1880);
  out +=
    line('M1160 620Q1260 640 1240 700Q1200 740 1120 720', '#C9AE78', 9) +
    ell(1210, 724, 60, 16, 'none', 'stroke="#B89A62" stroke-width="9"');
  out += barrel(-150, 740, 1.2) + barrel(-20, 760, 1.05, '#8A5A34') + barrel(1800, 760, 1.15);
  out +=
    crate(r, 1950, 770, 170, 140) + crate(r, 2000, 630, 130, 110) + crate(r, 60, 790, 140, 110);
  // The printed sheet on the stones: it comes from Rosa's map.
  out += g(sheet(0, 0, 120, 160, 0), `transform="translate(960 800) scale(1 0.42) rotate(-14)"`);
  out += pool(960, 790, 120, 50, '#FFF3C4', 0.5);
  // Gulls on the wall.
  for (const [x, y] of [
    [40, 344],
    [150, 346],
  ])
    out +=
      ell(x, y, 18, 10, '#F4F2EC') +
      circle(x + 14, y - 8, 7, '#F4F2EC') +
      path(`M${x + 20} ${y - 8}l8 2l-8 2Z`, Z7.ochre);
  return full(out + vignetteSoft() + floorFade('#8E7A5A'));
};

// ---- El Café del Ancla ---------------------------------------------------------------------
const cafe = () => {
  const r = rng('cafe');
  let out = rect(L, -180, W, 900, '#EBD7AE');
  out += patches(r, L, -180, W, 900, ['#F4E4C2', '#D9BF8E'], 40, [40, 160], [0.1, 0.25]);
  // Blue and white tiles on the lower wall.
  const tileBand = (x, w) => {
    let o = rect(x, 380, w, 280, '#F4F0E6');
    for (let tx = x; tx < x + w; tx += 40)
      for (let ty = 380; ty < 660; ty += 40) {
        o += rect(tx + 2, ty + 2, 36, 36, '#F7F3EA');
        o +=
          circle(tx + 20, ty + 20, 9, '#2F5F9A') +
          path(
            `M${tx + 20} ${ty + 4}L${tx + 36} ${ty + 20}L${tx + 20} ${ty + 36}L${tx + 4} ${ty + 20}Z`,
            'none',
            'stroke="#4F7FB8" stroke-width="2"',
          );
      }
    return clip(rect(x, 380, w, 280, '#000'), o) + rect(x, 368, w, 14, '#B98A56');
  };
  out += tileBand(L, W);
  // The big open door in the middle: a white street and the sea at its end.
  out +=
    rect(780, 40, 360, 640, '#7B5234') +
    path('M800 680V200Q800 70 960 60Q1120 70 1120 200V680Z', '#E7EEF0') +
    clip(
      path('M800 680V200Q800 70 960 60Q1120 70 1120 200V680Z', '#000'),
      rect(780, 40, 360, 300, '#9FCBE8') +
        rect(780, 300, 360, 90, Z7.bay) +
        rect(780, 380, 360, 300, '#E2D4B2') +
        rect(780, 200, 110, 480, Z7.lime) +
        rect(1030, 160, 110, 520, '#F2E3B8') +
        cadizWindow(812, 240, 46, 100, { balcony: true }) +
        cadizWindow(1060, 220, 46, 100, { balcony: true }) +
        path('M890 380L860 680H1060L1030 380Z', '#EADCBC') +
        ship(960, 360, 0.18),
    ) +
    pool(960, 560, 360, 260, '#FFF6DA', 0.55) +
    line('M800 680V200Q800 70 960 60Q1120 70 1120 200V680', '#5A3A26', 12);
  // An anchor painted above the door: the name of the café without words.
  out += g(
    circle(0, 0, 64, '#F4E4C2') +
      circle(0, 0, 64, 'none', 'stroke="#B98A56" stroke-width="6"') +
      line('M0 -44V40M-30 -30H30M-40 16Q-30 48 0 44Q30 48 40 16', '#2F5F9A', 9) +
      circle(0, -50, 9, 'none', 'stroke="#2F5F9A" stroke-width="5"'),
    'transform="translate(690 130) scale(0.8)"',
  );
  // The counter and shelves on the left, with cups and pots.
  out += rect(-300, 60, 560, 300, '#6B4A30') + rect(-290, 70, 540, 280, '#3E2C20');
  for (const y of [150, 250, 340]) {
    out += wood(r, -300, y, 560, 14, '#8A5E3E');
    for (let x = -270; x < 240; x += r.range(50, 80)) {
      const c = r.pick(['#FFFFFF', '#2F5F9A', '#B98A3E', '#E6E0D6']);
      out +=
        r() < 0.5
          ? path(`M${n(x)} ${y}h30l-4 -34h-22Z`, c)
          : path(`M${n(x)} ${y}h34l-6 -56q-11 -10 -22 0Z`, c) +
            circle(x + 17, y - 62, 4, dark(c, 0.3));
    }
  }
  out +=
    wood(r, -320, 520, 700, 200, '#7B5234', { boards: 4, vertical: true }) +
    rect(-330, 500, 720, 30, '#F1EEE8') +
    rect(-330, 526, 720, 8, '#C9C4BC') +
    path('M20 500h40l-6 -44q-14 -10 -28 0Z', '#B98A3E') +
    ell(170, 496, 40, 8, '#E6E0D6');
  // A mirror and newspapers on the right wall.
  out +=
    rect(1640, 20, 300, 320, '#C9A04A') +
    rect(1656, 36, 268, 288, '#BCD2DA') +
    path('M1680 300L1880 60H1920L1700 320Z', '#FFFFFF', 'opacity="0.3"') +
    rect(1980, 140, 260, 220, '#6B4A30') +
    sheet(2040, 240, 80, 110, -4) +
    sheet(2150, 250, 80, 110, 6);
  // The floor: black and white marble.
  out += tiles(r, L, 680, W, 1260, { base: '#E9E4DA', step: 160, rows: 9 });
  for (let i = -12; i < 14; i += 1)
    for (let k = 0; k < 9; k += 1) {
      if ((i + k) % 2) continue;
      const y0 = 680 + 580 * (k / 9) ** 1.55;
      const y1 = 680 + 580 * ((k + 1) / 9) ** 1.55;
      const px = (j, y) => 960 + (j * 160 * (y + 420 - 680)) / 420;
      out += path(
        `M${n(px(i, y0))} ${n(y0)}L${n(px(i + 1, y0))} ${n(y0)}L${n(px(i + 1, y1))} ${n(y1)}L${n(px(i, y1))} ${n(y1)}Z`,
        '#3A3A44',
        'opacity="0.85"',
      );
    }
  out += rect(L, 672, W, 14, '#8A6A4A') + pool(960, 760, 420, 120, '#FFF6DA', 0.4);
  // Tables and chairs, away from the places of the people.
  out += chair(760, 820, 0.9) + table(700, 860, 1) + chair(1180, 830, 0.9) + table(1240, 880, 1.05);
  out += table(1820, 790, 0.9, false) + sheet(1800, 674, 70, 40, 10) + chair(1940, 780, 0.85);
  out += table(100, 900, 1.1) + chair(-40, 900, 1);
  out += oilLamp(300, 90, 270) + oilLamp(1620, 90, 270);
  return full(out + vignetteSoft() + floorFade('#3A3440'));
};

// ---- La imprenta: the print shop -----------------------------------------------------------
const imprenta = () => {
  const r = rng('imprenta');
  let out = rect(L, -180, W, 900, '#EFE6D4');
  out += patches(r, L, -180, W, 900, ['#F7F0E2', '#D9CCB0', '#C9BDA6'], 50, [40, 160], [0.12, 0.3]);
  // Beams of the ceiling.
  for (let x = L; x < R; x += 320) out += wood(r, x, -180, 60, 120, '#6B4A30', { vertical: true });
  out += wood(r, L, -70, W, 50, '#5A3E28');
  // A window on the right with sun.
  out +=
    rect(1640, 40, 320, 400, '#8A6A4A') +
    rect(1660, 60, 280, 360, '#BFE0EE') +
    rect(1660, 280, 280, 140, Z7.lime) +
    rect(1760, 200, 60, 220, '#F2E3B8') +
    line('M1800 60V420M1660 240H1940', '#6B4A30', 10) +
    path('M1660 420L1460 900H2040L1940 420Z', '#FFF3CC', 'opacity="0.35"');
  // Lines of drying sheets across the room.
  for (const [y, sag] of [
    [10, 50],
    [110, 40],
  ]) {
    out += line(`M${L} ${y}Q960 ${y + sag} ${R} ${y}`, '#5A4434', 3);
    for (let x = L + 60; x < R - 40; x += r.range(150, 210)) {
      const t = (x - L) / W;
      const yy = y + 4 * sag * t * (1 - t);
      out += sheet(x, yy + 54, 90, 120, r.range(-4, 4)) + rect(x - 8, yy - 6, 16, 14, '#B98A56');
    }
  }
  // The cases of type: wooden cabinets with many small boxes.
  const typeCase = (x, y, w, h) => {
    let o = wood(r, x, y, w, h, '#8A5E3E', { vertical: true });
    for (let i = 0; i < 4; i += 1) {
      const cy = y + 20 + i * ((h - 40) / 4);
      o += rect(x + 14, cy, w - 28, (h - 40) / 4 - 14, '#3E2C20');
      for (let gx = x + 18; gx < x + w - 26; gx += 22)
        for (let gy = cy + 4; gy < cy + (h - 40) / 4 - 18; gy += 18)
          o += rect(gx, gy, 18, 14, r() < 0.5 ? '#6E6A64' : '#56524C');
    }
    return o;
  };
  out += typeCase(-300, 260, 420, 440) + typeCase(140, 300, 230, 400);
  // The floor: worn boards.
  const [df, ff] = lin([
    [0, '#A57E58'],
    [1, '#6B4A30'],
  ]);
  out += df + rect(L, 690, W, 570, ff);
  for (let i = -20; i < 21; i += 1)
    out += line(`M${960 + i * 60} 690L${960 + i * 150} 1260`, '#5A3E28', 3, 'opacity="0.6"');
  out += rect(L, 680, W, 14, '#5A3E28');
  // The hand press in the middle: posts, head, screw, bar and bed.
  const P = '#5A3A24';
  out +=
    contact(960, 712, 280, 26, 0.5) +
    wood(r, 790, 40, 50, 670, P, { vertical: true }) +
    wood(r, 1080, 40, 50, 670, P, { vertical: true }) +
    wood(r, 760, 10, 400, 70, '#6B4A30') +
    wood(r, 790, 300, 340, 50, '#6B4A30') +
    rect(948, 80, 24, 160, '#4A4A52') +
    line('M948 100h24M948 124h24M948 148h24M948 172h24M948 196h24', '#7A7A84', 3) +
    line('M960 200L1210 150', '#3A3A40', 12) +
    circle(1210, 150, 14, '#6B4A30') +
    rect(880, 240, 160, 30, '#6E6E78') +
    wood(r, 720, 470, 480, 40, '#6B4A30') +
    rect(760, 440, 220, 30, '#3A3A40') +
    rect(990, 430, 170, 40, '#F4ECD8') +
    line('M990 430L1060 360', '#8A6A4A', 5) +
    rect(800, 510, 40, 200, P) +
    rect(1080, 510, 40, 200, P);
  // Ink balls on a stone, and stacks of paper.
  out +=
    rect(1400, 560, 200, 150, '#7B5234') +
    rect(1390, 540, 220, 24, '#4A4A52') +
    [1450, 1540]
      .map(
        (x) =>
          line(`M${x} 540V470`, '#7B5234', 10) +
          ell(x, 530, 34, 18, '#2A2626') +
          ell(x, 524, 30, 10, '#4A4440'),
      )
      .join('');
  for (let i = 0; i < 10; i += 1)
    out += rect(1700 + r.range(-6, 6), 760 - i * 14, 220, 14, i % 2 ? '#F4ECD8' : '#E6DCC4');
  out += rect(1690, 770, 240, 12, '#B9A888');
  out += pool(1800, 600, 380, 300, '#FFF3CC', 0.35);
  return full(out + vignetteSoft() + floorFade('#3E2E22'));
};

// ---- La torre: a watchtower over the roofs -------------------------------------------------
const torre = () => {
  const r = rng('torre');
  // The sea all round the city, far away.
  let out = sea(r, 300, 470, 120);
  out += ship(300, 380, 0.24, { flag: 'britain' }) + ship(1600, 360, 0.2) + ship(2050, 390, 0.26);
  out += smoke(r, 820, 296, 26) + smoke(r, 1280, 296, 20);
  // The white city: flat roofs and many towers.
  for (let i = 0; i < 70; i += 1) {
    const x = r.range(L - 60, R);
    const y = r.range(440, 560);
    const w = r.range(80, 200);
    const c = r.pick([Z7.lime, Z7.lime, '#F2E3B8', '#F6E9D8', '#E9DCC8']);
    out +=
      rect(x, y, w, 640 - y, c) +
      rect(x, y, w * 0.25, 640 - y, mix(c, Z7.limeShade, 0.6)) +
      rect(x - 3, y - 8, w + 6, 10, light(c, 0.3));
    if (r() < 0.35)
      out += mirador(r, x + w * 0.6, y, r.range(24, 40), r.range(40, 90), {
        turret: r.pick(['flat', 'garita', 'balcony']),
      });
    for (let k = 0; k < 3; k += 1)
      if (r() < 0.6) out += rect(x + 10 + k * w * 0.3, y + 20, 12, 18, '#5A6A8A', 'opacity="0.7"');
  }
  // Two church towers.
  for (const x of [130, 1760])
    out +=
      rect(x - 34, 300, 68, 260, '#F2E3B8') +
      rect(x - 34, 300, 20, 260, mix('#F2E3B8', Z7.limeShade, 0.6)) +
      path(`M${x - 38} 300Q${x} 220 ${x + 38} 300Z`, '#4F8FA8') +
      rect(x - 16, 330, 32, 50, '#3A3A50', 'rx="16"') +
      line(`M${x} 230V200M${x - 10} 212h20`, '#3A3030', 4);
  // The roof terrace in front: white floor and a low wall with pots.
  out +=
    rect(L, 600, W, 70, Z7.lime) +
    rect(L, 600, W, 14, '#FFFFFF') +
    rect(L, 664, W, 12, Z7.limeShade);
  for (let x = L + 60; x < R; x += 260) {
    if ((x > 330 && x < 700) || (x > 1230 && x < 1600)) continue;
    out +=
      path(`M${x - 34} 600H${x + 34}L${x + 26} 540H${x - 26}Z`, '#C4623A') +
      leaves(r, x, 520, 56, 34, 40, 12, '#5E8C4A') +
      Array.from({ length: 5 }, () =>
        circle(x + r.range(-40, 40), 510 + r.range(-20, 20), 7, Z7.red),
      ).join('');
  }
  const [df, ff] = lin([
    [0, '#F4EEE2'],
    [1, '#C9C6CC'],
  ]);
  out += df + rect(L, 676, W, 590, ff);
  for (let i = -16; i < 17; i += 1)
    out += line(`M${960 + i * 110} 676L${960 + i * 220} 1260`, '#CFC8BC', 3);
  for (const y of [740, 830, 950, 1100]) out += line(`M${L} ${y}H${R}`, '#CFC8BC', 3);
  // The watchtower itself, between the two people, with a telescope.
  out +=
    contact(960, 690, 220, 22, 0.4) +
    mirador(r, 960, 690, 240, 600, { turret: 'balcony', scope: true }) +
    rect(900, 520, 120, 170, '#5A3A26', 'rx="4"') +
    rect(912, 532, 96, 158, '#7B5234') +
    circle(990, 610, 6, '#D9B45A');
  // A flag on a far tower.
  out += flag(-180, 330, 70, 46);
  return full(out + floorFade('#B9B4BE'));
};

// ---- La oficina: Captain Hale's office -----------------------------------------------------
const oficina = () => {
  const r = rng('oficina');
  let out = rect(L, -180, W, 900, '#D5DCE0');
  out += patches(r, L, -180, W, 900, ['#E6ECEE', '#B9C3CC'], 40, [40, 160], [0.1, 0.25]);
  // Wood panels on the lower wall.
  out += wood(r, L, 420, W, 270, '#7B5234', { boards: 1 });
  for (let x = L + 40; x < R; x += 200)
    out += rect(x, 450, 160, 200, 'none', 'stroke="#5A3A26" stroke-width="6"');
  // The tall window: the bay and a British frigate.
  out +=
    rect(820, -60, 300, 620, '#F4F0E6') +
    clip(
      rect(840, -40, 260, 580, '#000'),
      rect(840, -40, 260, 360, '#9FCBE8') +
        rect(840, 300, 260, 260, Z7.bay) +
        ship(980, 420, 0.5, { flag: 'britain' }),
    ) +
    line('M970 -40V540M840 180H1100M840 360H1100', '#F4F0E6', 10) +
    path('M760 -80H840V600H780Z', Z7.shutter) +
    path('M1100 -80H1180L1160 600H1100Z', dark(Z7.shutter, 0.1)) +
    path('M840 540L640 1000H1300L1100 540Z', '#FFF6DA', 'opacity="0.3"');
  // The wall map, a bookshelf and a tall clock.
  out += wallChart(200, 20, 440, 300);
  out += rect(1340, -40, 420, 640, '#5A3A26');
  for (let k = 0; k < 4; k += 1) {
    const y = 100 + k * 140;
    for (let x = 1360; x < 1740;) {
      const w = r.range(16, 30);
      out += rect(
        x,
        y - r.range(90, 120),
        w - 2,
        120,
        r.pick(['#8B2F2B', '#2F4F7A', '#3E6B4A', '#B98A3E', '#5A3A50', '#E6DCC4']),
      );
      x += w;
    }
    out += rect(1340, y, 420, 16, '#7B5234');
  }
  out +=
    rect(1860, 0, 160, 690, '#6B4A30') +
    circle(1940, 120, 60, '#F4ECD8') +
    circle(1940, 120, 60, 'none', 'stroke="#D9B45A" stroke-width="8"') +
    line('M1940 120V80M1940 120L1970 140', '#2A2626', 5) +
    rect(1910, 300, 60, 200, '#3E2C20') +
    line('M1940 300V440', '#D9B45A', 4) +
    circle(1940, 450, 18, '#D9B45A');
  // The floor.
  const [df, ff] = lin([
    [0, '#9A7452'],
    [1, '#5A3E2A'],
  ]);
  out += df + rect(L, 690, W, 570, ff) + rect(L, 680, W, 14, '#4A3020');
  for (let i = -20; i < 21; i += 1)
    out += line(`M${960 + i * 50} 690L${960 + i * 130} 1260`, '#4A3020', 2.4, 'opacity="0.5"');
  out +=
    ell(960, 900, 700, 120, '#8B2F2B') +
    ell(960, 900, 640, 100, 'none', `stroke="${Z7.gold}" stroke-width="8"`);
  // The desk with letters, a quill and a red box of despatches.
  out +=
    contact(960, 760, 340, 24, 0.5) +
    wood(r, 640, 560, 640, 40, '#6B4A30') +
    wood(r, 660, 600, 120, 160, '#5A3A26', { vertical: true }) +
    wood(r, 1140, 600, 120, 160, '#5A3A26', { vertical: true }) +
    sheet(820, 548, 120, 30, -6) +
    sheet(900, 546, 110, 28, 8) +
    rect(1060, 500, 140, 60, Z7.red) +
    rect(1060, 500, 140, 14, light(Z7.red, 0.3)) +
    rect(1120, 520, 20, 16, '#D9B45A') +
    ell(1000, 552, 22, 8, '#2A2626') +
    line('M1000 548L1040 470', '#F4F0E6', 4) +
    rect(720, 530, 34, 30, '#D9B45A', 'rx="4"');
  // A globe on a stand.
  out +=
    line('M300 820V700M260 830H340', '#5A3A26', 8) +
    circle(300, 640, 70, '#C9DDE0') +
    path('M250 600Q300 580 330 620Q300 660 270 650Z', '#D9C48E') +
    circle(300, 640, 78, 'none', 'stroke="#B98A3E" stroke-width="6"');
  return full(out + vignetteSoft() + floorFade('#3A2C24'));
};

// ---- San Felipe Neri: the Cortes -----------------------------------------------------------
const sanFelipe = () => {
  const r = rng('san-felipe');
  let out = rect(L, -180, W, 900, '#F2E8D4');
  out += patches(r, L, -180, W, 900, ['#FBF3E2', '#DCCDB0'], 40, [40, 200], [0.1, 0.25]);
  // Light from the dome.
  out += path('M760 -180H1160L1360 720H560Z', '#FFF6D8', 'opacity="0.4"');
  // The arches round the oval nave, with galleries for the public above.
  for (const x of [-200, 220, 1700, 2120]) {
    out +=
      path(
        `M${x - 150} 700V300Q${x - 150} 140 ${x} 130Q${x + 150} 140 ${x + 150} 300V700Z`,
        '#E3D3B4',
      ) +
      path(
        `M${x - 110} 700V320Q${x - 110} 190 ${x} 184Q${x + 110} 190 ${x + 110} 320V700Z`,
        '#B9A688',
      ) +
      rect(x - 120, 330, 240, 22, '#C9A04A') +
      line(
        Array.from({ length: 9 }, (_, i) => `M${x - 100 + i * 25} 352V420`).join('') +
          `M${x - 110} 420H${x + 110}`,
        '#C9A04A',
        6,
      ) +
      // People of the public in the gallery: simple heads and hats.
      Array.from(
        { length: 4 },
        (_, i) =>
          circle(x - 70 + i * 46, 300, 16, r.pick(['#C99372', '#E2B496', '#A9704C'])) +
          path(
            `M${x - 92 + i * 46} 340Q${x - 70 + i * 46} 300 ${x - 48 + i * 46} 340Z`,
            r.pick(['#2C2A33', '#6E2433', '#3E6B4A', Z7.ochre]),
          ) +
          (i % 2
            ? path(
                `M${x - 92 + i * 46} 290Q${x - 70 + i * 46} 262 ${x - 48 + i * 46} 290Z`,
                '#1A1616',
              )
            : ''),
      ).join('');
  }
  // Columns.
  for (const x of [-10, 430, 1490, 1930])
    out +=
      rect(x - 30, -180, 60, 880, '#E9DCC0') +
      rect(x - 30, -180, 18, 880, '#CFBE9C') +
      rect(x - 44, 650, 88, 50, '#D9C8A6');
  // The gold altarpiece at the back, behind the president's table.
  out +=
    rect(660, -180, 600, 760, '#B98A2E') +
    rect(700, -140, 520, 700, '#D9A23A') +
    [720, 840, 1080, 1200]
      .map((x) => rect(x - 18, -100, 36, 640, '#F2C45A') + rect(x - 18, -100, 10, 640, '#B98A2E'))
      .join('') +
    path('M860 520V40Q860 -60 960 -70Q1060 -60 1060 40V520Z', '#6E4A3A') +
    path('M880 520V60Q880 -40 960 -48Q1040 -40 1040 60V520Z', '#8A7A9A') +
    pool(960, 160, 90, 160, '#FFF1C0', 0.5);
  // The canopy and the president's table with red cloth.
  out +=
    path('M780 140H1140L1110 220H810Z', '#9E2B2E') +
    line('M800 220Q960 250 1120 220', Z7.gold, 6) +
    path('M790 220L760 560H800L830 230Z', '#8A2428') +
    path('M1130 220L1160 560H1120L1090 230Z', '#8A2428');
  const [df, ff] = lin([
    [0, '#D9C8A6'],
    [1, '#A8916A'],
  ]);
  out += df + rect(L, 690, W, 570, ff) + rect(L, 680, W, 14, '#8A7452');
  for (let i = -14; i < 15; i += 1)
    out += line(`M${960 + i * 100} 690L${960 + i * 230} 1260`, '#BFA982', 3);
  out +=
    contact(960, 640, 300, 24, 0.5) +
    path('M720 520H1200L1220 640H700Z', '#9E2B2E') +
    path('M700 640H1220V660H700Z', '#7A2024') +
    line('M720 524H1200', Z7.gold, 6) +
    sheet(860, 516, 90, 24, -4) +
    sheet(1050, 518, 90, 24, 6) +
    ell(960, 516, 22, 8, '#2A2626') +
    line('M960 512L990 450', '#F4F0E6', 4) +
    chair(960, 520, 1.1, '#5A3A26');
  // Benches of the deputies in a curve, in front.
  for (const [x, y, s] of [
    [-120, 900, 1.1],
    [1980, 900, 1.1],
    [130, 780, 0.9],
    [1790, 780, 0.9],
  ])
    out +=
      contact(x, y + 4, 200 * s, 14 * s, 0.4) +
      wood(r, x - 200 * s, y - 120 * s, 400 * s, 30 * s, '#7B5234') +
      wood(r, x - 200 * s, y - 60 * s, 400 * s, 24 * s, '#8A5E3E') +
      rect(x - 190 * s, y - 40 * s, 16 * s, 40 * s, '#5A3A26') +
      rect(x + 174 * s, y - 40 * s, 16 * s, 40 * s, '#5A3A26') +
      path(
        `M${x - 200 * s} ${y - 90 * s}H${x + 200 * s}V${y - 60 * s}H${x - 200 * s}Z`,
        '#9E2B2E',
        'opacity="0.8"',
      );
  // The speaker's tribune on the right of the table.
  out +=
    path('M1230 700L1250 540H1290L1300 700Z', '#6B4A30') +
    rect(1220, 520, 100, 26, '#7B5234') +
    line('M1220 534H1320', Z7.gold, 4);
  return full(out + vignetteSoft() + floorFade('#6E5A3E'));
};

// ---- La plaza: Plaza de San Antonio on 19 March 1812 ---------------------------------------
const plaza = () => {
  const r = rng('plaza-cadiz');
  let out = '';
  // The church at the back: white with ochre, two bell towers.
  out +=
    rect(700, 120, 520, 500, Z7.lime) +
    rect(700, 120, 140, 500, mix(Z7.lime, Z7.limeShade, 0.5)) +
    path('M700 120L960 20L1220 120Z', '#F2E3B8') +
    rect(860, 330, 200, 290, '#6B4A30') +
    path('M860 330Q960 250 1060 330Z', '#6B4A30') +
    rect(900, 360, 120, 260, '#4A3020') +
    circle(960, 200, 46, 'none', `stroke="${Z7.ochre}" stroke-width="10"`) +
    [740, 1180].map((x) => rect(x - 14, 160, 28, 460, Z7.ochre)).join('');
  for (const x of [640, 1280])
    out +=
      rect(x - 60, -60, 120, 680, '#F7F1E3') +
      rect(x - 60, -60, 40, 680, mix(Z7.lime, Z7.limeShade, 0.55)) +
      rect(x - 28, 40, 56, 90, '#3A3A50', 'rx="28"') +
      circle(x, 100, 16, '#C99A3A') +
      rect(x - 70, -70, 140, 18, Z7.ochre) +
      path(`M${x - 56} -70Q${x} -170 ${x + 56} -70Z`, '#4F8FA8') +
      line(`M${x} -160V-130M${x - 12} -146h24`, '#3A3030', 5);
  out += flag(960, -30, 110, 70);
  // Houses on both sides, with cloths of red and gold hung from the balconies.
  out +=
    house(r, -340, 420, 20, { colour: '#F2E3B8', floors: 3 }) +
    house(r, 80, 460, 120, { floors: 3 }) +
    house(r, 1380, 460, 100, { colour: '#F6E9D8', floors: 3, lit: 'left' }) +
    house(r, 1840, 420, 0, { colour: Z7.lime, floors: 3, lit: 'left' });
  for (const [x, y] of [
    [-260, 400],
    [-60, 400],
    [180, 440],
    [400, 440],
    [1480, 430],
    [1700, 430],
    [1940, 410],
    [2140, 410],
  ])
    out +=
      path(
        `M${x - 40} ${y}H${x + 40}L${x + 36} ${y + 120}L${x} ${y + 104}L${x - 36} ${y + 120}Z`,
        Z7.red,
      ) + rect(x - 40, y + 30, 80, 40, Z7.gold);
  out +=
    bunting(-300, 180, 700, 140, 90, 14) +
    bunting(1220, 140, 2240, 160, 90, 14) +
    bunting(-300, 60, 2240, 40, 260, 34);
  // The square: pale stones, a crowd far back, a platform with red cloth.
  out += paving(r, L, 600, W, 1260, { base: '#E4D2AE', rows: 12 });
  // People stand close together; the nearer ones are bigger. The places of the two speakers stay clear.
  const crowd = Array.from({ length: 70 }, () => [r.range(L, R), r.range(640, 700)])
    .filter(([x]) => !(x > 360 && x < 670) && !(x > 1260 && x < 1570))
    .sort((a, b) => a[1] - b[1]);
  for (const [x, f] of crowd) {
    const s = 1.9 + ((f - 640) / 60) * 0.5;
    const y = f - 70 * s;
    const c = r.pick(['#2C2A33', '#6E2433', '#3E6B4A', Z7.ochre, '#2F5F9A', '#8E3A2C', '#F4ECD8']);
    out +=
      path(
        `M${n(x - 24 * s)} ${n(f)}Q${n(x - 22 * s)} ${n(y)} ${n(x)} ${n(y)}Q${n(x + 22 * s)} ${n(y)} ${n(x + 24 * s)} ${n(f)}Z`,
        c,
      ) +
      path(
        `M${n(x)} ${n(y)}Q${n(x + 22 * s)} ${n(y)} ${n(x + 24 * s)} ${n(f)}H${n(x + 8 * s)}Z`,
        light(c, 0.15),
      ) +
      circle(x, y - 10 * s, 11 * s, r.pick(['#C99372', '#E2B496', '#A9704C', '#DDAE8A'])) +
      (r() < 0.45
        ? path(
            `M${n(x - 17 * s)} ${n(y - 14 * s)}Q${n(x)} ${n(y - 36 * s)} ${n(x + 17 * s)} ${n(y - 14 * s)}Z`,
            r.pick(['#1A1616', '#3A2A20']),
          )
        : path(
            `M${n(x - 11 * s)} ${n(y - 12 * s)}Q${n(x)} ${n(y - 26 * s)} ${n(x + 11 * s)} ${n(y - 12 * s)}Z`,
            '#3A2620',
          )) +
      (r() < 0.25
        ? line(
            `M${n(x + 16 * s)} ${n(y + 10 * s)}L${n(x + 30 * s)} ${n(y - 40 * s)}`,
            r.pick([Z7.red, Z7.gold, '#FFFFFF']),
            n(5 * s),
          )
        : '');
  }
  out +=
    contact(960, 690, 260, 20, 0.45) +
    wood(r, 720, 600, 480, 90, '#8A5E3E', { boards: 3 }) +
    path('M720 600H1200V650Q960 680 720 650Z', Z7.red) +
    line('M720 650Q960 680 1200 650', Z7.gold, 6) +
    flag(740, 470, 60, 40, -1) +
    flag(1180, 470, 60, 40);
  out += pool(960, 400, 900, 500, '#FFF6DA', 0.25);
  // Petals and papers on the stones.
  for (let i = 0; i < 60; i += 1)
    out += ell(
      r.range(L, R),
      r.range(720, 1200),
      r.range(4, 9),
      r.range(2, 4),
      r.pick([Z7.red, Z7.gold, '#FFFFFF']),
      'opacity="0.85"',
    );
  return full(out + floorFade('#B8A07A'));
};

// ---- Postcards ----------------------------------------------------------------------------
/** The new Constitution, printed, on a table by the sea. */
const pepaCard = () => {
  const r = rng('pepa-card');
  return full(
    sea(r, -180, 300, 60) +
      rect(L, 300, W, 1000, '#7B5234') +
      wood(r, L, 300, W, 960, '#8A5E3E', { boards: 6 }) +
      g(
        rect(-300, -380, 600, 760, Z7.paper) +
          rect(-220, -320, 440, 60, '#3A3430') +
          rect(-160, -230, 320, 20, '#6E6A64') +
          Array.from({ length: 14 }, (_, i) => rect(-240, -170 + i * 36, 480, 12, '#8A8378')).join(
            '',
          ) +
          circle(0, 300, 40, Z7.red),
        'transform="translate(960 700) rotate(-6) scale(0.9)"',
      ) +
      flag(1600, 120, 260, 160),
  );
};

const scene = (name, draw) => ({
  file: `art/zone7/${name}_mid_base.webp`,
  width: 2560,
  height: 1440,
  style: 'scene',
  draw,
});

export const zone7Art = [
  {
    file: 'art/zone7/cadiz_sky_day.webp',
    width: 2560,
    height: 1440,
    scale: 0.4,
    style: 'soft',
    draw: daySky,
  },
  scene('muelle', muelle),
  scene('cafe', cafe),
  scene('imprenta', imprenta),
  scene('torre', torre),
  scene('oficina', oficina),
  scene('san-felipe', sanFelipe),
  scene('plaza', plaza),
];

export const zone7Cards = [['pepa', pepaCard]].map(([name, draw]) => ({
  file: `art/book/postcard-${name}.webp`,
  width: 640,
  height: 400,
  scale: 1.25,
  style: 'scene',
  draw: () =>
    draw().replace(
      /^<svg [^>]*>/,
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="160 0 1600 1000" preserveAspectRatio="xMidYMid slice">',
    ),
}));
