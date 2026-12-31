/** La Casa: the front of the house at dusk, and the hall. */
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
  paving,
  plain,
  pool,
  pot,
  rad,
  rect,
  rng,
  roof,
  svg,
  tiles,
  wall,
  windowBox,
  wood,
} from '../lib.mjs';
import { glow, solarRoof } from './future.mjs';

export const FULL = '-320 -180 2560 1440';
export const full = (body) => svg(2560, 1440, body, FULL);

export function sky(top, middle, horizon, at2 = 0.42) {
  const [d, f] = lin([
    [0, top],
    [at2, middle],
    [0.62, horizon],
    [1, horizon],
  ]);
  return d + rect(-320, -180, 2560, 1440, f);
}

// ---- Outside ---------------------------------------------------------------------------
const duskSky = () => {
  const r = rng('dusk');
  let out = sky('#6C7FB8', '#C99BB0', '#F9BE78', 0.36);
  out += pool(1720, 520, 900, 520, '#FFE0A0', 0.75);
  for (let i = 0; i < 16; i += 1) {
    out += blur(
      9,
      ell(
        r.range(-300, 2240),
        r.range(60, 420),
        r.range(160, 460),
        r.range(6, 20),
        r.pick(['#FFD9A8', '#F2A98E', '#A98FBC', '#FFE6C0']),
        'opacity="0.5"',
      ),
    );
  }
  return full(out);
};

const duskHills = () => {
  const r = rng('hills');
  return full(
    plain(r, -320, 2560, 520, {
      haze: '#BFA0BC',
      sunny: '#EBC079',
      depth: 150,
      mills: [
        [1452, 84],
        [1418, 62],
        [470, 58],
      ],
    }),
  );
};

function neighbour(r, x, y, w, windowX, { chimney } = {}) {
  let out = '';
  if (chimney)
    out +=
      rect(chimney, y - 128, 58, 90, mix(C.white, C.shade, 0.35)) +
      rect(chimney - 6, y - 134, 70, 14, C.terra, 'rx="4"') +
      rect(chimney, y - 128, 20, 90, C.shadow, 'opacity="0.3"');
  out += wall(r, x, y, w, 705 - y, { lit: 'right', band: 72, warm: 0.16 });
  out += roof(r, x, y - 78, w, 80, { over: 20, slope: 20, tile: 32 });
  out += solarRoof(x, y - 78, w, 80, { over: 20, slope: 20 });
  out += glow(`M${x} 708H${x + w}`, 4);
  out += windowBox(r, windowX, y + 96, 118, 150, { reja: true, pots: 2, glow: 0.65 });
  return out;
}

const outsideBase = () => {
  const r = rng('outside');
  let out = paving(r, -320, 690, 2560, 1262, { base: '#BF946A', warm: '#F0CC9A' });
  out += neighbour(r, -330, 330, 780, 140, { chimney: 20 });
  out += neighbour(r, 1476, 290, 790, 1690, { chimney: 1990 });
  // A narrow street on each side of the house, with a low wall and trees behind it.
  for (const [x, w] of [
    [450, 100],
    [1372, 104],
  ]) {
    out +=
      rect(x, 560, w, 140, mix(C.stone, C.shadow, 0.35)) +
      patches(r, x, 560, w, 140, [C.stone, C.stoneDark, C.shade], 24, [10, 26], [0.3, 0.6]) +
      rect(x - 2, 552, w + 4, 14, light(C.stone, 0.2), 'rx="4"');
    out += leaves(r, x + w / 2, 535, w * 0.44, 40, 90, 12, C.olive);
  }
  // Bougainvillea on the right wall.
  out += line('M1500 700Q1530 560 1512 440Q1540 350 1620 330', C.wood, 9);
  out +=
    leaves(r, 1560, 380, 96, 66, 190, 13, C.olive) +
    leaves(r, 1520, 490, 44, 84, 110, 12, C.olive) +
    flowers(r, 1564, 372, 88, 58, 44, 11, '#C04A86') +
    flowers(r, 1520, 494, 36, 76, 24, 10, '#C04A86');
  // Shadows of the roofs on the ground, and evening light.
  const [d, f] = lin([
    [0, C.shadowDeep, 0.5],
    [1, C.shadowDeep, 0],
  ]);
  out += d + rect(-320, 698, 2560, 90, f);
  out += pool(1500, 860, 900, 190, '#FFD79A', 0.4);
  // Grass at the foot of the walls.
  for (let i = 0; i < 46; i += 1) {
    const x = r.range(-320, 2240);
    if (x > 520 && x < 1390) continue;
    out += line(
      `M${x} 712q${r.range(-6, 0)} -14 ${r.range(-12, -4)} -${r.range(12, 26)}M${x + 3} 712q3 -10 ${r.range(4, 12)} -${r.range(10, 24)}`,
      mix(C.olive, C.wheat, r()),
      3.4,
    );
  }
  return full(out);
};

/** The front of Rosa's house. The door is a separate sprite: the hole is x 309–533, from y 160. */
export function houseFront(seed = 'casa', lamp = 0.72) {
  const r = rng(seed);
  let out = '';
  // Chimney.
  out +=
    rect(618, 6, 66, 74, C.white) +
    rect(618, 6, 24, 74, C.shadow, 'opacity="0.32"') +
    rect(610, 0, 82, 14, C.terra, 'rx="4"') +
    rect(624, 14, 54, 6, C.shadowDeep, 'opacity="0.4"');
  out += wall(r, 40, 112, 762, 496, { lit: 'right', band: 92, warm: 0.2, eave: 70 });
  out += roof(r, 34, 34, 774, 84, { over: 28, slope: 22, tile: 29 });
  out += solarRoof(34, 34, 774, 84, { over: 28, slope: 22 });
  // Stone arch round the door.
  const [ds, fs] = lin(
    [
      [0, dark(C.stone, 0.18)],
      [1, light(C.stone, 0.3)],
    ],
    [0, 0, 1, 0],
  );
  out +=
    ds +
    path(
      'M280 608V196Q280 134 342 134H500Q562 134 562 196V608H534V210Q534 160 484 160H358Q308 160 308 210V608Z',
      fs,
    );
  for (let i = 0; i < 8; i += 1)
    out += line(
      `M281 ${206 + i * 52}h27M534 ${206 + i * 52}h27`,
      C.stoneDark,
      2.6,
      'opacity="0.8"',
    );
  for (let i = 0; i < 9; i += 1)
    out += line(`M${330 + i * 23} 135v25`, C.stoneDark, 2.6, 'opacity="0.8"');
  out +=
    patches(r, 280, 134, 28, 474, [C.stoneDark, light(C.stone, 0.5)], 20, [6, 16], [0.25, 0.5]) +
    patches(r, 534, 134, 28, 474, [C.stoneDark, light(C.stone, 0.5)], 20, [6, 16], [0.25, 0.5]);
  out += path('M308 608V210Q308 160 358 160H484Q534 160 534 210V608Z', '#2A2F4C');
  // Windows.
  out += windowBox(r, 96, 262, 118, 158, { shutters: C.olive, glow: lamp, pots: 2 });
  out += windowBox(r, 628, 240, 128, 172, { reja: true, glow: lamp, pots: 3 });
  // Small round window, letter box, lamp on a bracket.
  out +=
    rect(226, 454, 48, 38, C.iron, 'rx="5"') +
    rect(226, 454, 48, 8, '#59626F', 'rx="4"') +
    rect(234, 468, 32, 5, '#12151A', 'rx="2"') +
    circle(250, 482, 2.4, C.gold);
  out +=
    line('M274 222Q256 204 246 226', C.iron, 5) +
    line('M276 214v26', C.iron, 7) +
    lantern(246, 238, 46);
  out += pool(250, 268, 150, 130, C.lamp, 0.42);
  // A vine over the door.
  out += line('M566 604Q590 440 572 300Q566 170 520 128Q420 96 306 132', dark(C.wood, 0.2), 7);
  for (const [x, y, rx, ry, k] of [
    [574, 330, 28, 90, 90],
    [566, 206, 34, 60, 90],
    [510, 134, 56, 26, 90],
    [410, 118, 76, 22, 110],
    [316, 134, 40, 26, 60],
    [582, 480, 20, 70, 50],
  ])
    out += leaves(r, x, y, rx, ry, k, 10.5, C.olive);
  out +=
    flowers(r, 440, 122, 120, 16, 15, 8, '#F1E3F0') +
    flowers(r, 572, 260, 22, 100, 12, 8, '#F1E3F0');
  // Step.
  out += rect(284, 596, 276, 12, light(C.stone, 0.2), 'rx="3"');
  return out;
}

/** Rosa's door. Frame 270 × 540, arch at the top. */
export function door(colour = C.door, seed = 'puerta') {
  const r = rng(seed);
  const shape = 'M0 540V70Q0 0 70 0H200Q270 0 270 70V540Z';
  const leaf = 'M20 540V78Q20 20 78 20H192Q250 20 250 78V540Z';
  let out = clip(
    path(shape, '#000'),
    wood(r, 0, 0, 270, 540, C.wood, { vertical: true, boards: 1 }) +
      line('M2 540V70Q2 2 70 2H200', light(C.wood, 0.5), 5, 'opacity="0.6"'),
  );
  out += path(leaf, dark(colour, 0.55));
  const planks = 6;
  let body = '';
  for (let i = 0; i < planks; i += 1) {
    const x = 20 + (i * 230) / planks;
    body += wood(
      r,
      x + 1,
      18,
      230 / planks - 2,
      524,
      mix(colour, r.pick([light(colour, 0.2), dark(colour, 0.15), colour]), 0.6),
      { vertical: true },
    );
  }
  out += clip(
    path(leaf, '#000'),
    body +
      patches(
        r,
        20,
        20,
        230,
        520,
        [light(colour, 0.5), dark(colour, 0.4)],
        26,
        [10, 34],
        [0.08, 0.2],
      ),
  );
  // Rails with iron studs.
  for (const y of [112, 262, 412, 500]) {
    out +=
      rect(22, y + 6, 226, 26, dark(colour, 0.6), 'opacity="0.35"') +
      rect(22, y, 226, 26, light(colour, 0.06)) +
      rect(22, y, 226, 4, light(colour, 0.45), 'opacity="0.7"');
    for (let i = 0; i < 8; i += 1)
      out +=
        circle(38 + i * 27.6, y + 14, 5.4, C.iron) + circle(39.4 + i * 27.6, y + 12, 2, '#8793A6');
  }
  out += rect(132, 20, 6, 520, dark(colour, 0.7));
  // Knocker, ring handle and lock.
  out +=
    circle(98, 206, 9, C.iron) +
    circle(98, 226, 17, 'none', `stroke="${C.iron}" stroke-width="6"`) +
    line('M88 216q8 -8 17 -3', '#8793A6', 2.2);
  const [dg, fg] = rad(
    [
      [0, '#FFF0B8'],
      [0.5, C.gold],
      [1, '#8A6418'],
    ],
    [0.6, 0.35, 0.7],
  );
  out +=
    dg +
    rect(150, 318, 26, 58, dark(C.iron, 0.1), 'rx="7"') +
    circle(163, 332, 11, fg) +
    path('M163 350a4.4 4.4 0 0 1 3 7.4l2 9h-10l2 -9a4.4 4.4 0 0 1 3 -7.4Z', '#0E1116');
  // Small window with a grille.
  const [dw, fw] = lin([
    [0, '#FFE3A6'],
    [1, '#D98F45'],
  ]);
  out +=
    dw +
    path('M168 104V70Q168 44 194 44Q222 44 222 74V104Z', fw) +
    line('M168 104V70Q168 44 194 44Q222 44 222 74V104Z', C.iron, 6) +
    line('M186 46V104M204 46V104M168 78H222', C.iron, 4);
  out += blur(
    6,
    path(
      'M20 540V78Q20 20 78 20H192',
      'none',
      `stroke="${C.shadowDeep}" stroke-width="16" opacity="0.5"`,
    ),
  );
  const [de, fe] = lin([
    [0, C.shadowDeep, 0],
    [1, C.shadowDeep, 0.42],
  ]);
  out +=
    de +
    rect(20, 440, 230, 100, fe) +
    rect(0, 528, 270, 12, C.stoneDark) +
    rect(0, 528, 270, 4, light(C.stone, 0.3));
  return clip(path(shape, '#000'), out);
}

const bench = () => {
  const r = rng('bench');
  let out = '';
  for (const x of [34, 288]) {
    out +=
      line(`M${x} 40Q${x - 8} 90 ${x} 104V164`, C.iron, 10) +
      line(
        `M${x} 104H${x + (x < 100 ? 24 : -24)}Q${x + (x < 100 ? 8 : -8)} 130 ${x} 134`,
        C.iron,
        6,
      ) +
      line(`M${x - 14} 166h28`, C.iron, 8) +
      line(`M${x + 2} 46Q${x - 5} 90 ${x + 2} 102`, '#7C889C', 2);
  }
  for (const y of [22, 50]) out += wood(r, 6, y, 328, 20, '#8D6240', { rx: 6 });
  out +=
    rect(8, 112, 324, 8, C.shadowDeep, 'opacity="0.4"') +
    wood(r, 2, 92, 336, 20, '#9A6C46', { rx: 6 });
  return svg(340, 170, out);
};

export function radio() {
  const r = rng('radio');
  let out = line('M40 14V2', C.iron, 4) + circle(40, 3, 3.4, C.gold);
  out += rect(16, 94, 18, 8, C.iron, 'rx="3"') + rect(102, 94, 18, 8, C.iron, 'rx="3"');
  out += wood(r, 2, 12, 132, 84, '#8A5230', { rx: 16 });
  out +=
    rect(8, 18, 120, 72, dark('#8A5230', 0.4), 'rx="11" opacity="0.6"') +
    rect(9, 19, 118, 70, '#A86A3E', 'rx="11"');
  out += rect(15, 25, 60, 46, '#E9D4A4', 'rx="7"');
  for (let i = 0; i < 9; i += 1)
    for (let k = 0; k < 7; k += 1)
      out += circle(20.5 + i * 6.2, 30 + k * 6, 1.5, '#9C7B48', 'opacity="0.85"');
  const [d, f] = rad(
    [
      [0, '#FFF6D8'],
      [0.7, '#FFD98A'],
      [1, '#D99B45'],
    ],
    [0.5, 0.6, 0.7],
  );
  out += d + circle(101, 47, 21, C.iron) + circle(101, 47, 18, f);
  for (let i = 0; i < 9; i += 1)
    out += `<path d="M101 33V37" stroke="#5A3A1E" stroke-width="1.8" transform="rotate(${-100 + i * 25} 101 47)"/>`;
  out += line('M101 47L110 37', '#B32A35', 2.6) + circle(101, 47, 3, C.iron);
  for (const x of [26, 46])
    out += circle(x, 80, 6, '#C79A3A') + circle(x + 1.4, 78.6, 2.6, '#FFF0B8');
  out +=
    rect(64, 77, 56, 5, '#5C3218', 'rx="2.5"') +
    line('M14 15Q66 8 122 15', '#D9A271', 2.6, 'opacity="0.8"');
  return svg(136, 102, out);
}

const lampPost = () => {
  let out = pool(95, 118, 95, 118, C.lamp, 0.6);
  const [d, f] = lin(
    [
      [0, '#1D2126'],
      [0.6, C.iron],
      [0.8, '#6A7588'],
      [1, C.iron],
    ],
    [0, 0, 1, 0],
  );
  out +=
    d +
    rect(86, 200, 18, 700, f) +
    rect(76, 860, 38, 90, f, 'rx="6"') +
    rect(68, 926, 54, 24, f, 'rx="6"') +
    rect(80, 250, 30, 12, f, 'rx="5"') +
    rect(80, 560, 30, 12, f, 'rx="5"') +
    path('M74 204Q95 178 116 204Z', C.iron);
  out += lantern(95, 78, 122);
  return svg(190, 950, out);
};

const potsFront = () => {
  const r = rng('pots');
  return svg(
    520,
    420,
    contact(270, 404, 260, 16, 0.5) +
      geranium(r, 384, 412, 142) +
      geranium(r, 156, 416, 164) +
      geranium(r, 272, 418, 112),
  );
};

// ---- The hall ------------------------------------------------------------------------------
const hallBase = () => {
  const r = rng('hall');
  const plaster = '#F3E4C8';
  const [d1, f1] = lin(
    [
      [0, '#FFF0D2'],
      [0.25, plaster],
      [1, mix(plaster, C.shade, 0.6)],
    ],
    [0, 0, 1, 0.1],
  );
  const hole = 'M150 480V210Q150 170 190 170H290Q330 170 330 210V480Z';
  let out = d1 + `<path fill-rule="evenodd" d="M-320 -180H2240V670H-320Z${hole}" fill="${f1}"/>`;
  let wallArt = patches(
    r,
    -320,
    -20,
    2560,
    680,
    ['#FFF7E6', '#EAD3AC', C.shade, '#F7E9CE'],
    170,
    [40, 130],
    [0.12, 0.34],
  );
  wallArt += pool(1450, 380, 520, 400, C.lamp, 0.5);
  // Painted tile band (azulejos).
  wallArt += rect(-320, 548, 2560, 118, '#EFE7D6');
  for (let i = 0; i < 44; i += 1) {
    const x = -320 + i * 59;
    wallArt +=
      rect(x + 1.5, 551, 56, 56, mix('#F8F3E6', C.shade, r() * 0.3)) +
      rect(x + 1.5, 609, 56, 56, mix('#F8F3E6', C.shade, r() * 0.35));
    for (const y of [579, 637]) {
      const c = mix(C.indigo, '#6C8AC4', r() * 0.6);
      wallArt +=
        path(
          `M${x + 29} ${y - 24}Q${x + 35} ${y - 6} ${x + 53} ${y}Q${x + 35} ${y + 6} ${x + 29} ${y + 24}Q${x + 23} ${y + 6} ${x + 5} ${y}Q${x + 23} ${y - 6} ${x + 29} ${y - 24}Z`,
          c,
        ) +
        circle(x + 29, y, 6.5, C.wheat) +
        circle(x + 29, y, 2.6, C.terra);
      for (const [dx, dy] of [
        [-25, -25],
        [25, -25],
        [-25, 25],
        [25, 25],
      ])
        wallArt += circle(x + 29 + dx, y + dy, 5.5, c, 'opacity="0.75"');
    }
  }
  wallArt +=
    rect(-320, 538, 2560, 12, C.indigo) +
    rect(-320, 538, 2560, 4, '#8FA6D6') +
    rect(-320, 550, 2560, 10, C.shadowDeep, 'opacity="0.18"') +
    glow('M-320 532H2240', 5);
  out += clip(`<path clip-rule="evenodd" d="M-320 -180H2240V670H-320Z${hole}"/>`, wallArt);
  // Beams.
  out += rect(-320, -180, 2560, 200, '#5A3A26');
  for (let i = 0; i < 12; i += 1)
    out +=
      wood(r, -320 + i * 222, -180, 96, 206, '#8A5C3A', { vertical: true }) +
      rect(-224 + i * 222, -180, 60, 206, C.shadowDeep, 'opacity="0.4"');
  out += wood(r, -320, 4, 2560, 56, '#7D5233', { boards: 1 });
  const [d2, f2] = lin([
    [0, C.shadowDeep, 0.5],
    [1, C.shadowDeep, 0],
  ]);
  out += d2 + rect(-320, 60, 2560, 70, f2);
  // Window frame, deep in the thick wall.
  out +=
    line('M140 492V208Q140 158 190 158H290Q340 158 340 208V492', C.stone, 24) +
    line('M131 492V206Q131 149 190 149H290', light(C.stone, 0.45), 5) +
    line('M153 480V210Q153 173 190 173H290', dark(C.stoneDark, 0.3), 5, 'opacity="0.6"');
  out +=
    line('M240 172V480M150 300H330', '#6B4A30', 9) +
    line('M195 172V480M285 172V480M150 236H330M150 390H330', C.iron, 5);
  out +=
    rect(108, 486, 264, 24, C.stone, 'rx="5"') +
    rect(108, 486, 264, 7, light(C.stone, 0.6), 'rx="3"') +
    rect(116, 510, 248, 14, C.shadow, 'opacity="0.35"');
  out +=
    geranium(r, 300, 488, 52) +
    pot(182, 488, 40, 34, C.door) +
    leaves(r, 182, 440, 26, 22, 26, 8, C.olive);
  // Family photos and a shelf on the right wall.
  const photo = (x, y, w, h, body) =>
    rect(x + 5, y + 8, w, h, C.shadow, 'opacity="0.35"') +
    wood(r, x, y, w, h, '#7A4E30', { rx: 3 }) +
    rect(x + 9, y + 9, w - 18, h - 18, '#E6D3AE') +
    clip(rect(x + 9, y + 9, w - 18, h - 18, '#000'), at(x + 9, y + 9, body));
  // Rosa in her hat; her face is turned to the hills (art bible 9.2).
  out += photo(
    1590,
    150,
    150,
    184,
    rect(0, 0, 132, 166, '#F2C98C') +
      path('M0 110Q40 84 80 100T132 92V166H0Z', C.olive) +
      path('M48 166Q44 116 66 108Q92 112 90 166Z', '#EADFC8') +
      path('M54 118Q66 128 84 116L112 96L88 128Q70 136 54 128Z', C.geranium) +
      ell(70, 88, 15, 18, '#CFA283') +
      ell(68, 76, 36, 8, C.wheat) +
      path('M52 74Q54 56 70 56Q86 56 86 74Z', light(C.wheat, 0.2)) +
      ell(68, 78, 30, 4, dark(C.wheat, 0.35), 'opacity="0.6"') +
      rect(94, 84, 8, 58, C.wood, 'rx="4" transform="rotate(14 98 110)"'),
  );
  out += photo(
    1770,
    176,
    116,
    96,
    rect(0, 0, 98, 78, '#A9C7DC') +
      path('M0 50Q30 34 60 46T98 40V78H0Z', C.wheat) +
      at(40, 60, rect(-14, -24, 28, 24, C.white) + path('M-18 -24L0 -38L18 -24Z', C.terra), 1.1),
  );
  out += photo(
    1766,
    296,
    96,
    116,
    rect(0, 0, 78, 98, '#DCC49A') +
      circle(28, 44, 11, '#CFA283') +
      circle(50, 40, 11, '#C98F6B') +
      path('M12 98Q12 60 28 58Q42 58 40 98Z', C.oliveDark) +
      path('M38 98Q38 56 52 54Q68 56 68 98Z', C.indigo),
  );
  // Hook for the key.
  out +=
    wood(r, 1186, 138, 80, 18, C.wood, { rx: 6 }) +
    line('M1226 156V174Q1226 186 1236 182', C.iron, 6);
  // Skirting, floor, rug.
  out += tiles(r, -320, 664, 2560, 1262, { step: 128, rows: 8 });
  out +=
    rect(-320, 660, 2560, 12, C.wood) + rect(-320, 672, 2560, 22, C.shadowDeep, 'opacity="0.35"');
  let rug =
    ell(970, 760, 430, 62, '#8E3B34') +
    ell(970, 758, 420, 57, '#B5503F') +
    ell(970, 758, 372, 47, C.wheat) +
    ell(970, 758, 356, 44, C.door) +
    ell(970, 758, 250, 30, '#E9D7AE') +
    ell(970, 758, 236, 27, '#B5503F');
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    rug +=
      ell(970 + Math.cos(a) * 396, 758 + Math.sin(a) * 52, 7, 4, '#F0DDB2') +
      (i % 2 ? ell(970 + Math.cos(a) * 304, 758 + Math.sin(a) * 37, 12, 5, C.wheat) : '');
  }
  out += contact(970, 774, 440, 60, 0.4) + rug;
  out +=
    contact(960, 704, 200, 14, 0.5) +
    contact(1275, 704, 96, 11, 0.5) +
    contact(1450, 704, 66, 10, 0.5);
  // Light: the window on the floor, the lamp on the wall.
  out += blur(12, path('M250 700H470L700 930H400Z', '#FFE2A8', 'opacity="0.34"'));
  out += pool(1450, 700, 380, 110, C.lamp, 0.35);
  const [d3, f3] = rad(
    [
      [0, C.shadowDeep, 0],
      [0.72, C.shadowDeep, 0],
      [1, C.shadowDeep, 0.42],
    ],
    [0.45, 0.42, 0.72],
  );
  out += d3 + rect(-320, -180, 2560, 1440, f3);
  return full(out);
};

const hallSky = () => {
  const r = rng('hallsky');
  const [d, f] = lin([
    [0, '#7C86BC'],
    [0.5, '#E7A893'],
    [1, '#FBCB86'],
  ]);
  return svg(
    240,
    370,
    d +
      rect(0, 0, 240, 370, f) +
      cloud(r, 150, 130, 150, { top: '#FFE0BC', bottom: '#C592A6' }) +
      `<g transform="translate(0 -10)">${plain(r, 0, 240, 320, { haze: '#B795B4', sunny: '#E8B873', depth: 60, mills: [[166, 34]] })}</g>`,
  );
};

const beam = () => {
  const [d, f] = lin([
    [0, C.sunPale, 0.5],
    [0.7, C.sunPale, 0.22],
    [1, C.sunPale, 0],
  ]);
  return svg(
    320,
    620,
    d +
      blur(
        9,
        path('M22 24H168L300 590H96Z', f) +
          path('M30 24H80L190 590H104Z', '#FFF6DC', 'opacity="0.12"'),
      ),
  );
};

const curtain = () => {
  const c = '#6F7D4C';
  let out = '';
  for (let i = 0; i < 7; i += 1) {
    const x = i * 40;
    const [d, f] = lin(
      [
        [0, dark(c, 0.5)],
        [0.45, c],
        [0.7, light(c, 0.2)],
        [1, dark(c, 0.35)],
      ],
      [0, 0, 1, 0],
    );
    const w = 250 - i * 6;
    out +=
      d +
      path(
        `M${x} 0H${x + 46}Q${x + 60} 330 ${x * 0.62 + 30} 610Q${x * 0.8 + 46} 900 ${x * 0.92 + 52} 1300H${x * 0.92}Q${x * 0.8} 900 ${x * 0.62} 610Q${x + 10} 330 ${x} 0Z`,
        f,
        `opacity="${w > 0 ? 1 : 0}"`,
      );
  }
  out +=
    path('M0 590Q90 640 208 584L212 618Q100 676 0 628Z', C.wheat) +
    line('M0 596Q90 646 208 590', light(C.wheat, 0.5), 4) +
    line('M190 606q14 40 4 92M180 608q2 44 -10 84', dark(C.wheat, 0.15), 8);
  return svg(300, 1300, out);
};

const plant = () => {
  const r = rng('aspidistra');
  let out = contact(165, 408, 120, 12, 0.5);
  const blades = [
    [-118, 40, 24],
    [-70, 4, 27],
    [-20, -14, 28],
    [36, -6, 28],
    [86, 22, 26],
    [128, 70, 22],
    [-140, 110, 20],
    [146, 138, 18],
    [6, 40, 26],
  ];
  for (const [dx, y, w] of blades) {
    const tip = [165 + dx, Math.max(y + 16, 8)];
    const c = mix(C.olive, C.oliveDark, r());
    const [d, f] = lin(
      [
        [0, dark(c, 0.35)],
        [0.5, c],
        [1, light(mix(c, '#B7C06A', 0.4), 0.15)],
      ],
      [0, 0, 1, 0],
    );
    const mx = 165 + dx * 0.62;
    const my = 150 + y * 0.4;
    out +=
      d +
      path(`M160 300Q${mx - w} ${my} ${tip[0]} ${tip[1]}Q${mx + w * 1.4} ${my + 12} 172 300Z`, f) +
      line(
        `M166 298Q${mx + 3} ${my + 4} ${tip[0]} ${tip[1] + 4}`,
        light(c, 0.45),
        2.4,
        'opacity="0.7"',
      );
  }
  out +=
    pot(165, 412, 180, 138, C.terra) +
    line('M96 338Q165 356 234 338', light(C.terra, 0.45), 5, 'opacity="0.6"') +
    g(
      [110, 138, 165, 192, 220]
        .map((x) => path(`M${x} 352l9 12l-9 12l-9 -12Z`, C.white, 'opacity="0.75"'))
        .join(''),
    );
  return svg(330, 422, out);
};

// ---- Things in the hall ----------------------------------------------------------------------
export const table = () => {
  const r = rng('mesa');
  const c = '#94633E';
  let out = '';
  for (const [x, s] of [
    [62, 0.72],
    [282, 0.72],
  ])
    out +=
      wood(r, x, 60, 16, 148, dark(c, 0.35), { vertical: true }) +
      rect(x, 180, 16, 14 * s, dark(c, 0.6), 'opacity="0.3"');
  out +=
    wood(r, 26, 40, 308, 42, dark(c, 0.12), { rx: 4 }) +
    rect(24, 36, 312, 10, C.shadowDeep, 'opacity="0.4"');
  out +=
    rect(118, 47, 124, 28, dark(c, 0.35), 'rx="3"') +
    wood(r, 121, 49, 118, 24, c, { rx: 3 }) +
    circle(180, 61, 5.5, '#8A6418') +
    circle(181.4, 59.6, 3.4, '#F4D77E');
  for (const x of [28, 310]) {
    const turn = `M${x} 80H${x + 24}V104Q${x + 28} 112 ${x + 22} 118Q${x + 26} 150 ${x + 21} 188Q${x + 27} 196 ${x + 22} 204V225H${x + 2}V204Q${x - 3} 196 ${x + 3} 188Q${x - 2} 150 ${x + 2} 118Q${x - 4} 112 ${x} 104Z`;
    const [d, f] = lin(
      [
        [0, dark(c, 0.4)],
        [0.6, c],
        [0.85, light(c, 0.35)],
        [1, c],
      ],
      [0, 0, 1, 0],
    );
    out +=
      d +
      path(turn, f) +
      line(`M${x + 1} 105h22M${x + 2} 118h20M${x + 2} 204h20`, dark(c, 0.6), 2, 'opacity="0.6"');
  }
  out +=
    wood(r, 0, 8, 360, 30, light(c, 0.1), { rx: 8, boards: 2 }) +
    rect(6, 9, 348, 6, '#F3D3A2', 'rx="3" opacity="0.55"') +
    rect(4, 32, 352, 6, dark(c, 0.5), 'rx="3" opacity="0.6"');
  // A lace runner.
  out +=
    path(
      'M226 6H322V36Q314 48 306 38Q298 50 290 38Q282 50 274 38Q266 50 258 38Q250 50 242 38Q234 48 226 36Z',
      '#FBF4E4',
    ) +
    path('M226 6H322V12H226Z', '#FFFFFF') +
    [242, 258, 274, 290, 306].map((x) => circle(x, 32, 3, C.shade)).join('');
  return svg(360, 225, out);
};

export const chair = () => {
  const r = rng('silla');
  const c = '#8F5B36';
  const post = (x, y0, y1, w, tone = 0) => {
    const k = dark(c, tone);
    const [d, f] = lin(
      [
        [0, dark(k, 0.4)],
        [0.6, k],
        [0.85, light(k, 0.35)],
        [1, k],
      ],
      [0, 0, 1, 0],
    );
    return d + rect(x, y0, w, y1 - y0, f, `rx="${w * 0.4}"`);
  };
  let out = post(38, 170, 278, 15, 0.35) + post(118, 170, 278, 15, 0.35);
  out += line('M46 238H126', dark(c, 0.4), 8);
  out +=
    post(10, 4, 300, 19) +
    post(116, 4, 176, 19) +
    circle(19.5, 8, 11, light(c, 0.1)) +
    circle(125.5, 8, 11, light(c, 0.1));
  for (const y of [30, 70, 110])
    out +=
      path(`M26 ${y}Q72 ${y - 9} 120 ${y}V${y + 20}Q72 ${y + 11} 26 ${y + 20}Z`, dark(c, 0.3)) +
      path(
        `M26 ${y - 2}Q72 ${y - 11} 120 ${y - 2}V${y + 16}Q72 ${y + 7} 26 ${y + 16}Z`,
        light(c, 0.1),
      ) +
      line(`M30 ${y}Q72 ${y - 8} 116 ${y}`, light(c, 0.5), 2.4, 'opacity="0.7"');
  // Woven straw seat.
  out +=
    path('M12 162H132L168 184V196H6V170Z', dark(C.wheat, 0.5)) +
    path('M14 158H132L166 182H8Z', C.wheat);
  let weave = '';
  for (let i = 0; i < 22; i += 1)
    weave +=
      line(
        `M${10 + i * 7.4} 184L${86} 170`,
        r() < 0.5 ? dark(C.wheat, 0.35) : light(C.wheat, 0.4),
        2,
        'opacity="0.7"',
      ) +
      line(
        `M${16 + i * 5.6} 156L${86} 170`,
        r() < 0.5 ? dark(C.wheat, 0.35) : light(C.wheat, 0.4),
        2,
        'opacity="0.7"',
      );
  out +=
    clip(path('M14 158H132L166 182H8Z', '#000'), weave) +
    line('M7 184H166', light(C.wheat, 0.4), 4) +
    rect(8, 194, 158, 8, dark(c, 0.3), 'rx="3"');
  out +=
    post(144, 188, 300, 19) +
    line('M28 252H146', c, 9) +
    line('M28 250H146', light(c, 0.4), 2.4) +
    line('M28 226H146', c, 7);
  return svg(170, 300, out);
};

export const floorLamp = () => {
  const r = rng('lampara');
  let out = pool(75, 66, 75, 74, C.lamp, 0.5);
  const [d, f] = lin(
    [
      [0, '#3A2A1C'],
      [0.5, '#A87B3A'],
      [0.75, '#F2D48A'],
      [1, '#7A5524'],
    ],
    [0, 0, 1, 0],
  );
  out +=
    d +
    rect(70, 112, 10, 290, f) +
    circle(75, 206, 9, f) +
    circle(75, 316, 9, f) +
    ell(75, 414, 45, 13, dark('#7A5524', 0.4)) +
    path('M30 412Q34 396 64 392H86Q116 396 120 412Q75 424 30 412Z', f);
  const [ds, fs] = lin([
    [0, '#F7A94E'],
    [0.55, '#FFCF85'],
    [1, '#FFEBC0'],
  ]);
  out += ds + path('M42 6H108L144 124Q75 138 6 124Z', fs);
  for (let i = 0; i <= 8; i += 1)
    out += line(
      `M${42 + i * 8.25} 7L${8 + i * 17} ${125 + Math.sin((i / 8) * Math.PI) * 6}`,
      '#C9742E',
      1.8,
      'opacity="0.4"',
    );
  out += line('M42 7H108', '#A9502F', 6) + line('M7 123Q75 137 143 123', '#A9502F', 6);
  for (let i = 0; i < 18; i += 1)
    out += line(
      `M${11 + i * 7.5} ${127 + Math.sin((i / 17) * Math.PI) * 6}v${r.range(9, 13)}`,
      i % 2 ? '#C65D3A' : C.wheat,
      3,
    );
  out +=
    ell(75, 74, 30, 34, '#FFF8E0', 'opacity="0.55"') +
    line('M108 130V170', C.gold, 2) +
    circle(108, 174, 5, C.gold);
  return svg(150, 430, out);
};

export const key = () => {
  const [d, f] = lin(
    [
      [0, '#8A6418'],
      [0.35, C.gold],
      [0.6, '#FFE9A8'],
      [1, '#A87A20'],
    ],
    [0, 0, 1, 0.2],
  );
  let out =
    d +
    `<path fill-rule="evenodd" d="M48 4C70 4 86 18 86 36C86 50 76 60 62 65V76H34V65C20 60 10 50 10 36C10 18 26 4 48 4ZM48 18C36 18 26 26 26 37C26 46 34 52 48 52C62 52 70 46 70 37C70 26 60 18 48 18Z" fill="${f}"/>`;
  out +=
    circle(48, 12, 4, '#8A6418') +
    rect(30, 72, 36, 9, f, 'rx="4"') +
    rect(40, 80, 16, 76, f, 'rx="4"') +
    path('M54 116H80V126H72V132H82V148H54V140H64V134H54Z', f);
  out +=
    line('M17 32Q22 14 42 10', '#FFF6D0', 3, 'opacity="0.9"') +
    line('M45 84V148', '#FFF6D0', 2.4, 'opacity="0.8"') +
    line('M54 84V152', '#6B4700', 2, 'opacity="0.5"');
  return svg(96, 160, out);
};

export const letter = () => {
  const [d, f] = lin([
    [0, '#FFF9EA'],
    [1, '#EEDDB8'],
  ]);
  return svg(
    90,
    60,
    d +
      rect(2, 4, 86, 55, C.stoneDark, 'rx="3" opacity="0.5"') +
      rect(1, 1, 88, 55, f, 'rx="3"') +
      line('M2 54L35 28M88 54L55 28', C.stoneDark, 1.6, 'opacity="0.7"') +
      path('M2 2H88L48 36Q45 38 42 36Z', '#F8EDD2') +
      line('M2 2L42 36Q45 38 48 36L88 2', C.stoneDark, 1.8) +
      circle(45, 35, 8.5, '#8E1F2A') +
      circle(45.6, 34, 7.4, '#B32A35') +
      circle(46, 34, 2.6, '#E08480') +
      [0, 60, 120, 180, 240, 300]
        .map(
          (a) =>
            `<path d="M46 30.4V28.6" stroke="#E08480" stroke-width="1.3" transform="rotate(${a} 46 34)"/>`,
        )
        .join(''),
  );
};

/** El Mapa: Spain drawn by hand on old paper. No text inside. */
export const wallMap = (glow = false) => {
  const r = rng('mapa');
  const [dp, fp] = rad(
    [
      [0, '#FBF0D6'],
      [0.7, '#EFDDB4'],
      [1, '#CDAE78'],
    ],
    [0.5, 0.5, 0.75],
  );
  let out =
    wood(r, 0, 0, 380, 261, '#7A4B2C', { rx: 8 }) +
    rect(5, 5, 370, 251, 'none', 'rx="6" stroke="#D9A86E" stroke-width="2.4" opacity="0.7"') +
    rect(13, 13, 354, 235, '#3A2417', 'rx="3"') +
    dp +
    rect(17, 17, 346, 227, fp);
  let inside = patches(
    r,
    17,
    17,
    346,
    227,
    ['#D9BD86', '#FFF8E4', '#C9A870'],
    40,
    [12, 50],
    [0.1, 0.3],
  );
  const sea = '#7FA3B8';
  inside += rect(17, 17, 346, 227, sea, 'opacity="0.34"');
  for (let i = 0; i < 26; i += 1) {
    const x = r.range(20, 355);
    const y = r.range(22, 240);
    inside += line(`M${x} ${y}q4 -4 8 0t8 0`, '#4F7389', 1.2, 'opacity="0.5"');
  }
  const spain =
    'M92 62Q110 46 140 52Q176 44 208 54Q232 52 250 66Q276 70 306 72Q318 78 308 90Q288 102 276 118Q262 132 264 146Q272 160 256 172Q248 188 228 194Q204 194 190 204Q172 214 160 204Q142 198 134 186L122 184L128 150L120 122L126 88L100 84Q84 76 92 62Z';
  const portugal =
    'M100 84L126 88L120 122L128 150L122 184Q108 188 100 180Q104 150 96 128Q90 104 100 84Z';
  const [dl, fl] = lin([
    [0, '#A9B26A'],
    [0.35, C.wheat],
    [0.7, '#DDB05E'],
    [1, '#C98A4C'],
  ]);
  inside +=
    dl +
    blur(3, path(spain, 'none', 'stroke="#4F7389" stroke-width="7" opacity="0.4"')) +
    path(portugal, '#DCC79A') +
    path(spain, fl);
  inside += clip(
    path(spain, '#000'),
    patches(
      r,
      80,
      44,
      240,
      170,
      ['#8E9A54', '#EFD58E', '#C4773E', '#F6E3AE'],
      40,
      [10, 34],
      [0.2, 0.45],
    ) +
      line(
        'M150 74Q176 92 168 118Q152 130 130 130M210 60Q220 90 256 104M150 160Q180 150 206 160Q224 176 220 192',
        '#5C86A4',
        2.6,
        'opacity="0.85"',
      ),
  );
  inside += line(spain, '#5A3A1E', 2.2) + line(portugal, '#5A3A1E', 1.4, 'opacity="0.6"');
  const peak = (x, y, s) =>
    path(`M${x - s} ${y}L${x} ${y - s * 1.2}L${x + s} ${y}Z`, '#A88B5E') +
    path(`M${x} ${y - s * 1.2}L${x + s} ${y}H${x + s * 0.2}Z`, '#74593A') +
    path(
      `M${x - s * 0.3} ${y - s * 0.84}L${x} ${y - s * 1.2}L${x + s * 0.3} ${y - s * 0.84}L${x} ${y - s * 0.66}Z`,
      '#FFF8E8',
    );
  inside += [
    [216, 72, 9],
    [232, 74, 11],
    [248, 80, 9],
    [140, 66, 7],
    [154, 68, 8],
    [176, 112, 7],
    [188, 110, 8],
    [196, 188, 8],
    [208, 190, 7],
  ]
    .map((p) => peak(...p))
    .join('');
  // The road from Villaluz to the other places.
  inside += line(
    'M200 144Q180 128 176 116Q150 100 118 72M200 144Q214 160 190 182M200 144Q236 140 254 120',
    '#8E1F2A',
    2.2,
    'stroke-dasharray="1 5.5"',
  );
  for (const [x, y] of [
    [118, 72],
    [190, 182],
    [254, 120],
    [176, 100],
  ])
    inside +=
      circle(x, y, 3.6, '#FBF0D6') +
      circle(x, y, 3.6, 'none', 'stroke="#5A3A1E" stroke-width="1.6"');
  inside +=
    pool(200, 144, glow ? 60 : 24, glow ? 60 : 24, '#FFE08A', 0.95) +
    circle(200, 144, 5.6, C.geranium) +
    circle(201.4, 142.4, 1.9, '#FFD0C0');
  // Compass rose and a small ship.
  const rose = (x, y, s) =>
    [0, 90, 180, 270]
      .map(
        (a) =>
          `<g transform="rotate(${a} ${x} ${y})"><path d="M${x} ${y - s}L${x + s * 0.2} ${y - s * 0.2}L${x} ${y}Z" fill="#2B2A4A"/><path d="M${x} ${y - s}L${x - s * 0.2} ${y - s * 0.2}L${x} ${y}Z" fill="#B5673C"/></g>`,
      )
      .join('') +
    circle(x, y, s * 0.62, 'none', 'stroke="#5A3A1E" stroke-width="1.3"') +
    circle(x, y, s * 0.14, C.gold);
  inside += rose(326, 206, 24);
  inside += at(
    50,
    196,
    path('M-15 4H15L9 13H-10Z', '#7A4B2C') +
      path('M-1 2V-20Q14 -14 13 0Z', '#FFF8E8') +
      path('M-3 2V-16Q-13 -10 -12 0Z', '#EAD9B2') +
      line('M-2 4V-23', '#5A3A1E', 1.8),
  );
  inside +=
    rect(22, 22, 336, 217, 'none', 'stroke="#5A3A1E" stroke-width="1.4" opacity="0.7"') +
    rect(26, 26, 328, 209, 'none', 'stroke="#5A3A1E" stroke-width="0.8" opacity="0.6"');
  inside += line('M136 17V244M248 17V244M17 130H363', '#B4935C', 1.3, 'opacity="0.5"');
  out +=
    clip(rect(17, 17, 346, 227, '#000'), inside) +
    rect(17, 17, 346, 7, C.shadowDeep, 'opacity="0.3"') +
    rect(17, 17, 6, 227, C.shadowDeep, 'opacity="0.22"');
  return svg(380, 261, out);
};

const Z = 'art/zone1/';
const FULLSIZE = { width: 2560, height: 1440 };
export const casaArt = [
  {
    file: `${Z}casa_exterior_sky_dusk.webp`,
    ...FULLSIZE,
    scale: 0.4,
    style: 'soft',
    draw: duskSky,
  },
  {
    file: `${Z}casa_exterior_far_hills.webp`,
    ...FULLSIZE,
    scale: 0.6,
    style: 'scene',
    draw: duskHills,
  },
  { file: `${Z}casa_exterior_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: outsideBase },
  {
    file: `${Z}casa_exterior_mid_casa.webp`,
    width: 842,
    height: 608,
    scale: 1.7,
    style: 'scene',
    draw: () => svg(842, 608, houseFront()),
  },
  { file: `${Z}casa_exterior_mid_banco.webp`, width: 340, height: 170, scale: 1.7, draw: bench },
  {
    file: `${Z}casa_exterior_fg_lamp-post.webp`,
    width: 190,
    height: 950,
    scale: 1,
    draw: lampPost,
  },
  { file: `${Z}casa_exterior_fg_pots.webp`, width: 520, height: 420, scale: 1, draw: potsFront },
  {
    file: `${Z}sky_cloud_dusk.webp`,
    width: 420,
    height: 150,
    scale: 1,
    style: 'soft',
    draw: () =>
      svg(420, 150, cloud(rng('c1'), 210, 104, 380, { top: '#FFE6C8', bottom: '#B79AB8' })),
  },
  {
    file: `${Z}sky_cloud_day.webp`,
    width: 420,
    height: 150,
    scale: 1,
    style: 'soft',
    draw: () =>
      svg(420, 150, cloud(rng('c2'), 210, 104, 380, { top: '#FFFFFF', bottom: '#BFD3E8' })),
  },
  {
    file: `${Z}sky_birds.webp`,
    width: 150,
    height: 70,
    scale: 1.5,
    style: 'clean',
    draw: () =>
      svg(
        150,
        70,
        [
          [20, 40, 1],
          [52, 22, 1.2],
          [84, 34, 0.9],
          [112, 14, 1.1],
          [130, 46, 0.8],
        ]
          .map(([x, y, k]) =>
            path(
              `M${x - 13 * k} ${y - 5 * k}Q${x - 5 * k} ${y - 9 * k} ${x} ${y}Q${x + 5 * k} ${y - 9 * k} ${x + 13 * k} ${y - 5 * k}Q${x + 5 * k} ${y - 5 * k} ${x} ${y + 4 * k}Q${x - 5 * k} ${y - 5 * k} ${x - 13 * k} ${y - 5 * k}Z`,
              '#3A4466',
            ),
          )
          .join(''),
      ),
  },
  { file: `${Z}casa_hall_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: hallBase },
  { file: `${Z}casa_hall_sky_dusk.webp`, width: 240, height: 370, style: 'soft', draw: hallSky },
  {
    file: `${Z}casa_hall_fx_beam.webp`,
    width: 320,
    height: 620,
    scale: 0.6,
    style: 'clean',
    draw: beam,
  },
  {
    file: `${Z}casa_hall_fg_curtain.webp`,
    width: 300,
    height: 1300,
    scale: 0.8,
    style: 'scene',
    draw: curtain,
  },
  { file: `${Z}casa_hall_fg_plant.webp`, width: 330, height: 422, scale: 1.2, draw: plant },
  {
    file: `${Z}casa_hall_obj_radio.webp`,
    width: 136,
    height: 102,
    scale: 2,
    style: 'figure',
    draw: radio,
  },
];
