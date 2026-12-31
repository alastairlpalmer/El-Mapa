/**
 * The village map of the home page: the ground in two shapes (wide and tall), one picture for
 * each place, and the small living things. The plan (places and roads) is src/village/plan.ts.
 */
import {
  C,
  at,
  blur,
  circle,
  clip,
  cloud,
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
  pool,
  rad,
  rect,
  rng,
  roof,
  svg,
  tree,
  wall,
  windowBox,
  wood,
} from '../lib.mjs';
import { PLANS, roadBend, stopPoint } from '../../../src/village/plan.ts';

const n = (v) => Math.round(v * 10) / 10;

// ---- The buildings: a frame of 400 x 400. The foot is at (200, 360). --------------

const FOOT = 360;
const frame = (body) => svg(400, 400, body);
const shade = (w = 150) => contact(200, FOOT + 4, w, 15, 0.45);
/** Grass and small flowers at the foot, so the building stands in the field. */
function tufts(r, from, to, count = 9) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const x = from + ((to - from) * (i + r() * 0.7)) / count;
    const y = FOOT + r.range(-2, 9);
    out += line(
      `M${n(x)} ${n(y)}q-3 -9 -7 -13M${n(x)} ${n(y)}q0 -10 1 -16M${n(x)} ${n(y)}q3 -9 8 -12`,
      r.pick(['#6F8443', '#86994F', '#596E38']),
      3.4,
    );
    if (r() < 0.4) out += circle(x + 7, y - 13, 4, r.pick([C.geranium, '#F6E3AE', '#8C7FC0']));
  }
  return out;
}
/** A flat stone wall. */
function stone(r, x, y, w, h, base = C.stone) {
  const [d, f] = lin(
    [
      [0, dark(base, 0.26)],
      [0.55, base],
      [1, light(base, 0.35)],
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
      [C.stoneDark, light(base, 0.45)],
      Math.round((w * h) / 900),
      [8, 22],
      [0.15, 0.4],
    );
  for (let row = 0; row * 20 < h; row += 1) {
    const ly = y + row * 20;
    if (row) out += line(`M${x} ${ly}H${x + w}`, C.stoneDark, 1.6, 'opacity="0.5"');
    for (let k = row % 2 ? 18 : 36; k < w; k += 36)
      out += line(
        `M${x + k} ${ly}v${Math.min(20, h - row * 20)}`,
        C.stoneDark,
        1.4,
        'opacity="0.4"',
      );
  }
  return out;
}
function arch(x, w, h, fill, y = FOOT) {
  const k = w / 2;
  return path(
    `M${x - k} ${y}V${y - h + k}Q${x - k} ${y - h} ${x} ${y - h}Q${x + k} ${y - h} ${x + k} ${y - h + k}V${y}Z`,
    fill,
  );
}
function archDoor(r, x, w, h, colour, trim = C.stone) {
  return (
    arch(x, w + 18, h + 10, trim) +
    clip(
      arch(x, w, h, '#000'),
      wood(r, x - w / 2, FOOT - h, w, h, colour, { vertical: true, boards: 4 }),
    ) +
    circle(x + w * 0.26, FOOT - h * 0.4, 4.4, C.gold)
  );
}
/** A round or square sign with a picture. Never a word (art bible 3). */
const plate = (x, y, s, colour, body) =>
  blur(4, circle(x, y + 5, s, C.shadowDeep, 'opacity="0.35"')) +
  circle(x, y, s, '#FFF9EA') +
  circle(x, y, s * 0.84, colour) +
  at(x, y, body, s / 40);

/** La casa: the teal door of Rosa. */
function home() {
  const r = rng('v-home');
  return frame(
    shade(165) +
      rect(276, 96, 30, 62, C.terraDark) +
      rect(270, 90, 42, 12, C.stone) +
      wall(r, 62, 190, 276, 170, { band: 44, eave: 30 }) +
      roof(r, 56, 112, 288, 82, { over: 16, slope: 30, tile: 26 }) +
      windowBox(r, 92, 232, 52, 62, { glow: 0.75, shutters: C.olive, pots: 1 }) +
      windowBox(r, 264, 232, 52, 62, { glow: 0.75, reja: true, pots: 1 }) +
      archDoor(r, 204, 66, 122, C.door) +
      leaves(r, 204, 226, 66, 16, 46, 8, C.olive) +
      flowers(r, 204, 224, 60, 14, 12, 8, '#F3E3F0') +
      leaves(r, 166, 280, 9, 52, 30, 7, C.olive) +
      tufts(r, 56, 344),
  );
}

/** La plaza: the church, the fountain and the flags. A larger frame. */
function plaza() {
  const r = rng('v-plaza');
  const flags = [C.geranium, C.gold, C.indigo, C.white, C.olive];
  let bunting = '';
  for (const [x0, x1, y0, y1] of [
    [18, 172, 214, 170],
    [228, 384, 170, 214],
  ]) {
    bunting += line(
      `M${x0} ${y0}Q${(x0 + x1) / 2} ${Math.max(y0, y1) + 20} ${x1} ${y1}`,
      C.wood,
      2.6,
    );
    for (let i = 0; i < 7; i += 1) {
      const t = (i + 0.6) / 7.2;
      const x = x0 + (x1 - x0) * t;
      const y = y0 * (1 - t) ** 2 + 2 * t * (1 - t) * (Math.max(y0, y1) + 20) + y1 * t ** 2;
      bunting += path(`M${n(x - 8)} ${n(y)}h16l-8 19Z`, flags[(i + (x0 > 100 ? 2 : 0)) % 5]);
    }
  }
  const bowl = (x, y, w, h) =>
    path(
      `M${x - w} ${y}Q${x - w * 0.9} ${y + h} ${x} ${y + h}Q${x + w * 0.9} ${y + h} ${x + w} ${y}Z`,
      C.stone,
    ) +
    path(
      `M${x - w} ${y}Q${x - w * 0.9} ${y + h} ${x} ${y + h}L${x - w * 0.3} ${y}Z`,
      dark(C.stone, 0.22),
    ) +
    ell(x, y, w, w * 0.17, light(C.stone, 0.45)) +
    ell(x, y, w * 0.87, w * 0.12, '#6FA9CC');
  return frame(
    shade(178) +
      ell(200, 356, 186, 30, '#D9BE93') +
      ell(200, 353, 178, 25, '#E8D3AB') +
      // The two small houses behind.
      wall(r, 34, 216, 110, 116, { band: 26, eave: 20 }) +
      roof(r, 30, 170, 118, 48, { over: 10, slope: 14, tile: 20 }) +
      windowBox(r, 72, 244, 32, 40, { pots: 1, glow: 0.4 }) +
      wall(r, 256, 216, 112, 116, { band: 26, eave: 20 }) +
      roof(r, 252, 170, 120, 48, { over: 10, slope: 14, tile: 20 }) +
      windowBox(r, 298, 244, 32, 40, { pots: 1, glow: 0.4 }) +
      // The church.
      stone(r, 138, 176, 124, 160) +
      roof(r, 132, 142, 136, 36, { over: 8, slope: 26, tile: 18 }) +
      stone(r, 170, 62, 60, 100) +
      rect(164, 58, 72, 9, light(C.stone, 0.4)) +
      rect(166, 128, 68, 7, light(C.stone, 0.35)) +
      path('M184 122V92Q184 74 200 74Q216 74 216 92V122Z', '#49557F') +
      path('M191 108Q191 90 200 89Q209 90 209 108L212 113H188Z', C.gold) +
      path('M162 58L200 6L238 58Z', '#5D6A8C') +
      path('M200 6L238 58H208Z', '#8492B2') +
      line('M200 8V-8M193 -2h14', C.iron, 3.4) +
      circle(200, 206, 17, light(C.stone, 0.4)) +
      circle(200, 206, 12, '#4B5E90') +
      line('M200 194v24M188 206h24', C.stone, 2.6) +
      bunting +
      // The fountain.
      contact(200, 366, 88, 9, 0.4) +
      bowl(200, 338, 84, 30) +
      rect(194, 288, 12, 50, C.stone) +
      bowl(200, 294, 38, 15) +
      circle(200, 274, 7, light(C.stone, 0.4)) +
      line(
        'M199 272Q182 256 176 292M201 272Q218 256 224 292M164 298Q156 306 158 336M236 298Q244 306 242 336M184 304Q178 318 180 338M216 304Q222 318 220 338',
        '#EAF6FB',
        4,
        'opacity="0.95"',
      ) +
      geranium(r, 92, 366, 22) +
      geranium(r, 308, 366, 22),
  );
}

/** El jardín: beds of flowers behind an arch. */
function garden() {
  const r = rng('v-garden');
  let beds = '';
  const colours = [C.geranium, '#E9B73E', '#8C6FB8', '#E58BA6', '#F3EAD8'];
  for (let row = 0; row < 3; row += 1) {
    const y = 262 + row * 38;
    const w = 112 + row * 20;
    beds += path(
      `M${200 - w} ${y + 16}Q200 ${y + 32} ${200 + w} ${y + 16}L${200 + w} ${y}Q200 ${y - 12} ${200 - w} ${y}Z`,
      '#7A5638',
    );
    for (let i = 0; i < 6; i += 1) {
      const x = 200 - w + ((i + 0.5) * w * 2) / 6;
      beds +=
        leaves(r, x, y - 2, 21, 14, 26, 7, C.olive) +
        flowers(r, x, y - 13, 18, 10, 6, 7, colours[(i + row * 2) % 5]);
    }
  }
  const post = (x) => wood(r, x - 7, 128, 14, 128, '#9A6B42', { vertical: true });
  return frame(
    shade(172) +
      path('M46 246Q200 214 354 246L372 356Q200 386 28 356Z', '#8FA457') +
      tree(r, 70, 262, 112, { base: '#6F8A43' }) +
      tree(r, 336, 262, 104, { base: '#7C9048' }) +
      post(140) +
      post(260) +
      line('M136 130Q200 58 264 130', '#9A6B42', 12) +
      leaves(r, 200, 100, 74, 26, 110, 10, C.olive) +
      leaves(r, 142, 156, 15, 48, 46, 8, C.olive) +
      leaves(r, 258, 156, 15, 48, 46, 8, C.olive) +
      flowers(r, 200, 96, 72, 24, 20, 9, '#E58BA6') +
      beds +
      // The watering can: this is where the words get their water.
      g(
        contact(318, 366, 36, 6, 0.4) +
          path('M294 324h44l5 42h-54Z', '#3F7F8A') +
          path('M294 324h16l-3 42h-18Z', '#2C626C') +
          line('M340 334Q368 330 372 308M364 300l16 10', '#3F7F8A', 8) +
          line('M298 324Q316 292 336 324', '#2C626C', 6),
      ) +
      tufts(r, 30, 280, 7),
  );
}

/** El correo: yellow, like the post in Spain. A letter on the sign. */
function post() {
  const r = rng('v-post');
  const y = '#E9B73E';
  const envelope =
    rect(-26, -17, 52, 35, '#FFFDF5', 'rx="4"') +
    line('M-24 -14L0 6L24 -14', C.indigo, 4) +
    circle(0, 6, 6, C.geranium);
  return frame(
    shade(158) +
      wall(r, 72, 186, 256, 174, { eave: 26, warm: 0.3 }) +
      rect(72, 300, 256, 60, y) +
      patches(r, 72, 300, 256, 60, [light(y, 0.3), dark(y, 0.2)], 16, [10, 34], [0.15, 0.4]) +
      rect(72, 296, 256, 6, C.indigo) +
      roof(r, 66, 112, 268, 76, { over: 14, slope: 26, tile: 25 }) +
      windowBox(r, 96, 226, 46, 54, { glow: 0.5, shutters: null, sill: true }) +
      windowBox(r, 258, 226, 46, 54, { glow: 0.5, sill: true }) +
      archDoor(r, 200, 60, 108, C.indigo) +
      plate(200, 150, 44, C.gold, envelope) +
      // The letter box.
      contact(352, 366, 26, 6, 0.4) +
      path('M330 366V290Q330 268 352 268Q374 268 374 290V366Z', y) +
      path('M330 366V290Q330 268 346 268V366Z', dark(y, 0.2)) +
      rect(338, 296, 28, 7, C.iron, 'rx="3"') +
      rect(328, 356, 48, 10, C.iron, 'rx="3"') +
      tufts(r, 60, 316, 8),
  );
}

/** El taller: planks, a wide gate, a gear on the roof. */
function workshop() {
  const r = rng('v-shop');
  const teeth = Array.from({ length: 8 }, (_, i) =>
    g(rect(-7, -38, 14, 16, '#FFF9EA', 'rx="2"'), `transform="rotate(${i * 45})"`),
  ).join('');
  return frame(
    shade(166) +
      rect(94, 84, 34, 70, '#8A5A44') +
      rect(88, 78, 46, 12, dark('#8A5A44', 0.3)) +
      wood(r, 66, 184, 268, 176, '#A8744A', { vertical: true, boards: 11 }) +
      roof(r, 60, 112, 280, 76, { over: 16, slope: 34, tile: 26 }) +
      // The open gate, with warm light inside.
      rect(136, 226, 128, 134, dark(C.wood, 0.4)) +
      rect(144, 234, 112, 126, '#F2B45C') +
      pool(200, 270, 60, 50, '#FFF0C8', 0.9) +
      rect(152, 318, 96, 12, C.wood) +
      rect(160, 330, 9, 30, C.wood) +
      rect(231, 330, 9, 30, C.wood) +
      line('M172 316l16 -26M214 316v-24M204 292h20', C.iron, 6) +
      rect(178, 306, 26, 12, C.geranium, 'rx="2"') +
      windowBox(r, 84, 240, 34, 40, { glow: 0.8, sill: true }) +
      windowBox(r, 282, 240, 34, 40, { glow: 0.8, sill: true }) +
      plate(200, 152, 46, C.door, circle(0, 0, 25, '#FFF9EA') + teeth + circle(0, 0, 11, C.door)) +
      // Planks against the wall.
      line('M330 362L346 262M344 364L356 270', '#C9945E', 10) +
      tufts(r, 56, 330, 8),
  );
}

/** El pozo: the well of the echoes. */
function well() {
  const r = rng('v-well');
  let rings = '';
  for (const [k, o] of [
    [44, 0.9],
    [64, 0.6],
    [84, 0.35],
  ])
    rings += line(
      `M${200 - k} ${204 - k * 0.12}Q200 ${204 - k * 1.05} ${200 + k} ${204 - k * 0.12}`,
      '#DDF1F7',
      5,
      `opacity="${o}"`,
    );
  return frame(
    shade(128) +
      ell(200, 358, 134, 22, '#CDB48A') +
      wood(r, 112, 150, 15, 160, C.wood, { vertical: true }) +
      wood(r, 273, 150, 15, 160, C.wood, { vertical: true }) +
      rect(122, 172, 156, 11, '#8F6240', 'rx="5"') +
      rect(186, 166, 28, 22, '#A8744A', 'rx="4"') +
      line('M200 188V252', '#E3CFA6', 5) +
      path('M180 250h40l-5 36h-30Z', '#8F6240') +
      line('M182 260h36', C.iron, 4) +
      rings +
      roof(r, 104, 84, 192, 68, { over: 20, slope: 44, tile: 24 }) +
      clip(
        path('M112 288Q200 318 288 288V346Q200 380 112 346Z', '#000'),
        stone(r, 108, 280, 184, 100),
      ) +
      ell(200, 288, 90, 21, light(C.stone, 0.4)) +
      ell(200, 288, 72, 14, '#2A3A66') +
      ell(206, 292, 46, 6, '#6FA9CC', 'opacity="0.8"') +
      leaves(r, 292, 338, 20, 24, 34, 8, C.olive) +
      flowers(r, 292, 326, 16, 14, 6, 7) +
      tufts(r, 74, 270, 7),
  );
}

/** El farol: a small dark hill with one warm lamp. The night game starts here. */
function lamp() {
  const r = rng('v-lamp');
  const [d, sky] = rad(
    [
      [0, '#5B5F9E'],
      [0.55, '#2B3568'],
      [1, '#1B2247'],
    ],
    [0.5, 0.42, 0.62],
  );
  const night = 'M44 356V206Q44 62 200 58Q356 62 356 206V356Z';
  let stars = '';
  for (let i = 0; i < 22; i += 1)
    stars += circle(r.range(66, 334), r.range(82, 236), r.range(1.6, 3.6), '#FFF3D0');
  return frame(
    d +
      shade(162) +
      path(
        night,
        C.stoneDark,
        'transform="translate(200 360) scale(1.06 1.05) translate(-200 -360)"',
      ) +
      path(
        night,
        light(C.stone, 0.15),
        'transform="translate(200 360) scale(1.035 1.03) translate(-200 -360)"',
      ) +
      clip(
        path(night, '#000'),
        rect(30, 40, 340, 330, sky) +
          stars +
          circle(292, 128, 25, '#FFF3D0') +
          circle(281, 121, 22, '#39447C') +
          path('M30 330Q110 270 200 306Q300 262 370 318V380H30Z', '#24305C') +
          rect(82, 262, 44, 60, '#33406F') +
          path('M74 264L104 236L134 264Z', '#4A3A5E') +
          rect(96, 280, 15, 17, C.lamp) +
          rect(284, 272, 40, 50, '#33406F') +
          path('M276 274L304 248L332 274Z', '#4A3A5E') +
          rect(296, 288, 14, 15, C.lamp) +
          pool(200, 190, 130, 130, C.lamp, 0.75) +
          path('M30 344Q200 316 370 344V380H30Z', '#1D2750') +
          ell(200, 342, 86, 13, C.lamp, 'opacity="0.55"'),
      ) +
      rect(193, 210, 14, 142, C.iron, 'rx="4"') +
      rect(180, 340, 40, 16, C.iron, 'rx="5"') +
      lantern(200, 148, 78) +
      tufts(r, 40, 360, 9),
  );
}

/** El cuadro: a painting as large as a house. */
function painting() {
  const r = rng('v-paint');
  const [ds, fs] = lin([
    [0, '#5A9FD6'],
    [1, '#FCE6C8'],
  ]);
  return frame(
    ds +
      shade(150) +
      line('M120 362L176 92M280 362L224 92M200 330V70', C.wood, 13) +
      rect(98, 306, 204, 14, C.wood, 'rx="4"') +
      blur(6, rect(70, 112, 260, 196, C.shadowDeep, 'opacity="0.35"')) +
      wood(r, 64, 100, 272, 206, '#C99432', { rx: 8 }) +
      rect(72, 108, 256, 190, 'none', 'rx="5" stroke="#F6D98A" stroke-width="5"') +
      clip(
        rect(86, 122, 228, 162, '#000'),
        rect(86, 122, 228, 162, fs) +
          circle(256, 164, 25, '#FFDF7A') +
          path('M86 236Q140 186 200 222Q262 176 314 218V290H86Z', '#7C6FB0') +
          path('M86 254Q150 220 216 248Q270 226 314 244V290H86Z', '#8FA457') +
          path('M86 274Q190 246 314 272V290H86Z', C.wheat) +
          rect(140, 224, 30, 28, '#FFF9EA') +
          path('M134 226L155 208L176 226Z', C.terra) +
          line('M110 270v-26M296 268v-34', '#56613A', 5) +
          ell(110, 240, 11, 20, '#56613A') +
          ell(296, 230, 12, 24, '#56613A'),
      ) +
      // Paint and brushes.
      contact(322, 366, 44, 7, 0.4) +
      path(
        'M278 352Q280 330 318 330Q362 332 362 352Q360 366 336 364Q326 356 316 364Q280 370 278 352Z',
        '#D9A86E',
      ) +
      circle(298, 346, 6.5, C.geranium) +
      circle(316, 340, 6.5, C.gold) +
      circle(334, 342, 6.5, C.indigo) +
      circle(348, 351, 6.5, C.olive) +
      tufts(r, 70, 270, 7),
  );
}

/** El museo: steps, columns, a gold vase in the front. */
function museum() {
  const r = rng('v-museum');
  const m = '#E9DCC2';
  let columns = '';
  for (const x of [94, 142, 258, 306]) {
    const [d, f] = lin(
      [
        [0, dark(m, 0.3)],
        [0.6, m],
        [1, light(m, 0.6)],
      ],
      [0, 0, 1, 0],
    );
    columns +=
      d +
      rect(x - 13, 196, 26, 126, f) +
      rect(x - 18, 188, 36, 11, light(m, 0.4), 'rx="3"') +
      rect(x - 18, 316, 36, 11, light(m, 0.3), 'rx="3"');
  }
  return frame(
    shade(172) +
      rect(70, 186, 260, 142, '#8A7A8E') +
      patches(r, 70, 186, 260, 142, ['#6F658A', '#A3909A'], 20, [12, 36], [0.15, 0.35]) +
      arch(200, 74, 118, C.stone, 328) +
      arch(200, 58, 108, '#4B3A5A', 328) +
      pool(200, 292, 30, 42, C.sun, 0.8) +
      columns +
      stone(r, 58, 160, 284, 28, m) +
      path('M46 160L200 82L354 160Z', dark(m, 0.18)) +
      path('M74 153L200 92L326 153Z', '#4E7F88') +
      path('M187 146Q176 128 191 120L188 110H212L209 120Q224 128 213 146Z', C.gold) +
      line('M186 130h28', C.terraDark, 4) +
      rect(58, 326, 284, 12, light(m, 0.3)) +
      rect(46, 337, 308, 12, m) +
      rect(34, 348, 332, 14, dark(m, 0.12)) +
      line('M58 338H342M46 349H354', C.shadow, 3, 'opacity="0.45"') +
      // Two long flags.
      [
        [118, C.geranium],
        [282, C.indigo],
      ]
        .map(
          ([x, c]) => path(`M${x - 12} 200h24v70l-12 -12l-12 12Z`, c) + circle(x, 222, 6, C.gold),
        )
        .join('') +
      tufts(r, 30, 370, 9),
  );
}

/** La biblioteca: a tall house, and a roof that is an open book. */
function library() {
  const r = rng('v-library');
  const books = [C.geranium, C.indigo, C.gold, C.olive, C.door, '#8C6FB8', C.terra];
  let shelf = '';
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 9; i += 1) {
      const h = r.range(22, 31);
      shelf += rect(104 + i * 9.4, 266 - h + row * 36, 8.2, h, r.pick(books), 'rx="1"');
      shelf += rect(212 + i * 9.4, 266 - h + row * 36, 8.2, h, r.pick(books), 'rx="1"');
    }
    shelf += rect(98, 266 + row * 36, 98, 5, C.wood) + rect(206, 266 + row * 36, 98, 5, C.wood);
  }
  return frame(
    shade(160) +
      wall(r, 76, 176, 248, 184, { eave: 34, band: 0, warm: 0.2 }) +
      rect(92, 224, 106, 126, C.wood, 'rx="5"') +
      rect(202, 224, 106, 126, C.wood, 'rx="5"') +
      rect(98, 230, 96, 114, '#FBE3AC') +
      rect(208, 230, 96, 114, '#FBE3AC') +
      shelf +
      // The door is between the shelves.
      archDoor(r, 200, 46, 98, '#7A3E3A', light(C.stone, 0.2)) +
      // The book.
      path('M34 186Q34 176 44 172L200 146L356 172Q366 176 366 186L200 212Z', '#7A3E3A') +
      path('M200 196Q120 156 46 176L78 84Q142 74 200 112Z', '#FFF6E0') +
      path('M200 196Q280 156 354 176L322 84Q258 74 200 112Z', '#F6E6C2') +
      line('M200 112V196', C.stoneDark, 5) +
      line(
        'M94 104Q144 98 188 126M86 126Q140 118 188 146M76 150Q138 138 188 166M306 104Q256 98 212 126M314 126Q260 118 212 146M324 150Q262 138 212 166',
        '#B7A684',
        4.4,
      ) +
      path('M236 90l22 -6v56l-11 -9l-11 13Z', C.geranium) +
      tufts(r, 62, 338, 9),
  );
}

/** La escuela: a bell, a blackboard, children's colours. */
function school() {
  const r = rng('v-school');
  return frame(
    shade(166) +
      rect(168, 70, 64, 64, C.white) +
      path('M160 72L200 36L240 72Z', C.terra) +
      path('M184 126V98Q184 84 200 84Q216 84 216 98V126Z', '#49557F') +
      path('M190 114Q190 96 200 95Q210 96 210 114L213 118H187Z', C.gold) +
      wall(r, 58, 188, 284, 172, { eave: 28, band: 0, warm: 0.2 }) +
      rect(58, 318, 284, 42, C.terra) +
      rect(58, 314, 284, 6, light(C.stone, 0.4)) +
      roof(r, 52, 124, 296, 66, { over: 14, slope: 30, tile: 25 }) +
      archDoor(r, 200, 62, 112, '#3E7F56') +
      windowBox(r, 90, 228, 54, 58, { glow: 0.6 }) +
      windowBox(r, 256, 228, 54, 58, { glow: 0.6 }) +
      plate(
        200,
        160,
        40,
        '#3A5B4A',
        // A pencil.
        g(
          rect(-24, -7, 34, 14, C.gold) +
            path('M10 -7L26 0L10 7Z', '#F6E3C0') +
            path('M20 -3L26 0L20 3Z', C.iron) +
            rect(-31, -7, 8, 14, '#E58BA6', 'rx="2"'),
          'transform="rotate(-38)"',
        ),
      ) +
      // A blackboard on the grass.
      contact(350, 366, 32, 6, 0.4) +
      line('M328 366L340 288M372 366L360 288', C.wood, 6) +
      rect(322, 284, 56, 52, C.wood, 'rx="3"') +
      rect(327, 289, 46, 42, '#345746') +
      line('M334 302h30M334 312h22M334 322h27', '#EAF2EA', 3) +
      tufts(r, 50, 320, 8),
  );
}

/** La torre: the clock tower. It shows what the time gave you: your numbers. */
function tower() {
  const r = rng('v-tower');
  const s = '#DEC596';
  let marks = '';
  for (let i = 0; i < 12; i += 1)
    marks += g(
      rect(-2.4, -40, 4.8, i % 3 ? 7 : 12, '#2B2A4A'),
      `transform="translate(200 148) rotate(${i * 30})"`,
    );
  return frame(
    shade(112) +
      stone(r, 128, 88, 144, 272, s) +
      stone(r, 118, 222, 164, 138, s) +
      rect(112, 214, 176, 12, light(s, 0.4), 'rx="3"') +
      rect(120, 82, 160, 12, light(s, 0.4), 'rx="3"') +
      path('M116 84L200 6L284 84Z', '#5D6A8C') +
      path('M200 6L284 84H214Z', '#8492B2') +
      line('M200 8V-6', C.iron, 4) +
      path('M200 -8l24 7l-24 8Z', C.geranium) +
      circle(200, 152, 54, C.shadowDeep, 'opacity="0.3"') +
      circle(200, 148, 54, C.gold) +
      circle(200, 148, 46, '#FFFBEF') +
      marks +
      line('M200 148V118', '#2B2A4A', 6) +
      line('M200 148L222 160', '#2B2A4A', 6) +
      circle(200, 148, 5.4, C.geranium) +
      archDoor(r, 200, 54, 92, C.wood, dark(s, 0.12)) +
      windowBox(r, 136, 250, 22, 32, { glow: 0.7, sill: false }) +
      windowBox(r, 242, 250, 22, 32, { glow: 0.7, sill: false }) +
      geranium(r, 146, 364, 22) +
      geranium(r, 254, 364, 22) +
      tufts(r, 96, 304, 6),
  );
}

/** El mundo: the stand and the ring. The game turns the globe itself (village.css). */
function world() {
  const r = rng('v-world');
  return frame(
    shade(126) +
      ell(200, 356, 128, 20, light(C.stone, 0.2)) +
      ell(200, 350, 110, 15, C.stone) +
      path('M140 346Q156 330 168 326H232Q244 330 260 346Z', dark(C.wood, 0.1)) +
      rect(186, 292, 28, 38, C.wood, 'rx="4"') +
      rect(178, 288, 44, 12, C.gold, 'rx="5"') +
      circle(200, 168, 118, light('#6FA9CC', 0.1)) +
      // The ring goes round from pole to pole.
      line('M246 42Q344 82 334 190Q322 272 222 294', dark(C.gold, 0.35), 17) +
      line('M246 42Q344 82 334 190Q322 272 222 294', C.gold, 11) +
      line('M250 46Q338 86 328 184', light(C.gold, 0.6), 3) +
      circle(244, 42, 11, C.gold) +
      tufts(r, 84, 316, 7),
  );
}

// ---- The small living things ----------------------------------------------------

function donkey() {
  const c = '#8D8592';
  return svg(
    200,
    180,
    contact(100, 168, 70, 7, 0.4) +
      line('M62 112V164M80 116V164M122 116V164M138 112V164', dark(c, 0.3), 12) +
      line('M36 88Q24 104 30 126', dark(c, 0.3), 5) +
      ell(98, 98, 62, 32, c) +
      ell(98, 116, 48, 14, light(c, 0.5)) +
      path('M130 92L142 46Q160 34 174 50L192 74Q194 88 180 88L160 80L152 110Z', c) +
      ell(184, 78, 13, 10, light(c, 0.6)) +
      path('M146 50Q134 16 142 8Q156 20 157 46Z', c) +
      path('M158 46Q156 14 168 8Q176 24 168 48Z', dark(c, 0.16)) +
      line('M140 54Q130 72 128 90', dark(c, 0.5), 8) +
      circle(164, 60, 4, '#2B2A4A') +
      circle(188, 76, 2, '#2B2A4A') +
      // A blanket and two baskets.
      path('M74 68Q98 58 124 68V104Q98 112 74 104Z', C.geranium) +
      line('M74 78Q98 68 124 78M74 94Q98 86 124 94', C.gold, 4) +
      rect(78, 88, 40, 34, '#C9945E', 'rx="7"') +
      line('M80 98h36M80 109h36', C.wood, 3),
  );
}

function sheep() {
  const r = rng('v-sheep');
  const w = '#F8F0E0';
  let wool = '';
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * Math.PI * 2;
    wool += circle(
      80 + Math.cos(a) * 42,
      74 + Math.sin(a) * 25,
      19,
      mix(w, C.shade, a < Math.PI ? 0.4 : 0.05),
    );
  }
  return svg(
    170,
    140,
    contact(82, 130, 54, 6, 0.4) +
      line('M58 98V126M72 102V126M94 102V126M108 98V126', '#4A4048', 9) +
      wool +
      ell(80, 72, 46, 28, w) +
      Array.from({ length: 9 }, () =>
        line(
          `M${n(r.range(48, 108))} ${n(r.range(54, 86))}q6 -8 12 0`,
          mix(w, C.shadow, 0.35),
          2.6,
        ),
      ).join('') +
      ell(132, 66, 18, 22, '#4A4048') +
      ell(114, 54, 11, 5, '#4A4048', 'transform="rotate(24 114 54)"') +
      circle(132, 46, 13, w) +
      circle(138, 63, 3.4, '#FFF9EA') +
      circle(139, 63, 1.7, '#1B1B24'),
  );
}

function cat() {
  const c = '#D98B45';
  return svg(
    130,
    140,
    contact(64, 130, 40, 6, 0.4) +
      line('M96 122Q124 116 116 86', dark(c, 0.16), 11) +
      path('M36 128Q28 78 62 66Q98 74 96 128Z', c) +
      ell(64, 112, 15, 20, '#F6EFE2') +
      line('M88 90q-12 2 -16 -2M92 104q-12 2 -16 -2', dark(c, 0.34), 5) +
      path('M34 44L34 12L56 28ZM92 44L92 12L70 28Z', c) +
      path('M40 34L40 22L50 30ZM86 34L86 22L76 30Z', '#E9A79A') +
      ell(63, 48, 31, 26, c) +
      ell(63, 58, 15, 11, '#F6EFE2') +
      line('M63 24v10M54 26v8M72 26v8', dark(c, 0.36), 4) +
      circle(50, 46, 4.4, '#2B2A4A') +
      circle(76, 46, 4.4, '#2B2A4A') +
      path('M59 54h8l-4 5Z', '#C4625A') +
      line('M44 126v-8M54 128v-9M74 128v-9', dark(c, 0.3), 3),
  );
}

/** The windmill. The sails are another picture, because they turn. */
function mill() {
  const r = rng('v-mill');
  return svg(
    200,
    240,
    contact(100, 226, 62, 8, 0.4) +
      path('M50 226L62 88H138L150 226Z', C.white) +
      path('M50 226L62 88H88L80 226Z', mix(C.white, C.shadow, 0.35)) +
      path('M52 92Q100 14 148 92Z', '#4B5575') +
      path('M100 40Q134 54 148 92H112Z', '#6C7798') +
      wood(r, 86, 176, 30, 50, C.indigo, { vertical: true, boards: 3 }) +
      rect(88, 116, 24, 24, '#42567F', 'rx="3"') +
      rect(50, 212, 100, 14, C.indigo, 'opacity="0.75"'),
  );
}
function sails() {
  let out = '';
  for (const a of [0, 90, 180, 270])
    out += g(
      line('M120 120V10', C.wood, 6) +
        rect(123, 14, 30, 82, '#FFF6E0') +
        line('M123 34h30M123 55h30M123 76h30M138 14v82', '#A98A5E', 2.6),
      `transform="rotate(${a} 120 120)"`,
    );
  return svg(240, 240, out + circle(120, 120, 10, C.iron));
}

// ---- The ground ------------------------------------------------------------------

function ground(shape) {
  const plan = PLANS[shape];
  const [bx, by] = plan.bleed;
  const W = plan.width + bx * 2;
  const H = plan.height + by * 2;
  const r = rng(`v-ground-${shape}`);
  /** The first row of buildings stands on the grass, just below the hills. */
  const horizon = shape === 'wide' ? 92 : 78;
  const [ds, fs] = lin([
    [0, '#4F9BD9'],
    [0.75, '#A9D5EE'],
    [1, '#FBEBCF'],
  ]);
  let out = ds + rect(-bx, -by, W, by + horizon + 60, fs);
  for (let i = 0; i < 5; i += 1)
    out += cloud(r, -bx + (W * (i + 0.5)) / 5, r.range(-190, -10), r.range(150, 250));
  // Hills, one behind the other.
  for (const [k, c] of [
    [0, '#A9B7D6'],
    [1, '#9DB295'],
    [2, '#B4BC72'],
  ]) {
    let d = `M${-bx} ${horizon - 40 + k * 22}`;
    const seg = 7;
    for (let i = 1; i <= seg; i += 1) {
      const x = -bx + (W * i) / seg;
      d += `Q${n(x - W / seg / 2)} ${n(horizon - 100 + k * 32 + r.range(-26, 26))} ${n(x)} ${n(horizon - 38 + k * 22 + r.range(-9, 9))}`;
    }
    out += path(`${d}V${horizon + 120}H${-bx}Z`, c);
  }
  const top = horizon + 24;
  const [dg, fg] = lin([
    [0, '#B5BC68'],
    [0.4, '#A4B25E'],
    [1, '#8FA352'],
  ]);
  let field =
    dg +
    rect(-bx, top - 20, W, H, fg) +
    patches(
      r,
      -bx,
      top,
      W,
      H,
      ['#C9C878', '#8C9F4E', '#D8CF86', '#9DB05C'],
      90,
      [60, 190],
      [0.18, 0.4],
    );
  // Fields of wheat, lavender and vines, away from the buildings: in the bleed and between rows.
  const plot = (x, y, w, h, turn, c, row) => {
    let rows = '';
    for (let k = -h / 2 + 8; k < h / 2; k += 15)
      rows += line(`M${-w / 2} ${k}Q0 ${k - 8} ${w / 2} ${k}`, row, 6.5, 'opacity="0.8"');
    const shapeOf = `M${-w / 2} ${-h / 2}Q0 ${-h / 2 - 12} ${w / 2} ${-h / 2}Q${w / 2 + 12} 0 ${w / 2} ${h / 2}Q0 ${h / 2 + 12} ${-w / 2} ${h / 2}Q${-w / 2 - 12} 0 ${-w / 2} ${-h / 2}Z`;
    return g(
      path(shapeOf, c) + clip(path(shapeOf, '#000'), rows),
      `transform="translate(${x} ${y}) rotate(${turn})"`,
    );
  };
  const kinds = [
    [C.wheat, '#C99A42'],
    ['#A79AC9', '#7566A8'],
    ['#B98B5A', '#5F7A3A'],
    ['#C7B25E', '#8C9A44'],
  ];
  const plots =
    shape === 'wide'
      ? [
          [-150, 330, 230, 170, -8],
          [-140, 640, 250, 190, 6],
          [180, 760, 260, 150, -6],
          [430, 900, 230, 130, 5],
          [60, 1010, 300, 170, 8],
          [1740, 420, 230, 190, 8],
          [1760, 720, 240, 190, -7],
          [1290, 960, 280, 140, 4],
          [1610, 1010, 260, 170, -8],
          [780, 1040, 300, 150, -3],
        ]
      : [
          [-165, 420, 200, 190, -8],
          [-165, 760, 200, 200, 7],
          [-165, 1200, 200, 200, -6],
          [1065, 420, 200, 190, 8],
          [1065, 780, 200, 200, -7],
          [1065, 1200, 200, 200, 6],
          [120, 1690, 280, 150, -5],
          [430, 1690, 260, 140, 4],
          [850, 1680, 260, 160, -6],
        ];
  plots.forEach(([x, y, w, h, turn], i) => {
    field += plot(x, y, w, h, turn, ...kinds[i % kinds.length]);
  });
  // The river comes from the hills. Two roads of the wide map cross it on a bridge.
  const river =
    shape === 'wide'
      ? [
          [1360, 96],
          [1376, 200],
          [1350, 310],
          [1352, 430],
          [1392, 540],
          [1404, 680],
          [1450, 830],
          [1530, 980],
          [1660, 1220],
        ]
      : [
          [1170, 1310],
          [980, 1302],
          [800, 1336],
          [620, 1400],
          [560, 1520],
          [575, 1650],
          [640, 1890],
        ];
  const flow = river
    .slice(1, -1)
    .map(([x, y], i) => {
      const [nx, ny] =
        i === river.length - 3
          ? river.at(-1)
          : [(x + river[i + 2][0]) / 2, (y + river[i + 2][1]) / 2];
      return `Q${x} ${y} ${nx} ${ny}`;
    })
    .join('');
  const water = `M${river[0][0]} ${river[0][1]}${flow}`;
  field +=
    line(water, '#7E9048', 60) +
    line(water, '#D9C692', 50) +
    line(water, '#5C97BE', 40) +
    line(water, '#79B2D2', 24);
  const banks = river
    .slice(1)
    .flatMap((to, i) =>
      Array.from({ length: 8 }, (_, k) => [
        river[i][0] + ((to[0] - river[i][0]) * k) / 8,
        river[i][1] + ((to[1] - river[i][1]) * k) / 8,
      ]),
    );
  banks.forEach(([x, y], i) => {
    if (i % 2 === 0)
      field += line(
        `M${n(x - 9 + r.range(-5, 5))} ${n(y)}q5 -5 9 0t9 0`,
        '#E4F4FA',
        2.8,
        'opacity="0.8"',
      );
  });
  // The roads.
  const roads = plan.roads.map(([from, to, bend]) => {
    const [a, b] = [stopPoint(plan, from), stopPoint(plan, to)];
    const c = roadBend(a, b, bend);
    return `M${n(a[0])} ${n(a[1])}Q${n(c[0])} ${n(c[1])} ${n(b[0])} ${n(b[1])}`;
  });
  // Every village has a road to the rest of the world.
  if (shape === 'wide') roads.push('M205 328Q60 380 -340 470');
  const all = roads.join('');
  field +=
    line(all, '#7F8C45', 46, 'opacity="0.55"') +
    line(all, '#C6A06C', 38) +
    line(all, '#E6CC9A', 30) +
    line(all, '#F3E0B8', 13, 'opacity="0.65"');
  for (let i = 0; i < 90; i += 1) {
    const [from, to, bend] = r.pick(plan.roads);
    const [a, b] = [stopPoint(plan, from), stopPoint(plan, to)];
    const c = roadBend(a, b, bend);
    const t = r();
    const q = (k) => a[k] * (1 - t) ** 2 + 2 * t * (1 - t) * c[k] + b[k] * t ** 2;
    field += ell(
      q(0) + r.range(-13, 13),
      q(1) + r.range(-10, 10),
      r.range(3, 6),
      r.range(2, 4),
      '#B08C5C',
      'opacity="0.55"',
    );
  }
  // Bridges.
  for (const road of plan.roads) {
    const [a, b] = [stopPoint(plan, road[0]), stopPoint(plan, road[1])];
    const c = roadBend(a, b, road[2]);
    let best = null;
    for (let t = 0; t <= 1; t += 0.02) {
      const q = (k) => a[k] * (1 - t) ** 2 + 2 * t * (1 - t) * c[k] + b[k] * t ** 2;
      const [x, y] = [q(0), q(1)];
      const near = Math.min(...banks.map(([px, py]) => Math.hypot(px - x, py - y)));
      if (near < 14 && (!best || near < best.near)) best = { near, x, y };
    }
    if (!best) continue;
    const { x, y } = best;
    field +=
      contact(x, y + 22, 50, 8, 0.4) +
      wood(r, x - 42, y - 21, 84, 42, '#B0804F', { vertical: true, boards: 7, rx: 5 });
    for (const side of [-24, 20])
      field +=
        rect(x - 46, y + side, 92, 7, C.wood, 'rx="3"') +
        rect(x - 48, y + side - 9, 8, 20, dark(C.wood, 0.2), 'rx="2"') +
        rect(x + 40, y + side - 9, 8, 20, dark(C.wood, 0.2), 'rx="2"');
  }
  // Yards: worn ground in front of each building.
  for (const [id, [x, y]] of Object.entries(plan.places)) {
    const s = plan.size * (id === 'plaza' ? 0.7 : 0.45);
    field += blur(5, ell(x, y + 6, s, s * 0.24, '#DCC48F', 'opacity="0.75"'));
  }
  // Trees and flowers where nothing else is.
  const free = (x, y, room) => {
    for (const [px, py] of Object.values(plan.places)) {
      if (
        Math.abs(x - px) < plan.size * 0.62 + room &&
        y > py - plan.size - 10 &&
        y < py + 105 + room
      )
        return false;
    }
    for (const [px, py] of Object.values(plan.residents))
      if (Math.hypot(x - px, y - py) < 95 + room) return false;
    if (banks.some(([px, py]) => Math.hypot(x - px, y - py) < 44 + room)) return false;
    for (const road of plan.roads) {
      const [a, b] = [stopPoint(plan, road[0]), stopPoint(plan, road[1])];
      const c = roadBend(a, b, road[2]);
      for (let t = 0; t <= 1; t += 0.1) {
        const q = (k) => a[k] * (1 - t) ** 2 + 2 * t * (1 - t) * c[k] + b[k] * t ** 2;
        if (Math.hypot(x - q(0), y - q(1)) < 34 + room) return false;
      }
    }
    return true;
  };
  const spots = [];
  for (let i = 0; i < 900 && spots.length < 78; i += 1) {
    const [x, y] = [r.range(-bx, W - bx), r.range(top + 30, H - by)];
    if (free(x, y, 16) && spots.every(([a, b]) => Math.hypot(a - x, b - y) > 62))
      spots.push([x, y]);
  }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) {
    const kind = r();
    if (kind < 0.4)
      field +=
        contact(x, y, 26, 6, 0.4) +
        tree(r, x, y, r.range(48, 68), { base: r.pick(['#6F8A43', '#7C9048', '#8A9650']) });
    else if (kind < 0.62)
      field +=
        contact(x, y, 13, 4, 0.4) +
        path(
          `M${n(x - 11)} ${n(y)}Q${n(x - 14)} ${n(y - 40)} ${n(x)} ${n(y - 78)}Q${n(x + 14)} ${n(y - 40)} ${n(x + 11)} ${n(y)}Z`,
          '#53703F',
        ) +
        path(
          `M${n(x + 1)} ${n(y)}Q${n(x + 4)} ${n(y - 40)} ${n(x)} ${n(y - 78)}Q${n(x + 14)} ${n(y - 40)} ${n(x + 11)} ${n(y)}Z`,
          '#7B964F',
        );
    else if (kind < 0.8)
      field += flowers(
        r,
        x,
        y,
        26,
        12,
        8,
        6,
        r.pick([C.geranium, '#E9B73E', '#8C6FB8', '#F6EFE2']),
      );
    else field += leaves(r, x, y - 8, 20, 13, 30, 7, C.olive);
  }
  out += field;
  return svg(W, H, out, `${-bx} ${-by} ${W} ${H}`);
}

const V = 'art/village/';
const BUILDINGS = {
  home,
  plaza,
  garden,
  post,
  workshop,
  well,
  lamp,
  painting,
  museum,
  library,
  school,
  tower,
  world,
};
export const villageArt = [
  ...['wide', 'tall'].map((shape) => {
    const { width, height, bleed } = PLANS[shape];
    return {
      file: `${V}ground-${shape}.webp`,
      width: width + bleed[0] * 2,
      height: height + bleed[1] * 2,
      scale: shape === 'wide' ? 1.1 : 1.15,
      style: 'scene',
      quality: 0.78,
      draw: () => ground(shape),
    };
  }),
  ...Object.entries(BUILDINGS).map(([name, draw]) => ({
    file: `${V}${name}.webp`,
    width: 400,
    height: 400,
    scale: name === 'plaza' ? 1.4 : 1.1,
    style: 'figure',
    draw,
  })),
  { file: `${V}donkey.webp`, width: 200, height: 180, style: 'figure', draw: donkey },
  { file: `${V}sheep.webp`, width: 170, height: 140, style: 'figure', draw: sheep },
  { file: `${V}cat.webp`, width: 130, height: 140, style: 'figure', draw: cat },
  { file: `${V}mill.webp`, width: 200, height: 240, style: 'figure', draw: mill },
  { file: `${V}sails.webp`, width: 240, height: 240, style: 'figure', draw: sails },
];
