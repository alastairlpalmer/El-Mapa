/**
 * Drawing helpers for the art sources. Each helper returns a piece of SVG text.
 * Colours: the Villaluz palette of the art bible (section 4.1) and mixes of its colours.
 * Everything uses a seeded random generator, so the same source always gives the same image.
 */

export const C = {
  white: '#F6EFE2',
  shade: '#B9C3D6',
  indigo: '#3F5E9A',
  terra: '#C4623A',
  terraDark: '#9A4526',
  stone: '#D8BC8A',
  stoneDark: '#A88B5E',
  iron: '#2F3338',
  geranium: '#D1343F',
  olive: '#7A8450',
  oliveDark: '#56613A',
  wheat: '#E2C36B',
  earth: '#B98B5A',
  door: '#1F6F78',
  wood: '#7B5234',
  sun: '#FFD27A',
  sunPale: '#FFE9B8',
  shadow: '#5B6FA3',
  shadowDeep: '#3A4A78',
  lamp: '#FFB45E',
  night: '#101B3A',
  gold: '#E8B33A',
};

export function rng(seed) {
  let a = 0;
  for (const c of String(seed)) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mix of two hex colours. t = 0 gives a, t = 1 gives b. */
export function mix(a, b, t) {
  const [x, y] = [hex(a), hex(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
/** Light colours go to warm sun. Dark colours go to cool blue shadow (art bible 6.1). */
export const light = (c, t = 0.25) => mix(c, '#FFF3D6', t);
export const dark = (c, t = 0.25) => mix(c, '#2E3A66', t);

let ids = 0;
export const uid = (p = 'i') => `${p}${(ids += 1)}`;
const n = (v) => Math.round(v * 10) / 10;

/** Linear gradient. stops: [[offset, colour, opacity?], ...]. dir: [x1, y1, x2, y2] in 0..1. */
export function lin(stops, dir = [0, 0, 0, 1]) {
  const id = uid('g');
  const s = stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
    .join('');
  return [
    `<linearGradient id="${id}" x1="${dir[0]}" y1="${dir[1]}" x2="${dir[2]}" y2="${dir[3]}">${s}</linearGradient>`,
    `url(#${id})`,
  ];
}
export function rad(stops, at = [0.5, 0.5, 0.5]) {
  const id = uid('g');
  const s = stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
    .join('');
  return [
    `<radialGradient id="${id}" cx="${at[0]}" cy="${at[1]}" r="${at[2]}">${s}</radialGradient>`,
    `url(#${id})`,
  ];
}

export const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
export const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
export const ell = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
export const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d, stroke, w, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const g = (body, extra = '') => `<g ${extra}>${body}</g>`;
export const at = (x, y, body, s = 1) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${body}</g>`;
export const blur = (b, body) => {
  const id = uid('b');
  return `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${b}"/></filter><g filter="url(#${id})">${body}</g>`;
};
/** Body drawn only inside the shape. */
export function clip(shape, body) {
  const id = uid('c');
  return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`;
}
/** A soft blue contact shadow on the ground. */
export const contact = (x, y, rx, ry, a = 0.35) =>
  blur(ry * 0.35, ell(x, y, rx, ry, C.shadowDeep, `opacity="${a}"`));

export function svg(w, h, body, view = `0 0 ${w} ${h}`) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`;
}

// ---- Surfaces -------------------------------------------------------------------

/** Many soft patches: uneven lime wash, plaster, earth. */
export function patches(r, x, y, w, h, colours, count, size = [30, 120], a = [0.08, 0.25]) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const s = r.range(...size);
    out += ell(
      x + r() * w,
      y + r() * h,
      s,
      s * r.range(0.25, 0.7),
      r.pick(colours),
      `opacity="${n(r.range(...a) * 100) / 100}"`,
    );
  }
  return clip(rect(x, y, w, h, '#000'), out);
}

/** A whitewashed wall. lit: 'left' | 'right'. band: height of the painted indigo base. */
export function wall(r, x, y, w, h, { lit = 'right', band = 0, warm = 0.12, eave = 60 } = {}) {
  const bright = mix(C.white, C.sunPale, warm * 2);
  const cool = mix(C.white, C.shade, 0.75);
  const dir = lit === 'right' ? [0, 0, 1, 0.12] : [1, 0, 0, 0.12];
  const [d1, f1] = lin(
    [
      [0, cool],
      [0.45, mix(cool, bright, 0.65)],
      [1, bright],
    ],
    dir,
  );
  const [d2, f2] = lin([
    [0, C.shadow, 0.55],
    [1, C.shadow, 0],
  ]);
  let out = d1 + d2 + rect(x, y, w, h, f1);
  out += patches(
    r,
    x,
    y,
    w,
    h,
    [C.white, C.shade, C.sunPale, '#EADCC4'],
    Math.round((w * h) / 9000),
    [30, 110],
    [0.12, 0.35],
  );
  // Repairs and small cracks.
  for (let i = 0; i < w / 260; i += 1) {
    const cx = x + r() * w;
    const cy = y + h * r.range(0.25, 0.7);
    out += line(
      `M${n(cx)} ${n(cy)}q${n(r.range(-14, 14))} ${n(r.range(14, 26))} ${n(r.range(-8, 8))} ${n(r.range(34, 60))}`,
      mix(C.shade, C.stoneDark, 0.5),
      2,
      'opacity="0.5"',
    );
  }
  if (band > 0) {
    const [d3, f3] = lin(
      [
        [0, lit === 'right' ? dark(C.indigo, 0.2) : light(C.indigo, 0.12)],
        [1, lit === 'right' ? light(C.indigo, 0.12) : dark(C.indigo, 0.2)],
      ],
      [0, 0, 1, 0],
    );
    out += d3 + rect(x, y + h - band, w, band, f3);
    out += patches(
      r,
      x,
      y + h - band,
      w,
      band,
      [light(C.indigo, 0.35), dark(C.indigo, 0.3), '#7088BD'],
      Math.round(w / 26),
      [18, 60],
      [0.15, 0.4],
    );
    out += rect(x, y + h - band - 5, w, 7, mix(C.indigo, C.white, 0.45), 'opacity="0.8"');
  }
  if (eave > 0) out += rect(x, y, w, eave, f2);
  return out;
}

/** A roof of curved clay tiles (teja árabe), seen from the front. */
export function roof(r, x, y, w, h, { over = 26, slope = 34, tile = 30, lit = 'right' } = {}) {
  const rows = Math.max(3, Math.round(h / (tile * 0.95)));
  const rh = h / rows;
  let out = path(
    `M${x - over} ${y + h}L${x + slope} ${y}H${x + w - slope}L${x + w + over} ${y + h}Z`,
    C.terraDark,
  );
  for (let row = 0; row < rows; row += 1) {
    const t0 = row / rows;
    const inset = slope - (slope + over) * ((row + 1) / rows);
    const x0 = x + inset;
    const x1 = x + w - inset;
    const count = Math.round((x1 - x0) / tile);
    const tw = (x1 - x0) / count;
    for (let i = 0; i < count; i += 1) {
      const side = lit === 'right' ? i / count : 1 - i / count;
      let c = mix(r.pick([C.terra, '#CF7446', '#B95A35', '#D68A5A', '#A9502F']), C.terra, 0.25);
      c = mix(dark(c, 0.28), light(c, 0.18), side * 0.75 + r() * 0.25);
      if (r() < 0.06) c = mix(c, C.olive, 0.45);
      const tx = x0 + i * tw;
      const ty = y + row * rh + r.range(-1.5, 1.5);
      out += path(
        `M${n(tx + tw * 0.08)} ${n(ty)}H${n(tx + tw * 0.92)}V${n(ty + rh * 0.95)}Q${n(tx + tw / 2)} ${n(ty + rh * 1.38)} ${n(tx + tw * 0.08)} ${n(ty + rh * 0.95)}Z`,
        c,
      );
      out += line(
        `M${n(tx + tw * 0.68)} ${n(ty + 4)}V${n(ty + rh * 0.95)}`,
        light(c, 0.4),
        n(tw * 0.12),
        'opacity="0.55"',
      );
      out += line(
        `M${n(tx + tw * 0.02)} ${n(ty)}V${n(ty + rh)}`,
        dark(C.terraDark, 0.35),
        n(tw * 0.14),
        'opacity="0.6"',
      );
    }
    out += rect(
      x0,
      y + row * rh - 2,
      x1 - x0,
      5,
      dark(C.terraDark, 0.3),
      `opacity="${n(0.35 + 0.1 * (1 - t0))}"`,
    );
  }
  const [d, f] = lin([
    [0, C.shadowDeep, 0.65],
    [1, C.shadowDeep, 0],
  ]);
  return d + out + rect(x, y + h + tile * 0.2, w, 34, f);
}

/** A window with frame, glass and optional iron grille, shutters, light inside and flower pots. */
export function windowBox(
  r,
  x,
  y,
  w,
  h,
  { reja = false, shutters = null, glow = 0, pots = 0, sill = true } = {},
) {
  const [dg, fg] = lin(
    glow > 0
      ? [
          [0, mix('#51608C', C.lamp, glow)],
          [1, mix('#3A4A78', C.sun, glow)],
        ]
      : [
          [0, '#6D86AE'],
          [0.5, '#42567F'],
          [1, '#2F3F66'],
        ],
    [0, 0, 0.6, 1],
  );
  let out = dg;
  const f = w * 0.09;
  out += blur(5, rect(x - f, y - f + 6, w + 2 * f, h + 2 * f, C.shadow, 'opacity="0.35"'));
  out += rect(x - f, y - f, w + 2 * f, h + 2 * f, C.stone, 'rx="6"');
  out += rect(x - f, y - f, w + 2 * f, f * 0.5, light(C.stone, 0.5), 'rx="3"');
  out += rect(x, y, w, h, fg);
  out += path(
    `M${x} ${y + h * 0.55}L${x + w * 0.55} ${y}H${x + w * 0.8}L${x} ${y + h * 0.85}Z`,
    '#fff',
    `opacity="${glow > 0 ? 0.08 : 0.16}"`,
  );
  out += rect(x, y, w, h * 0.12, C.shadowDeep, 'opacity="0.45"');
  const wood = mix(C.wood, C.oliveDark, 0.2);
  out += rect(x, y, w, h, 'none', `stroke="${wood}" stroke-width="${n(w * 0.06)}"`);
  out +=
    rect(x + w / 2 - w * 0.025, y, w * 0.05, h, wood) + rect(x, y + h * 0.42, w, w * 0.045, wood);
  if (shutters) {
    const sw = w * 0.3;
    for (const sx of [x - f - sw - 2, x + w + f + 2]) {
      out += rect(sx + 4, y - 2, sw, h + 8, C.shadow, 'opacity="0.4"');
      out += rect(sx, y - 4, sw, h + 8, shutters, 'rx="3"');
      for (let i = 0; i < 9; i += 1) {
        const sy = y + 6 + (i * (h - 8)) / 9;
        out += rect(sx + sw * 0.14, sy, sw * 0.72, h / 24, dark(shutters, 0.3), 'opacity="0.7"');
        out += rect(
          sx + sw * 0.14,
          sy + h / 24,
          sw * 0.72,
          2.5,
          light(shutters, 0.4),
          'opacity="0.7"',
        );
      }
    }
  }
  if (reja) {
    const bars = 5;
    for (let i = 0; i <= bars; i += 1) {
      const bx = x - 4 + (i * (w + 8)) / bars;
      out += line(`M${n(bx + 3)} ${y - 2}V${y + h + 5}`, C.shadowDeep, 4, 'opacity="0.35"');
      out += line(`M${n(bx)} ${y - 6}V${y + h + 4}`, C.iron, 5);
      out += line(`M${n(bx + 1.4)} ${y - 4}V${y + h}`, '#6B7484', 1.2, 'opacity="0.8"');
    }
    for (const k of [0.04, 0.36, 0.68, 0.98])
      out += line(`M${x - 8} ${n(y + h * k)}H${x + w + 8}`, C.iron, 5);
    for (let i = 0; i < bars; i += 1) {
      const bx = x - 4 + ((i + 0.5) * (w + 8)) / bars;
      out += circle(bx, y + h * 0.52, w * 0.055, 'none', `stroke="${C.iron}" stroke-width="3"`);
    }
  }
  if (sill) {
    out += rect(x - f * 2.2, y + h + f * 0.6, w + f * 4.4, 14, C.stone, 'rx="4"');
    out += rect(x - f * 2.2, y + h + f * 0.6, w + f * 4.4, 4, light(C.stone, 0.55), 'rx="2"');
    out += rect(x - f * 2, y + h + f * 0.6 + 14, w + f * 4, 9, C.shadow, 'opacity="0.35"');
  }
  for (let i = 0; i < pots; i += 1) {
    out += geranium(r, x + ((i + 0.5) * w) / pots, y + h + f * 0.6, (w / pots) * 0.62);
  }
  return out;
}

// ---- Plants ---------------------------------------------------------------------

/** A clump of leaves: dark at the lower left, light at the upper right. */
export function leaves(r, cx, cy, rx, ry, count, size, base = C.olive, lit = 1) {
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    items.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
  }
  let out = ell(cx, cy, rx * 0.7, ry * 0.7, dark(base, 0.42));
  for (const [i, [px, py]] of items.entries()) {
    const t = ((lit * (px - cx)) / rx - (py - cy) / ry + 2) / 4;
    const layer = i / count;
    const c = mix(
      dark(base, 0.4),
      light(mix(base, '#A9B25E', 0.5), 0.2),
      Math.min(1, Math.max(0, t * 0.75 + layer * 0.35 - 0.05)),
    );
    const s = size * r.range(0.65, 1.25);
    out += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(s)}" ry="${n(s * 0.55)}" fill="${c}" transform="rotate(${Math.round(r.range(-70, 70))} ${n(px)} ${n(py)})"/>`;
  }
  return out;
}

/** A clay pot. (x, y) is the middle of its base. */
export function pot(x, y, w, h = w * 0.8, colour = C.terra) {
  const [d, f] = lin(
    [
      [0, dark(colour, 0.4)],
      [0.55, colour],
      [0.8, light(colour, 0.35)],
      [1, colour],
    ],
    [0, 0, 1, 0],
  );
  return (
    d +
    path(
      `M${n(x - w * 0.42)} ${n(y - h)}H${n(x + w * 0.42)}L${n(x + w * 0.3)} ${n(y)}Q${n(x)} ${n(y + h * 0.06)} ${n(x - w * 0.3)} ${n(y)}Z`,
      f,
    ) +
    rect(x - w * 0.5, y - h * 1.08, w, h * 0.24, f, `rx="${n(h * 0.06)}"`) +
    rect(x - w * 0.44, y - h * 0.84, w * 0.88, h * 0.08, C.shadowDeep, 'opacity="0.3"')
  );
}

export function flowers(r, cx, cy, rx, ry, count, size, colour = C.geranium) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const [px, py] = [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
    const c = r.pick([colour, light(colour, 0.2), dark(colour, 0.15), mix(colour, '#FF7A6B', 0.4)]);
    for (let k = 0; k < 6; k += 1) {
      const b = (k / 6) * Math.PI * 2 + r();
      out += circle(
        px + Math.cos(b) * size * 0.55,
        py + Math.sin(b) * size * 0.45,
        size * 0.42,
        mix(c, k < 2 ? '#FFD0C0' : c, 0.3),
      );
    }
    out += circle(px, py, size * 0.3, dark(c, 0.2));
  }
  return out;
}

/** Geraniums in a pot. (x, y) is the base of the pot; w is the pot width. */
export function geranium(r, x, y, w) {
  return (
    leaves(r, x, y - w * 1.15, w * 0.85, w * 0.52, 34, w * 0.17, C.olive) +
    pot(x, y, w) +
    leaves(r, x, y - w * 1.0, w * 0.6, w * 0.2, 12, w * 0.15, C.olive) +
    flowers(r, x, y - w * 1.38, w * 0.78, w * 0.42, 9, w * 0.17)
  );
}

export function tree(r, x, y, s, { trunk = C.wood, base = C.olive } = {}) {
  const [d, f] = lin(
    [
      [0, dark(trunk, 0.45)],
      [0.6, trunk],
      [1, light(trunk, 0.35)],
    ],
    [0, 0, 1, 0],
  );
  let out =
    d +
    path(
      `M${x - s * 0.09} ${y}Q${x - s * 0.05} ${y - s * 0.4} ${x - s * 0.16} ${y - s * 0.75}L${x - s * 0.08} ${y - s * 0.78}L${x} ${y - s * 0.55}L${x + s * 0.1} ${y - s * 0.8}L${x + s * 0.17} ${y - s * 0.76}Q${x + s * 0.05} ${y - s * 0.4} ${x + s * 0.1} ${y}Z`,
      f,
    );
  for (const [dx, dy, w, h] of [
    [-0.42, -0.82, 0.36, 0.26],
    [0.42, -0.86, 0.38, 0.27],
    [0, -0.92, 0.46, 0.32],
    [-0.2, -1.12, 0.38, 0.26],
    [0.24, -1.14, 0.36, 0.25],
  ]) {
    out += leaves(r, x + dx * s, y + dy * s, w * s, h * s, 190, s * 0.035, base);
  }
  return out;
}

// ---- Sky and land ----------------------------------------------------------------

export function cloud(r, x, y, w, { top = '#FFF3E0', bottom = '#C9B6CE' } = {}) {
  let out = '';
  const puffs = [];
  for (let i = 0; i < 16; i += 1) {
    const t = i / 15;
    const hgt = Math.sin(Math.PI * t) ** 0.7;
    puffs.push([
      x + (t - 0.5) * w * 0.86,
      y - hgt * w * r.range(0.04, 0.13),
      w * r.range(0.06, 0.12) * (0.55 + hgt),
    ]);
  }
  for (const [px, py, s] of puffs)
    out += ell(px, py + s * 0.35, s * 1.15, s * 0.75, bottom, 'opacity="0.75"');
  for (const [px, py, s] of puffs)
    out += ell(px + s * 0.12, py - s * 0.05, s, s * 0.66, mix(bottom, top, 0.65), 'opacity="0.8"');
  for (const [px, py, s] of puffs)
    out += ell(px + s * 0.25, py - s * 0.26, s * 0.66, s * 0.4, top, 'opacity="0.85"');
  return blur(w * 0.008, out);
}

/** The high plain of La Mancha: layers of hills, fields and small trees. */
export function plain(
  r,
  x,
  w,
  horizon,
  { haze = '#C9B6CE', sunny = C.wheat, depth = 160, mills = [] } = {},
) {
  let out = '';
  const layers = 4;
  for (let i = 0; i < layers; i += 1) {
    const t = i / (layers - 1);
    const y0 = horizon - 46 * (1 - t) + depth * t * 0.55;
    const base = mix(haze, mix(sunny, C.olive, i % 2 ? 0.55 : 0.12), 0.25 + 0.6 * t);
    let d = `M${x} ${y0 + 30}`;
    const seg = 6;
    for (let k = 1; k <= seg; k += 1) {
      const px = x + (w * k) / seg;
      d += `Q${n(px - w / seg / 2)} ${n(y0 + r.range(-46, 26) * (1.1 - t * 0.5))} ${n(px)} ${n(y0 + r.range(-12, 26))}`;
    }
    out += path(`${d}V${horizon + depth + 400}H${x}Z`, base);
    // Rows of fields and olive trees.
    for (let k = 0; k < 9 + i * 5; k += 1) {
      const px = x + r() * w;
      const py = y0 + 30 + r() * 40 * (t + 0.4);
      if (r() < 0.45)
        out += ell(
          px,
          py,
          r.range(60, 170) * (0.6 + t),
          5 + 7 * t,
          mix(base, r.pick([C.wheat, C.earth, C.oliveDark]), 0.4),
          'opacity="0.6"',
        );
      else
        out += ell(
          px,
          py - 4,
          7 + 10 * t,
          5 + 8 * t,
          mix(haze, C.oliveDark, 0.4 + 0.5 * t),
          'opacity="0.85"',
        );
    }
    if (i === 0) for (const [mx, ms] of mills) out += windmill(mx, y0 + 4, ms, haze);
  }
  return out;
}

export function windmill(x, y, s, haze = '#C9B6CE') {
  const w = mix(C.white, haze, 0.35);
  const dk = mix(C.iron, haze, 0.45);
  let sails = '';
  for (const a of [20, 110, 200, 290]) {
    sails += `<g transform="rotate(${a} ${x} ${y - s * 0.86})"><path d="M${x} ${y - s * 0.86}V${y - s * 1.7}" stroke="${dk}" stroke-width="${n(s * 0.035)}"/><rect x="${x + s * 0.02}" y="${y - s * 1.68}" width="${s * 0.15}" height="${s * 0.62}" fill="${mix(w, dk, 0.3)}" opacity="0.8"/></g>`;
  }
  return (
    path(
      `M${x - s * 0.3} ${y}L${x - s * 0.24} ${y - s * 0.8}H${x + s * 0.24}L${x + s * 0.3} ${y}Z`,
      w,
    ) +
    path(
      `M${x - s * 0.3} ${y}L${x - s * 0.24} ${y - s * 0.8}H${x - s * 0.06}L${x - s * 0.08} ${y}Z`,
      mix(w, C.shadow, 0.3),
    ) +
    path(
      `M${x - s * 0.28} ${y - s * 0.78}Q${x} ${y - s * 1.24} ${x + s * 0.28} ${y - s * 0.78}Z`,
      dk,
    ) +
    sails
  );
}

/** Cobbles or slabs in perspective from y0 (far) to y1 (near). */
export function paving(
  r,
  x,
  y0,
  w,
  y1,
  { base = C.earth, joint = null, rows = 13, warm = C.sunPale } = {},
) {
  const jointColour = joint ?? dark(base, 0.32);
  const [d, f] = lin([
    [0, light(base, 0.25)],
    [1, dark(base, 0.12)],
  ]);
  let out = d + rect(x, y0, w, y1 - y0, jointColour);
  const cx = x + w / 2;
  let y = y0;
  for (let i = 0; i < rows; i += 1) {
    const h = ((y1 - y0) * (i + 1.4)) / ((rows * (rows + 1.8)) / 2);
    const sw = h * 2.1;
    const off = r() * sw;
    for (let px = x - off - sw; px < x + w + sw;) {
      const ww = sw * r.range(0.7, 1.35);
      let c = mix(base, r.pick([warm, C.stone, '#C9A67C', '#A97E58', C.shade]), r.range(0.1, 0.5));
      c = mix(c, dark(base, 0.3), 0.15 * (i / rows));
      const skew = ((px - cx) / w) * h * 0.7;
      out += path(
        `M${n(px + h * 0.12)} ${n(y + h * 0.2)}Q${n(px)} ${n(y + h * 0.04)} ${n(px + h * 0.2)} ${n(y + h * 0.05)}H${n(px + ww - h * 0.25)}Q${n(px + ww - h * 0.06)} ${n(y + h * 0.05)} ${n(px + ww - h * 0.08 + skew * 0.4)} ${n(y + h * 0.3)}L${n(px + ww - h * 0.1 + skew)} ${n(y + h * 0.82)}Q${n(px + ww - h * 0.1 + skew)} ${n(y + h * 0.95)} ${n(px + ww - h * 0.3 + skew)} ${n(y + h * 0.95)}H${n(px + h * 0.2 + skew)}Q${n(px + h * 0.05 + skew)} ${n(y + h * 0.95)} ${n(px + h * 0.05 + skew)} ${n(y + h * 0.8)}Z`,
        c,
      );
      out += line(
        `M${n(px + h * 0.3)} ${n(y + h * 0.14)}H${n(px + ww - h * 0.4)}`,
        light(c, 0.5),
        n(Math.max(1.5, h * 0.06)),
        'opacity="0.55"',
      );
      px += ww;
    }
    y += h;
  }
  return clip(rect(x, y0, w, y1 - y0, '#000'), out + rect(x, y0, w, y1 - y0, f, 'opacity="0.18"'));
}

/** Terracotta floor tiles in perspective, for rooms. */
export function tiles(
  r,
  x,
  y0,
  w,
  y1,
  { base = C.terra, vx = x + w / 2, vy = y0 - 420, step = 150, rows = 8 } = {},
) {
  let out = rect(x, y0, w, y1 - y0, dark(base, 0.5));
  const ys = Array.from({ length: rows + 1 }, (_, i) => y0 + (y1 - y0) * (i / rows) ** 1.55);
  const px = (k, y) => vx + (k * step * (y - vy)) / (y0 - vy);
  const kMax = Math.ceil(w / step / 1.6) + 2;
  for (let i = 0; i < rows; i += 1) {
    for (let k = -kMax; k < kMax; k += 1) {
      const [a, b] = [ys[i] + 1.5 + i * 0.5, ys[i + 1] - 1];
      const c = mix(
        r.pick([base, light(base, 0.16), dark(base, 0.12), '#CC7A50', '#B4553A']),
        base,
        0.35,
      );
      const e = 1.5 + i * 0.6;
      out += path(
        `M${n(px(k, a) + e)} ${n(a)}L${n(px(k + 1, a) - e)} ${n(a)}L${n(px(k + 1, b) - e)} ${n(b)}L${n(px(k, b) + e)} ${n(b)}Z`,
        c,
      );
      if (r() < 0.6)
        out += ell(
          px(k + r(), (a + b) / 2),
          (a + b) / 2,
          step * 0.22,
          (b - a) * 0.2,
          light(base, 0.4),
          'opacity="0.22"',
        );
    }
  }
  const [d, f] = lin([
    [0, C.sunPale, 0.22],
    [0.5, C.sunPale, 0],
    [1, C.shadowDeep, 0.35],
  ]);
  return clip(rect(x, y0, w, y1 - y0, '#000'), out) + d + rect(x, y0, w, y1 - y0, f);
}

/** A wooden board surface with grain. */
export function wood(
  r,
  x,
  y,
  w,
  h,
  colour = C.wood,
  { boards = 1, vertical = false, rx = 0 } = {},
) {
  const [d, f] = vertical
    ? lin(
        [
          [0, dark(colour, 0.35)],
          [0.6, colour],
          [1, light(colour, 0.22)],
        ],
        [0, 0, 1, 0],
      )
    : lin([
        [0, light(colour, 0.22)],
        [0.5, colour],
        [1, dark(colour, 0.3)],
      ]);
  let out = rect(x, y, w, h, f);
  const count = Math.round((vertical ? w : h) / 5);
  for (let i = 0; i < count; i += 1) {
    const c = r() < 0.5 ? dark(colour, 0.4) : light(colour, 0.35);
    const o = `opacity="${n(r.range(0.15, 0.45) * 10) / 10}"`;
    if (vertical) {
      const gx = x + r() * w;
      const s = y + r() * h * 0.6;
      out += line(
        `M${n(gx)} ${n(s)}q${n(r.range(-3, 3))} ${n(h * 0.15)} 0 ${n(h * r.range(0.2, 0.5))}`,
        c,
        n(r.range(1, 2.6)),
        o,
      );
    } else {
      const gy = y + r() * h;
      const s = x + r() * w * 0.7;
      out += line(
        `M${n(s)} ${n(gy)}q${n(w * 0.1)} ${n(r.range(-3, 3))} ${n(w * r.range(0.12, 0.4))} 0`,
        c,
        n(r.range(1, 2.6)),
        o,
      );
    }
  }
  for (let i = 1; i < boards; i += 1) {
    const k = i / boards;
    out += vertical
      ? line(`M${n(x + w * k)} ${y}V${y + h}`, dark(colour, 0.6), 3, 'opacity="0.7"')
      : line(`M${x} ${n(y + h * k)}H${x + w}`, dark(colour, 0.6), 3, 'opacity="0.7"');
  }
  return d + clip(rect(x, y, w, h, '#000', `rx="${rx}"`), out);
}

/** A soft pool of light. */
export const pool = (x, y, rx, ry, colour, a) => {
  const [d, f] = rad([
    [0, colour, a],
    [0.5, colour, a * 0.45],
    [1, colour, 0],
  ]);
  return d + ell(x, y, rx, ry, f);
};

/** An iron street lamp on a bracket. (x, y) is the top of the glass. */
export function lantern(x, y, s, lit = true) {
  const [d, f] = lin(
    lit
      ? [
          [0, '#FFE9B8'],
          [1, C.lamp],
        ]
      : [
          [0, '#CFD8E4'],
          [1, '#8F9DB8'],
        ],
  );
  return (
    d +
    path(
      `M${x - s * 0.34} ${y}H${x + s * 0.34}L${x + s * 0.22} ${y + s * 0.8}H${x - s * 0.22}Z`,
      f,
    ) +
    (lit ? ell(x, y + s * 0.44, s * 0.1, s * 0.2, '#FFF9E8') : '') +
    line(
      `M${x - s * 0.34} ${y}L${x - s * 0.22} ${y + s * 0.8}M${x + s * 0.34} ${y}L${x + s * 0.22} ${y + s * 0.8}M${x} ${y}V${y + s * 0.8}`,
      C.iron,
      n(s * 0.055),
    ) +
    path(
      `M${x - s * 0.44} ${y}Q${x - s * 0.2} ${y - s * 0.12} ${x - s * 0.1} ${y - s * 0.34}H${x + s * 0.1}Q${x + s * 0.2} ${y - s * 0.12} ${x + s * 0.44} ${y}Z`,
      C.iron,
    ) +
    line(
      `M${x + s * 0.05} ${y - s * 0.26}Q${x + s * 0.16} ${y - s * 0.12} ${x + s * 0.32} ${y - s * 0.03}`,
      '#7C889C',
      n(s * 0.03),
    ) +
    circle(x, y - s * 0.4, s * 0.07, C.iron) +
    rect(x - s * 0.27, y + s * 0.78, s * 0.54, s * 0.1, C.iron, `rx="${n(s * 0.03)}"`)
  );
}
