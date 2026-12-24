/**
 * Zone 4 backgrounds: only nature, food and plain things (owner decision, art bible 16.4).
 * No people, buildings, boats, clothes, objects or patterns of the Mexica or the Inca.
 * The full scenes wait for the advisers. The panel covers the part below y = 540 on a computer.
 */
import {
  C,
  at,
  circle,
  clip,
  cloud,
  contact,
  dark,
  ell,
  flowers,
  g,
  leaves,
  light,
  lin,
  line,
  patches,
  path,
  pool,
  rect,
  rng,
  svg,
  tree,
  wood,
} from '../lib.mjs';
import { quill } from './zone3-words.mjs';
import { tome } from './zone3-people.mjs';

const L = -320;
const T = -180;
const W = 2560;
const H = 1440;
const LAKE = '#1FA6A0';
const RED = '#B5203A';
const MAIZE = '#F2B632';
const JADE = '#3E8E5A';
const full = (body) => svg(W, H, body, `${L} ${T} ${W} ${H}`);
const wash = (y, h, ...stops) => {
  const [d, f] = lin(stops);
  return d + rect(L, y, W, h, f);
};
const air = (...stops) => wash(T, H, ...stops);
const sun = (x, y, s, c = '#FFE79A') =>
  pool(x, y, s * 5, s * 5, '#FFF3C4', 0.75) + circle(x, y, s, c);

/** A volcano with a broken snow line and long folds down its sides. */
function volcano(r, x, base, w, h, c, { snow = 0.3, smoke = false } = {}) {
  const top = base - h;
  const edge = (t, side) => {
    // A slope that gets steeper near the top.
    const k = t ** 1.55;
    return x + side * (w * 0.07 + (w - w * 0.07) * (1 - (1 - k) ** 0.92));
  };
  const side = (s) => {
    let d = '';
    for (let i = 1; i <= 14; i += 1)
      d += `L${edge(i / 14, s).toFixed(0)} ${(top + (h * i) / 14 + r.range(-3, 3)).toFixed(0)}`;
    return d;
  };
  const body = `M${x - w * 0.07} ${top}${side(-1)}V${base + 60}H${x + w}L${edge(1, 1)} ${base}`;
  let right = '';
  for (let i = 13; i >= 0; i -= 1)
    right += `L${edge(i / 14, 1).toFixed(0)} ${(top + (h * i) / 14).toFixed(0)}`;
  const shape = `${body}${right}Z`;
  const [d, f] = lin(
    [
      [0, dark(c, 0.34)],
      [0.46, c],
      [0.56, light(c, 0.24)],
      [1, light(c, 0.1)],
    ],
    [0, 0, 1, 0],
  );
  let folds = '';
  for (let i = 0; i < 34; i += 1) {
    const t0 = r.range(0.05, 0.5);
    const s = r() < 0.5 ? -1 : 1;
    const u = r();
    const x0 = x + (edge(t0, s) - x) * u;
    const x1 = x + (edge(Math.min(1, t0 + 0.5), s) - x) * u;
    folds += line(
      `M${x0.toFixed(0)} ${(top + h * t0).toFixed(0)}Q${((x0 + x1) / 2 - s * 10).toFixed(0)} ${(top + h * (t0 + 0.22)).toFixed(0)} ${x1.toFixed(0)} ${(top + h * Math.min(1, t0 + 0.5)).toFixed(0)}`,
      s < 0 ? dark(c, 0.44) : light(c, 0.4),
      r.range(5, 16).toFixed(1),
      'opacity="0.35"',
    );
  }
  let cap = '';
  if (snow) {
    let line2 = `M${edge(snow, -1) - 20} ${top + h * snow}`;
    const x0 = edge(snow, -1) - 20;
    const x1 = edge(snow, 1) + 20;
    for (let i = 1; i <= 11; i += 1)
      line2 += `L${(x0 + ((x1 - x0) * i) / 11).toFixed(0)} ${(top + h * snow * (i % 2 ? r.range(0.45, 0.75) : r.range(0.95, 1.3))).toFixed(0)}`;
    cap =
      path(`${line2}V${top - 30}H${x0}Z`, '#FFFFFF') +
      path(
        `M${x - w} ${top - 20}H${x - w * 0.02}L${x - w * 0.12} ${top + h * snow * 0.6}L${x - w * 0.04} ${top + h * snow * 1.3}H${x - w}Z`,
        '#B9C6E0',
        'opacity="0.55"',
      );
  }
  return (
    (smoke
      ? [0, 1, 2, 3]
          .map((i) =>
            cloud(r, x + 40 + i * 74, top - 20 - i * 34, 150 + i * 60, {
              top: '#FFFFFF',
              bottom: '#C6CBDD',
            }),
          )
          .join('')
      : '') +
    d +
    path(shape, f) +
    clip(path(shape, '#000'), folds + cap)
  );
}

/** Low hills with trees. */
function ridge(r, y, lift, c, bushes = 60) {
  let d = `M${L} ${y}`;
  for (let i = 1; i <= 9; i += 1) {
    const px = L + (W * i) / 9;
    d += `Q${(px - W / 18).toFixed(0)} ${(y - r.range(0.2, 1) * lift).toFixed(0)} ${px.toFixed(0)} ${(y - r.range(0, 0.3) * lift).toFixed(0)}`;
  }
  let out = path(`${d}V${y + 200}H${L}Z`, c);
  for (let i = 0; i < bushes; i += 1)
    out += ell(
      L + r() * W,
      y - r.range(-8, lift * 0.3),
      r.range(14, 40),
      r.range(8, 20),
      r() < 0.5 ? dark(c, 0.16) : light(c, 0.14),
      'opacity="0.8"',
    );
  return out;
}

function lake(r, y, h, c = LAKE, glow = '#EAF8F2') {
  let out = wash(y, h, [0, light(c, 0.5)], [0.2, c], [1, dark(c, 0.5)]);
  for (let i = 0; i < 150; i += 1) {
    const t = r() ** 1.5;
    const py = y + 8 + t * h * 0.8;
    const w = r.range(30, 90) * (0.5 + t * 2.4);
    const px = L + r() * W;
    out += line(
      `M${px.toFixed(0)} ${py.toFixed(0)}q${(w / 4).toFixed(0)} ${(-3 - t * 5).toFixed(1)} ${(w / 2).toFixed(0)} 0t${(w / 2).toFixed(0)} 0`,
      r() < 0.6 ? glow : dark(c, 0.35),
      (2 + t * 5).toFixed(1),
      `opacity="${(0.3 + r() * 0.4).toFixed(2)}"`,
    );
  }
  return out;
}

const reeds = (r, x, y, w, h, count = 26, c = JADE) =>
  Array.from({ length: count }, (_, i) => {
    const px = x + (i / count - 0.5) * w + r.range(-8, 8);
    const s = h * r.range(0.6, 1.1);
    const lean = r.range(-0.24, 0.24) * s;
    const tone = r() < 0.4 ? dark(c, 0.3) : r() < 0.5 ? light(c, 0.25) : c;
    return (
      path(
        `M${px - 6} ${y}Q${px - 2 + lean * 0.3} ${y - s * 0.6} ${px + lean} ${y - s}Q${px + 6 + lean * 0.3} ${y - s * 0.5} ${px + 7} ${y}Z`,
        tone,
      ) +
      (i % 5 === 2
        ? line(`M${px + lean * 0.7} ${y - s * 0.94}l${lean * 0.1} -34`, '#7A4A2A', 11)
        : '')
    );
  }).join('');

/** A heron of the lake. */
const heron = (x, y, s, flip = 1) =>
  g(
    line('M-4 0V44M8 0V44', '#4A4A52', 4) +
      path('M-46 6Q-20 -34 22 -26Q34 -22 28 -8Q10 14 -46 6Z', '#FBFAF4') +
      path('M-52 10Q-20 -8 20 -10Q0 14 -52 10Z', '#C6D2E2') +
      line('M20 -20Q46 -34 34 -58Q28 -74 42 -80', '#FBFAF4', 9) +
      ell(46, -82, 11, 7, '#FBFAF4') +
      path('M54 -86L86 -78L54 -78Z', '#E8A23A') +
      circle(48, -84, 2.2, '#22242E'),
    `transform="translate(${x} ${y}) scale(${s * flip} ${s})"`,
  );

const maguey = (x, y, s, c = '#5F9A86') =>
  at(
    x,
    y,
    [-74, -56, -38, -20, 0, 20, 38, 56, 74]
      .map((a) =>
        g(
          path('M-15 0Q-19 -60 0 -128Q19 -60 15 0Z', Math.abs(a) > 40 ? dark(c, 0.24) : c) +
            path('M0 0L0 -128Q19 -60 15 0Z', light(c, 0.26), 'opacity="0.6"'),
          `transform="rotate(${a})"`,
        ),
      )
      .join(''),
    s,
  );

/** Low yellow flowers of the field. Not marigolds: those have a sacred use. */
const fieldFlowers = (r, x, y, w, count) =>
  leaves(r, x, y, w, 26, Math.round(w * 0.5), 12, JADE) +
  flowers(r, x, y - 14, w * 0.94, 24, count, 15, '#F4CF52');

const scenes = {
  // The wide lake below two volcanoes. The city itself is not here.
  lago: () => {
    const r = rng('z4-lago');
    return (
      air([0, '#2E7FCB'], [0.3, '#7CC0E8'], [0.42, '#FFF0C8'], [1, '#FFF0C8']) +
      sun(1010, 50, 44) +
      cloud(r, 560, 40, 420, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      cloud(r, 1560, -20, 380, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      cloud(r, -60, 0, 360, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      volcano(r, 260, 420, 640, 300, '#6F82AE', { snow: 0.34 }) +
      volcano(r, 1480, 420, 640, 380, '#667AA8', { snow: 0.34, smoke: true }) +
      ridge(r, 420, 44, '#7FA98C', 90) +
      lake(r, 430, 830) +
      path(`M700 486Q860 440 1040 452Q1220 446 1300 486Q1000 512 700 486Z`, '#E8CD92') +
      path(`M730 480Q880 444 1040 448Q1200 446 1276 480Q1000 498 730 480Z`, '#7DA85A') +
      tree(r, 850, 474, 120, { base: '#5E9A55' }) +
      tree(r, 1010, 470, 150, { base: '#4E8F58' }) +
      tree(r, 1160, 476, 110, { base: '#6BA25A' }) +
      heron(420, 520, 1.1) +
      heron(1500, 560, 1.3, -1) +
      reeds(r, -120, 760, 420, 330, 40) +
      reeds(r, 200, 800, 340, 220, 30) +
      reeds(r, 2010, 760, 440, 340, 42) +
      reeds(r, 1720, 810, 320, 200, 28) +
      fieldFlowers(r, 300, 800, 260, 40) +
      fieldFlowers(r, 1640, 810, 260, 40)
    );
  },

  // Food of the market: maize, tomatoes, chillies, avocado, cacao, squash, beans.
  mercado: () => {
    const r = rng('z4-mercado');
    const Y = 520;
    const cob = (x, y, turn, s, c = MAIZE) => {
      let grains = '';
      for (let j = 0; j < 11; j += 1)
        for (let i = -2; i <= 2; i += 1)
          grains += ell(
            i * 11,
            -66 + j * 13 + (i % 2) * 5,
            6.4,
            7,
            i > 0 ? light(c, 0.35) : i < 0 ? dark(c, 0.14) : c,
          );
      return g(
        path('M-32 80Q-60 0 -34 -40Q-22 20 0 90Z', dark(JADE, 0.14)) +
          path('M-28 60Q-34 -50 0 -92Q34 -50 28 60Q0 84 -28 60Z', dark(c, 0.3)) +
          clip(path('M-28 60Q-34 -50 0 -92Q34 -50 28 60Q0 84 -28 60Z', '#000'), grains) +
          path('M32 84Q66 10 40 -30Q24 30 -10 94Z', light(JADE, 0.2)) +
          path('M-34 74Q-20 40 0 30Q18 44 32 78Q0 110 -34 74Z', JADE),
        `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"`,
      );
    };
    const tomato = (x, y, s, c = '#D8352A') =>
      ell(x + 3, y + s * 0.2, s, s * 0.86, dark(c, 0.36)) +
      ell(x, y, s, s * 0.86, c) +
      ell(x + s * 0.34, y - s * 0.36, s * 0.26, s * 0.18, light(c, 0.7)) +
      path(
        `M${x} ${y - s * 0.62}l${-s * 0.44} ${-s * 0.12}l${s * 0.3} ${-s * 0.1}l${s * 0.04} ${-s * 0.3}l${s * 0.18} ${s * 0.28}l${s * 0.4} ${-s * 0.02}Z`,
        JADE,
      );
    const chilli = (x, y, turn, s, c = RED) =>
      g(
        path('M-14 -44Q18 -52 22 -16Q24 40 -26 70Q2 28 -16 -14Q-22 -36 -14 -44Z', c) +
          line('M8 -38Q18 -10 6 24', light(c, 0.6), 6) +
          path('M-20 -38Q0 -60 18 -40Q4 -42 0 -34Q-8 -44 -20 -38Z', JADE) +
          line('M0 -48Q0 -64 12 -70', JADE, 7),
        `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"`,
      );
    const avocado = (x, y, s, cut) =>
      at(
        x,
        y,
        path('M0 -62Q26 -58 34 -12Q54 40 0 50Q-54 40 -34 -12Q-26 -58 0 -62Z', '#2F4A2C') +
          (cut
            ? path('M0 -52Q20 -48 27 -8Q42 34 0 42Q-42 34 -27 -8Q-20 -48 0 -52Z', '#D9DE7A') +
              path('M0 -40Q14 -36 19 -4Q30 26 0 32Q-30 26 -19 -4Q-14 -36 0 -40Z', '#F0EBA2') +
              circle(0, 12, 19, '#6B3F22') +
              circle(6, 5, 6, '#B07A4C')
            : path('M10 -56Q26 -48 32 -10Q46 26 20 42Q30 -10 10 -56Z', '#5E8048')),
        s,
      );
    const pumpkin = (x, y, s, c) =>
      at(
        x,
        y,
        contact(0, 60, 104, 14) +
          [-62, 62, -34, 34, 0]
            .map((q) =>
              ell(
                q,
                4,
                46 - Math.abs(q) * 0.14,
                58,
                q < 0 ? dark(c, 0.22) : q > 0 ? light(c, 0.2) : c,
              ),
            )
            .join('') +
          path('M-10 -50Q-8 -84 18 -92L28 -78Q12 -72 12 -50Z', '#6B7A3A'),
        s,
      );
    const beans = (x, y, w, colours) =>
      Array.from({ length: Math.round(w * 1.1) }, () => {
        const a = r.range(-1, 1);
        const k = (1 - a * a) * r();
        const px = x + a * w;
        const py = y - k * w * 0.42;
        return ell(
          px,
          py,
          10,
          6.4,
          r.pick(colours),
          `transform="rotate(${Math.round(r.range(-60, 60))} ${px.toFixed(0)} ${py.toFixed(0)})"`,
        );
      }).join('');
    const pod = (x, y, turn, s, c = '#B8642C') =>
      g(
        ell(0, 0, 34, 68, dark(c, 0.3)) +
          ell(4, 0, 29, 66, c) +
          line('M-14 -52Q-26 0 -14 52M2 -62V62M18 -54Q30 0 18 54', dark(c, 0.4), 5) +
          line('M-6 -58Q-14 0 -6 58M11 -58Q20 0 11 58', light(c, 0.5), 4, 'opacity="0.7"'),
        `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"`,
      );
    return (
      air([0, '#3D8FD9'], [0.28, '#A6D8EE'], [0.42, '#FFF0C8'], [1, '#FFF0C8']) +
      cloud(r, 300, 20, 420, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      cloud(r, 1480, 0, 460, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      volcano(r, 1180, 400, 720, 260, '#8194BC', { snow: 0.3 }) +
      ridge(r, 404, 60, '#7FA98C', 90) +
      tree(r, -80, 470, 460, { base: '#4E8F58' }) +
      tree(r, 1990, 480, 480, { base: '#4E8F58' }) +
      wash(430, 90, [0, '#8FB56C'], [1, '#6E9A55']) +
      patches(r, L, 430, W, 90, ['#B9CE84', '#4F7F4A'], 60, [30, 110], [0.2, 0.4]) +
      wood(r, L, Y - 10, W, 60, '#A8703F') +
      wood(r, L, Y + 40, W, 700, '#7C4E2E', { boards: 5 }) +
      pumpkin(60, Y - 66, 1.24, '#E08A2E') +
      pumpkin(250, Y - 52, 0.94, '#7FA05A') +
      [-10, 14, 38]
        .map((a, i) => cob(380 + i * 62, Y - 92, a, 1.04, i === 1 ? '#8E3B5E' : MAIZE))
        .join('') +
      cob(560, Y - 40, 84, 0.96) +
      beans(716, Y - 4, 92, ['#2A2028', '#8E2A2A', '#F3E4C4', '#5A2A2A']) +
      [0, 1, 2, 3]
        .map((i) => tomato(850 + i * 62, Y - 34, 36, i === 2 ? '#E8892E' : '#D8352A'))
        .join('') +
      [0, 1, 2].map((i) => tomato(880 + i * 62, Y - 86, 35)).join('') +
      tomato(944, Y - 136, 34, '#E8892E') +
      [0, 1, 2, 3, 4, 5]
        .map((i) =>
          chilli(
            1130 + i * 40,
            Y - 48 - (i % 2) * 16,
            -30 + i * 14,
            0.98,
            i % 3 === 1 ? '#3E8E3A' : i % 3 === 2 ? MAIZE : RED,
          ),
        )
        .join('') +
      avocado(1430, Y - 58, 1.06, false) +
      avocado(1524, Y - 56, 1.06, true) +
      pod(1664, Y - 60, 24, 1.02) +
      pod(1744, Y - 44, 74, 1.02, '#C98A2E') +
      beans(1870, Y - 2, 84, ['#5A3020', '#7A4530', '#3E2018']) +
      pumpkin(2060, Y - 60, 1.12, '#C9582E')
    );
  },

  // A garden by the water in the evening.
  casa: () => {
    const r = rng('z4-casa');
    return (
      air([0, '#4A5A9C'], [0.24, '#C487A0'], [0.4, '#FFC98A'], [1, '#FFC98A']) +
      sun(960, 330, 54, '#FFD98A') +
      cloud(r, 420, 60, 460, { top: '#FFD3B0', bottom: '#8E7AA8' }) +
      cloud(r, 1560, 20, 440, { top: '#FFD3B0', bottom: '#8E7AA8' }) +
      volcano(r, 380, 410, 620, 250, '#7A76A4', { snow: 0.28 }) +
      ridge(r, 410, 50, '#6E8A86', 80) +
      lake(r, 418, 150, '#3E8FA0', '#FFE3B0') +
      pool(960, 450, 260, 70, '#FFE0A0', 0.7) +
      path(`M${L} 540Q300 490 960 516Q1600 490 2240 536V1260H${L}Z`, '#5E8F4E') +
      patches(r, L, 520, W, 700, ['#8DB25E', '#3E6E40'], 130, [30, 130], [0.18, 0.4]) +
      tree(r, 60, 560, 480, { base: '#4E8250' }) +
      tree(r, 1880, 570, 500, { base: '#4E8250' }) +
      maguey(420, 566, 1.3) +
      maguey(1540, 572, 1.44) +
      maguey(620, 540, 0.8) +
      fieldFlowers(r, 300, 620, 300, 54) +
      fieldFlowers(r, 880, 566, 220, 40) +
      fieldFlowers(r, 1300, 590, 260, 48) +
      leaves(r, 1700, 640, 240, 40, 130, 14, JADE) +
      flowers(r, 1700, 620, 220, 34, 40, 18, '#D93A6A') +
      leaves(r, 60, 680, 260, 40, 130, 14, JADE) +
      flowers(r, 60, 662, 240, 34, 40, 18, '#D93A6A')
    );
  },

  // The shore at night: moon, stars and still water.
  calzada: () => {
    const r = rng('z4-calzada');
    let stars = '';
    for (let i = 0; i < 170; i += 1)
      stars += circle(
        L + r() * W,
        T + r() * 520,
        r.range(1.4, 4),
        r() < 0.8 ? '#FFF6DA' : '#A9D6F0',
        `opacity="${r.range(0.4, 1).toFixed(2)}"`,
      );
    let path2 = '';
    for (let i = 0; i < 26; i += 1) {
      const t = i / 26;
      path2 += ell(
        980 + r.range(-24, 24),
        434 + t * 300,
        30 + t * 100 * r.range(0.5, 1),
        3 + t * 6,
        '#FFF3C4',
        `opacity="${(0.85 - t * 0.5).toFixed(2)}"`,
      );
    }
    return (
      air([0, '#0F1B44'], [0.3, '#2A3F7C'], [0.42, '#6E7FB4'], [1, '#6E7FB4']) +
      stars +
      pool(980, 170, 330, 330, '#FFF3C4', 0.5) +
      circle(980, 170, 72, '#FFF6DA') +
      [
        [-22, -18, 15],
        [20, 14, 20],
        [-10, 30, 10],
        [26, -26, 9],
      ]
        .map(([a, b, s]) => circle(980 + a, 170 + b, s, '#E3D9BC', 'opacity="0.7"'))
        .join('') +
      cloud(r, 420, 170, 420, { top: '#8E9CCB', bottom: '#3A4C88' }) +
      cloud(r, 1600, 130, 460, { top: '#8E9CCB', bottom: '#3A4C88' }) +
      volcano(r, 1640, 420, 620, 280, '#46588E', { snow: 0.32 }) +
      volcano(r, 160, 420, 600, 220, '#4E6096', { snow: 0.3 }) +
      ridge(r, 420, 40, '#2F4A66', 80) +
      lake(r, 428, 830, '#235A84', '#BFD8F0') +
      path2 +
      heron(1380, 540, 1.24, -1) +
      reeds(r, -60, 780, 520, 360, 46, '#2F6A5C') +
      reeds(r, 340, 800, 300, 210, 26, '#2F6A5C') +
      reeds(r, 1980, 780, 520, 370, 46, '#2F6A5C') +
      reeds(r, 1640, 810, 280, 200, 24, '#2F6A5C') +
      leaves(r, 700, 640, 130, 14, 40, 20, '#2F7A62') +
      leaves(r, 1220, 690, 150, 14, 44, 20, '#2F7A62') +
      flowers(r, 680, 628, 90, 6, 5, 30, '#F3C6D8') +
      flowers(r, 1240, 676, 100, 6, 6, 32, '#F3C6D8')
    );
  },

  // High mountains, a deep green valley, grass and a condor. No terraces and no buildings.
  andes: () => {
    const r = rng('z4-andes');
    const peak = (x, y, w, h, c) => {
      const pts = `M${x - w} ${y}L${x - w * 0.55} ${y - h * 0.5}L${x - w * 0.36} ${y - h * 0.46}L${x} ${y - h}L${x + w * 0.24} ${y - h * 0.62}L${x + w * 0.42} ${y - h * 0.66}L${x + w} ${y}V${y + 100}H${x - w}Z`;
      return (
        path(pts, c) +
        clip(
          path(pts, '#000'),
          path(
            `M${x} ${y - h}L${x + w * 0.24} ${y - h * 0.62}L${x + w * 0.42} ${y - h * 0.66}L${x + w} ${y}V${y + 100}H${x + w * 0.1}L${x - w * 0.06} ${y - h * 0.4}L${x + w * 0.06} ${y - h * 0.64}Z`,
            light(c, 0.32),
          ) +
            path(
              `M${x - w * 0.3} ${y - h * 0.5}L${x} ${y - h - 10}L${x + w * 0.3} ${y - h * 0.6}L${x + w * 0.2} ${y - h * 0.5}L${x + w * 0.1} ${y - h * 0.66}L${x} ${y - h * 0.52}L${x - w * 0.1} ${y - h * 0.68}L${x - w * 0.2} ${y - h * 0.5}Z`,
              '#FFFFFF',
            ) +
            path(
              `M${x - w * 0.3} ${y - h * 0.5}L${x} ${y - h - 10}L${x - w * 0.03} ${y - h * 0.6}L${x - w * 0.1} ${y - h * 0.68}L${x - w * 0.2} ${y - h * 0.5}Z`,
              '#BAC8E2',
            ),
        )
      );
    };
    const llama = (x, y, s, flip, c) =>
      g(
        contact(0, 4, 66, 9) +
          rect(-36, -46, 12, 50, dark(c, 0.36), 'rx="4"') +
          rect(24, -46, 12, 50, dark(c, 0.36), 'rx="4"') +
          rect(-48, -46, 13, 50, c, 'rx="4"') +
          rect(36, -46, 13, 50, c, 'rx="4"') +
          path(
            'M-58 -52Q-66 -94 -30 -98H30Q44 -98 46 -120L50 -158Q56 -174 72 -170L92 -160Q96 -150 88 -146L70 -144Q74 -90 60 -52Q0 -34 -58 -52Z',
            c,
          ) +
          path('M-58 -52Q-60 -66 -56 -72Q0 -50 64 -72L60 -52Q0 -34 -58 -52Z', dark(c, 0.26)) +
          path(
            'M54 -166L50 -190Q60 -186 64 -168ZM66 -168L68 -192Q76 -184 76 -168Z',
            dark(c, 0.14),
          ) +
          circle(74, -158, 3.6, '#22242E') +
          path('M-58 -82Q-74 -84 -70 -66Q-62 -66 -56 -72Z', light(c, 0.3)),
        `transform="translate(${x} ${y}) scale(${s * flip} ${s})"`,
      );
    const condor = (x, y, s) =>
      at(
        x,
        y,
        path(
          'M0 0Q-40 -34 -120 -20L-138 -34L-134 -14L-150 -18L-134 0L-146 4Q-70 6 -14 18ZM0 0Q40 -34 120 -20L138 -34L134 -14L150 -18L134 0L146 4Q70 6 14 18Z',
          '#22242E',
        ) +
          path('M-20 0Q-60 -18 -108 -12Q-60 -4 -16 8ZM20 0Q60 -18 108 -12Q60 -4 16 8Z', '#E3E6EC') +
          path('M-12 0Q0 -14 12 0L16 26L24 40H-24L-16 26Z', '#22242E') +
          circle(0, -8, 9, '#D98A7A') +
          ell(0, 0, 11, 5, '#FFFFFF'),
        s,
      );
    let grass = '';
    for (let i = 0; i < 260; i += 1) {
      const px = L + r() * W;
      const py = 560 + r() ** 1.4 * 560;
      const s = 16 + (py - 540) * 0.09;
      grass += path(
        `M${px.toFixed(0)} ${py.toFixed(0)}q-${(s * 0.5).toFixed(0)} -${s.toFixed(0)} -${(s * 0.7).toFixed(0)} -${(s * 1.4).toFixed(0)}q${(s * 0.6).toFixed(0)} ${(s * 0.5).toFixed(0)} ${(s * 0.7).toFixed(0)} ${(s * 0.8).toFixed(0)}q${(s * 0.1).toFixed(0)} -${(s * 0.8).toFixed(0)} ${(s * 0.7).toFixed(0)} -${(s * 1.2).toFixed(0)}q-${(s * 0.1).toFixed(0)} ${s.toFixed(0)} -${(s * 0.3).toFixed(0)} ${(s * 1.6).toFixed(0)}Z`,
        r.pick(['#E3C46A', '#C9A84E', '#9A8A3E', '#F0DA8E']),
      );
    }
    return (
      air([0, '#1F6FC0'], [0.3, '#7FC3EA'], [0.42, '#EAF4EC'], [1, '#EAF4EC']) +
      cloud(r, 160, 40, 420, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      cloud(r, 1900, 60, 420, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
      peak(340, 430, 560, 420, '#7486B0') +
      peak(1620, 430, 620, 470, '#6A7DAA') +
      peak(1000, 440, 480, 330, '#8496BC') +
      cloud(r, 700, 340, 520, { top: '#FFFFFF', bottom: '#C6D6E8' }) +
      cloud(r, 1360, 360, 460, { top: '#FFFFFF', bottom: '#C6D6E8' }) +
      path(`M${L} 330L20 380L420 470L820 560H${L}Z`, '#5C8F5A') +
      path(`M2240 300L1860 380L1460 470L1100 560H2240Z`, '#6E9F5E') +
      patches(r, L, 380, 800, 170, ['#8DB46A', '#3F6F4A'], 40, [24, 80], [0.2, 0.4]) +
      patches(r, 1500, 380, 740, 170, ['#9CC074', '#4A7A4E'], 40, [24, 80], [0.2, 0.4]) +
      path(`M${L} 548Q400 506 960 556Q1500 510 2240 548V1260H${L}Z`, '#B9A352') +
      patches(r, L, 550, W, 640, ['#E3CC7A', '#8A7A3A'], 120, [40, 150], [0.18, 0.4]) +
      grass +
      condor(960, 210, 1.12) +
      llama(420, 590, 1.12, 1, '#F3E6D0') +
      llama(290, 560, 0.86, 1, '#A8714A') +
      llama(1500, 584, 1.06, -1, '#7A4E36')
    );
  },

  // A desk by a window: empty paper, ink and closed books. The writing in the story is not shown.
  colegio: () => {
    const r = rng('z4-colegio');
    const D = 520;
    const inside = rect(620, -60, 680, 460, '#000', 'rx="8"');
    return (
      air([0, '#E9D6B4'], [0.4, '#D9BC8E'], [1, '#B48C60']) +
      patches(r, L, T, W, 700, ['#FFF3D6', '#B98F62', '#F3DFB8'], 120, [40, 170], [0.14, 0.34]) +
      rect(588, -92, 744, 520, '#7A4E30', 'rx="10"') +
      clip(
        inside,
        g(
          air([0, '#3D8FD9'], [0.3, '#A6D8EE'], [0.42, '#FFF0C8'], [1, '#FFF0C8']) +
            cloud(r, 800, 40, 260, { top: '#FFFFFF', bottom: '#BFD3E8' }) +
            volcano(r, 1040, 330, 400, 240, '#7486B0', { snow: 0.32, smoke: true }) +
            ridge(r, 330, 34, '#7FA98C', 90) +
            lake(r, 336, 90),
        ),
      ) +
      line('M960 -60V400M620 160H1300', '#7A4E30', 18) +
      wood(r, 560, 400, 800, 34, '#8E5E3A') +
      pool(960, 420, 700, 330, '#FFF0C0', 0.4) +
      // Shelves with closed books.
      [90, 300]
        .map(
          (y) =>
            wood(r, 20, y, 420, 24, '#8E5E3A') +
            [0, 1, 2, 3, 4, 5, 6]
              .map((i) => {
                const h = 96 + ((i * 37) % 44);
                const c = [
                  '#8B2F2B',
                  '#2F5F7A',
                  '#C98A2E',
                  '#3E6E4A',
                  '#6B4327',
                  '#A5522F',
                  '#4A4A6A',
                ][(i + (y > 200 ? 3 : 0)) % 7];
                return (
                  rect(50 + i * 52, y - h, 42, h, c, 'rx="3"') +
                  rect(50 + i * 52, y - h, 11, h, dark(c, 0.3), 'rx="3"') +
                  rect(50 + i * 52, y - h + 16, 42, 6, C.gold) +
                  rect(50 + i * 52, y - 24, 42, 6, C.gold)
                );
              })
              .join(''),
        )
        .join('') +
      wood(r, L, D - 14, W, 50, '#A8703F') +
      wood(r, L, D + 34, W, 760, '#6B4128', { boards: 4 }) +
      // Two empty pages: two people will write.
      g(
        rect(-150, -40, 312, 84, '#3A2418', 'opacity="0.35"') +
          path('M-120 -52H130L164 36H-160Z', '#FFF6DE') +
          path('M-120 -52H0L-4 36H-160Z', '#EAD9B2', 'opacity="0.5"'),
        `transform="translate(700 ${D - 2})"`,
      ) +
      g(
        rect(-150, -40, 312, 84, '#3A2418', 'opacity="0.35"') +
          path('M-120 -52H130L164 36H-160Z', '#FFF6DE') +
          path('M10 -52H130L164 36H14Z', '#EAD9B2', 'opacity="0.5"'),
        `transform="translate(1220 ${D - 2})"`,
      ) +
      ell(960, D + 16, 58, 14, '#3A2418', 'opacity="0.4"') +
      path(`M912 ${D + 12}V${D - 48}H1008V${D + 12}Q960 ${D + 30} 912 ${D + 12}Z`, '#3A4668') +
      ell(960, D - 48, 48, 13, '#161C34') +
      ell(960, D - 50, 48, 13, 'none', 'stroke="#7F8FC0" stroke-width="5"') +
      quill(976, D - 72, 1.3, 26) +
      quill(934, D - 70, 1.2, -22) +
      tome(1560, D - 20, 220, 50, '#8B2F2B') +
      tome(1574, D - 68, 196, 46, '#2F5F7A') +
      tome(1556, D - 112, 170, 42, '#C98A2E') +
      // Fruit in a plain bowl, and a pot with flowers.
      [0, 1, 2]
        .map((i) =>
          circle(1770 + i * 52, D - 62 - (i % 2) * 24, 34, i === 1 ? '#E8892E' : '#D8452E'),
        )
        .join('') +
      path(
        `M1716 ${D - 58}H1930Q1916 ${D + 16} 1822 ${D + 16}Q1730 ${D + 16} 1716 ${D - 58}Z`,
        '#C9824E',
      ) +
      path(`M1830 ${D - 58}H1930Q1916 ${D + 16} 1822 ${D + 16}Z`, light('#C9824E', 0.3)) +
      leaves(r, 330, D - 120, 110, 70, 90, 16, JADE) +
      flowers(r, 330, D - 136, 100, 60, 22, 22, '#F4CF52') +
      path(`M262 ${D - 74}H398L380 ${D + 18}H280Z`, '#B5693F') +
      path(`M340 ${D - 74}H398L380 ${D + 18}H336Z`, light('#B5693F', 0.26)) +
      rect(254, D - 86, 152, 22, '#C97E52', 'rx="6"')
    );
  },
};

export const zone4Art = Object.entries(scenes).map(([name, draw]) => ({
  file: `art/zone4/${name}_mid_base.webp`,
  width: W,
  height: H,
  style: 'scene',
  draw: () => full(draw()),
}));
