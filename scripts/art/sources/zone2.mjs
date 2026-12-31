/** El Camino: the places from the Pyrenees to Santiago (art bible 4.7). */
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
  lantern,
  leaves,
  light,
  lin,
  line,
  mix,
  path,
  patches,
  paving,
  pool,
  rad,
  rect,
  rng,
  tree,
  windowBox,
  wood,
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { AMBER, drone, glow, ring, solarRoof } from './future.mjs';
import { Z2, scallop } from './zone2-people.mjs';

const L = -320;
const R = 2240;
const n = (v) => Math.round(v * 10) / 10;
const ARROW = '#F2BE22';
const SLATE = '#5F6B80';
const GRANITE = '#B3ADA2';

// ---- Land --------------------------------------------------------------------------------

/** A range of mountains with a light side and a shaded side. peaks: [[x, y], ...] from left to right. */
export function range(r, peaks, base, colour, { haze = '#DCE6E8', snow = 0 } = {}) {
  let edge = `M${L} ${base}`;
  let faces = '';
  const points = [[L - 80, base - 60], ...peaks, [R + 80, base - 60]];
  const jag = (x0, y0, x1, y1) => {
    let d = '';
    const steps = 7;
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const w = i === steps ? 0 : 1;
      d += `L${n(x0 + (x1 - x0) * t + w * r.range(-9, 9))} ${n(y0 + (y1 - y0) * t + w * r.range(-12, 12))}`;
    }
    return d;
  };
  edge += `L${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const vx = (x0 + x1) / 2 + r.range(-30, 30);
    const vy = Math.max(y0, y1) + (base - Math.max(y0, y1)) * r.range(0.1, 0.26);
    edge += jag(x0, y0, vx, vy) + jag(vx, vy, x1, y1);
    if (i < points.length - 1) {
      // The shaded face goes down to the left of the peak.
      faces += path(
        `M${x1} ${y1}${jag(x1, y1, x1 + r.range(-10, 40), y1 + (base - y1) * 0.55)}L${n(x1 - 60)} ${base}L${n(vx - 40)} ${base}L${n(vx)} ${n(vy)}Z`,
        dark(colour, 0.22),
        'opacity="0.6"',
      );
      for (let k = 0; k < 5; k += 1) {
        const sx = x1 + r.range(10, 130);
        const sy = y1 + (sx - x1) * 0.9 + r.range(20, 80);
        faces += line(
          `M${n(sx)} ${n(sy)}q${n(r.range(10, 26))} ${n(r.range(26, 50))} ${n(r.range(4, 60))} ${n(r.range(60, 110))}`,
          light(colour, 0.45),
          n(r.range(3, 8)),
          'opacity="0.35"',
        );
      }
      if (snow && y1 < snow)
        faces += path(
          `M${x1} ${y1}l${n((snow - y1) * 0.62)} ${n((snow - y1) * 0.9)}l-18 -10l-12 22l-20 -24l-16 20l-14 -26Z`,
          '#F4F8FB',
          'opacity="0.9"',
        );
    }
  }
  const [d, f] = lin([
    [0, colour],
    [0.65, mix(colour, haze, 0.35)],
    [1, mix(colour, haze, 0.8)],
  ]);
  const shape = `${edge}L${R + 80} ${base}Z`;
  return d + path(shape, f) + clip(path(shape, '#000'), faces);
}

/** Rolling green hills with hedges and small trees. */
export function hills(
  r,
  y,
  amp,
  colour,
  { trees = 26, haze = Z2.mist, depth = 200, field = null } = {},
) {
  let d = `M${L} ${y + 20}`;
  const seg = 7;
  const w = (R - L) / seg;
  for (let k = 1; k <= seg; k += 1)
    d += `Q${n(L + w * (k - 0.5))} ${n(y + r.range(-amp, amp * 0.4))} ${n(L + w * k)} ${n(y + r.range(-8, 24))}`;
  const shape = `${d}V${y + depth + 200}H${L}Z`;
  const [df, f] = lin([
    [0, light(mix(colour, haze, 0.18), 0.15)],
    [0.5, colour],
    [1, dark(colour, 0.12)],
  ]);
  let inside = '';
  for (let k = 0; k < 16; k += 1)
    inside += ell(
      r.range(L, R),
      y + r.range(20, depth),
      r.range(90, 280),
      r.range(8, 26),
      mix(colour, r.pick([field ?? '#A9C26A', '#7FA35C', '#4B7440', '#C7CE86']), 0.5),
      'opacity="0.55"',
    );
  for (let k = 0; k < 9; k += 1) {
    const hx = r.range(L, R);
    const hy = y + r.range(24, depth * 0.8);
    let bits = '';
    for (let i = 0; i < 12; i += 1)
      bits += ell(
        hx + i * 13,
        hy + Math.sin(i * 0.5 + k) * 5,
        r.range(7, 12),
        r.range(5, 9),
        dark(mix(colour, C.oliveDark, 0.5), r.range(0, 0.3)),
      );
    inside += bits;
  }
  for (let k = 0; k < trees; k += 1) {
    const tx = r.range(L, R);
    const ty = y + r.range(12, depth * 0.7);
    const s = r.range(12, 24) * (0.7 + (ty - y) / depth);
    const c = mix(dark(colour, 0.3), '#3F6B45', r());
    inside +=
      ell(tx + 4, ty + 2, s * 1.2, s * 0.3, C.shadowDeep, 'opacity="0.3"') +
      ell(tx, ty - s * 0.8, s * 0.8, s, c) +
      ell(tx + s * 0.2, ty - s * 1.1, s * 0.5, s * 0.6, light(c, 0.28), 'opacity="0.8"');
  }
  return df + path(shape, f) + clip(path(shape, '#000'), inside);
}

/** Long banks of morning mist. */
export function mist(r, y, h, a, count = 16, colour = '#F3F7F6') {
  let out = '';
  for (let i = 0; i < count; i += 1)
    out += ell(
      r.range(L, R),
      y + r.range(-h, h),
      r.range(200, 520),
      h * r.range(0.3, 0.8),
      colour,
      `opacity="${n(r.range(0.4, 1) * a * 10) / 10}"`,
    );
  return blur(26, out);
}

/** Grass from y0 to the bottom, with tufts and small flowers. */
export function grass(r, y0, colour = Z2.moss, { tint = '#A9C26A', blooms = 60 } = {}) {
  const [d, f] = lin([
    [0, light(mix(colour, tint, 0.45), 0.12)],
    [0.35, colour],
    [1, dark(colour, 0.34)],
  ]);
  let out =
    d +
    path(
      `M${L} ${y0 + 8}Q${L + 500} ${y0 - 14} ${L + 1000} ${y0 + 4}T${R - 500} ${y0}T${R} ${y0 + 8}V1262H${L}Z`,
      f,
    );
  for (let i = 0; i < 90; i += 1) {
    const y = y0 + 16 + r() ** 1.5 * (1240 - y0);
    const t = (y - y0) / (1260 - y0);
    out += ell(
      r.range(L, R),
      y,
      r.range(60, 210) * (0.5 + t),
      r.range(5, 16) * (0.6 + t),
      r.pick([tint, dark(colour, 0.25), light(colour, 0.25), '#86A95A']),
      'opacity="0.34"',
    );
  }
  for (let i = 0; i < 420; i += 1) {
    const y = y0 + 14 + r() ** 1.3 * (1240 - y0);
    const t = (y - y0) / (1260 - y0);
    const h = 8 + 34 * t;
    const x = r.range(L, R);
    out += line(
      `M${n(x)} ${n(y)}q${n(r.range(-4, 4))} ${n(-h * 0.6)} ${n(r.range(-10, 10))} ${n(-h)}M${n(x + 5)} ${n(y)}q${n(r.range(-2, 6))} ${n(-h * 0.5)} ${n(r.range(2, 14))} ${n(-h * 0.8)}`,
      r.pick([dark(colour, 0.3), light(tint, 0.15), colour, dark(colour, 0.15)]),
      n(1.6 + 2.6 * t),
      'opacity="0.75"',
    );
  }
  for (let i = 0; i < blooms; i += 1) {
    const y = y0 + 24 + r() * (1180 - y0);
    const s = 2.4 + (5 * (y - y0)) / 500;
    const x = r.range(L, R);
    const c = r.pick(['#FFFFFF', '#F6D65B', '#C9A0D8', '#FFFFFF', '#E9707A']);
    out +=
      circle(x - s * 0.7, y, s * 0.7, c) +
      circle(x + s * 0.7, y, s * 0.7, c) +
      circle(x, y - s * 0.7, s * 0.7, light(c, 0.3)) +
      circle(x, y + s * 0.6, s * 0.7, dark(c, 0.1)) +
      circle(x, y, s * 0.45, '#D99A20');
  }
  return out;
}

/** The path of the Camino. far: [x, y, width]. near: [x, y, width]. bend: sideways curve. lit: light on its edges. */
export function way(r, far, near, bend, colour = '#CFB283', { lit = false } = {}) {
  const [x0, y0, w0] = far;
  const [x1, y1, w1] = near;
  const m = (y0 + y1) / 2;
  const shape = `M${x0 - w0 / 2} ${y0}C${x0 - w0 / 2 + bend} ${m} ${x1 - w1 / 2 - bend * 0.4} ${m} ${x1 - w1 / 2} ${y1}H${x1 + w1 / 2}C${x1 + w1 / 2 - bend * 0.4} ${m} ${x0 + w0 / 2 + bend} ${m} ${x0 + w0 / 2} ${y0}Z`;
  const [d, f] = lin([
    [0, light(colour, 0.35)],
    [1, dark(colour, 0.14)],
  ]);
  let inside = '';
  for (let i = 0; i < 130; i += 1) {
    const t = r() ** 0.8;
    const y = y0 + (y1 - y0) * t;
    const c = r.pick([light(colour, 0.4), dark(colour, 0.22), '#B99A70', '#E6D2A8']);
    inside += ell(
      r.range(Math.min(x0, x1) - w1, Math.max(x0, x1) + w1),
      y,
      (4 + 26 * t) * r.range(0.5, 1.6),
      (1.6 + 7 * t) * r.range(0.5, 1.2),
      c,
      'opacity="0.55"',
    );
  }
  return (
    d +
    path(shape, dark(Z2.moss, 0.25), 'opacity="0.5" transform="translate(-6 3)"') +
    path(shape, f) +
    clip(path(shape, '#000'), inside) +
    (lit ? glow(shape.replace(/H[^C]*C/, `M${x1 + w1 / 2} ${y1}C`).replace('Z', ''), 5) : '')
  );
}

// ---- Stone and slate ---------------------------------------------------------------------

/** A wall of irregular stone blocks. */
export function stone(r, x, y, w, h, base = GRANITE, { size = 26, joint = null, eave = 40 } = {}) {
  let out = rect(x, y, w, h, joint ?? dark(base, 0.3));
  for (let cy = y; cy < y + h;) {
    const bh = size * r.range(0.75, 1.2);
    for (let cx = x - r() * size * 2; cx < x + w;) {
      const bw = size * r.range(1.1, 2.7);
      const side = (cx - x) / w;
      let c = mix(
        base,
        r.pick([light(base, 0.4), dark(base, 0.18), '#C9B48C', '#9BA0A6', '#B8A183']),
        r.range(0.15, 0.6),
      );
      c = mix(dark(c, 0.2), light(c, 0.12), side);
      if (r() < 0.05) c = mix(c, Z2.moss, 0.4);
      const e = size * 0.07;
      out += `<rect x="${n(cx + e)}" y="${n(cy + e)}" width="${n(bw - 2 * e)}" height="${n(bh - 2 * e)}" rx="${n(size * 0.16)}" fill="${c}"/>`;
      out += line(
        `M${n(cx + e * 3)} ${n(cy + e * 2)}H${n(cx + bw - e * 4)}`,
        light(c, 0.5),
        n(size * 0.07),
        'opacity="0.5"',
      );
      cx += bw;
    }
    cy += bh;
  }
  const [d, f] = lin([
    [0, C.shadowDeep, 0.5],
    [1, C.shadowDeep, 0],
  ]);
  return clip(rect(x, y, w, h, '#000'), out) + (eave ? d + rect(x, y, w, eave, f) : '');
}

/** Cut stone in even rows: for churches and palaces. */
function ashlar(r, x, y, w, h, base, { row = 20 } = {}) {
  const [d, f] = lin(
    [
      [0, dark(base, 0.28)],
      [0.55, base],
      [1, light(base, 0.32)],
    ],
    [0, 0, 1, 0],
  );
  let out =
    d +
    rect(x, y, w, h, f) +
    patches(
      r,
      x,
      y,
      w,
      h,
      [dark(base, 0.25), light(base, 0.45), mix(base, '#C9A36B', 0.5)],
      Math.round((w * h) / 1300),
      [8, 28],
      [0.15, 0.4],
    );
  let seams = '';
  for (let k = 1; k * row < h; k += 1) {
    seams += `M${x} ${n(y + k * row)}H${x + w}`;
    for (let bx = x + (k % 2 ? row : row * 2); bx < x + w; bx += row * 2.2)
      seams += `M${n(bx)} ${n(y + k * row)}v${row}`;
  }
  out += line(seams, dark(base, 0.3), 1.2, 'opacity="0.38"');
  return clip(rect(x, y, w, h, '#000'), out);
}

/** A slate roof. shape: SVG path of the roof, drawn over rows of slates in the box. */
export function slates(r, x, y, w, h, shape, { colour = SLATE, size = 17 } = {}) {
  let out = rect(x, y, w, h, dark(colour, 0.4));
  let row = 0;
  for (let cy = y; cy < y + h; cy += size * 0.82) {
    row += 1;
    for (let cx = x - (row % 2) * size * 0.6; cx < x + w; cx += size * 1.2) {
      const t = (cx - x) / w;
      let c = mix(
        colour,
        r.pick([light(colour, 0.35), dark(colour, 0.22), '#7C7F96', '#6B7F86']),
        r.range(0.1, 0.6),
      );
      c = mix(dark(c, 0.26), light(c, 0.2), t);
      out += path(
        `M${n(cx)} ${n(cy)}h${n(size * 1.12)}v${n(size * 0.7)}q${n(-size * 0.56)} ${n(size * 0.34)} ${n(-size * 1.12)} 0Z`,
        c,
      );
    }
  }
  return clip(path(shape, '#000'), out);
}

export const gable = (r, x, y, w, h, { over = 22, slope = 60, ...o } = {}) =>
  slates(
    r,
    x - over,
    y,
    w + 2 * over,
    h + 8,
    `M${x - over} ${y + h}L${x + slope} ${y}H${x + w - slope}L${x + w + over} ${y + h}V${y + h + 6}H${x - over}Z`,
    o,
  ) +
  line(`M${x + slope} ${y}H${x + w - slope}`, light(SLATE, 0.4), 6) +
  line(`M${x - over} ${y + h + 4}H${x + w + over}`, dark(SLATE, 0.45), 7);

/** A pointed window with glass. (x, y) is the middle of its sill. */
export function lancet(x, y, w, h, { frame = GRANITE, glass = null, mullion = true } = {}) {
  const arch = (k) => {
    const a = w / 2 + k;
    const top = y - h - k * 1.4;
    return `M${n(x - a)} ${y + k * 0.4}V${n(y - h * 0.62)}Q${n(x - a)} ${n(y - h * 0.86)} ${x} ${n(top)}Q${n(x + a)} ${n(y - h * 0.86)} ${n(x + a)} ${n(y - h * 0.62)}V${y + k * 0.4}Z`;
  };
  const colours = glass ?? ['#34508A', '#8E3B4E', '#D9A53A', '#2F7D6B', '#4A6FB0'];
  let panes = rect(x - w, y - h * 1.1, w * 2, h * 1.2, '#2B3A66');
  let i = 0;
  for (let py = y - h; py < y; py += w * 0.32)
    for (let px = x - w / 2; px < x + w / 2; px += w * 0.25) {
      panes += rect(px, py, w * 0.22, w * 0.28, colours[(i * 7 + (i % 5)) % colours.length]);
      i += 1;
    }
  return (
    path(arch(w * 0.24), light(frame, 0.3)) +
    path(arch(w * 0.13), dark(frame, 0.32)) +
    clip(
      path(arch(0), '#000'),
      panes +
        path(`M${x - w} ${y - h}h${w}v${h}Z`, '#FFFFFF', 'opacity="0.1"') +
        rect(x - w, y - h * 1.1, w * 2, h * 0.24, C.shadowDeep, 'opacity="0.35"'),
    ) +
    (mullion
      ? line(
          `M${x} ${y}V${n(y - h * 0.7)}M${x} ${n(y - h * 0.7)}L${n(x - w * 0.42)} ${n(y - h * 0.82)}M${x} ${n(y - h * 0.7)}L${n(x + w * 0.42)} ${n(y - h * 0.82)}`,
          light(frame, 0.2),
          Math.max(2.4, w * 0.09),
        )
      : '')
  );
}

function roseWindow(x, y, s, frame = GRANITE) {
  const glass = ['#34508A', '#B2434E', '#E0AE43', '#2F7D6B', '#5B7FC0', '#8A4A86'];
  let out =
    circle(x, y, s * 1.24, light(frame, 0.32)) +
    circle(x, y, s * 1.12, dark(frame, 0.34)) +
    circle(x, y, s, '#2B3A66');
  for (let i = 0; i < 12; i += 1) {
    const a = i * 30;
    out += g(
      ell(0, -s * 0.66, s * 0.15, s * 0.27, glass[i % 6]) +
        circle(0, -s * 0.32, s * 0.1, glass[(i + 3) % 6]) +
        line(`M0 0V${n(-s)}`, light(frame, 0.2), s * 0.045, 'transform="rotate(15)"'),
      `transform="translate(${x} ${y}) rotate(${a})"`,
    );
  }
  return (
    out +
    circle(x, y, s * 0.17, '#F0C95A') +
    circle(x, y, s * 0.17, 'none', `stroke="${light(frame, 0.2)}" stroke-width="${n(s * 0.05)}"`) +
    circle(x, y, s, 'none', `stroke="${light(frame, 0.2)}" stroke-width="${n(s * 0.07)}"`)
  );
}

/** A yellow arrow of the Camino, painted by hand. */
export const arrow = (x, y, s, turn = 0) =>
  g(
    line(
      `M${-s} 2Q0 -4 ${s * 0.86} 0M${s * 0.3} ${-s * 0.52}Q${s * 0.66} ${-s * 0.2} ${s} 0Q${s * 0.62} ${s * 0.24} ${s * 0.26} ${s * 0.54}`,
      dark(ARROW, 0.35),
      s * 0.3,
      'opacity="0.35" transform="translate(2 3)"',
    ) +
      line(
        `M${-s} 2Q0 -4 ${s * 0.86} 0M${s * 0.3} ${-s * 0.52}Q${s * 0.66} ${-s * 0.2} ${s} 0Q${s * 0.62} ${s * 0.24} ${s * 0.26} ${s * 0.54}`,
        ARROW,
        s * 0.28,
      ) +
      line(`M${-s * 0.9} ${-s * 0.04}Q0 ${-s * 0.12} ${s * 0.6} ${-s * 0.06}`, '#FFE48A', s * 0.07),
    `transform="translate(${x} ${y}) rotate(${turn})"`,
  );

/** A granite post with the shell tile and the arrow. (x, y) is the middle of its foot. */
export function waymark(r, x, y, s = 1) {
  return at(
    x,
    y,
    contact(4, 2, 54, 9, 0.5) +
      ashlar(r, -32, -168, 64, 168, '#A9A59C', { row: 42 }) +
      path('M-36 -166L-28 -192H28L36 -166Z', light('#A9A59C', 0.3)) +
      rect(-24, -152, 48, 48, Z2.blue, 'rx="3"') +
      line('M-22 -150H22', light(Z2.blue, 0.4), 2.4, 'opacity="0.6"') +
      g(scallop(0, 0, 36), 'transform="translate(-17 -128) rotate(-90)"') +
      arrow(0, -74, 19) +
      leaves(r, -34, -4, 26, 13, 26, 7, Z2.moss) +
      leaves(r, 38, -2, 20, 10, 18, 6, Z2.moss),
    s,
  );
}

export const ground = (y, h = 80, a = 0.4) => {
  const [d, f] = lin([
    [0, C.shadowDeep, a],
    [1, C.shadowDeep, 0],
  ]);
  return d + rect(L, y, R - L, h, f);
};
export const vignette = (a = 0.3) => {
  const [d, f] = rad(
    [
      [0, C.shadowDeep, 0],
      [0.68, C.shadowDeep, 0],
      [1, C.shadowDeep, a],
    ],
    [0.5, 0.42, 0.74],
  );
  return d + rect(L, -180, 2560, 1440, f);
};

/** The near ground goes to one colour. On a tall phone, the game fills the floor below with it. */
export const floorFade = (colour) => {
  const [d, f] = lin([
    [0, colour, 0],
    [0.8, colour, 1],
    [1, colour, 1],
  ]);
  return d + rect(L, 1000, R - L, 270, f);
};

// ---- The sky of the Camino ------------------------------------------------------------------
const morningSky = () => {
  const r = rng('camino-sky');
  let out = sky('#7FB2D6', '#C3DDE6', '#FBEBCB', 0.36) + pool(1480, 330, 900, 460, '#FFE7B0', 0.8);
  for (let i = 0; i < 18; i += 1)
    out += blur(
      9,
      ell(
        r.range(L, R),
        r.range(0, 420),
        r.range(160, 460),
        r.range(6, 18),
        r.pick(['#FFFFFF', '#FFE9C8', '#F4D3C0']),
        'opacity="0.5"',
      ),
    );
  return full(out);
};

// ---- Roncesvalles: the pilgrim hostel in the Pyrenees -------------------------------------------
const albergue = () => {
  const r = rng('roncesvalles');
  let out = range(
    r,
    [
      [-160, 190],
      [240, 70],
      [700, 60],
      [1300, 20],
      [1560, 150],
      [1960, 70],
    ],
    560,
    '#7E98AE',
    { snow: 110 },
  );
  out += mist(r, 440, 50, 0.6);
  out += hills(r, 400, 70, '#6E9A62', { trees: 60, depth: 170 });
  out += mist(r, 530, 26, 0.5, 12);
  out += hills(r, 520, 40, '#5F8E4B', { trees: 34, depth: 140 });
  out += grass(r, 664);
  // Beech forest at the two sides.
  for (const [x, s, c] of [
    [-240, 400, '#5B8547'],
    [-40, 330, '#6B9450'],
    [2110, 420, '#557F46'],
    [1900, 330, '#6B9450'],
  ])
    out += tree(r, x, 716, s, { base: c, trunk: '#6F6A66' });
  // The hostel: a big stone house with a steep slate roof, then a chapel with a small bell wall.
  out += contact(690, 706, 640, 16, 0.5);
  out +=
    stone(r, 150, 330, 880, 374, '#B9B2A5', { size: 27 }) +
    gable(r, 150, 118, 880, 212, { slope: 96, size: 20 }) +
    solarRoof(206, 126, 768, 70, { over: 0, slope: 34, edge: 0 }) +
    glow('M134 339H1046', 4.5);
  for (const x of [330, 590, 850]) {
    out +=
      gable(r, x - 44, 196, 88, 44, { over: 12, slope: 34, size: 12 }) +
      rect(x - 36, 240, 72, 58, '#CDC5B6') +
      windowBox(r, x - 20, 246, 40, 42, { glow: 0.55, sill: false });
  }
  for (const x of [220, 380, 760, 920])
    out += windowBox(r, x, 392, 62, 84, {
      shutters: '#8A3A2C',
      glow: x === 760 ? 0.8 : 0.3,
      pots: 1,
    });
  for (const x of [226, 926])
    out += windowBox(r, x, 566, 54, 70, { shutters: '#8A3A2C', glow: 0.7 });
  // The entrance with a round arch, a lamp and the shell.
  out +=
    path('M500 704V560Q500 484 576 484Q652 484 652 560V704Z', light('#B9B2A5', 0.3)) +
    path('M516 704V562Q516 500 576 500Q636 500 636 562V704Z', '#4B3A34') +
    pool(576, 610, 92, 110, C.lamp, 0.7) +
    clip(
      path('M516 704V562Q516 500 576 500Q636 500 636 562V704Z', '#000'),
      wood(r, 516, 498, 60, 206, '#7A4A2E', { vertical: true, boards: 3 }),
    ) +
    circle(562, 610, 5, C.gold);
  for (let i = 0; i < 9; i += 1) {
    const a = Math.PI * (i / 8);
    out += line(
      `M${n(576 - Math.cos(a) * 60)} ${n(560 - Math.sin(a) * 60)}L${n(576 - Math.cos(a) * 76)} ${n(560 - Math.sin(a) * 76)}`,
      dark(GRANITE, 0.35),
      2.4,
    );
  }
  out += scallop(576, 422, 46) + lantern(690, 500, 34) + pool(690, 520, 130, 110, C.lamp, 0.35);
  // The chapel at the right.
  out +=
    contact(1160, 706, 180, 12, 0.45) +
    stone(r, 1030, 430, 250, 274, '#C2BAAB', { size: 24 }) +
    gable(r, 1030, 300, 250, 130, { slope: 40, size: 17 }) +
    stone(r, 1100, 196, 110, 150, '#C2BAAB', { size: 20, eave: 0 }) +
    path('M1092 200L1155 146L1218 200Z', light(GRANITE, 0.25)) +
    path('M1130 300V252Q1130 224 1155 224Q1180 224 1180 252V300Z', '#6E7F9C') +
    path('M1140 288Q1140 254 1155 252Q1170 254 1170 288L1174 294H1136Z', '#A87A20') +
    line('M1155 146V112M1144 124H1166', C.iron, 4) +
    lancet(1155, 590, 46, 120, { frame: '#C2BAAB' });
  // Bench with a backpack, wood store, waymark.
  out +=
    contact(300, 708, 120, 8, 0.45) +
    wood(r, 200, 652, 200, 13, '#8A5E3E', { rx: 3 }) +
    rect(216, 664, 13, 42, dark(C.wood, 0.1)) +
    rect(372, 664, 13, 42, dark(C.wood, 0.1));
  for (let row = 0; row < 5; row += 1)
    for (let i = 0; i < 6 - (row % 2); i += 1) {
      const lx = 770 + i * 25 + (row % 2) * 12;
      const ly = 692 - row * 21;
      out +=
        circle(lx, ly, 12.4, dark(C.wood, 0.25)) +
        circle(lx + 0.6, ly - 0.6, 10, '#D3A878') +
        circle(lx + 0.6, ly - 0.6, 5.4, 'none', 'stroke="#A87C50" stroke-width="1.8"');
    }
  out += ground(698, 70, 0.32);
  out += way(r, [590, 702, 150], [900, 1262, 900], 70, undefined, { lit: true });
  out += waymark(r, 1236, 742, 0.86);
  out += mist(r, 640, 16, 0.4, 7);
  for (const x of [430, 700]) out += geranium(r, x, 706, 42);
  return full(out + vignette(0.3) + floorFade('#5C7350'));
};

// ---- Pamplona: the medieval bridge and the old streets ---------------------------------------------
export function tallHouse(
  r,
  x,
  w,
  top,
  colour,
  { floors = 3, shut = C.olive, lamps = 0.2, ground: g0 = 640 } = {},
) {
  const h = g0 - top;
  const [d, f] = lin(
    [
      [0, dark(colour, 0.24)],
      [0.6, colour],
      [1, light(colour, 0.3)],
    ],
    [0, 0, 1, 0],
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
      [light(colour, 0.4), dark(colour, 0.2), '#EFD9B4'],
      40,
      [16, 50],
      [0.12, 0.3],
    );
  const fh = (h - 120) / floors;
  for (let k = 0; k < floors; k += 1) {
    const y = top + 34 + k * fh;
    for (const cx of [x + w * 0.3, x + w * 0.72]) {
      const ww = w * 0.17;
      out += windowBox(r, cx - ww / 2, y, ww, fh * 0.62, {
        shutters: k === floors - 1 ? null : shut,
        glow: r() < 0.3 ? 0.75 : lamps,
        sill: false,
      });
      const by = y + fh * 0.62;
      out += rect(cx - ww, by, ww * 2, 6, C.stone);
      for (let i = 0; i <= 8; i += 1)
        out += line(
          `M${n(cx - ww + 2 + (i * (ww * 2 - 4)) / 8)} ${n(by - fh * 0.27)}V${n(by)}`,
          C.iron,
          2.4,
        );
      out += line(`M${n(cx - ww)} ${n(by - fh * 0.27)}h${n(ww * 2)}`, C.iron, 4);
      if (r() < 0.55) out += geranium(r, cx + r.range(-10, 10), by, ww * 0.6);
    }
  }
  // Eave with wooden beams.
  out += rect(x - 8, top - 12, w + 16, 13, '#6B4A34');
  for (let i = 0; i < w / 18; i += 1) out += rect(x + i * 18, top, 8, 11, '#4F3526');
  out += path(
    `M${x - 14} ${top - 12}L${x + 8} ${top - 46}H${x + w - 8}L${x + w + 14} ${top - 12}Z`,
    C.terraDark,
  );
  for (let i = 0; i < w / 15; i += 1)
    out += path(
      `M${n(x + 2 + i * 15)} ${top - 14}V${top - 42}q5 -5 10 0V${top - 14}q-5 6 -10 0Z`,
      mix(C.terra, r.pick(['#D68A5A', '#A9502F']), r()),
    );
  out += solarRoof(x, top - 46, w, 34, { over: 12, slope: 8, wide: 150, edge: 3.5 });
  return out + glow(`M${x} ${g0 + 1}H${x + w}`, 3.5);
}

const pamplona = () => {
  const r = rng('pamplona');
  let out = range(
    r,
    [
      [-80, 290],
      [260, 240],
      [640, 300],
      [1040, 230],
      [1420, 290],
      [1860, 250],
    ],
    520,
    '#90AFC0',
  );
  out += hills(r, 420, 40, '#7BA06A', { trees: 40, depth: 130 });
  // City wall on the hill, with the cathedral towers above it.
  const towers = '#CDBE9F';
  for (const x of [1010, 1130])
    out +=
      ashlar(r, x, 210, 62, 190, towers) +
      path(`M${x - 6} 212L${x + 31} 128L${x + 68} 212Z`, '#6C7A94') +
      path(`M${x + 31} 128L${x + 68} 212H${x + 38}Z`, '#8E9BB2') +
      line(`M${x + 31} 128V104M${x + 23} 112h16`, C.iron, 3) +
      lancet(x + 31, 300, 22, 56, { frame: towers, glass: ['#4B5E90'], mullion: false }) +
      rect(x - 5, 316, 72, 8, light(towers, 0.3));
  out +=
    ashlar(r, 1072, 280, 58, 120, towers) +
    path('M1066 282L1101 246L1136 282Z', light(towers, 0.25)) +
    circle(1101, 316, 16, '#4B5E90');
  out += stone(r, 700, 386, 780, 150, '#C4B28E', { size: 22, eave: 0 });
  for (let x = 700; x < 1480; x += 46)
    out += rect(x, 366, 28, 24, '#C4B28E') + rect(x, 366, 28, 5, '#E4D7B8');
  out +=
    leaves(r, 780, 528, 150, 40, 120, 13, '#6B9450') +
    leaves(r, 1330, 530, 180, 44, 130, 13, '#5B8547');
  // The river.
  const [dw, fw] = lin([
    [0, '#9CC6CF'],
    [0.35, '#5E9AA8'],
    [1, '#2F6576'],
  ]);
  out += dw + rect(L, 548, R - L, 720, fw);
  for (let i = 0; i < 90; i += 1) {
    const t = r();
    out += ell(
      r.range(L, R),
      556 + t * 330,
      r.range(20, 90) * (0.6 + t),
      r.range(1.6, 4) * (0.7 + t),
      r.pick(['#E9F7F6', '#BFE0E2', '#3F7888', '#FBE8B8']),
      'opacity="0.55"',
    );
  }
  // The bridge with three arches over the river.
  const bs = '#C9B48E';
  const hole = (cx, w, h) =>
    `M${cx - w} 720V${720 - h * 0.5}Q${cx - w} ${720 - h} ${cx} ${720 - h}Q${cx + w} ${720 - h} ${cx + w} ${720 - h * 0.5}V720Z`;
  const arches = [
    [560, 104, 128],
    [900, 132, 176],
    [1240, 104, 128],
  ];
  const deck = `M${L} 560Q900 400 ${R} 560V720H${L}Z`;
  const cut = `<path clip-rule="evenodd" d="${deck}${arches.map((a) => hole(...a)).join('')}"/>`;
  // Under the arches: the water, the far bank and the shaded stone.
  for (const [cx, w, h] of arches)
    out += clip(
      path(hole(cx, w + 4, h + 4), '#000'),
      rect(cx - w, 540, w * 2, 60, '#A9C7A0') +
        leaves(r, cx, 612, w * 0.9, 12, 40, 9, '#6B9450') +
        rect(cx - w, 618, w * 2, 110, '#6FAAB6') +
        [636, 654, 672, 690]
          .map((y) => ell(cx + r.range(-40, 40), y, w * 0.5, 3, '#E9F7F6', 'opacity="0.6"'))
          .join('') +
        `<path fill-rule="evenodd" fill="${dark(bs, 0.42)}" d="${hole(cx, w + 8, h + 8)}${hole(cx + 14, w - 24, h - 22)}"/>`,
    );
  out += clip(cut, stone(r, L, 430, R - L, 300, bs, { size: 26, eave: 0 }));
  for (const [cx, w, h] of arches) {
    for (let i = 0; i <= 14; i += 1) {
      const a = Math.PI * (i / 14);
      const [px, py] = [cx - Math.cos(a) * w, 720 - h * 0.5 - Math.sin(a) * h * 0.5];
      const [qx, qy] = [cx - Math.cos(a) * (w + 24), 720 - h * 0.5 - Math.sin(a) * (h * 0.5 + 24)];
      out += line(`M${n(px)} ${n(py)}L${n(qx)} ${n(qy)}`, dark(bs, 0.35), 2.6);
    }
    out += line(
      `M${cx - w - 2} 720V${720 - h * 0.5}Q${cx - w - 2} ${720 - h - 2} ${cx} ${720 - h - 2}Q${cx + w + 2} ${720 - h - 2} ${cx + w + 2} ${720 - h * 0.5}V720`,
      light(bs, 0.4),
      5,
    );
  }
  for (const x of [730, 1070])
    out +=
      path(`M${x - 40} 742V560L${x} 530L${x + 40} 560V742Z`, dark(bs, 0.16)) +
      path(`M${x} 742V530L${x + 40} 560V742Z`, light(bs, 0.12)) +
      leaves(r, x - 20, 734, 34, 12, 26, 7, Z2.moss);
  // The parapet, and the road on the bridge.
  out +=
    line(`M${L} 548Q900 388 ${R} 548`, dark(bs, 0.1), 26) +
    line(`M${L} 538Q900 378 ${R} 538`, light(bs, 0.35), 9);
  for (let i = 0; i < 6; i += 1)
    out += leaves(r, r.range(420, 1400), r.range(560, 600), 26, 16, 22, 7, '#6B9450');
  // The near bank: a paved street, with houses at the two sides.
  out += paving(r, L, 698, R - L, 1262, { base: '#B9AB95', warm: '#E0CFA8', rows: 12 });
  out +=
    stone(r, L, 676, R - L, 30, '#BFAE8C', { size: 24, eave: 0 }) +
    line(`M${L} 676H${R}`, light(bs, 0.45), 6);
  out +=
    tallHouse(r, -330, 220, 60, '#D9A26B', { ground: 712, shut: '#4E7A5C' }) +
    tallHouse(r, -110, 200, -10, '#C96F52', { ground: 712, shut: '#EADFC8', floors: 4 }) +
    tallHouse(r, 90, 210, 90, '#E6C98F', { ground: 712, shut: '#3E6C86' });
  out +=
    tallHouse(r, 1560, 210, 70, '#D98C5F', { ground: 712, shut: '#3F6B4B' }) +
    tallHouse(r, 1770, 220, -10, '#E8D3A2', { ground: 712, shut: '#8A3A2C', floors: 4 }) +
    tallHouse(r, 1990, 260, 60, '#B65F4A', { ground: 712, shut: '#EADFC8' });
  // Ground floors: doors, stone bases, and the yellow arrows.
  for (const [x, w] of [
    [-330, 220],
    [-110, 200],
    [90, 210],
    [1560, 210],
    [1770, 220],
    [1990, 260],
  ])
    out += stone(r, x, 590, w, 122, '#C6B795', { size: 24, eave: 26 });
  for (const [x, c] of [
    [-20, '#5B3A28'],
    [1640, '#2F5D50'],
    [1880, '#6B2F26'],
  ])
    out +=
      path(
        `M${x - 44} 712V650Q${x - 44} 606 ${x} 604Q${x + 44} 606 ${x + 44} 650V712Z`,
        '#8D7A5C',
      ) +
      clip(
        path(`M${x - 35} 712V650Q${x - 35} 614 ${x} 612Q${x + 35} 614 ${x + 35} 650V712Z`, '#000'),
        wood(r, x - 36, 610, 72, 104, c, { vertical: true, boards: 4 }),
      ) +
      circle(x + 20, 668, 4, C.gold);
  out += arrow(206, 646, 40) + arrow(1736, 640, 26);
  out += lantern(334, 424, 40) + line('M300 398H336M300 422Q318 420 330 400', C.iron, 5);
  out += ground(704, 70, 0.34);
  // Arrow on the ground.
  out += g(arrow(0, 0, 60), 'transform="translate(960 842) scale(1.25 0.5)"');
  out += ring(960, 842, 150, 30, { w: 4.5 }) + drone(560, 150, 1.1);
  return full(out + vignette(0.32) + floorFade('#8E867C'));
};

// ---- The meseta: wheat, sky and one tree ---------------------------------------------------------
const meseta = () => {
  const r = rng('meseta');
  const gold = '#DDB352';
  let out = range(
    r,
    [
      [-60, 470],
      [500, 480],
      [1100, 465],
      [1700, 478],
    ],
    545,
    '#A9B9C6',
  );
  // Far fields as long bands.
  const bands = ['#C9CFA0', '#E3CF8E', '#B8C07A', '#E6C66A', '#CDAF5E', '#E0BC5A'];
  for (const [i, c] of bands.entries()) {
    const y = 520 + i * 20;
    out += path(
      `M${L} ${y + r.range(-6, 6)}Q${L + 700} ${y + r.range(-18, 4)} ${L + 1300} ${y}T${R} ${y + r.range(-8, 8)}V1262H${L}Z`,
      c,
    );
    for (let k = 0; k < 10; k += 1)
      out += ell(
        r.range(L, R),
        y + 8,
        r.range(80, 260),
        3.4,
        r.pick(['#F2E0A4', '#A9A85A', '#C99A44']),
        'opacity="0.5"',
      );
  }
  // A far village with a church, poplars, a round dovecote.
  const v = '#D9B98C';
  for (const [x, w, h] of [
    [1080, 40, 26],
    [1116, 34, 34],
    [1190, 44, 28],
    [1230, 36, 22],
  ])
    out +=
      rect(x, 548 - h, w, h, v) +
      rect(x, 548 - h, w * 0.35, h, dark(v, 0.2)) +
      path(`M${x - 5} ${548 - h}L${x + w / 2} ${534 - h}L${x + w + 5} ${548 - h}Z`, '#B4623F');
  out +=
    rect(1150, 478, 26, 72, '#CBAA78') +
    rect(1150, 478, 9, 72, dark('#CBAA78', 0.25)) +
    path('M1145 480L1163 452L1181 480Z', '#9C5236') +
    rect(1159, 488, 8, 14, '#5A6B94');
  for (let i = 0; i < 9; i += 1) {
    const x = 1286 + i * 17 + r.range(-3, 3);
    const h = r.range(50, 78);
    out +=
      ell(x, 556 - h / 2, 7.4, h / 2, '#6E8A4A') +
      ell(x + 2, 550 - h / 2, 3.6, h * 0.4, '#A3B566', 'opacity="0.8"');
  }
  // The dovecote of clay.
  out += contact(330, 640, 120, 9, 0.35);
  const [dd, fd] = lin(
    [
      [0, '#A67A4E'],
      [0.6, '#D9AE78'],
      [1, '#F2D3A0'],
    ],
    [0, 0, 1, 0],
  );
  out +=
    dd +
    path('M250 640V536Q330 524 410 536V640Q330 652 250 640Z', fd) +
    path('M236 540Q330 520 424 540L396 500Q330 488 264 500Z', C.terra) +
    path('M280 500V466Q330 456 380 466V500Q330 510 280 500Z', fd) +
    path('M268 470Q330 452 392 470L330 432Z', C.terraDark) +
    [256, 290, 324, 358, 392]
      .map((x) => line(`M${x} 536L${n(330 + (x - 324) * 0.7)} 502`, dark(C.terra, 0.3), 2.4))
      .join('') +
    path('M314 646V604Q330 594 346 604V647Z', '#5A3B28') +
    [300, 320, 340, 360].map((x) => rect(x - 3, 478, 6, 8, '#5A3B28')).join('');
  // Wheat field on the two sides of the path.
  const [dg, fg] = lin([
    [0, light(gold, 0.35)],
    [0.3, gold],
    [1, '#A97A2E'],
  ]);
  out += dg + path(`M${L} 640Q300 622 900 638T${R} 630V1262H${L}Z`, fg);
  out += way(r, [1010, 560, 16], [900, 1262, 980], -150, '#D9BC8A', { lit: true });
  const onPath = (x, y) => {
    const t = (y - 560) / 702;
    const cx = 1010 - 110 * t - 150 * 0.75 * 4 * t * (1 - t) * 0.62;
    return Math.abs(x - cx) < 30 + 482 * t ** 1.05;
  };
  const stalks = [];
  for (let i = 0; i < 2600; i += 1) {
    const y = 648 + r() ** 1.25 * 600;
    stalks.push([r.range(L, R), y]);
  }
  stalks.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of stalks) {
    if (onPath(x, y)) continue;
    const t = (y - 640) / 600;
    const h = 22 + 70 * t;
    const lean = r.range(4, 16) * (0.6 + t);
    const c = r.pick(['#F4D98A', '#D9A93F', '#B98A34', '#EFC968', '#C9973A']);
    out +=
      line(
        `M${n(x)} ${n(y)}q0 ${n(-h * 0.6)} ${n(lean)} ${n(-h)}`,
        c,
        n(1.6 + 2 * t),
        'opacity="0.9"',
      ) +
      `<ellipse cx="${n(x + lean)}" cy="${n(y - h)}" rx="${n(2.2 + 2.6 * t)}" ry="${n(7 + 9 * t)}" fill="${light(c, 0.2)}" transform="rotate(16 ${n(x + lean)} ${n(y - h)})"/>`;
  }
  for (let i = 0; i < 46; i += 1) {
    const y = 664 + r() * 420;
    const x = r.range(L, R);
    if (onPath(x, y)) continue;
    const s = 5 + (y - 640) / 60;
    out +=
      circle(x - s * 0.5, y - s, s * 0.8, '#C8362E') +
      circle(x + s * 0.5, y - s * 1.1, s * 0.8, '#E2523F') +
      circle(x, y - s, s * 0.34, '#2B1D1A');
  }
  // The one tree: a holm oak with its shade.
  out +=
    contact(1770, 706, 240, 22, 0.5) +
    tree(r, 1770, 710, 420, { base: '#66803E', trunk: '#6B5238' });
  out += waymark(r, 1130, 716, 0.8);
  out += ring(1130, 716, 62, 11, { part: 'near' }) + drone(640, 330, 1.1);
  return full(out + vignette(0.26) + floorFade('#B48F52'));
};

// ---- León: the cathedral, and the pharmacy with the green cross ---------------------------------------
export function leonCathedral(r, x, base, s) {
  const st = '#D8C7A2';
  let out = '';
  // The nave behind, with flying buttresses.
  out += ashlar(r, -150, -400, 300, 400, dark(st, 0.08));
  out += slates(r, -160, -470, 320, 74, 'M-156 -398L-110 -468H110L156 -398Z', { size: 13 });
  const tower = (tx, h, spire, open) => {
    let t = ashlar(r, tx - 56, -h, 112, h, st);
    for (const k of [-56, 44])
      t += rect(tx + k, -h, 12, h, k < 0 ? dark(st, 0.2) : light(st, 0.25));
    for (const y of [-150, -290, -h + 6])
      t +=
        rect(tx - 62, y, 124, 9, light(st, 0.35)) +
        rect(tx - 60, y + 9, 120, 6, C.shadow, 'opacity="0.35"');
    t +=
      lancet(tx, -178, 40, 92, { frame: st }) +
      lancet(tx - 18, -h + 100, 22, 74, { frame: st, glass: ['#4B5E90'], mullion: false }) +
      lancet(tx + 18, -h + 100, 22, 74, { frame: st, glass: ['#4B5E90'], mullion: false });
    const top = -h - spire;
    t +=
      path(`M${tx - 54} ${-h}L${tx} ${top}L${tx + 54} ${-h}Z`, dark(st, 0.14)) +
      path(`M${tx} ${top}L${tx + 54} ${-h}H${tx + 8}Z`, light(st, 0.2));
    if (open)
      for (let i = 1; i < 6; i += 1) {
        const y = -h - (spire * i) / 6.4;
        const w = 46 * (1 - i / 6.4);
        t += line(
          `M${n(tx - w)} ${n(y)}L${tx} ${n(y - 20)}L${n(tx + w)} ${n(y)}`,
          '#6B7694',
          5,
          'opacity="0.75"',
        );
      }
    t += line(`M${tx} ${top}V${top - 24}M${tx - 8} ${top - 14}h16`, C.iron, 4);
    for (const k of [-52, 52])
      t += path(
        `M${tx + k - 9} ${-h}L${tx + k} ${-h - 54}L${tx + k + 9} ${-h}Z`,
        k < 0 ? dark(st, 0.1) : light(st, 0.2),
      );
    return t;
  };
  // Flying buttresses.
  for (const sgn of [-1, 1])
    out +=
      line(`M${sgn * 150} -330Q${sgn * 210} -300 ${sgn * 226} -190`, dark(st, 0.1), 14) +
      line(`M${sgn * 150} -250Q${sgn * 190} -220 ${sgn * 206} -140`, dark(st, 0.16), 12);
  out += tower(-196, 440, 190, false) + tower(196, 470, 220, true);
  // The middle: rose window, gable, three doors.
  out += ashlar(r, -122, -372, 244, 372, light(st, 0.08));
  out +=
    path('M-122 -372L0 -500L122 -372Z', light(st, 0.18)) +
    path('M-122 -372L0 -500V-372Z', dark(st, 0.1), 'opacity="0.6"') +
    circle(0, -410, 21, dark(st, 0.3)) +
    circle(0, -410, 15, '#4B6FB0') +
    line('M0 -500V-526M-8 -516h16', C.iron, 4);
  for (const k of [-122, 122])
    out += path(`M${k - 9} -372L${k} -440L${k + 9} -372Z`, light(st, 0.25));
  out += roseWindow(0, -276, 62, st);
  for (const k of [-92, -46, 0, 46, 92])
    out += lancet(k, -160, 24, 42, { frame: st, mullion: false });
  out +=
    rect(-128, -150, 256, 9, light(st, 0.35)) +
    rect(-126, -141, 252, 6, C.shadow, 'opacity="0.35"');
  for (const [k, w, h] of [
    [-82, 34, 104],
    [0, 46, 128],
    [82, 34, 104],
  ]) {
    for (let i = 3; i >= 0; i -= 1) {
      const a = w - 9 + i * 5;
      out += path(
        `M${k - a} 0V${-h * 0.55}Q${k - a} ${-h * 0.8 - i * 3} ${k} ${-h - i * 5}Q${k + a} ${-h * 0.8 - i * 3} ${k + a} ${-h * 0.55}V0Z`,
        i % 2 ? light(st, 0.3) : dark(st, 0.2),
      );
    }
    out +=
      path(
        `M${k - w + 12} 0V${-h * 0.5}Q${k} ${-h * 0.66} ${k + w - 12} ${-h * 0.5}V0Z`,
        '#5A3826',
      ) + line(`M${k} 0V${-h * 0.56}`, '#3A2318', 3);
  }
  return at(x, base, out, s);
}

const leon = () => {
  const r = rng('leon');
  let out = hills(r, 500, 20, '#8FAF82', { trees: 14, depth: 100 });
  out += leonCathedral(r, 930, 696, 1.06);
  out += mist(r, 640, 20, 0.25, 6);
  out += paving(r, L, 690, R - L, 1262, { base: '#BFB09A', warm: '#EBDAB4' });
  out += ground(692, 70, 0.32);
  // Trees and houses at the left.
  out +=
    tallHouse(r, -330, 250, 90, '#E3C596', { ground: 706, shut: '#5A7F6A' }) +
    tallHouse(r, -80, 230, 30, '#C98B62', { ground: 706, shut: '#EADFC8', floors: 4 }) +
    tallHouse(r, 150, 210, 110, '#EBD9B2', { ground: 706, shut: '#8A3A2C' });
  for (const [x, w] of [
    [-330, 250],
    [-80, 230],
    [150, 210],
  ])
    out += stone(r, x, 584, w, 122, '#CDBE9E', { size: 24, eave: 24 });
  for (const [x, c] of [
    [30, '#4A5E7A'],
    [252, '#6B3A28'],
  ])
    out +=
      rect(x - 42, 608, 84, 98, '#8D7A5C', 'rx="4"') +
      wood(r, x - 34, 616, 68, 90, c, { vertical: true, boards: 4 }) +
      circle(x + 20, 664, 4, C.gold);
  // The pharmacy at the right.
  const px = 1290;
  out +=
    tallHouse(r, px, 470, 40, '#EFE3C8', { ground: 706, shut: '#5D8F7A', floors: 3 }) +
    tallHouse(r, px + 470, 260, -10, '#CF9468', { ground: 706, shut: '#EADFC8', floors: 4 }) +
    tallHouse(r, px + 730, 260, 60, '#E3C596', { ground: 706, shut: '#8A3A2C' });
  out += stone(r, px + 470, 584, 500, 122, '#CDBE9E', { size: 24, eave: 24 });
  const green = '#2C6B52';
  out +=
    wood(r, px + 10, 470, 450, 236, green, { vertical: true, boards: 14 }) +
    rect(px, 452, 470, 24, light(green, 0.2), 'rx="3"') +
    rect(px, 452, 470, 6, light(green, 0.5), 'rx="3"') +
    rect(px + 4, 476, 462, 12, C.shadowDeep, 'opacity="0.35"');
  const shelf = (x, w) => {
    let s =
      rect(x - 8, 506, w + 16, 148, light(green, 0.25), 'rx="3"') + rect(x, 514, w, 132, '#F6DFA6');
    s += pool(x + w / 2, 560, w * 0.7, 90, '#FFFFFF', 0.5);
    for (const y of [574, 640]) {
      s += rect(x, y, w, 6, '#9A6A40');
      for (let bx = x + 14; bx < x + w - 10; bx += 27) {
        const c = r.pick(['#4B79B0', '#F6EFE2', '#3E8C7C', '#B5533C', '#D9A53A', '#8A5A86']);
        const h = r.range(28, 44);
        s +=
          r() < 0.55
            ? path(
                `M${n(bx - 9)} ${y}V${n(y - h * 0.68)}Q${n(bx - 9)} ${n(y - h * 0.84)} ${n(bx - 4)} ${n(y - h * 0.86)}V${n(y - h)}h8V${n(y - h * 0.86)}Q${n(bx + 9)} ${n(y - h * 0.84)} ${n(bx + 9)} ${n(y - h * 0.68)}V${y}Z`,
                c,
              ) +
              rect(bx - 6, y - h * 0.5, 12, h * 0.26, '#FFFBF1') +
              rect(bx - 5, y - h - 4, 10, 6, '#7A5234')
            : path(`M${n(bx - 10)} ${y}V${n(y - h * 0.8)}h20V${y}Z`, c) +
              ell(bx, y - h * 0.82, 11, 4, light(c, 0.3)) +
              circle(bx, y - h * 0.94, 3.4, light(c, 0.2)) +
              rect(bx - 6, y - h * 0.52, 12, 5, '#FFFBF1');
      }
    }
    s += path(`M${x} 600L${x + w * 0.5} 514H${x + w * 0.72}L${x} 638Z`, '#FFFFFF', 'opacity="0.2"');
    return s;
  };
  out += shelf(px + 40, 116) + shelf(px + 314, 116);
  out +=
    rect(px + 184, 500, 102, 206, light(green, 0.25), 'rx="3"') +
    rect(px + 194, 510, 82, 128, '#FBE7B4') +
    path(
      `M${px + 194} 600L${px + 240} 510H${px + 258}L${px + 194} 630Z`,
      '#FFFFFF',
      'opacity="0.3"',
    ) +
    rect(px + 194, 646, 82, 56, dark(green, 0.18)) +
    rect(px + 262, 596, 6, 40, C.gold, 'rx="3"');
  // The green cross: a sign with light.
  const cross = (x, y, s, c) =>
    path(
      `M${x - s * 0.34} ${y - s}h${s * 0.68}v${s * 0.66}h${s * 0.66}v${s * 0.68}h${-s * 0.66}v${s * 0.66}h${-s * 0.68}v${-s * 0.66}h${-s * 0.66}v${-s * 0.68}h${s * 0.66}Z`,
      c,
    );
  out +=
    line(`M${px} 400h-34M${px} 330h-34`, C.iron, 7) +
    pool(px - 66, 366, 130, 130, '#6BE39A', 0.5) +
    cross(px - 66, 368, 46, '#1F5A40') +
    cross(px - 66, 366, 40, '#2FB56A') +
    cross(px - 66, 366, 29, '#A6F2C2') +
    cross(px - 66, 366, 19, '#3FCB7C');
  // Bench, plane tree, lamp.
  out +=
    contact(500, 708, 180, 10, 0.4) + tree(r, 396, 704, 330, { base: '#7C9A48', trunk: '#A39A86' });
  out += at(
    400,
    0,
    contact(740, 734, 150, 9, 0.45) +
      wood(r, 610, 676, 260, 14, '#8A5E3E', { rx: 4 }) +
      wood(r, 616, 628, 248, 13, '#8A5E3E', { rx: 4 }) +
      wood(r, 616, 648, 248, 11, '#8A5E3E', { rx: 4 }) +
      line('M636 622V734M844 622V734M624 734h26M832 734h26', C.iron, 8),
  );
  for (const x of [-60, 2050]) out += geranium(r, x, 716, 70);
  for (const x of [px + 30, px + 440])
    out +=
      contact(x, 716, 46, 7) +
      leaves(r, x, 628, 34, 46, 90, 9, '#5B8547') +
      at(
        x,
        716,
        path('M-26 -48H26L20 0H-20Z', '#A9543A') + rect(-30, -56, 60, 12, '#C4704E', 'rx="3"'),
      );
  out += drone(520, 80, 1.1);
  return full(out + vignette(0.3) + floorFade('#968C80'));
};

// ---- Astorga: the palace by Gaudí -----------------------------------------------------------------------
export function palace(r, x, base, s) {
  const st = '#D3D2CC';
  let out = '';
  const cone = (cx, y, w, h) =>
    slates(
      r,
      cx - w,
      y - h,
      w * 2,
      h + 6,
      `M${cx - w} ${y}L${cx} ${y - h}L${cx + w} ${y}Q${cx} ${y + 12} ${cx - w} ${y}Z`,
      { size: 13, colour: '#66728A' },
    ) +
    line(`M${cx} ${y - h}v-26M${cx - 8} ${y - h - 16}h16`, C.iron, 4) +
    ell(cx, y + 2, w, 7, dark('#66728A', 0.35), 'opacity="0.7"');
  const round = (cx, y, w, h, o) => {
    let t = ashlar(r, cx - w, y - h, w * 2, h, st, { row: 17 });
    for (let k = 0; k < 3; k += 1)
      t +=
        rect(cx - w - 4, y - h + 8 + (k * h) / 3, w * 2 + 8, 8, light(st, 0.4), 'rx="3"') +
        rect(cx - w, y - h + 16 + (k * h) / 3, w * 2, 5, C.shadow, 'opacity="0.35"');
    for (const [wy, wh] of o)
      for (const k of [-0.42, 0.34]) t += lancet(cx + k * w, wy, w * 0.36, wh, { frame: st });
    return t;
  };
  // Main block with a steep roof.
  out += slates(r, -230, -500, 460, 150, 'M-224 -356L-120 -496H120L224 -356Z', {
    size: 16,
    colour: '#66728A',
  });
  for (const k of [-130, 0, 130])
    out +=
      ashlar(r, k - 34, -442, 68, 92, st) +
      path(`M${k - 42} -440L${k} -500L${k + 42} -440Z`, light(st, 0.2)) +
      lancet(k, -366, 26, 56, { frame: st });
  out += ashlar(r, -214, -360, 428, 360, st, { row: 17 });
  for (const k of [-128, 128])
    for (const y of [-218, -60])
      out += [-26, 0, 26].map((q) => lancet(k + q, y, 20, 84, { frame: st })).join('');
  out +=
    rect(-218, -200, 436, 10, light(st, 0.4)) +
    rect(-218, -190, 436, 6, C.shadow, 'opacity="0.35"');
  // Three round towers.
  out +=
    round(-226, 0, 56, 400, [
      [-250, 76],
      [-70, 76],
    ]) + cone(-226, -400, 66, 170);
  out +=
    round(226, 0, 56, 400, [
      [-250, 76],
      [-70, 76],
    ]) + cone(226, -400, 66, 170);
  // The entrance with three wide leaning arches (the sign of this palace).
  out += path('M-96 0V-196Q0 -250 96 -196V0Z', light(st, 0.12));
  for (let i = 4; i >= 0; i -= 1) {
    const a = 38 + i * 11;
    out += path(
      `M${-a - 10} 0Q${-a} -90 ${-a * 0.55} ${-120 - i * 9}Q0 ${-158 - i * 13} ${a * 0.55} ${-120 - i * 9}Q${a} -90 ${a + 10} 0Z`,
      i === 0 ? '#4A3A44' : i % 2 ? light(st, 0.35) : dark(st, 0.16),
    );
  }
  out +=
    path('M-40 0Q-34 -84 -20 -112Q0 -138 20 -112Q34 -84 40 0Z', '#5A3A28') +
    line('M0 0V-122', '#38221A', 3) +
    circle(-7, -52, 3, C.gold) +
    circle(7, -52, 3, C.gold);
  for (const k of [-104, 104])
    out += path(`M${k - 12} -196L${k} -262L${k + 12} -196Z`, light(st, 0.3));
  return at(x, base, out, s);
}

const astorga = () => {
  const r = rng('astorga');
  let out = range(
    r,
    [
      [-120, 330],
      [340, 270],
      [820, 340],
      [1400, 280],
      [1900, 330],
    ],
    540,
    '#94AEC0',
  );
  out += hills(r, 480, 34, '#86A66E', { trees: 26, depth: 120 });
  // The cathedral behind: pink stone.
  const pink = '#D79C80';
  for (const x of [1404, 1580]) {
    out +=
      ashlar(r, x - 46, 176, 92, 520, pink) +
      [250, 380].map((y) => rect(x - 52, y, 104, 9, light(pink, 0.4))).join('') +
      lancet(x, 356, 30, 76, { frame: pink, glass: ['#4B5E90'], mullion: false });
    out +=
      slates(r, x - 54, 66, 108, 114, `M${x - 54} 180L${x} 66L${x + 54} 180Z`, {
        size: 12,
        colour: '#66728A',
      }) +
      path(`M${x} 66L${x + 54} 180H${x + 14}Z`, '#A9B5C9', 'opacity="0.35"') +
      [-46, 46]
        .map((k) => path(`M${x + k - 7} 180L${x + k} 140L${x + k + 7} 180Z`, light(pink, 0.3)))
        .join('') +
      line(`M${x} 66V40M${x - 8} 50h16`, C.iron, 4) +
      [452, 540, 620].map((y) => rect(x - 46, y, 92, 5, dark(pink, 0.2), 'opacity="0.5"')).join('');
  }
  out +=
    ashlar(r, 1450, 300, 84, 396, light(pink, 0.12)) +
    path('M1446 302L1492 246L1538 302Z', light(pink, 0.3)) +
    roseWindow(1492, 390, 28, pink);
  out += grass(r, 664, '#6E9850', { blooms: 30 });
  out += palace(r, 960, 696, 1.08);
  out += paving(r, L, 696, R - L, 1262, { base: '#C2B4A0', warm: '#EFDDB6' });
  out += ground(696, 70, 0.3);
  // Garden hedge with roses in front of the palace.
  for (const [x0, x1] of [
    [560, 850],
    [1070, 1330],
  ])
    for (let x = x0; x < x1; x += 46)
      out +=
        leaves(r, x, 684, 40, 24, 46, 8, '#4F7F45') +
        flowers(r, x, 676, 34, 14, 3, 6, r.pick(['#E9707A', '#F6D3D8', '#D1343F']));
  // The chocolate shop at the left.
  out +=
    tallHouse(r, -330, 300, 50, '#E3C596', { ground: 706, shut: '#5A7F6A' }) +
    stone(r, -330, 584, 300, 122, '#CDBE9E', { size: 24, eave: 24 });
  out += tallHouse(r, -30, 420, 110, '#D9A47C', { ground: 706, shut: '#6B3A28' });
  const choc = '#5B3626';
  out +=
    wood(r, -22, 480, 404, 226, choc, { vertical: true, boards: 12 }) +
    rect(-32, 462, 424, 24, light(choc, 0.22), 'rx="3"') +
    rect(-32, 462, 424, 6, light(choc, 0.5), 'rx="3"');
  for (let i = 0; i < 10; i += 1)
    out += path(`M${-30 + i * 42} 486h42l6 48q-24 20 -48 0Z`, i % 2 ? '#F6E7CC' : '#A8543A');
  out += rect(-34, 482, 428, 6, C.iron);
  // The shop window: towers of chocolate, cups and boxes.
  out +=
    rect(8, 556, 196, 108, light(choc, 0.35), 'rx="3"') +
    rect(16, 564, 180, 92, '#FFE3A4') +
    pool(106, 600, 110, 60, '#FFFFFF', 0.55);
  const bar = (x, y, w, h, c) =>
    rect(x, y - h, w, h, c, 'rx="2"') +
    line(
      `M${x + w / 3} ${y - h + 2}V${y - 2}M${x + (2 * w) / 3} ${y - h + 2}V${y - 2}M${x + 2} ${y - h / 2}h${w - 4}`,
      dark(c, 0.4),
      1.8,
    ) +
    line(`M${x + 2} ${y - h + 2}h${w - 4}`, light(c, 0.5), 2);
  for (let k = 0; k < 4; k += 1)
    out += bar(28 + (k % 2) * 3, 654 - k * 14, 48, 13, k % 2 ? '#7A4A30' : '#5E3420');
  out +=
    bar(92, 654, 24, 40, '#7A4A30') +
    bar(120, 654, 24, 34, '#4E2B1B') +
    rect(154, 626, 32, 28, '#A63A2B', 'rx="2"') +
    line('M170 626v28M154 640h32', '#F0C95A', 3.4) +
    circle(170, 624, 5, '#F0C95A');
  out +=
    rect(234, 556, 92, 150, light(choc, 0.3), 'rx="3"') +
    rect(244, 566, 72, 82, '#FFE3A4') +
    rect(244, 656, 72, 46, dark(choc, 0.2)) +
    circle(306, 660, 4.4, C.gold);
  // Table with Rosa's map and hot chocolate.
  out += at(
    400,
    0,
    contact(760, 740, 120, 9, 0.45) +
      rect(754, 672, 12, 64, C.iron) +
      ell(760, 738, 40, 7, C.iron) +
      ell(760, 672, 104, 18, dark('#B98A5E', 0.3)) +
      ell(760, 667, 104, 18, '#C99B6C') +
      path('M690 664L784 656L818 668L722 678Z', '#F6E8C4') +
      line('M712 668Q740 658 760 668T800 664', Z2.red, 2.4, 'stroke-dasharray="5 4"'),
  );
  out +=
    tree(r, 1880, 712, 380, { base: '#6B9450', trunk: '#8B7C68' }) +
    tree(r, 2140, 716, 430, { base: '#5B8547' });
  out +=
    contact(1700, 712, 60, 8) +
    rect(1696, 470, 9, 240, C.iron) +
    path('M1684 710h32l-6 -26h-20Z', C.iron) +
    lantern(1700, 420, 60);
  for (const x of [715, 1204]) out += ring(x, 150, 74, 14, { part: 'near' });
  out += drone(530, 230, 1.1);
  return full(out + vignette(0.3) + floorFade('#968C80'));
};

// ---- O Cebreiro in the year 1211 --------------------------------------------------------------------------
export function palloza(r, x, base, w, wallH, roofH) {
  let out = contact(x, base + 4, w * 1.12, 15, 0.5);
  const shape = `M${x - w} ${base}V${base - wallH}Q${x} ${base - wallH - 20} ${x + w} ${base - wallH}V${base}Q${x} ${base + 22} ${x - w} ${base}Z`;
  out += clip(
    path(shape, '#000'),
    stone(r, x - w, base - wallH - 20, w * 2, wallH + 46, '#A69D90', { size: 25, eave: 0 }),
  );
  const [ds, fs] = lin(
    [
      [0, C.shadowDeep, 0.5],
      [0.5, C.shadowDeep, 0.05],
      [0.8, '#FFF3D6', 0.16],
      [1, C.shadowDeep, 0.22],
    ],
    [0, 0, 1, 0],
  );
  out += ds + path(shape, fs);
  // The door with light inside.
  out +=
    path(`M${x - 34} ${base + 12}V${base - wallH * 0.74}H${x + 34}V${base + 12}Z`, '#3E2A20') +
    pool(x, base - 24, 40, 52, C.lamp, 0.85) +
    wood(r, x - 34, base - wallH * 0.74, 26, wallH * 0.74 + 12, '#6B4730', {
      vertical: true,
      boards: 2,
    }) +
    rect(x - 44, base - wallH * 0.74 - 13, 88, 14, '#7A5B42', 'rx="2"');
  // Thatch: many straws from the top to the edge.
  const [dt, ft] = lin(
    [
      [0, '#6F5A3C'],
      [0.6, '#C2A163'],
      [1, '#E3C98C'],
    ],
    [0, 0, 1, 0],
  );
  const y0 = base - wallH + 20;
  const roofShape = `M${x - w * 1.2} ${y0}Q${x - w * 0.72} ${y0 - roofH * 0.52} ${x - 12} ${y0 - roofH}Q${x} ${y0 - roofH - 12} ${x + 12} ${y0 - roofH}Q${x + w * 0.72} ${y0 - roofH * 0.52} ${x + w * 1.2} ${y0}Q${x} ${y0 + 36} ${x - w * 1.2} ${y0}Z`;
  let straw = '';
  for (let i = 0; i < 520; i += 1) {
    const a = r.range(-1.2, 1.2);
    const t0 = r() * 0.92;
    const t1 = Math.min(1.03, t0 + r.range(0.08, 0.22));
    const pt = (t) => {
      const k = t ** 0.86;
      return `${n(x + a * w * k)} ${n(y0 - roofH * (1 - t) + (1 - (a / 1.2) ** 2) * 22 * t)}`;
    };
    const c = mix(
      '#7C6340',
      '#EBD499',
      Math.min(1, Math.max(0, (a + 1.2) / 2.4 + r.range(-0.3, 0.3))),
    );
    straw += line(`M${pt(t0)}L${pt(t1)}`, c, n(r.range(2, 5)), 'opacity="0.8"');
  }
  out += dt + path(roofShape, ft) + clip(path(roofShape, '#000'), straw);
  for (const k of [0.36, 0.68])
    out += line(
      `M${n(x - w * 1.2 * k ** 0.86)} ${n(y0 - roofH * (1 - k))}Q${x} ${n(y0 - roofH * (1 - k) + 44 * k)} ${n(x + w * 1.2 * k ** 0.86)} ${n(y0 - roofH * (1 - k))}`,
      '#6A5233',
      4,
      'opacity="0.6"',
    );
  out += line(
    `M${x - w * 1.2} ${y0}Q${x} ${y0 + 36} ${x + w * 1.2} ${y0}`,
    '#5A462C',
    6,
    'opacity="0.55"',
  );
  return out;
}

/** A border like a page of an old book: red, blue and leaf gold (art bible 4.7). */
function manuscriptBorder(r) {
  const gold = Z2.leaf;
  const parchment = '#EFE0BC';
  const [x0, x1, y0] = [84, 1836, 78];
  const outside = `<path clip-rule="evenodd" d="M${L} -180H${R}V1262H${L}ZM${x0} 1262V${y0 + 40}Q${x0} ${y0} ${x0 + 40} ${y0}H${x1 - 40}Q${x1} ${y0} ${x1} ${y0 + 40}V1262Z"/>`;
  let page =
    rect(L, -180, R - L, 1442, parchment) +
    patches(
      r,
      L,
      -180,
      R - L,
      1442,
      ['#DCC593', '#F8EED4', '#D0B47E'],
      160,
      [40, 130],
      [0.15, 0.4],
    );
  const vine = (d, points) => {
    let v = line(d, dark(Z2.blue, 0.1), 7) + line(d, light(Z2.blue, 0.3), 2.4);
    for (const [i, [x, y, a]] of points.entries()) {
      const c = [Z2.red, Z2.blue, gold][i % 3];
      v += g(
        line('M0 0Q10 -14 0 -26', dark(Z2.blue, 0.1), 4) +
          path('M0 -22Q-20 -34 -12 -50Q2 -48 0 -22Z', c) +
          path('M0 -22Q20 -34 12 -50Q-2 -48 0 -22Z', light(c, 0.22)) +
          circle(0, -52, 5.4, gold) +
          circle(1.6, -53.6, 1.8, '#FFF3C4'),
        `transform="translate(${n(x)} ${n(y)}) rotate(${a})"`,
      );
      v +=
        circle(x + 16 * Math.cos(i * 2.1), y + 16 * Math.sin(i * 2.1), 4.4, gold) +
        circle(x + 17 * Math.cos(i * 2.1), y + 16 * Math.sin(i * 2.1) - 1.4, 1.5, '#FFF3C4');
    }
    return v;
  };
  // Top vine.
  let d = `M${L} 24`;
  const top = [];
  for (let x = L, i = 0; x < R; x += 80, i += 1) {
    d += `q40 ${i % 2 ? 44 : -44} 80 0`;
    top.push([x + 40, 24 + (i % 2 ? 20 : -20), i % 2 ? 0 : 180]);
  }
  page += vine(d, top);
  for (const x of [30, 1890]) {
    let s = `M${x} 90`;
    const side = [];
    for (let y = 90, i = 0; y < 1240; y += 80, i += 1) {
      s += `q${i % 2 ? 44 : -44} 40 0 80`;
      side.push([x + (i % 2 ? 20 : -20), y + 40, i % 2 ? -90 : 90]);
    }
    page += vine(s, side);
  }
  let out = clip(outside, page);
  const frame = (k) =>
    `M${x0 - k} 1262V${y0 + 40}Q${x0 - k} ${y0 - k} ${x0 + 40} ${y0 - k}H${x1 - 40}Q${x1 + k} ${y0 - k} ${x1 + k} ${y0 + 40}V1262`;
  out +=
    line(frame(4), '#7A5A16', 16) +
    line(frame(5), gold, 11) +
    line(frame(7), '#FFE9A0', 2.6) +
    line(frame(15), Z2.red, 4) +
    line(frame(-7), Z2.blue, 5);
  for (const [x, y] of [
    [x0 + 10, y0 + 10],
    [x1 - 10, y0 + 10],
    [960, y0 - 6],
  ])
    out +=
      circle(x, y, 23, '#7A5A16') +
      circle(x, y, 20, gold) +
      circle(x, y, 13, x === 960 ? Z2.red : Z2.blue) +
      circle(x + 3, y - 4, 4, '#FFFFFF', 'opacity="0.6"');
  return out;
}

const cebreiro = () => {
  const r = rng('cebreiro');
  let out =
    sky('#B9C6CC', '#D5DCD9', '#F1E6CC', 0.4) +
    pool(1200, 300, 620, 360, '#FFF1CC', 0.8) +
    circle(1200, 262, 46, '#FFF8E2', 'opacity="0.85"');
  out += range(
    r,
    [
      [-60, 300],
      [380, 220],
      [820, 310],
      [1340, 230],
      [1840, 300],
    ],
    560,
    '#A3B4B8',
  );
  out +=
    mist(r, 430, 60, 0.8) +
    hills(r, 500, 44, '#87A07E', { trees: 40, depth: 120 }) +
    mist(r, 560, 30, 0.7, 14);
  out += grass(r, 650, '#6F8F58', { tint: '#B5BE82', blooms: 40 });
  // The small church: low, of dark stone, with a square tower.
  out += contact(1090, 700, 230, 12, 0.45);
  out +=
    stone(r, 1000, 330, 116, 370, '#A39C92', { size: 24, eave: 0 }) +
    slates(r, 984, 278, 148, 60, 'M988 334L1058 280L1128 334Z', { size: 13 }) +
    [1036, 1080]
      .map(
        (x) =>
          path(
            `M${x - 13} 420V382Q${x - 13} 366 ${x} 366Q${x + 13} 366 ${x + 13} 382V420Z`,
            '#3F4B6A',
          ) + path(`M${x - 8} 414Q${x - 8} 390 ${x} 388Q${x + 8} 390 ${x + 8} 414Z`, '#A87A20'),
      )
      .join('') +
    stone(r, 1116, 520, 190, 180, '#ABA397', { size: 24, eave: 24 }) +
    gable(r, 1116, 444, 190, 78, { over: 14, slope: 10, size: 14 }) +
    lancet(1230, 636, 26, 60, {
      frame: '#ABA397',
      glass: ['#F0C06A', '#E8A84A', '#FFD98A'],
      mullion: false,
    }) +
    path('M1026 700V626Q1026 594 1058 594Q1090 594 1090 626V700Z', light('#A39C92', 0.25)) +
    clip(
      path('M1034 700V628Q1034 602 1058 602Q1082 602 1082 628V700Z', '#000'),
      wood(r, 1034, 600, 48, 100, '#5B3C28', { vertical: true, boards: 3 }),
    ) +
    line('M1058 280V250M1048 260h20', C.iron, 4);
  // Round houses with straw roofs.
  out +=
    palloza(r, 1700, 700, 190, 120, 270) +
    palloza(r, 700, 694, 130, 88, 196) +
    palloza(r, 230, 706, 210, 128, 300);
  // Low stone wall, wooden cart, fire.
  out +=
    stone(r, 1310, 664, 190, 44, '#A39C92', { size: 22, eave: 0 }) +
    leaves(r, 1340, 664, 40, 12, 30, 7, Z2.moss) +
    leaves(r, 1460, 666, 34, 10, 26, 7, Z2.moss);
  out += way(r, [960, 702, 130], [900, 1262, 880], 60, '#B9A27C');
  const [df, ff] = lin([
    [0, '#FFE48A'],
    [0.5, '#F59A35'],
    [1, '#C4422A'],
  ]);
  out +=
    pool(868, 700, 170, 90, C.lamp, 0.6) +
    contact(868, 726, 60, 8) +
    line('M834 722L902 706M836 706L900 724M868 726V704', '#4B3324', 11) +
    df +
    path(
      'M840 712Q836 684 854 668Q856 682 864 680Q860 652 876 636Q880 660 890 668Q898 654 896 648Q908 684 896 712Q868 724 840 712Z',
      ff,
    ) +
    path('M856 712Q854 694 868 680Q884 694 880 712Q868 718 856 712Z', '#FFF3B8');
  for (let i = 0; i < 9; i += 1)
    out += ell(
      828 + i * 10,
      726 + Math.sin(i * 1.3) * 3,
      8,
      6,
      r.pick(['#8E8A84', '#A6A098', '#76726E']),
    );
  out += mist(r, 610, 26, 0.55, 12) + mist(r, 716, 16, 0.4, 8);
  return full(out + vignette(0.24) + floorFade('#6A7A58'));
};

// ---- Santiago: the Plaza del Obradoiro ----------------------------------------------------------------------
function obradoiro(r, x, base, s) {
  const st = '#C9B48C';
  const li = '#D9C08A';
  let out = '';
  const urn = (ux, uy, k = 1) =>
    at(
      ux,
      uy,
      path('M-7 0L-4 -10Q-11 -20 -4 -30H4Q11 -20 4 -10L7 0Z', light(st, 0.2)) +
        circle(0, -35, 5, light(st, 0.35)),
      k,
    );
  const tier = (cx, y, w, h, { windows = 1, bell = false } = {}) => {
    let t = ashlar(r, cx - w, y - h, w * 2, h, st, { row: 16 });
    for (const k of [-1, 1])
      t +=
        rect(cx + k * (w - 9) - 7, y - h, 14, h, k < 0 ? dark(st, 0.12) : light(st, 0.35)) +
        rect(cx + k * (w - 9) - 10, y - h, 20, 10, light(st, 0.4)) +
        rect(cx + k * (w - 9) - 10, y - 12, 20, 12, light(st, 0.2));
    t +=
      rect(cx - w - 9, y - h - 12, w * 2 + 18, 13, light(st, 0.32), 'rx="2"') +
      rect(cx - w - 4, y - h + 1, w * 2 + 8, 7, C.shadow, 'opacity="0.4"');
    for (let i = 0; i < windows; i += 1) {
      const wx = cx + (i - (windows - 1) / 2) * (w * 0.8);
      const ww = bell ? w * 0.36 : w * 0.26;
      t += path(
        `M${n(wx - ww - 6)} ${n(y - h * 0.14)}V${n(y - h * 0.6)}Q${n(wx - ww - 6)} ${n(y - h * 0.86)} ${n(wx)} ${n(y - h * 0.88)}Q${n(wx + ww + 6)} ${n(y - h * 0.86)} ${n(wx + ww + 6)} ${n(y - h * 0.6)}V${n(y - h * 0.14)}Z`,
        light(st, 0.38),
      );
      t += path(
        `M${n(wx - ww)} ${n(y - h * 0.16)}V${n(y - h * 0.58)}Q${n(wx - ww)} ${n(y - h * 0.8)} ${n(wx)} ${n(y - h * 0.82)}Q${n(wx + ww)} ${n(y - h * 0.8)} ${n(wx + ww)} ${n(y - h * 0.58)}V${n(y - h * 0.16)}Z`,
        '#46547C',
      );
      if (bell)
        t +=
          path(
            `M${n(wx - ww * 0.62)} ${n(y - h * 0.24)}Q${n(wx - ww * 0.5)} ${n(y - h * 0.6)} ${n(wx)} ${n(y - h * 0.62)}Q${n(wx + ww * 0.5)} ${n(y - h * 0.6)} ${n(wx + ww * 0.62)} ${n(y - h * 0.24)}Z`,
            '#A87A20',
          ) +
          line(
            `M${n(wx - ww * 0.3)} ${n(y - h * 0.3)}Q${n(wx - ww * 0.26)} ${n(y - h * 0.5)} ${n(wx)} ${n(y - h * 0.58)}`,
            '#F4D77E',
            3,
          );
    }
    return t;
  };
  for (const k of [-1, 1]) {
    const cx = k * 186;
    out +=
      tier(cx, 0, 78, 210, { windows: 2 }) +
      tier(cx, -222, 72, 130, { windows: 2 }) +
      tier(cx, -364, 60, 112, { bell: true });
    for (const q of [-1, 1]) out += urn(cx + q * 66, -364, 1) + urn(cx + q * 54, -488, 0.8);
    out += tier(cx, -488, 42, 74, { bell: true });
    // Curved top.
    out +=
      path(
        `M${cx - 44} -574Q${cx - 42} -612 ${cx - 14} -622V-648Q${cx} -664 ${cx + 14} -648V-622Q${cx + 42} -612 ${cx + 44} -574Z`,
        st,
      ) +
      path(
        `M${cx} -656Q${cx + 14} -654 ${cx + 14} -648V-622Q${cx + 42} -612 ${cx + 44} -574H${cx + 6}Z`,
        light(st, 0.35),
      ) +
      rect(cx - 18, -626, 36, 8, light(st, 0.4)) +
      circle(cx, -668, 9, C.gold) +
      line(`M${cx} -676V-706M${cx - 10} -694h20`, C.iron, 4.4);
    // Lichen: gold and green on the granite.
    for (const q of [-76, 58])
      out += patches(
        r,
        cx + q,
        -360,
        18,
        360,
        ['#C99B3E', '#9AA35A', '#E3C87C'],
        12,
        [6, 16],
        [0.2, 0.45],
      );
  }
  // The middle front: the great window and the high gable.
  out += ashlar(r, -112, -400, 224, 400, li, { row: 16 });
  for (const k of [-100, -56, 56, 100])
    out +=
      rect(k - 9, -390, 18, 250, k < 0 ? dark(li, 0.06) : light(li, 0.4)) +
      rect(k - 13, -398, 26, 13, light(li, 0.45)) +
      rect(k - 13, -152, 26, 12, light(li, 0.25)) +
      rect(k - 9, -390, 5, 250, dark(li, 0.3), 'opacity="0.5"');
  out +=
    path('M-46 -160V-318Q-46 -370 0 -372Q46 -370 46 -318V-160Z', light(li, 0.45)) +
    clip(
      path('M-37 -166V-316Q-37 -360 0 -362Q37 -360 37 -316V-166Z', '#000'),
      rect(-40, -366, 80, 204, '#40507E') +
        Array.from({ length: 6 }, (_, i) =>
          rect(-36, -350 + i * 32, 72, 26, i % 2 ? '#5B74AC' : '#4B6299'),
        ).join('') +
        pool(14, -250, 60, 90, '#FFE1A0', 0.5),
    ) +
    line(
      'M-13 -166V-356M13 -166V-356M-37 -198H37M-37 -230H37M-37 -262H37M-37 -294H37M-37 -326H37',
      light(li, 0.3),
      3.4,
    );
  out +=
    rect(-122, -412, 244, 15, light(li, 0.4)) +
    rect(-116, -397, 232, 7, C.shadow, 'opacity="0.35"');
  out +=
    path(
      'M-112 -412Q-104 -470 -62 -474Q-58 -524 -34 -528V-560Q0 -590 34 -560V-528Q58 -524 62 -474Q104 -470 112 -412Z',
      li,
    ) +
    path('M0 -578Q22 -574 34 -560V-528Q58 -524 62 -474Q104 -470 112 -412H20Z', light(li, 0.25)) +
    line(
      'M-112 -412Q-104 -470 -62 -474Q-58 -524 -34 -528V-560Q0 -590 34 -560V-528Q58 -524 62 -474Q104 -470 112 -412',
      light(li, 0.55),
      6,
    ) +
    path('M-22 -424V-486Q-22 -512 0 -514Q22 -512 22 -486V-424Z', dark(li, 0.34)) +
    // The statue of the pilgrim saint.
    path('M-11 -426Q-14 -466 -5 -476H5Q14 -466 11 -426Z', '#EFE2C2') +
    circle(0, -483, 7, '#EFE2C2') +
    path('M-13 -487Q0 -497 13 -487Z', '#CDB98C') +
    line('M15 -426V-486', '#8F7A50', 3) +
    scallop(0, -554, 17) +
    circle(0, -590, 8, C.gold) +
    line('M0 -598V-626M-9 -615H9', C.iron, 4.4);
  for (const k of [-104, 104]) out += urn(k, -412, 1.2);
  for (const k of [-66, 66]) out += urn(k, -474, 0.9);
  // Doors.
  for (const k of [-34, 34])
    out +=
      path(
        `M${k - 27} 0V-92Q${k - 27} -122 ${k} -124Q${k + 27} -122 ${k + 27} -92V0Z`,
        light(li, 0.4),
      ) +
      clip(
        path(`M${k - 20} 0V-90Q${k - 20} -112 ${k} -114Q${k + 20} -112 ${k + 20} -90V0Z`, '#000'),
        wood(r, k - 21, -116, 42, 118, '#5F3B28', { vertical: true, boards: 2 }),
      ) +
      circle(k + 4, -50, 2.6, C.gold);
  out +=
    rect(-120, -142, 240, 12, light(li, 0.4)) +
    rect(-116, -130, 232, 6, C.shadow, 'opacity="0.35"');
  return at(x, base, out, s);
}

const santiago = () => {
  const r = rng('santiago');
  let out = pool(960, 260, 900, 480, '#FFF0C4', 0.75);
  // A rainbow after the rain.
  for (const [i, c] of ['#E2705E', '#F0A95A', '#F6DE7C', '#8FC48A', '#7FB2D9', '#A48CC8'].entries())
    out += circle(960, 760, 790 - i * 13, 'none', `stroke="${c}" stroke-width="14" opacity="0.34"`);
  out += hills(r, 560, 26, '#7FA36C', { trees: 24, depth: 100 });
  // Side wings.
  const wing = (x, w, st) => {
    let s = ashlar(r, x, 380, w, 312, st, { row: 18 });
    s +=
      rect(x - 6, 366, w + 12, 16, light(st, 0.35)) +
      rect(x, 382, w, 9, C.shadow, 'opacity="0.35"');
    for (let bx = x + 6; bx < x + w - 8; bx += 17)
      s += path(`M${bx} 366V350q4 -7 8 0V366Z`, light(st, 0.2));
    s += rect(x - 6, 338, w + 12, 9, light(st, 0.35));
    const count = Math.round(w / 104);
    for (let i = 0; i < count; i += 1) {
      const cx = x + ((i + 0.5) * w) / count;
      s +=
        windowBox(r, cx - 20, 420, 40, 76, { glow: 0.35, sill: false }) +
        path(`M${cx - 34} 412L${cx} 392L${cx + 34} 412Z`, light(st, 0.3));
      s +=
        rect(cx - 38, 500, 76, 8, light(st, 0.3)) +
        Array.from({ length: 7 }, (_, k) =>
          line(`M${cx - 34 + k * 11.3} 476V500`, C.iron, 2.6),
        ).join('') +
        line(`M${cx - 36} 476h72`, C.iron, 4);
      s +=
        path(
          `M${cx - 36} 692V600Q${cx - 36} 562 ${cx} 560Q${cx + 36} 562 ${cx + 36} 600V692Z`,
          light(st, 0.32),
        ) +
        path(
          `M${cx - 27} 692V602Q${cx - 27} 572 ${cx} 570Q${cx + 27} 572 ${cx + 27} 602V692Z`,
          '#55506A',
        );
    }
    s +=
      rect(x, 534, w, 9, light(st, 0.3)) +
      patches(r, x, 380, w, 312, ['#C99B3E', '#9AA35A'], 26, [10, 30], [0.1, 0.25]);
    return s;
  };
  out += wing(300, 430, '#C2B292') + wing(1190, 430, '#CDBD9A');
  out += wing(-330, 640, '#CFC2A4') + wing(1610, 640, '#C6B795');
  out += obradoiro(r, 960, 640, 0.93);
  // The double stairs.
  const st = '#CDBB94';
  for (let i = 0; i < 6; i += 1)
    out +=
      rect(800 - i * 15, 636 + i * 10, 320 + i * 30, 11, i % 2 ? light(st, 0.3) : st) +
      rect(800 - i * 15, 645 + i * 10, 320 + i * 30, 3, dark(st, 0.35), 'opacity="0.7"');
  for (const k of [-1, 1])
    out +=
      path(
        `M${960 + k * 168} 636L${960 + k * 248} 700H${960 + k * 214}L${960 + k * 150} 646Z`,
        light(st, 0.15),
      ) + line(`M${960 + k * 164} 628L${960 + k * 250} 696`, light(st, 0.5), 9);
  // Wet slabs that mirror the light.
  out += paving(r, L, 694, R - L, 1262, { base: '#ADA595', warm: '#EAD9AE', rows: 11 });
  out += pool(960, 860, 620, 190, '#FFE9B0', 0.55);
  for (let i = 0; i < 26; i += 1) {
    const y = r.range(720, 1160);
    out += ell(
      r.range(L, R),
      y,
      r.range(50, 170),
      r.range(4, 12),
      r.pick(['#DCEBF2', '#FFF3CF', '#BFD5E2']),
      'opacity="0.5"',
    );
  }
  out += ground(694, 60, 0.34);
  // A shell in the middle of the square.
  out += g(
    circle(0, 0, 92, '#8F8778', 'opacity="0.55"') +
      circle(0, 0, 84, '#C9BEA6') +
      scallop(0, -58, 112),
    'transform="translate(960 880) scale(1.2 0.46)"',
  );
  // Pilgrims far away: small figures with backpacks.
  for (const [x, y, k, c, p] of [
    [884, 716, 1, '#4B79B0', '#B5533C'],
    [912, 718, 0.94, '#D9A53A', '#3E6C86'],
    [1168, 704, 1, '#8A5A86', '#5E8C4A'],
    [1196, 707, 1.06, '#3E8C7C', '#D9742B'],
    [1660, 712, 1.2, '#B5533C', '#33415F'],
    [180, 712, 1.2, '#5E8C4A', '#A63A2B'],
    [220, 716, 1.24, '#E3C27A', '#4B79B0'],
  ])
    out += at(
      x,
      y,
      contact(2, 0, 16, 3.4, 0.5) +
        line('M-4 -26V-2M5 -26V-2', '#3E4454', 6.4) +
        rect(-11, -56, 22, 34, c, 'rx="8"') +
        rect(4, -58, 14, 30, p, 'rx="5"') +
        circle(-1, -66, 8, '#C98F6B') +
        path('M-9 -67Q-8 -77 0 -76Q8 -76 7 -66Z', '#4A3226') +
        line('M-14 -46L-19 0', C.wood, 2.6),
      k,
    );
  out += ring(960, 888, 150, 42, { w: 4.5 }) + ring(960, 888, 190, 54, { w: 2.4, colour: AMBER });
  out += glow('M-320 360H718M1206 360H2240', 4) + drone(130, 130, 1.1);
  return full(out + vignette(0.28) + floorFade('#8C857A'));
};

const Z = 'art/zone2/';
const FULLSIZE = { width: 2560, height: 1440 };
export const zone2Art = [
  { file: `${Z}camino_sky_morning.webp`, ...FULLSIZE, scale: 0.4, style: 'soft', draw: morningSky },
  { file: `${Z}albergue_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: albergue },
  { file: `${Z}pamplona_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: pamplona },
  { file: `${Z}meseta_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: meseta },
  { file: `${Z}leon_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: leon },
  { file: `${Z}astorga_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: astorga },
  { file: `${Z}cebreiro_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: cebreiro },
  {
    file: `${Z}cebreiro_fx_border.webp`,
    ...FULLSIZE,
    style: 'scene',
    draw: () => full(manuscriptBorder(rng('border'))),
  },
  { file: `${Z}santiago_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: santiago },
];
