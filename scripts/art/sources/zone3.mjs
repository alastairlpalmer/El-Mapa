/** Toledo, about 1200: gold and stone, tiles, horseshoe arches, lanterns and the river Tajo. */
import {
  C,
  at,
  blur,
  circle,
  clip,
  contact,
  dark,
  ell,
  flowers,
  g,
  geranium,
  leaves,
  light,
  lin,
  line,
  mix,
  path,
  patches,
  paving,
  pool,
  pot,
  rad,
  rect,
  rng,
  roof,
  tiles,
  tree,
  wall,
  wood,
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { floorFade, ground, hills, stone, vignette } from './zone2.mjs';
import { Z3, star8, tome } from './zone3-people.mjs';

const L = -320;
const R = 2240;
const n = (v) => Math.round(v * 10) / 10;

// ---- The parts of Toledo ------------------------------------------------------------------

/** The outline of a horseshoe arch. base = the floor, s = the radius of the arch, h = the full height. */
export function horseshoe(cx, base, s, h, k = 0) {
  const j = s * 0.84;
  const cy = base - h + s;
  const y = cy + Math.sqrt(s * s - j * j);
  return `M${n(cx - j - k)} ${n(base)}V${n(y)}A${n(s + k)} ${n(s + k)} 0 1 1 ${n(cx + j + k)} ${n(y)}V${n(base)}Z`;
}

/** The stones around a horseshoe arch, in two colours. */
export function voussoirs(cx, base, s, h, w, [a, b] = [Z3.brick, '#EFDDB2'], count = 17) {
  const cy = base - h + s;
  const from = Math.PI + Math.acos(0.84);
  const start = Math.PI - (from - Math.PI);
  const sweep = Math.PI + 2 * (from - Math.PI);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const t0 = start + (sweep * i) / count;
    const t1 = start + (sweep * (i + 1)) / count;
    const p = (t, q) => `${n(cx + Math.cos(t) * q)} ${n(cy + Math.sin(t) * q)}`;
    const c = i % 2 ? b : a;
    const lit = mix(dark(c, 0.16), light(c, 0.18), i / count);
    out +=
      path(`M${p(t0, s)}L${p(t0, s + w)}L${p(t1, s + w)}L${p(t1, s)}Z`, lit) +
      line(`M${p(t0, s)}L${p(t0, s + w)}`, dark(Z3.brick, 0.4), n(Math.max(1, w * 0.05)));
  }
  return out;
}

/** The walls of Toledo: boxes of rough stone between rows of brick. */
export function masonry(r, x, y, w, h, { box = 62, course = 13, base = Z3.stone, eave = 40 } = {}) {
  let out = rect(x, y, w, h, dark(Z3.brick, 0.3));
  const bricks = (by, bh) => {
    const rows = Math.max(1, Math.round(bh / 6.5));
    for (let i = 0; i < rows; i += 1)
      for (let bx = x - r() * 16; bx < x + w;) {
        const bw = r.range(15, 23);
        const t = Math.max(0, Math.min(1, (bx - x) / w));
        const c = mix(Z3.brick, r.pick(['#D28A5E', '#9A4E36', '#C97A4E', '#E0A272']), r());
        out += rect(
          bx,
          by + (i * bh) / rows,
          bw - 1.6,
          bh / rows - 1.4,
          mix(dark(c, 0.2), light(c, 0.12), t),
        );
        bx += bw;
      }
  };
  for (let cy = y; cy < y + h; cy += box + course) {
    out += stone(r, x, cy, w, Math.min(box, y + h - cy), base, { size: box / 3.1, eave: 0 });
    if (cy + box < y + h) bricks(cy + box, Math.min(course, y + h - cy - box));
  }
  // Brick at the two corners.
  const corner = Math.min(26, w * 0.1);
  for (let by = y; by < y + h; by += 13)
    for (const [i, bx] of [x, x + w - corner].entries()) {
      const wide = Math.round((by - y) / 13) % 2 ? corner : corner * 0.7;
      const c = mix(Z3.brick, '#D28A5E', r() * 0.7);
      out += rect(i ? x + w - wide : bx, by, wide, 11.6, i ? light(c, 0.14) : dark(c, 0.18));
    }
  const [d, f] = lin([
    [0, C.shadowDeep, 0.46],
    [1, C.shadowDeep, 0],
  ]);
  const [dl, fl] = lin(
    [
      [0, C.shadowDeep, 0.26],
      [0.5, C.shadowDeep, 0],
      [1, C.sunPale, 0.2],
    ],
    [0, 0, 1, 0],
  );
  return (
    clip(rect(x, y, w, h, '#000'), out) +
    dl +
    rect(x, y, w, h, fl) +
    (eave ? d + rect(x, y, w, eave, f) : '')
  );
}

/** A row of pointed battlements. */
const battlements = (r, x, y, w, s, base = Z3.stone) => {
  let out = '';
  const count = Math.round(w / (s * 1.7));
  const step = w / count;
  for (let i = 0; i < count; i += 1) {
    const bx = x + i * step + (step - s) / 2;
    const c = mix(base, r.pick(['#E3C890', '#B79468']), r() * 0.5);
    out +=
      rect(bx, y - s * 0.9, s, s, c) +
      rect(bx, y - s * 0.9, s * 0.3, s, dark(c, 0.24)) +
      path(
        `M${n(bx - 3)} ${n(y - s * 0.88)}L${n(bx + s / 2)} ${n(y - s * 1.5)}L${n(bx + s + 3)} ${n(y - s * 0.88)}Z`,
        light(c, 0.12),
      ) +
      path(
        `M${n(bx - 3)} ${n(y - s * 0.88)}L${n(bx + s / 2)} ${n(y - s * 1.5)}V${n(y - s * 0.88)}Z`,
        dark(c, 0.18),
      );
  }
  return out;
};

/** A panel of star tiles. */
export function starTiles(x, y, w, h, s, { a = Z3.tileBlue, b = Z3.tileGreen, c = Z3.honey } = {}) {
  let out = rect(x, y, w, h, Z3.tileWhite);
  const cols = Math.max(1, Math.round(w / s));
  const rows = Math.max(1, Math.round(h / s));
  const [sx, sy] = [w / cols, h / rows];
  const q = Math.min(sx, sy);
  for (let i = 0; i <= rows; i += 1)
    for (let k = 0; k <= cols; k += 1) {
      const [cx, cy] = [x + k * sx, y + i * sy];
      out += rect(
        cx - q * 0.17,
        cy - q * 0.17,
        q * 0.34,
        q * 0.34,
        c,
        `transform="rotate(45 ${n(cx)} ${n(cy)})"`,
      );
      if (i === rows || k === cols) continue;
      const m = (i + k) % 2 ? a : b;
      const [mx, my] = [cx + sx / 2, cy + sy / 2];
      out +=
        star8(mx, my, q * 0.46, m) +
        star8(mx, my, q * 0.28, Z3.tileWhite) +
        star8(mx, my, q * 0.17, c) +
        line(
          `M${n(cx)} ${n(my)}h${n(sx * 0.06)}M${n(mx)} ${n(cy)}v${n(sy * 0.06)}`,
          m,
          n(q * 0.05),
        );
    }
  const [d, f] = lin(
    [
      [0, '#FFFFFF', 0.3],
      [0.4, '#FFFFFF', 0],
      [1, C.shadowDeep, 0.22],
    ],
    [0, 0, 1, 1],
  );
  return (
    clip(rect(x, y, w, h, '#000'), out) +
    d +
    rect(x, y, w, h, f) +
    line(`M${x} ${y}H${x + w}M${x} ${y + h}H${x + w}`, dark(a, 0.3), 5)
  );
}

/** A metal lamp with star holes, on a chain. (x, y) = the top of the chain. */
export function starLamp(x, y, drop, s, { halo = 0.5 } = {}) {
  const cy = y + drop;
  const [d, f] = lin(
    [
      [0, '#6E4A16'],
      [0.6, '#C98F2E'],
      [1, '#F3CB6A'],
    ],
    [0, 0, 1, 0],
  );
  const body = `M${n(x - s * 0.22)} ${n(cy)}Q${n(x - s * 0.72)} ${n(cy + s * 0.3)} ${n(x - s * 0.5)} ${n(cy + s * 0.86)}Q${n(x - s * 0.3)} ${n(cy + s * 1.16)} ${x} ${n(cy + s * 1.36)}Q${n(x + s * 0.3)} ${n(cy + s * 1.16)} ${n(x + s * 0.5)} ${n(cy + s * 0.86)}Q${n(x + s * 0.72)} ${n(cy + s * 0.3)} ${n(x + s * 0.22)} ${n(cy)}Z`;
  let holes = '';
  for (const [hx, hy, k] of [
    [0, 0.5, 0.24],
    [-0.36, 0.44, 0.14],
    [0.36, 0.44, 0.14],
    [-0.24, 0.84, 0.13],
    [0.24, 0.84, 0.13],
    [0, 1.02, 0.13],
    [-0.17, 0.18, 0.09],
    [0.17, 0.18, 0.09],
  ])
    holes += star8(x + hx * s, cy + hy * s, k * s, '#FFF2C2');
  return (
    line(
      `M${x} ${y}V${n(cy - s * 0.3)}`,
      '#3B3226',
      n(Math.max(2, s * 0.05)),
      'stroke-dasharray="4 4"',
    ) +
    (halo ? pool(x, cy + s * 0.6, s * 3, s * 3, C.lamp, halo) : '') +
    d +
    path(`M${n(x - s * 0.24)} ${n(cy)}L${x} ${n(cy - s * 0.4)}L${n(x + s * 0.24)} ${n(cy)}Z`, f) +
    circle(x, cy - s * 0.42, s * 0.08, '#C98F2E') +
    path(body, f) +
    holes +
    line(`M${n(x - s * 0.3)} ${n(cy + 1)}H${n(x + s * 0.3)}`, '#F3CB6A', n(s * 0.08))
  );
}

/** Two small horseshoe windows with a column between them. (x, y) = the middle of the sill. */
function twinWindow(x, y, s, { lit = 0.3, frame = '#E9D3A0' } = {}) {
  const glass = mix('#33426E', '#FFC873', lit);
  let out = rect(x - s * 1.3, y - s * 2.36, s * 2.6, s * 2.5, dark(Z3.brick, 0.1), 'rx="2"');
  out += rect(x - s * 1.18, y - s * 2.24, s * 2.36, s * 2.3, frame);
  for (const k of [-1, 1]) {
    const cx = x + k * s * 0.56;
    out += path(horseshoe(cx, y, s * 0.5, s * 1.9), glass);
    if (lit > 0.5) out += pool(cx, y - s * 0.7, s * 0.5, s * 0.8, '#FFF0BE', 0.8);
    out += line(
      `M${n(cx - s * 0.4)} ${n(y - s * 0.4)}H${n(cx + s * 0.4)}M${n(cx - s * 0.4)} ${n(y - s * 0.8)}H${n(cx + s * 0.4)}M${n(cx)} ${y}V${n(y - s * 1.8)}`,
      dark(C.wood, 0.3),
      n(Math.max(1.4, s * 0.07)),
      'opacity="0.7"',
    );
  }
  return (
    out +
    rect(x - s * 0.08, y - s * 1.3, s * 0.16, s * 1.3, light(frame, 0.6)) +
    rect(x - s * 0.18, y - s * 1.42, s * 0.36, s * 0.14, light(frame, 0.3)) +
    rect(x - s * 1.4, y, s * 2.8, s * 0.16, light(frame, 0.2))
  );
}

/** A brick tower with blind arches: the towers of Toledo. (x, base) = the middle of the foot. */
export function tower(r, x, base, w, h, { cap = true, lit = 0.3 } = {}) {
  const y = base - h;
  let out = masonry(r, x - w / 2, y, w, h, { box: w * 0.36, course: w * 0.12, eave: 0 });
  // The bell floor and the row of blind arches.
  out += rect(x - w / 2 - 4, y + h * 0.34, w + 8, w * 0.07, light(Z3.brick, 0.3));
  out += rect(x - w / 2, y, w, h * 0.32, mix(Z3.brick, '#D9A06C', 0.35));
  const s = w * 0.11;
  for (const k of [-1.5, -0.5, 0.5, 1.5])
    out +=
      path(horseshoe(x + k * w * 0.23, y + h * 0.31, s * 0.92, w * 0.36, 2), '#EBCF98') +
      path(horseshoe(x + k * w * 0.23, y + h * 0.31, s * 0.92, w * 0.36), dark(Z3.brick, 0.42));
  out += twinWindow(x, y + h * 0.165, w * 0.15, { lit });
  out +=
    rect(x - w / 2 - 5, y - 5, w + 10, w * 0.08, light(Z3.brick, 0.42)) +
    rect(x - w / 2 - 2, y - 5 + w * 0.08, w + 4, w * 0.05, C.shadowDeep, 'opacity="0.35"');
  if (cap)
    out +=
      roof(r, x - w / 2, y - w * 0.4, w, w * 0.4, { over: 7, slope: w * 0.46, tile: w * 0.12 }) +
      line(`M${x} ${n(y - w * 0.4)}v${n(-w * 0.24)}`, C.iron, 3) +
      circle(x, y - w * 0.46, w * 0.045, Z3.gold);
  return out;
}

/** The hill of the old city: small houses, one above the other. */
export function hillCity(
  r,
  x,
  w,
  top,
  base,
  { haze = '#EBC08E', t = 0.35, lit = 0.2, night = false } = {},
) {
  const tone = (c) => mix(c, haze, t);
  const y = (px) => {
    const k = (px - x) / w;
    return base - (base - top) * Math.sin(Math.PI * Math.max(0.03, Math.min(0.97, k))) ** 0.72;
  };
  let out = '';
  let d = `M${x} ${base + 20}`;
  for (let px = x; px <= x + w; px += 40) d += `L${px} ${n(y(px) + 26)}`;
  out += path(`${d}L${x + w} ${base + 20}Z`, tone(night ? '#1E2848' : '#A8895C'));
  const houses = [];
  for (let i = 0; i < w / 5.4; i += 1) {
    const px = r.range(x + 20, x + w - 20);
    const up = y(px);
    houses.push([px, up + r() ** 0.8 * (base - up)]);
  }
  houses.sort((a, b) => a[1] - b[1]);
  for (const [px, py] of houses) {
    const bw = r.range(26, 58);
    const bh = r.range(26, 58);
    const c = tone(
      night
        ? r.pick(['#33406A', '#2B3860', '#3E4B78'])
        : r.pick(['#E5C48C', '#D9A96E', '#EFDCB4', '#C98E62', '#F0E2C2']),
    );
    const rf = tone(night ? '#232C50' : r.pick(['#B9603E', '#A9502F', '#C97A4E']));
    out +=
      rect(px - bw / 2, py - bh, bw, bh + 16, c) +
      rect(px - bw / 2, py - bh, bw * 0.36, bh + 16, dark(c, 0.16)) +
      path(
        `M${n(px - bw / 2 - 4)} ${n(py - bh + 3)}L${n(px - bw * 0.3)} ${n(py - bh - 12)}H${n(px + bw * 0.3)}L${n(px + bw / 2 + 4)} ${n(py - bh + 3)}Z`,
        rf,
      ) +
      line(`M${n(px - bw * 0.3)} ${n(py - bh - 12)}H${n(px + bw * 0.3)}`, light(rf, 0.35), 2);
    for (let k = 0; k < 2; k += 1) {
      const wx = px + (k - 0.4) * bw * 0.4;
      const on = r() < lit;
      out +=
        (on && night ? pool(wx + 3, py - bh * 0.5, 16, 16, C.lamp, 0.5) : '') +
        path(horseshoe(wx + 3, py - bh * 0.34, 3.6, 13), on ? '#FFD27A' : tone('#4A4A6A'));
    }
    if (!night && r() < 0.12) out += ell(px + bw * 0.6, py - 14, 9, 17, tone('#5F7440'));
  }
  return out;
}

/** Water with long lights on it. */
function river(r, y0, y1, [a, b, c], glints, count = 90) {
  const [d, f] = lin([
    [0, a],
    [0.4, b],
    [1, c],
  ]);
  let out = d + rect(L, y0, R - L, y1 - y0, f);
  for (let i = 0; i < count; i += 1) {
    const t = r();
    out += ell(
      r.range(L, R),
      y0 + 6 + t * (y1 - y0 - 12),
      r.range(24, 110) * (0.5 + t),
      r.range(1.4, 4) * (0.7 + t),
      r.pick(glints),
      'opacity="0.5"',
    );
  }
  return out;
}

/** A bridge with one great arch and a small arch. */
function bridge(r, x, y, w, s = 1, night = false) {
  const base = night ? '#3A4670' : '#C9A877';
  const hole = (cx, k) => horseshoe(cx, 120, k, k * 1.75);
  const shape = `<path clip-rule="evenodd" d="M0 0H${w}V120H0Z${hole(w * 0.46, 62)}${hole(w * 0.76, 34)}${hole(w * 0.16, 34)}"/>`;
  return at(
    x,
    y,
    clip(shape, stone(r, 0, 0, w, 120, base, { size: 13, eave: 0 })) +
      [
        [w * 0.46, 62],
        [w * 0.76, 34],
        [w * 0.16, 34],
      ]
        .map(([cx, k]) =>
          path(hole(cx, k), 'none', `stroke="${light(base, 0.4)}" stroke-width="5"`),
        )
        .join('') +
      rect(-6, -9, w + 12, 11, light(base, 0.25)) +
      battlements(r, -4, -8, w + 8, 12, base),
    s,
  );
}

const eveningSky = () => {
  const r = rng('toledo-sky');
  let out = sky('#6C8CC4', '#E6B49A', '#FFD98F', 0.4) + pool(1500, 420, 1000, 520, '#FFE9A8', 0.85);
  for (let i = 0; i < 22; i += 1)
    out += blur(
      9,
      ell(
        r.range(L, R),
        r.range(20, 460),
        r.range(160, 480),
        r.range(6, 20),
        r.pick(['#FFE3B0', '#F6B08E', '#C7A0C2', '#FFF0CC']),
        'opacity="0.55"',
      ),
    );
  return full(out);
};

const nightSky = () => {
  const r = rng('toledo-night');
  let out = sky('#101B3A', '#24376A', '#5B6CA0', 0.44);
  for (let i = 0; i < 26; i += 1)
    out += blur(
      16,
      ell(
        -200 + i * 96 + r.range(-40, 40),
        420 - i * 15 + r.range(-50, 50),
        r.range(80, 200),
        r.range(20, 60),
        r.pick(['#5470B0', '#7D86C4', '#4A66A8']),
        'opacity="0.28"',
      ),
    );
  for (let i = 0; i < 460; i += 1) {
    const s = r() ** 3 * 3 + 0.9;
    out += circle(
      r.range(L, R),
      r.range(-170, 520),
      s,
      r.pick(['#FFFFFF', '#DCE6FF', '#FFE9B8']),
      `opacity="${n(r.range(0.4, 1))}"`,
    );
  }
  // The moon.
  out +=
    pool(960, 80, 460, 420, '#BFD0FF', 0.55) +
    circle(960, 80, 78, '#F7F0D8') +
    circle(972, 70, 64, '#FFFBEA', 'opacity="0.8"');
  for (const [x, y, s] of [
    [930, 60, 14],
    [984, 106, 18],
    [956, 116, 9],
    [996, 50, 10],
    [924, 100, 8],
  ])
    out += circle(x, y, s, '#D9CFB4', 'opacity="0.55"');
  return full(out);
};

// ---- The gate --------------------------------------------------------------------------------
const puerta = () => {
  const r = rng('puerta');
  let out = hills(r, 440, 40, '#B7A56A', {
    trees: 40,
    depth: 150,
    haze: '#F0C99A',
    field: '#D9B870',
  });
  out += hillCity(r, -60, 2040, -20, 560);
  for (const [x, b, w, h] of [
    [430, 250, 60, 190],
    [1500, 250, 66, 220],
  ])
    out += tower(r, x, b, w, h);
  // The river Tajo at the two sides, below the wall.
  out +=
    river(
      r,
      556,
      720,
      ['#F2C89A', '#7FA9A8', '#3E7484'],
      ['#FFF0C8', '#FFD9A0', '#5B8E98', '#CFE3DC'],
    ) + bridge(r, -260, 520, 460, 1.02);
  out += bridge(r, 1700, 530, 460, 1.02);
  out +=
    leaves(r, 1760, 668, 260, 26, 120, 13, '#7F9050') +
    leaves(r, 120, 670, 240, 24, 120, 13, '#7F9050');
  // The wall, then two towers with the great gate between them.
  out +=
    battlements(r, 60, 380, 1800, 30) + masonry(r, 60, 380, 1800, 326, { box: 66, course: 14 });
  for (const x of [250, 1670]) out += twinWindow(x, 530, 30, { lit: 0.2 });
  for (const k of [-1, 1]) {
    const cx = 960 + k * 318;
    out +=
      contact(cx, 706, 170, 14, 0.5) +
      battlements(r, cx - 128, 190, 256, 32) +
      masonry(r, cx - 124, 190, 248, 516, { box: 70, course: 15 }) +
      rect(cx - 132, 184, 264, 14, light(Z3.brick, 0.4)) +
      rect(cx - 132, 330, 264, 10, light(Z3.brick, 0.3)) +
      twinWindow(cx, 298, 34, { lit: 0.75 });
  }
  out +=
    battlements(r, 770, 110, 380, 32) +
    masonry(r, 766, 110, 388, 596, { box: 70, course: 15 }) +
    rect(758, 104, 404, 14, light(Z3.brick, 0.4));
  // Row of crossed brick arches, then the panel of tiles.
  out += rect(780, 140, 360, 82, mix(Z3.brick, '#E0AC74', 0.4));
  for (let i = 0; i < 8; i += 1)
    out += path(horseshoe(802 + i * 45, 218, 19, 66), dark(Z3.brick, 0.45));
  for (let i = 0; i < 9; i += 1)
    out += path(
      `M${780 + i * 45 - 45} 218A45 58 0 0 1 ${780 + i * 45 + 45} 218`,
      'none',
      `stroke="#EBCF98" stroke-width="7" ${i === 0 || i === 8 ? 'opacity="0"' : ''}`,
    );
  out +=
    rect(776, 134, 368, 9, light(Z3.brick, 0.45)) +
    rect(776, 218, 368, 9, light(Z3.brick, 0.45)) +
    starTiles(790, 234, 340, 46, 46);
  // The great horseshoe arch.
  const arch = [960, 706, 148, 396];
  out +=
    rect(782, 290, 356, 416, light(Z3.stone, 0.18)) +
    patches(r, 782, 290, 356, 416, ['#E9CF9A', '#B8935F'], 70, [14, 44], [0.15, 0.4]) +
    line('M790 706V298H1130V706', dark(Z3.brick, 0.1), 7) +
    path(horseshoe(...arch, 34), dark(Z3.brick, 0.2)) +
    voussoirs(...arch, 32, [Z3.brick, '#F0DDB0'], 21) +
    path(horseshoe(...arch), '#5B4636');
  // Through the gate: the street in evening light.
  out += clip(
    path(horseshoe(...arch), '#000'),
    rect(800, 300, 320, 420, '#F4C98A') +
      pool(960, 520, 200, 220, '#FFF0BE', 0.9) +
      g(
        masonry(r, 800, 330, 96, 390, { box: 44, course: 9 }) +
          twinWindow(850, 520, 15, { lit: 0.8 }),
        'opacity="0.9"',
      ) +
      g(
        masonry(r, 1030, 330, 96, 390, { box: 44, course: 9 }) +
          twinWindow(1076, 540, 15, { lit: 0.4 }),
        'opacity="0.9"',
      ) +
      tower(r, 962, 640, 66, 210, { lit: 0.8 }) +
      paving(r, 800, 640, 320, 720, { base: '#C9A877', rows: 4 }),
  );
  // Doors of wood and nails, open.
  for (const k of [-1, 1]) {
    const x = 960 + k * 124;
    const shape = `M${x} 706V470L${x - k * 52} 494V718Z`;
    out +=
      path(shape, dark(C.wood, k < 0 ? 0.34 : 0.08)) +
      clip(
        path(shape, '#000'),
        [506, 556, 606, 656]
          .map((y) => [8, 24, 40].map((q) => circle(x - k * q, y + q * 0.3, 4, '#D9A84A')).join(''))
          .join('') + line(`M${x - k * 17} 470V720M${x - k * 34} 470V720`, dark(C.wood, 0.6), 2.4),
      );
  }
  for (const k of [-1, 1]) out += starLamp(960 + k * 214, 420, 26, 32, { halo: 0.45 });
  // Banners.
  for (const [x, c] of [
    [642, '#A5322F'],
    [1278, Z3.tileBlue],
  ])
    out +=
      path(`M${x - 34} 356H${x + 34}V520L${x} 492L${x - 34} 520Z`, c) +
      path(`M${x - 34} 356H${x - 12}V510L${x - 34} 520Z`, dark(c, 0.3)) +
      line(`M${x - 40} 356H${x + 40}`, Z3.gold, 7) +
      star8(x, 418, 24, Z3.gold) +
      star8(x, 418, 12, c);
  out += paving(r, L, 698, R - L, 1262, { base: '#C4A273', warm: '#F0D49A', rows: 11 });
  out += pool(960, 780, 460, 150, '#FFE3A0', 0.5) + ground(698, 60, 0.4);
  for (const [x, s] of [
    [-150, 330],
    [2060, 350],
  ])
    out += tree(r, x, 730, s, { base: '#8A9A58' });
  for (const x of [790, 1130]) out += geranium(r, x, 716, 46);
  // A cart with jars.
  out +=
    contact(180, 730, 150, 12, 0.45) +
    wood(r, 60, 640, 236, 26, '#8A5E3E', { rx: 4 }) +
    line('M290 652L380 700', dark(C.wood, 0.2), 10);
  for (const x of [100, 156, 212, 258])
    out += jar(x, 642, 0.5 + (x % 3) * 0.05, x % 4 ? '#C98348' : '#B8694A');
  out +=
    circle(180, 692, 42, 'none', `stroke="${dark(C.wood, 0.3)}" stroke-width="11"`) +
    [0, 45, 90, 135]
      .map(
        (a) =>
          `<path d="M-38 0H38" stroke="${C.wood}" stroke-width="6" transform="translate(180 692) rotate(${a})"/>`,
      )
      .join('') +
    circle(180, 692, 9, '#3B2A22');
  return full(out + vignette(0.3) + floorFade('#8C7450'));
};

/** A clay jar. (x, y) = the middle of its foot. */
export function jar(x, y, s, c = '#C98348', band = null) {
  const [d, f] = lin(
    [
      [0, dark(c, 0.4)],
      [0.6, c],
      [1, light(c, 0.38)],
    ],
    [0, 0, 1, 0],
  );
  const shape = 'M-18 0Q-46 -36 -44 -70Q-42 -98 -20 -112V-126H20V-112Q42 -98 44 -70Q46 -36 18 0Z';
  return (
    d +
    at(
      x,
      y,
      path(shape, f) +
        rect(-25, -134, 50, 11, light(c, 0.25), 'rx="5"') +
        ell(0, -130, 17, 3, dark(c, 0.55)) +
        clip(
          path(shape, '#000'),
          band
            ? starTiles(-48, -88, 96, 32, 24, band)
            : line('M-48 -84Q0 -74 48 -84M-48 -74Q0 -64 48 -74', dark(c, 0.35), 3),
        ) +
        line('M18 -104Q36 -92 35 -66', light(c, 0.65), 5, 'opacity="0.6"') +
        line('M-22 -112Q-44 -112 -40 -86M22 -112Q44 -112 40 -86', dark(c, 0.12), 7),
      s,
    )
  );
}

// ---- The street of the workshops ------------------------------------------------------------
/** A house of brick and stone with a balcony floor. */
function house(r, x, w, top, { ground: g0 = 706, lit = 0.4, plaster = null } = {}) {
  const h = g0 - top;
  let out = plaster
    ? wall(r, x, top, w, h, { band: 0 }) +
      rect(x, top, w, h, plaster, 'opacity="0.5"') +
      patches(r, x, top, w, h, [light(plaster, 0.4), dark(plaster, 0.2)], 40, [16, 60], [0.12, 0.3])
    : masonry(r, x, top, w, h, { box: 56, course: 12 });
  for (const cx of w > 260 ? [x + w * 0.28, x + w * 0.72] : [x + w * 0.5])
    out += twinWindow(cx, top + h * 0.36, 27, { lit: r() < 0.5 ? 0.8 : lit });
  out += roof(r, x, top - 56, w, 60, { over: 20, slope: 26, tile: 22 });
  return out;
}

/** A cloth roof over a shop, with stripes. */
export function awning(x, y, w, drop, a, b, count = 8) {
  let out = path(
    `M${x - 6} ${y + drop + 4}H${x + w + 14}V${y + drop + 22}H${x}Z`,
    C.shadowDeep,
    'opacity="0.25"',
  );
  const s = w / count;
  const over = w * 0.05;
  for (let i = 0; i < count; i += 1) {
    const c = i % 2 ? b : a;
    const tone = mix(dark(c, 0.14), light(c, 0.12), i / count);
    const x0 = x + i * s;
    const b0 = x - over + (i * (w + 2 * over)) / count;
    const bs = (w + 2 * over) / count;
    out +=
      path(`M${n(x0)} ${y}H${n(x0 + s)}L${n(b0 + bs)} ${y + drop}H${n(b0)}Z`, tone) +
      path(
        `M${n(b0)} ${y + drop}H${n(b0 + bs)}V${y + drop + 10}Q${n(b0 + bs / 2)} ${y + drop + 28} ${n(b0)} ${y + drop + 10}Z`,
        dark(tone, 0.1),
      );
  }
  return out + line(`M${x} ${y}H${x + w}`, dark(C.wood, 0.3), 6);
}

const calle = () => {
  const r = rng('calle');
  let out = hillCity(r, 560, 800, 90, 520, { t: 0.42 }) + tower(r, 985, 470, 96, 400, { lit: 0.6 });
  // The far end of the street: a house that goes over the street, on an arch.
  out +=
    masonry(r, 640, 300, 640, 400, { box: 48, course: 11 }) +
    roof(r, 640, 246, 640, 58, { over: 14, slope: 30, tile: 20 });
  for (const x of [740, 960, 1180]) out += twinWindow(x, 396, 24, { lit: x === 960 ? 0.85 : 0.3 });
  const far = [960, 700, 104, 268];
  out +=
    path(horseshoe(...far, 24), dark(Z3.brick, 0.2)) +
    voussoirs(...far, 22, [Z3.brick, '#F0DDB0'], 17) +
    clip(
      path(horseshoe(...far), '#000'),
      rect(840, 420, 240, 300, '#FFD898') +
        pool(960, 560, 150, 170, '#FFF4CC', 0.9) +
        g(hillCity(r, 820, 300, 500, 640, { t: 0.55 }), '') +
        paving(r, 840, 640, 240, 710, { base: '#CDAE80', rows: 4 }) +
        rect(840, 430, 60, 300, C.shadowDeep, 'opacity="0.24"'),
    ) +
    starLamp(960, 440, 10, 26, { halo: 0.6 });
  // Left: the bookbinder's workshop with a tiled door.
  out += house(r, -330, 470, 40, { plaster: '#E8C893' }) + house(r, 130, 540, 110, {});
  const door = [300, 706, 66, 214];
  out +=
    starTiles(194, 456, 212, 250, 50) +
    line('M194 706V456H406V706', Z3.gold, 7) +
    path(horseshoe(...door, 13), '#F0DDB0') +
    voussoirs(...door, 12, [Z3.tileBlue, '#F3E3BC'], 15) +
    path(horseshoe(...door), '#4A2F22') +
    clip(
      path(horseshoe(...door), '#000'),
      wood(r, 236, 480, 128, 230, '#2C6E5C', { vertical: true, boards: 4 }) +
        [540, 590, 640, 690]
          .map((y) => [252, 276, 324, 348].map((x) => star8(x, y, 5.4, Z3.gold)).join(''))
          .join('') +
        line('M300 490V706', '#173F35', 3.4),
    ) +
    circle(288, 618, 7, 'none', 'stroke="#E8B84E" stroke-width="3"');
  // A shelf of books by the door.
  out += contact(545, 708, 100, 8, 0.4) + awning(452, 432, 190, 52, '#A5322F', '#F1DFB4', 7);
  for (const y of [560, 632, 700]) out += wood(r, 460, y, 176, 11, '#8A5E3E', { rx: 2 });
  out += rect(456, 510, 9, 200, dark(C.wood, 0.2)) + rect(631, 510, 9, 200, C.wood);
  for (const y of [560, 632])
    for (let x = 472; x < 618;) {
      const w = r.range(9, 18);
      const h = r.range(38, 56);
      const c = r.pick(['#8B2F2B', Z3.tileBlue, Z3.tileGreen, '#C98325', '#6B3F5E', '#7A5A36']);
      out +=
        rect(x, y - h, w, h, c, 'rx="2"') +
        rect(x, y - h, w * 0.35, h, dark(c, 0.3), 'rx="2"') +
        rect(x, y - h + 8, w, 3, Z3.gold) +
        rect(x, y - 12, w, 3, Z3.gold);
      x += w + 1.4;
    }
  // Right: the forge.
  out += house(r, 1240, 560, 90, { lit: 0.7 }) + house(r, 1790, 470, 30, { plaster: '#DDA974' });
  const forge = [1650, 706, 120, 270];
  out +=
    path(horseshoe(...forge, 26), dark(Z3.brick, 0.25)) +
    voussoirs(...forge, 24, [Z3.brick, '#E9CE98'], 19) +
    clip(
      path(horseshoe(...forge), '#000'),
      rect(1520, 430, 260, 290, '#3A2420') +
        pool(1700, 610, 190, 170, '#FF9A3C', 0.95) +
        masonry(r, 1660, 560, 110, 150, { box: 40, course: 9, eave: 0 }) +
        path(horseshoe(1710, 670, 34, 78), '#5A1E12') +
        path(
          'M1682 670Q1678 640 1694 622Q1698 636 1706 630Q1702 608 1718 598Q1722 618 1732 626Q1740 648 1738 670Z',
          '#FFB13C',
        ) +
        path('M1694 670Q1692 648 1706 638Q1722 646 1726 670Z', '#FFF0AE') +
        path('M1650 560L1680 430H1760L1780 560Z', '#54382C') +
        // Tools on the wall.
        line('M1566 500V560M1590 500V566M1614 500V556', '#8E96A2', 6) +
        rect(1554, 556, 24, 14, '#6A727E', 'rx="2"') +
        line('M1582 566l8 26l8 -26', '#8E96A2', 5) +
        circle(1614, 570, 13, 'none', 'stroke="#8E96A2" stroke-width="6"') +
        line('M1548 498H1636', C.wood, 7),
    );
  out +=
    // The anvil.
    contact(1836, 722, 70, 9, 0.5) +
    path('M1806 724V672H1866V724Q1836 732 1806 724Z', '#7A5234') +
    line('M1806 690H1866M1806 710H1866', '#3E2A1E', 4) +
    path('M1786 646H1886Q1884 660 1858 662L1862 676H1812L1816 662Q1780 660 1768 648Z', '#4C5563') +
    path('M1786 644H1886V650H1776Z', '#AEB7C4') +
    line('M1816 640l40 -4', '#FF9A3C', 7);
  out += paving(r, L, 698, R - L, 1262, { base: '#BFA078', warm: '#F0D49A', rows: 11 });
  out +=
    pool(960, 770, 330, 130, '#FFE9B0', 0.6) +
    pool(1660, 770, 280, 90, '#FFA850', 0.4) +
    ground(698, 54, 0.4);
  // Lines with cloth above the street.
  out += line('M560 226Q960 330 1330 214', '#5A4636', 3);
  for (const [i, c] of [
    '#A5322F',
    Z3.tileBlue,
    '#E8B84E',
    Z3.tileGreen,
    '#F1DFB4',
    '#8A5A86',
    '#D9742B',
  ].entries()) {
    const x = 640 + i * 96;
    const y = 246 + Math.sin(((i + 0.6) / 7) * Math.PI) * 26;
    out +=
      path(`M${x} ${n(y)}h56v${50 + (i % 3) * 14}q-14 8 -28 0t-28 0Z`, c) +
      path(`M${x} ${n(y)}h16v${50 + (i % 3) * 14}q-8 4 -16 0Z`, dark(c, 0.26));
  }
  for (const x of [664, 1262]) out += starLamp(x, 420, 20, 32);
  for (const [x, w] of [
    [170, 50],
    [430, 40],
    [1480, 48],
  ])
    out += geranium(r, x, 716, w);
  return full(out + vignette(0.32) + floorFade('#8A7252'));
};

// ---- The School of Translators -------------------------------------------------------------------
const escuela = () => {
  const r = rng('escuela');
  const [dw, fw] = lin([
    [0, '#D9B06E'],
    [0.5, '#EFD5A0'],
    [1, '#E3BE82'],
  ]);
  let out =
    dw +
    rect(L, -180, R - L, 900, fw) +
    patches(r, L, -60, R - L, 760, ['#FBE8BE', '#C99A58', '#E9C68A'], 160, [30, 130], [0.12, 0.3]);
  // The wooden ceiling with stars.
  out += rect(L, -180, R - L, 216, '#5E3B24');
  for (let i = 0; i < 17; i += 1)
    for (let k = 0; k < 2; k += 1) {
      const [x, y] = [L + 76 + i * 151, -76 + k * 84];
      const c = (i + k) % 2 ? '#8B2F2B' : Z3.tileBlue;
      out +=
        rect(x - 66, y - 36, 132, 72, dark(c, 0.2), 'rx="4"') +
        star8(x, y, 34, Z3.gold) +
        star8(x, y, 24, c) +
        star8(x, y, 12, '#F6DE9A') +
        [-50, 50].map((q) => star8(x + q, y, 9, Z3.gold)).join('');
    }
  out +=
    wood(r, L, 28, R - L, 26, '#7A4E2E') +
    rect(L, 54, R - L, 14, C.shadowDeep, 'opacity="0.3"') +
    // The band of plaster work below the ceiling.
    rect(L, 66, R - L, 54, '#F6E6C0');
  for (let x = L + 20; x < R; x += 54)
    out +=
      star8(x + 27, 93, 21, '#CFA155') +
      star8(x + 27, 93, 13, '#FFF4D6') +
      circle(x + 27, 93, 5, '#A5322F') +
      circle(x, 93, 4, Z3.tileBlue);
  out += line(`M${L} 66H${R}M${L} 120H${R}`, Z3.gold, 6);
  // Three great windows with the city outside.
  for (const cx of [250, 960, 1670]) {
    const a = [cx, 520, 122, 356];
    out +=
      rect(cx - 176, 138, 352, 392, '#F3DDAE') +
      patches(r, cx - 176, 138, 352, 392, ['#FFF2D0', '#D9B374'], 40, [16, 50], [0.2, 0.4]) +
      line(`M${cx - 168} 530V146H${cx + 168}V530`, Z3.tileBlue, 6) +
      line(`M${cx - 158} 530V156H${cx + 158}V530`, Z3.gold, 4);
    for (const k of [-1, 1])
      out +=
        star8(cx + k * 128, 186, 23, Z3.tileGreen) +
        star8(cx + k * 128, 186, 14, '#FFF4D6') +
        star8(cx + k * 128, 186, 8, Z3.honey);
    out +=
      path(horseshoe(...a, 26), dark(Z3.brick, 0.1)) +
      voussoirs(...a, 25, ['#A5322F', '#FBEBC6'], 21) +
      clip(
        path(horseshoe(...a), '#000'),
        sky('#7FA6D6', '#F6D0A2', '#FFE3A4', 0.36) +
          pool(cx + 40, 330, 200, 160, '#FFF4CC', 0.9) +
          g(hillCity(r, cx - 190, 380, 360, 500, { t: 0.42 }), '') +
          (cx === 960 ? tower(r, 1000, 430, 44, 170) : '') +
          ell(cx - 70, 520, 90, 46, '#7F9050') +
          leaves(r, cx - 60, 506, 80, 36, 70, 11, '#8A9A58'),
      );
    // A wooden lattice at the bottom, and the sill.
    out +=
      line(
        Array.from({ length: 9 }, (_, i) => `M${cx - 100 + i * 25} 520V452`).join('') +
          `M${cx - 104} 476H${cx + 104}M${cx - 104} 500H${cx + 104}`,
        '#6B4327',
        5,
      ) +
      line(`M${cx - 104} 450H${cx + 104}`, '#8A5E3E', 9) +
      rect(cx - 190, 520, 380, 14, '#FFF0CC') +
      rect(cx - 190, 534, 380, 8, C.shadowDeep, 'opacity="0.3"');
  }
  // Book shelves between the windows.
  for (const x of [478, 1174]) {
    out +=
      contact(x + 134, 704, 160, 9, 0.4) + wood(r, x, 150, 268, 556, '#6E452A', { vertical: true });
    const inner = `M${x + 16} 700V230A118 90 0 0 1 ${x + 252} 230V700Z`;
    let books = rect(x, 140, 268, 570, '#3A2418');
    for (const y of [262, 340, 418, 496, 574, 652]) {
      for (let bx = x + 20; bx < x + 240;) {
        const w = r.range(10, 22);
        const h = r.range(42, 62);
        const c = r.pick([
          '#8B2F2B',
          Z3.tileBlue,
          Z3.tileGreen,
          '#C98325',
          '#6B3F5E',
          '#7A5A36',
          '#D9C08A',
          '#3E4A6E',
        ]);
        if (r() < 0.1) {
          for (let q = 0; q < 3; q += 1)
            books +=
              circle(bx + 9 + q * 15, y - 8, 7.4, '#F2E3BE') +
              circle(bx + 9 + q * 15, y - 8, 3, '#B99A62');
          books += circle(bx + 16, y - 21, 7.4, '#F2E3BE') + circle(bx + 16, y - 21, 3, '#B99A62');
          bx += 52;
          continue;
        }
        books +=
          rect(bx, y - h, w, h, c, 'rx="2"') +
          rect(bx, y - h, w * 0.34, h, dark(c, 0.34), 'rx="2"') +
          rect(bx, y - h + 9, w, 3, '#E5BE62') +
          rect(bx, y - 13, w, 3, '#E5BE62') +
          (w > 15 ? star8(bx + w / 2 + 1, y - h / 2, 4.6, '#E5BE62') : '');
        bx += w + 1.4;
      }
      books +=
        wood(r, x + 14, y, 240, 11, '#8A5E3E') +
        rect(x + 14, y + 11, 240, 9, '#000000', 'opacity="0.3"');
    }
    out +=
      clip(path(inner, '#000'), books) +
      path(inner, 'none', `stroke="${light(C.wood, 0.3)}" stroke-width="8"`) +
      star8(x + 30, 176, 15, Z3.gold) +
      star8(x + 238, 176, 15, Z3.gold);
  }
  // The wall of tiles, and the floor.
  for (const [x, w] of [
    [L, 792],
    [752, 416],
    [1448, 792],
  ])
    out += starTiles(x, 552, w, 152, 50);
  out += tiles(r, L, 702, R - L, 1262, { base: '#C27650', step: 130, rows: 9 });
  // Carpet on the floor.
  const rug = 'M520 770H1400L1560 1010H360Z';
  out +=
    path(rug, '#5E1E22', 'transform="translate(0 8)"') +
    path(rug, '#A5322F') +
    path('M546 784H1374L1512 992H408Z', 'none', `stroke="${Z3.gold}" stroke-width="7"`) +
    path('M590 804H1330L1440 968H480Z', Z3.tileBlue) +
    g(
      [-2, -1, 0, 1, 2]
        .map(
          (k) =>
            star8(k * 170, 0, 74, '#F1DFB4') +
            star8(k * 170, 0, 54, '#A5322F') +
            star8(k * 170, 0, 26, Z3.gold),
        )
        .join(''),
      'transform="translate(960 886) scale(1 0.62)"',
    );
  // The long table with open books.
  out +=
    contact(960, 742, 330, 14, 0.5) +
    [700, 940, 1190].map((x) => rect(x, 640, 24, 104, dark(C.wood, 0.22))).join('') +
    wood(r, 660, 618, 600, 28, '#8A5A36', { rx: 5 }) +
    rect(672, 646, 576, 10, C.shadowDeep, 'opacity="0.4"');
  const open = (x, y, k, c) =>
    at(
      x,
      y,
      path('M-62 2Q-32 -14 0 0Q32 -14 62 2V8Q32 -6 0 8Q-32 -6 -62 8Z', dark(c, 0.2)) +
        path(
          'M-58 -2L-50 -34Q-26 -46 0 -34Q26 -46 50 -34L58 -2Q30 -14 0 -2Q-30 -14 -58 -2Z',
          '#FFF6DC',
        ) +
        path('M0 -34Q26 -46 50 -34L58 -2Q30 -14 0 -2Z', '#F3E2B8') +
        line(
          'M-44 -30Q-26 -36 -8 -29M-46 -22Q-28 -28 -8 -21M-48 -14Q-28 -20 -8 -13M10 -29Q26 -36 44 -30M10 -21Q28 -28 46 -22M10 -13Q28 -20 48 -14',
          '#8E7A58',
          2,
        ) +
        star8(-38, -29, 6, '#A5322F') +
        star8(16, -28, 6, Z3.tileBlue),
      k,
    );
  out +=
    open(780, 618, 1.1, '#8B2F2B') +
    open(960, 618, 1.24, Z3.tileBlue) +
    open(1130, 618, 1.04, Z3.tileGreen) +
    tome(866, 604, 62, 24, '#6B3F5E') +
    tome(868, 586, 56, 20, '#C98325');
  for (const x of [708, 1216])
    out +=
      pool(x, 566, 90, 90, C.lamp, 0.65) +
      rect(x - 7, 570, 14, 44, '#F7EBCB') +
      path(`M${x - 6} 560Q${x} 536 ${x + 6} 560Q${x} 568 ${x - 6} 560Z`, '#FFD04E') +
      ell(x, 616, 17, 5, '#B98A2C');
  // Ink and feathers.
  for (const x of [1044, 1062])
    out +=
      line(`M${x} 604Q${x + 6} 568 ${x + 22} 544`, x === 1044 ? '#FFFDF4' : '#7FA3C8', 9) +
      line(`M${x} 604Q${x + 6} 568 ${x + 22} 544`, '#9A8A6E', 1.6);
  out += path('M1034 618V600H1074V618Z', Z3.ink) + rect(1030, 596, 48, 7, '#46557E', 'rx="3"');
  for (const [x, drop, s] of [
    [605, 60, 50],
    [960, 10, 40],
    [1308, 60, 50],
  ])
    out += starLamp(x, 54, drop, s);
  // Beams of evening light from the windows.
  const [db, fb] = lin([
    [0, '#FFF0BE', 0.34],
    [1, '#FFF0BE', 0],
  ]);
  for (const cx of [250, 960, 1670])
    out += db + blur(8, path(`M${cx - 90} 190H${cx + 100}L${cx - 60} 940H${cx - 420}Z`, fb));
  return full(out + vignette(0.36) + floorFade('#7C5240'));
};

// ---- The Zocodover market ----------------------------------------------------------------------------
export const sack = (r, x, y, s, grain, count = 60) => {
  const cloth = '#D9BE8C';
  let bits = '';
  for (let i = 0; i < count; i += 1)
    bits += ell(
      r.range(-40, 40),
      -76 + r.range(-12, 8),
      3.4,
      2.2,
      mix(grain, r.pick(['#FFFFFF', dark(grain, 0.3)]), r() * 0.6),
      `transform="rotate(${Math.round(r() * 60 - 30)})"`,
    );
  return at(
    x,
    y,
    path('M-44 -72Q-58 -30 -46 0H46Q58 -30 44 -72Z', cloth) +
      path('M-44 -72Q-58 -30 -46 0H-18Q-30 -30 -22 -72Z', dark(cloth, 0.24)) +
      line('M-10 -60Q-14 -30 -6 -4M20 -62Q26 -30 22 -4', dark(cloth, 0.34), 2.6, 'opacity="0.6"') +
      ell(0, -73, 46, 14, dark(cloth, 0.3)) +
      path('M-40 -74Q-20 -102 2 -100Q26 -100 40 -74Q0 -62 -40 -74Z', grain) +
      clip(path('M-42 -72Q-20 -102 2 -100Q26 -100 42 -72Q0 -60 -42 -72Z', '#000'), bits) +
      line('M-46 -70Q0 -52 46 -70', light(cloth, 0.4), 8),
    s,
  );
};

/** A carpet with stars and a fringe, flat on a wall. */
export function carpet(x, y, w, h, a = '#A5322F', b = Z3.tileBlue, c = '#F1DFB4') {
  let out = '';
  for (let i = 0; i <= w / 7; i += 1)
    out += line(`M${n(x + 2 + i * 7)} ${y + h}v11M${n(x + 2 + i * 7)} ${y}v-8`, '#EAD9B0', 2.4);
  out +=
    rect(x, y, w, h, a) +
    rect(x + w * 0.07, y + w * 0.07, w * 0.86, h - w * 0.14, c) +
    rect(x + w * 0.1, y + w * 0.1, w * 0.8, h - w * 0.2, b) +
    rect(x + w * 0.2, y + w * 0.2, w * 0.6, h - w * 0.4, a);
  const rows = Math.max(1, Math.round((h - w * 0.4) / (w * 0.5)));
  for (let i = 0; i < rows; i += 1) {
    const cy = y + w * 0.2 + ((i + 0.5) * (h - w * 0.4)) / rows;
    out +=
      star8(x + w / 2, cy, w * 0.22, c) +
      star8(x + w / 2, cy, w * 0.15, b) +
      star8(x + w / 2, cy, w * 0.07, Z3.gold);
  }
  for (let yy = y + w * 0.15; yy < y + h - w * 0.1; yy += w * 0.11)
    out +=
      circle(x + w * 0.15, yy, w * 0.025, Z3.gold) + circle(x + w * 0.85, yy, w * 0.025, Z3.gold);
  const [d, f] = lin(
    [
      [0, C.shadowDeep, 0.3],
      [0.5, C.shadowDeep, 0],
      [1, '#FFFFFF', 0.12],
    ],
    [0, 0, 1, 0],
  );
  return out + d + rect(x, y, w, h, f);
}

const basket = (r, x, y, s, fill) =>
  at(
    x,
    y,
    Array.from({ length: 26 }, () => {
      const a = r() * Math.PI;
      const [bx, by] = [Math.cos(a) * r() * 38, -40 - Math.sin(a) * r() * 18];
      const c = mix(fill, r.pick(['#FFFFFF', '#20301A']), r() * 0.25);
      return (
        circle(bx, by, 8.4, dark(c, 0.25)) +
        circle(bx + 1, by - 1, 7, c) +
        circle(bx + 3, by - 3, 2, light(c, 0.7))
      );
    }).join('') +
      path('M-48 -40H48L36 0H-36Z', '#B5834A') +
      line('M-46 -30H46M-43 -20H43M-40 -10H40', dark('#B5834A', 0.35), 3) +
      line('M-30 -38l5 36M-10 -38l2 36M10 -38l-2 36M30 -38l-5 36', light('#B5834A', 0.35), 3) +
      rect(-52, -46, 104, 9, light('#B5834A', 0.2), 'rx="4"'),
    s,
  );

const zocodover = () => {
  const r = rng('zocodover');
  let out =
    hillCity(r, 300, 1320, 60, 420, { t: 0.45 }) +
    tower(r, 620, 330, 78, 270) +
    tower(r, 1330, 330, 70, 250);
  // The houses of the square stand on brick arches.
  const block = (x, w, top) => {
    let s = house(r, x, w, top, { ground: 706, lit: 0.35 });
    const count = Math.round(w / 150);
    s +=
      rect(x, 470, w, 236, mix(Z3.brick, '#D9A06C', 0.3)) +
      rect(x, 462, w, 13, light(Z3.brick, 0.42));
    for (let i = 0; i < count; i += 1) {
      const a = [x + ((i + 0.5) * w) / count, 706, 58, 204];
      s +=
        voussoirs(...a, 15, [Z3.brick, '#F0DDB0'], 15) +
        path(horseshoe(...a), '#4A3440') +
        clip(
          path(horseshoe(...a), '#000'),
          pool(a[0] + 10, 640, 80, 120, C.lamp, r() < 0.6 ? 0.7 : 0.2),
        );
    }
    return s;
  };
  out +=
    block(-330, 480, 60) +
    block(150, 470, 130) +
    block(620, 340, 190) +
    block(960, 380, 160) +
    block(1340, 420, 110) +
    block(1760, 490, 50);
  out += paving(r, L, 698, R - L, 1262, { base: '#C2A277', warm: '#F3DBA6', rows: 11 });
  out += pool(960, 800, 620, 180, '#FFE9B0', 0.5) + ground(698, 50, 0.36);
  // The stall of the oil and the rice, in the middle.
  const post = (x, y0) =>
    rect(x, y0, 13, 726 - y0, dark(C.wood, 0.1)) + rect(x + 8, y0, 5, 726 - y0, light(C.wood, 0.2));
  out +=
    contact(955, 728, 290, 14, 0.5) +
    post(700, 420) +
    post(1200, 420) +
    rect(712, 440, 490, 190, '#3A2A30', 'opacity="0.35"') +
    wood(r, 700, 520, 512, 11, '#8A5E3E') +
    [742, 800, 858]
      .map((x, i) => jar(x, 520, 0.42, ['#C98348', '#D9A84A', '#B8694A'][i], i === 1 ? {} : null))
      .join('') +
    [930, 980, 1030, 1080]
      .map(
        (x, i) =>
          rect(
            x,
            478,
            34,
            42,
            ['#C9DDB0', '#E9C24E', '#8FA94E', '#D98A3A'][i],
            'rx="6" opacity="0.9"',
          ) +
          rect(x + 9, 462, 16, 18, '#B98A5A', 'rx="3"') +
          rect(x + 24, 484, 4, 30, '#FFFFFF', 'opacity="0.6"'),
      )
      .join('') +
    // White sugar cones.
    [1132, 1166]
      .map(
        (x) =>
          path(`M${x - 15} 520L${x} 470L${x + 15} 520Z`, '#FFFDF4') +
          path(`M${x - 15} 520L${x} 470V520Z`, '#D5DAE6'),
      )
      .join('') +
    wood(r, 684, 632, 544, 96, '#9A6A42', { boards: 4 }) +
    wood(r, 676, 620, 560, 18, '#B98452', { rx: 3 }) +
    basket(r, 760, 622, 0.86, '#6F8040') +
    basket(r, 870, 622, 0.86, '#3B3348') +
    basket(r, 980, 622, 0.86, '#D9843A') +
    basket(r, 1090, 622, 0.86, '#C8362E') +
    // The scales.
    line('M1172 620V556M1142 562H1202M1142 562l-12 32h24ZM1202 562l-12 32h24Z', '#A8812C', 4) +
    path(
      'M1128 594H1156Q1150 606 1142 606Q1134 606 1128 594ZM1188 594H1216Q1210 606 1202 606Q1194 606 1188 594Z',
      '#D9A84A',
    ) +
    starTiles(700, 656, 512, 44, 44) +
    awning(676, 372, 560, 74, '#A5322F', '#F6E6C0', 14);
  // Sacks in front.
  for (const [x, s, c] of [
    [716, 0.92, '#FBF6E6'],
    [1206, 0.96, '#E9C878'],
    [1130, 0.84, '#B5562F'],
  ])
    out += contact(x, 760, 46, 7, 0.4) + sack(r, x, 762, s, c);
  // The carpet stall at the left.
  out +=
    contact(150, 728, 220, 12, 0.45) +
    line('M-40 380V726M330 380V726', dark(C.wood, 0.25), 13) +
    line('M-52 392H342', C.wood, 12) +
    carpet(-20, 404, 104, 230) +
    carpet(100, 404, 100, 208, Z3.tileGreen, '#A5322F') +
    carpet(216, 404, 98, 236, Z3.tileBlue, '#C98325') +
    awning(-60, 330, 410, 52, Z3.tileBlue, '#F6E6C0', 10);
  for (const [i, c] of ['#A5322F', Z3.tileGreen, '#C98325', Z3.tileBlue].entries()) {
    const y = 716 - (i % 3) * 32;
    const x = i === 3 ? 268 : 60 + (i === 2 ? 0 : i * 24 - 12);
    out +=
      rect(x - 76, y - 16, 152, 32, c, 'rx="16"') +
      rect(x - 76, y - 14, 152, 9, light(c, 0.35), 'rx="5" opacity="0.6"') +
      circle(x + 72, y, 16, dark(c, 0.2)) +
      circle(x + 72, y, 10, '#F1DFB4') +
      circle(x + 72, y, 5, c);
  }
  // The stall of the lamps and pots at the right.
  out +=
    contact(1770, 728, 220, 12, 0.45) +
    line('M1600 380V726M1960 380V726', dark(C.wood, 0.25), 13) +
    line('M1588 396H1972', C.wood, 12) +
    [1650, 1722, 1796, 1870, 1930]
      .map((x, i) => starLamp(x, 398, 26 + (i % 2) * 30, 29 + (i % 3) * 5, { halo: 0.4 }))
      .join('') +
    wood(r, 1590, 610, 380, 18, '#B98452', { rx: 3 }) +
    wood(r, 1600, 628, 360, 98, '#8A5E3E', { boards: 4 }) +
    [1636, 1712, 1792, 1868, 1930]
      .map((x, i) =>
        jar(
          x,
          612,
          0.5,
          ['#C98348', '#E3C27A', '#B8694A', '#D9A84A', '#C98348'][i],
          i % 2 ? {} : null,
        ),
      )
      .join('') +
    awning(1576, 330, 410, 52, Z3.tileGreen, '#F6E6C0', 10) +
    basket(r, 2040, 730, 1.1, '#E9A23A');
  // Small flags across the square.
  for (const [x0, x1, y] of [
    [150, 960, 250],
    [960, 1770, 230],
  ]) {
    out += line(`M${x0} ${y}Q${(x0 + x1) / 2} ${y + 110} ${x1} ${y}`, '#5A4636', 3);
    for (let i = 1; i < 14; i += 1) {
      const t = i / 14;
      const fx = x0 + (x1 - x0) * t;
      const fy = y + 220 * t * (1 - t);
      const c = ['#A5322F', '#E8B84E', Z3.tileBlue, Z3.tileGreen, '#F6E6C0'][i % 5];
      out +=
        path(`M${n(fx - 17)} ${n(fy)}h34l-17 38Z`, c) +
        path(`M${n(fx - 17)} ${n(fy)}h17v38Z`, dark(c, 0.2));
    }
  }
  return full(out + vignette(0.3) + floorFade('#8C7450'));
};

// ---- The Jewish quarter ------------------------------------------------------------------------------
const juderia = () => {
  const r = rng('juderia');
  let out = hillCity(r, 380, 1160, 150, 470, { t: 0.5 }) + tower(r, 1420, 380, 70, 270);
  const lime = (x, y, w, h) =>
    wall(r, x, y, w, h, {}) +
    patches(r, x, y, w, h, ['#FFF6DE', '#EBCFA0', '#D9C8C0'], 50, [30, 110], [0.12, 0.3]);
  // The synagogue: white, with a row of horseshoe arches and a star window.
  out += lime(640, 170, 640, 536) + roof(r, 640, 96, 640, 78, { over: 24, slope: 90, tile: 24 });
  out += rect(640, 196, 640, 60, '#F9EBCB');
  for (let i = 0; i < 12; i += 1)
    out +=
      path(horseshoe(668 + i * 53, 252, 17, 48), '#D9B777') +
      path(horseshoe(668 + i * 53, 252, 13, 42), i % 3 === 1 ? '#FFC873' : '#5B5F88');
  out += line('M640 196H1280M640 258H1280', '#CDA35E', 7);
  // Window with a six-point star of stone.
  const six = (s) =>
    [0, 1]
      .map((q) => {
        const p = [0, 1, 2].map((i) => {
          const a = (i * 2 * Math.PI) / 3 + q * Math.PI;
          return `${n(960 + Math.sin(a) * s)} ${n(342 - Math.cos(a) * s)}`;
        });
        return `M${p.join('L')}Z`;
      })
      .join('');
  out +=
    circle(960, 342, 66, '#CDA35E') +
    circle(960, 342, 57, '#2C5A8E') +
    pool(960, 342, 57, 57, '#FFD27A', 0.8) +
    line(six(52), '#FFF4D6', 8) +
    circle(960, 342, 57, 'none', 'stroke="#FFF4D6" stroke-width="6"');
  const door = [960, 706, 78, 262];
  out +=
    rect(846, 424, 228, 282, '#F6E2B8') +
    line('M850 706V428H1070V706', '#CDA35E', 6) +
    path(horseshoe(...door, 17), '#CDA35E') +
    voussoirs(...door, 15, ['#D9B777', '#FFF6DE'], 17) +
    clip(
      path(horseshoe(...door), '#000'),
      wood(r, 880, 430, 160, 280, '#6E452A', { vertical: true, boards: 4 }) +
        [500, 560, 620, 680]
          .map((y) => [902, 934, 986, 1018].map((x) => star8(x, y, 8, '#D9A84A')).join(''))
          .join('') +
        line('M960 440V706', '#3A2418', 4) +
        circle(944, 606, 9, 'none', 'stroke="#E8B84E" stroke-width="4"'),
    );
  for (const x of [738, 1182]) {
    const a = [x, 640, 44, 170];
    out +=
      voussoirs(...a, 12, ['#D9B777', '#FFF6DE'], 13) +
      path(horseshoe(...a), '#4B5480') +
      clip(
        path(horseshoe(...a), '#000'),
        pool(x, 580, 60, 90, '#FFD27A', 0.8) +
          line(`M${x} 460V640M${x - 44} 540H${x + 44}M${x - 44} 590H${x + 44}`, '#6B4327', 4),
      ) +
      rect(x - 56, 640, 112, 11, '#F9EBCB') +
      geranium(r, x, 640, 40);
  }
  // White houses at the two sides, with blue shutters.
  const white = (x, w, top, doorX, c) => {
    let s =
      lime(x, top, w, 706 - top) + roof(r, x, top - 62, w, 66, { over: 22, slope: 26, tile: 23 });
    for (const cx of [x + w * 0.28, x + w * 0.74])
      s += twinWindow(cx, top + 150, 29, { lit: cx > 960 ? 0.75 : 0.35, frame: '#F6E2B8' });
    const a = [doorX, 706, 54, 184];
    s +=
      rect(doorX - 84, 706 - 212, 168, 212, '#F3DDAE') +
      starTiles(doorX - 84, 706 - 212, 168, 30, 30) +
      voussoirs(...a, 11, [c, '#FBEBC6'], 15) +
      clip(
        path(horseshoe(...a), '#000'),
        wood(r, doorX - 60, 510, 120, 200, c, { vertical: true, boards: 3 }) +
          line(`M${doorX} 520V706`, dark(c, 0.5), 3),
      ) +
      circle(doorX - 9, 624, 5, Z3.gold);
    return s;
  };
  out += white(-330, 460, 90, 10, '#2C6E8E') + white(130, 510, 170, 250, '#7A4A2E');
  out += white(1280, 490, 150, 1650, '#2C6E8E') + white(1770, 480, 60, 1900, '#7A4A2E');
  // A vine over the door.
  out +=
    line('M150 706Q130 520 176 420Q260 330 420 356Q540 370 630 330', '#6A4E34', 9) +
    leaves(r, 200, 430, 90, 60, 90, 13, '#8A9A58') +
    leaves(r, 380, 356, 130, 40, 110, 13, '#7F9050') +
    leaves(r, 560, 346, 90, 34, 80, 12, '#8A9A58') +
    flowers(r, 360, 366, 200, 44, 34, 9, '#B8569A') +
    flowers(r, 200, 440, 80, 60, 20, 9, '#D07AB8');
  out += paving(r, L, 698, R - L, 1262, { base: '#C9B08A', warm: '#FBE8BE', rows: 11 });
  out += pool(960, 790, 560, 160, '#FFF0C4', 0.5) + ground(698, 50, 0.36);
  // The well in the middle.
  out +=
    contact(960, 806, 132, 16, 0.5) +
    line('M868 700V566M1052 700V566', '#54412F', 14) +
    line('M872 698V568M1056 698V568', '#9A7450', 5) +
    wood(r, 850, 556, 220, 17, '#8A5E3E', { rx: 4 }) +
    circle(960, 590, 17, '#4C5563') +
    circle(960, 590, 9, '#AEB7C4') +
    line('M974 590V650', '#D9BE8C', 4.4) +
    path('M956 648H992L987 684H961Z', '#8A5E3E') +
    line('M957 656H991M960 674H988', '#4C5563', 4) +
    path('M846 706Q960 744 1074 706V792Q960 832 846 792Z', '#DCC59A') +
    clip(
      path('M846 706Q960 744 1074 706V792Q960 832 846 792Z', '#000'),
      stone(r, 840, 700, 240, 130, '#D9C092', { size: 26, eave: 0 }) +
        g(starTiles(840, 742, 240, 44, 40), '') +
        rect(840, 700, 70, 130, C.shadowDeep, 'opacity="0.24"'),
    ) +
    ell(960, 706, 118, 24, '#F0DDB4') +
    ell(960, 706, 92, 16, '#22305A') +
    ell(974, 709, 50, 7, '#6E8CC0', 'opacity="0.7"');
  // Orange trees in big pots, benches.
  for (const [x, s] of [
    [716, 150],
    [1222, 158],
  ]) {
    out += contact(x, 742, 54, 9, 0.4) + tree(r, x, 700, s, { base: '#5F7F48' });
    for (let i = 0; i < 13; i += 1) {
      const [ox, oy] = [x + r.range(-0.3, 0.3) * s, 700 - s * r.range(0.5, 0.95)];
      out +=
        circle(ox, oy, 8.6, '#C9661E') +
        circle(ox + 1, oy - 1, 7.2, '#F0922E') +
        circle(ox + 3, oy - 3, 2, '#FFE0A0');
    }
    out += pot(x, 740, 74, 58, '#C98348');
  }
  for (const x of [662, 1258]) out += starLamp(x, 380, 22, 32, { halo: 0.45 });
  for (const [x, w] of [
    [110, 50],
    [360, 44],
    [1540, 48],
    [1786, 52],
  ])
    out += geranium(r, x, 716, w);
  // A cat asleep by the wall.
  out += g(
    contact(1500, 728, 44, 6, 0.4) +
      path('M1462 726Q1456 694 1490 690Q1530 686 1540 726Z', '#D98A3A') +
      circle(1478, 708, 14, '#E69B4C') +
      path('M1467 700l1 -13l9 8ZM1481 694l10 -7l0 13Z', '#D98A3A') +
      line('M1536 722Q1550 734 1500 730', '#D98A3A', 9) +
      line(
        'M1470 708q3 3 6 0M1481 708q3 3 6 0M1500 694v10M1512 694v11M1524 698v10',
        '#8A4A1E',
        2.4,
      ),
    'transform="translate(-1238 6)"',
  );
  return full(out + vignette(0.28) + floorFade('#93805F'));
};

// ---- The mill at night ---------------------------------------------------------------------------------
const molino = () => {
  const r = rng('molino');
  let out = hillCity(r, 60, 1800, 200, 540, { haze: '#33447A', t: 0.3, lit: 0.34, night: true });
  out += hills(r, 510, 24, '#22305A', { trees: 30, depth: 60, haze: '#33447A', field: '#2B3B68' });
  // The river with the moon in it.
  out += river(
    r,
    560,
    780,
    ['#5B6FA8', '#2C427C', '#16234A'],
    ['#9DB2E6', '#6E86C4', '#C9D6FF', '#33497F'],
    120,
  );
  for (let i = 0; i < 30; i += 1) {
    const y = 566 + i * 7;
    out += ell(
      960 + r.range(-26, 26),
      y,
      r.range(26, 74) * (0.7 + i / 34),
      r.range(1.8, 3.6),
      r.pick(['#FFF6D8', '#F2E6C0', '#DCE4FF']),
      'opacity="0.75"',
    );
  }
  for (const x of [300, 520, 780, 1190, 1420])
    for (let i = 0; i < 7; i += 1)
      out += ell(x + r.range(-9, 9), 572 + i * 12, r.range(7, 20), 2, C.lamp, 'opacity="0.5"');
  out += bridge(r, 760, 500, 400, 0.76, true);
  // The mill at the right: a house of stone with a wheel.

  out +=
    contact(1700, 716, 420, 16, 0.6) +
    stone(r, 1560, 330, 760, 380, '#77809E', { size: 28 }) +
    roof(r, 1560, 230, 760, 104, { over: 30, slope: 60, tile: 28 });
  // The colours of the night on the house.
  const mill = 'M1530 336L1620 230H2240V712H1560V336Z';
  out += path(mill, '#1B2A5C', 'opacity="0.5"');
  const lamp = [1690, 706, 62, 206];
  out +=
    pool(1690, 640, 240, 220, C.lamp, 0.55) +
    voussoirs(...lamp, 14, ['#A8644A', '#D9C092'], 15) +
    path(horseshoe(...lamp), '#6B3A20') +
    clip(
      path(horseshoe(...lamp), '#000'),
      pool(1690, 640, 90, 130, '#FFD98A', 0.95) +
        wood(r, 1630, 500, 38, 210, '#5B3C28', { vertical: true, boards: 2 }) +
        // Sacks of flour inside.
        ell(1716, 696, 26, 22, '#E9D3A0') +
        ell(1734, 678, 18, 16, '#F6E6C0'),
    );
  for (const x of [1870, 2040])
    out +=
      pool(x, 470, 90, 90, C.lamp, 0.5) + twinWindow(x, 510, 34, { lit: 0.95, frame: '#B9A27C' });
  out +=
    twinWindow(1690, 432, 28, { lit: 0.95, frame: '#B9A27C' }) +
    pool(1690, 400, 70, 70, C.lamp, 0.4);
  // The wheel.
  const wheel = (x, y, s) => {
    const a = '#4A3A3C';
    const b = '#8A7060';
    let w = '';
    for (let i = 0; i < 16; i += 1)
      w += g(
        rect(-s * 0.13, -s * 1.12, s * 0.26, s * 0.2, a, 'rx="3"') +
          rect(-s * 0.13, -s * 1.12, s * 0.26, s * 0.05, b) +
          (i % 2
            ? ''
            : line(`M0 0V${n(-s * 0.94)}`, a, s * 0.08) +
              line(`M${n(s * 0.02)} 0V${n(-s * 0.94)}`, b, s * 0.025)),
        `transform="translate(${x} ${y}) rotate(${i * 22.5})"`,
      );
    return (
      w +
      circle(x, y, s * 0.94, 'none', `stroke="${a}" stroke-width="${n(s * 0.1)}"`) +
      circle(x, y, s * 0.96, 'none', `stroke="${b}" stroke-width="${n(s * 0.025)}"`) +
      circle(x, y, s * 0.6, 'none', `stroke="${a}" stroke-width="${n(s * 0.07)}"`) +
      circle(x, y, s * 0.15, '#2E2630') +
      circle(x, y, s * 0.07, '#AEB7C4')
    );
  };
  out += wheel(1130, 590, 128);
  out +=
    rect(1124, 580, 446, 22, '#4A3A3C') +
    rect(1124, 580, 446, 6, '#8A7060') +
    // The water channel, and the foam below the wheel.
    path('M1024 452H1174V470H1024Z', '#4A3A3C') +
    path('M1020 446H1174V455H1020Z', '#9DB2E6') +
    path(
      'M1020 446Q1004 470 1004 560L1014 706H1032Q1018 560 1028 456Z',
      '#C9D6FF',
      'opacity="0.6"',
    );
  for (let i = 0; i < 46; i += 1)
    out += circle(
      r.range(1060, 1330),
      716 + r.range(-16, 14),
      r.range(3, 13),
      r.pick(['#FFFFFF', '#C9D6FF', '#9DB2E6']),
      'opacity="0.55"',
    );
  // The near bank: grass and flat stones in moonlight.
  const [db, fb] = lin([
    [0, '#3C5570'],
    [0.3, '#25375A'],
    [1, '#141F40'],
  ]);
  out += db + path(`M${L} 690Q200 676 700 704Q960 744 1240 724Q1500 696 ${R} 698V1262H${L}Z`, fb);
  for (let i = 0; i < 340; i += 1) {
    const y = 716 + r() ** 1.3 * 500;
    const t = (y - 700) / 560;
    const h = 9 + 34 * t;
    const x = r.range(L, R);
    if (x > 700 && x < 1250 && y < 760) continue;
    out += line(
      `M${n(x)} ${n(y)}q${n(r.range(-4, 4))} ${n(-h * 0.6)} ${n(r.range(-10, 10))} ${n(-h)}`,
      r.pick(['#4E6E88', '#33506E', '#6A8AA0', '#22365A']),
      n(1.6 + 2.4 * t),
      'opacity="0.7"',
    );
  }
  for (let i = 0; i < 13; i += 1) {
    const t = i / 12;
    const x = 1660 - t * 760 + (i % 2 ? 46 : -46) * (0.5 + t);
    const y = 734 + t ** 1.3 * 420;
    const c = mix('#5C6C94', '#8A94B4', r());
    out +=
      ell(x, y + 5, 46 + t * 70, 13 + t * 18, '#101B3A', 'opacity="0.5"') +
      ell(x, y, 46 + t * 70, 12 + t * 17, c) +
      ell(x + 8, y - 3, 34 + t * 50, 6 + t * 9, light(c, 0.3), 'opacity="0.5"');
  }
  out += pool(1690, 750, 240, 70, C.lamp, 0.6);
  // Reeds, a willow, and the candle on a stone.
  for (let i = 0; i < 44; i += 1) {
    const x = r.pick([r.range(640, 860), r.range(1240, 1330), r.range(-300, 40)]);
    const h = r.range(70, 170);
    const y = 726 + r.range(-6, 14);
    const lean = r.range(-16, 16);
    out +=
      line(
        `M${n(x)} ${n(y)}Q${n(x + lean * 0.3)} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)}`,
        r.pick(['#2B4260', '#3E5B78', '#1E3050']),
        4,
      ) + (r() < 0.45 ? line(`M${n(x + lean)} ${n(y - h)}v-22`, '#6A4A40', 9) : '');
  }
  out += tree(r, 60, 730, 560, { base: '#2F4A62', trunk: '#2B2A3C' });
  out +=
    contact(760, 760, 70, 9, 0.5) +
    path('M690 758Q694 714 744 710Q812 706 832 758Q760 774 690 758Z', '#6B7698') +
    path('M700 734Q720 712 760 712Q800 712 822 736Q760 724 700 734Z', '#A3AECB', 'opacity="0.7"') +
    pool(760, 670, 170, 150, C.lamp, 0.7) +
    ell(760, 714, 30, 8, '#8A6420') +
    ell(760, 711, 26, 6, '#D9A84A') +
    rect(748, 660, 24, 52, '#F6E6C0', 'rx="4"') +
    rect(748, 660, 8, 52, '#CDB88E', 'rx="4"') +
    line('M760 660v-8', '#3A2A22', 3) +
    path('M749 646Q748 626 760 608Q772 626 771 646Q760 658 749 646Z', '#FFB13C') +
    path('M754 646Q754 634 760 624Q766 634 766 646Q760 652 754 646Z', '#FFF6CC');
  // Fireflies.
  for (let i = 0; i < 16; i += 1) {
    const [x, y] = [r.range(100, 1300), r.range(600, 800)];
    out += pool(x, y, 14, 14, '#FFE58A', 0.7) + circle(x, y, 2.4, '#FFF8CC');
  }
  const [dv, fv] = rad(
    [
      [0, C.night, 0],
      [0.6, C.night, 0.06],
      [1, C.night, 0.6],
    ],
    [0.5, 0.42, 0.74],
  );
  return full(out + dv + rect(L, -180, 2560, 1440, fv) + floorFade('#141F40'));
};

const Z = 'art/zone3/';
const FULLSIZE = { width: 2560, height: 1440 };
const scene = (name, draw) => ({
  file: `${Z}${name}_mid_base.webp`,
  ...FULLSIZE,
  style: 'scene',
  draw,
});
export const zone3Art = [
  { file: `${Z}toledo_sky_evening.webp`, ...FULLSIZE, scale: 0.4, style: 'soft', draw: eveningSky },
  { file: `${Z}toledo_sky_night.webp`, ...FULLSIZE, scale: 0.6, style: 'soft', draw: nightSky },
  scene('puerta', puerta),
  scene('calle', calle),
  scene('escuela', escuela),
  scene('zocodover', zocodover),
  scene('juderia', juderia),
  scene('molino', molino),
];
