/**
 * The people of El Mundo Hoy: Radio Tiempo and its guests, in the present day.
 * Frame: 230 × 490. The feet touch the bottom edge. The guests speak on the radio line,
 * so only their portraits are in the game.
 */
import {
  circle,
  clip,
  dark,
  ell,
  g,
  leaves,
  light,
  line,
  mix,
  path,
  rect,
  rng,
  svg,
} from '../lib.mjs';
import {
  FACES,
  hand,
  head,
  limb,
  shoe,
  strands,
  torso,
  torsoShape,
  trousers,
} from './characters.mjs';

/** Night, studio teal and signal orange (art bible, zone palettes). */
export const Z6 = {
  night: '#14213D',
  teal: '#1FA6A0',
  orange: '#F28C28',
  white: '#FFFFFF',
  concrete: '#C8CCD0',
  pink: '#E0457B',
  yellow: '#FFD23F',
};

/** Headphones on a head. */
const headphones = (cx, cy, rx, ry, colour) =>
  line(
    `M${cx - rx - 3} ${cy + 2}Q${cx - rx - 6} ${cy - ry - 14} ${cx} ${cy - ry - 12}Q${cx + rx + 6} ${cy - ry - 14} ${cx + rx + 3} ${cy + 2}`,
    '#2A2F3E',
    8,
  ) +
  line(
    `M${cx - rx - 2} ${cy - 6}Q${cx - rx - 2} ${cy - ry - 9} ${cx} ${cy - ry - 10}`,
    '#5B6478',
    2.4,
  ) +
  [-1, 1]
    .map(
      (s) =>
        rect(cx + s * (rx + 4) - 8, cy - 10, 16, 32, colour, 'rx="7"') +
        rect(cx + s * (rx + 9) - 4, cy - 5, 8, 22, dark(colour, 0.4), 'rx="4"'),
    )
    .join('');

/** A round of tight curls. */
const curls = (list, hair) =>
  list
    .map(
      ([x, y, s]) =>
        circle(x, y, s, dark(hair, 0.15)) +
        circle(x + 1, y - 1, s * 0.78, hair) +
        line(`M${x - s * 0.5} ${y}q${s * 0.4} ${-s * 0.7} ${s} ${-s * 0.1}`, light(hair, 0.35), 2),
    )
    .join('');

// ---- Marta ----------------------------------------------------------------------------
function marta(face) {
  const skin = '#DDAA86';
  const jacket = '#2B4478';
  const hair = '#54423C';
  const cx = 114;
  return (
    shoe(98, 488, Z6.night, 42, '#0C1428') +
    shoe(140, 488, Z6.night, 42, '#0C1428') +
    trousers(cx, 268, 474, '#47506A', { hip: 38, foot: 14 }) +
    limb('M164 146Q200 186 178 220', jacket, 26) +
    torso(cx, 116, 292, jacket, { shoulder: 49, waist: 40 }) +
    path('M96 116L114 216L132 116Z', '#FBF7EF') +
    path(
      'M96 116L80 158L98 172L114 222L104 160ZM132 116L148 158L130 172L114 222L124 160Z',
      light(jacket, 0.2),
    ) +
    line('M114 222V292', dark(jacket, 0.4), 3) +
    circle(121, 240, 3.4, Z6.yellow) +
    circle(121, 262, 3.4, Z6.yellow) +
    line('M78 262h24M128 262h22', dark(jacket, 0.4), 3) +
    // The scarf and the pass of the station.
    path('M92 112Q114 134 136 112L142 128Q114 152 86 128Z', Z6.teal) +
    path('M120 134L138 130L146 178L128 184Z', dark(Z6.teal, 0.12)) +
    line('M92 124Q114 142 136 122', light(Z6.teal, 0.45), 3) +
    // The tablet with a sound wave.
    g(
      rect(-34, -44, 68, 88, '#1C2233', 'rx="8"') +
        rect(-28, -37, 56, 74, '#DDF3F1', 'rx="3"') +
        [-20, -12, -4, 4, 12, 20]
          .map((x, i) =>
            line(
              `M${x} ${-14 - [6, 14, 20, 10, 16, 5][i]}V${-14 + [6, 14, 20, 10, 16, 5][i]}`,
              Z6.teal,
              4,
            ),
          )
          .join('') +
        rect(-22, 14, 44, 5, '#9DB4BE') +
        rect(-22, 24, 30, 5, '#9DB4BE'),
      'transform="translate(182 222) rotate(12)"',
    ) +
    hand(160, 236, skin) +
    // One hand says welcome.
    limb('M66 146Q30 176 38 210', jacket, 26) +
    limb('M38 212Q36 224 34 232', skin, 13) +
    ell(33, 240, 10, 12, skin) +
    line('M26 244l-6 12M31 249l-3 14M37 249l1 14M42 244l7 10', skin, 5) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 124,
      rx: 31,
      ry: 36,
      neck: 11,
      hairBack: path(
        'M76 60Q70 22 114 22Q158 22 152 60Q160 92 150 112Q140 118 134 104H94Q88 118 78 112Q68 92 76 60Z',
        dark(hair, 0.2),
      ),
      hairFront:
        strands(
          'M80 78Q70 28 116 26Q158 28 149 78Q150 56 138 46Q112 60 92 52Q82 62 80 78Z',
          hair,
          [
            'M81 70Q82 42 110 32',
            'M96 52Q116 48 128 32',
            'M124 46Q142 48 149 68',
            'M134 34Q148 44 151 62',
          ],
          3.4,
        ) +
        path('M124 28Q108 38 96 53Q110 57 124 51Q132 42 140 34Q134 28 124 28Z', '#D7D3CC') +
        line('M126 31Q112 40 104 52M132 33Q122 42 116 53', '#A9A39A', 2),
      eyes: { gap: 12.4, brow: hair, lash: true, iris: '#3F6B66' },
      mouth: 10,
    }) +
    circle(81, 86, 4, Z6.yellow) +
    circle(147, 86, 4, Z6.yellow)
  );
}

// ---- Leo ------------------------------------------------------------------------------
function leo(face) {
  const skin = '#C98F6B';
  const hood = Z6.yellow;
  const hair = '#3A2620';
  const cx = 114;
  const coil = (x, y, s) =>
    [1, 0.78, 0.56]
      .map((k, i) =>
        ell(
          x,
          y + i * 2,
          s * k,
          s * 1.5 * k,
          'none',
          `stroke="${i % 2 ? '#3B4258' : '#1F2536'}" stroke-width="5"`,
        ),
      )
      .join('');
  return (
    shoe(94, 488, Z6.white, 48, Z6.orange) +
    shoe(144, 488, Z6.white, 48, Z6.orange) +
    line('M88 476l14 -4M138 476l14 -4', Z6.teal, 4) +
    trousers(cx, 276, 474, '#4A6A9A', { hip: 42, foot: 17 }) +
    path('M84 376l16 3l-2 14l-14 -3ZM136 392l14 -2l1 12l-13 2Z', '#DCE6F2') +
    limb('M168 152Q206 190 186 226', hood, 32) +
    torso(cx, 120, 296, hood, { shoulder: 55, waist: 49, chest: 55 }) +
    clip(
      path(torsoShape(cx, 120, 296, { shoulder: 55, waist: 49, chest: 55 }), '#000'),
      rect(50, 284, 130, 20, dark(hood, 0.2)),
    ) +
    path('M78 232H150L160 280H68Z', dark(hood, 0.1)) +
    line('M78 232L68 280M150 232L160 280M78 232H150', dark(hood, 0.36), 3) +
    // A wave of sound on the chest.
    [-30, -20, -10, 0, 10, 20, 30]
      .map((x, i) =>
        line(
          `M${cx + x} ${188 - [5, 12, 20, 9, 22, 13, 6][i]}V${188 + [5, 12, 20, 9, 22, 13, 6][i]}`,
          Z6.night,
          5,
        ),
      )
      .join('') +
    // The hood behind the neck, and its cords.
    path(
      'M78 122Q82 102 114 108Q146 102 150 122Q142 146 114 150Q86 146 78 122Z',
      dark(hood, 0.22),
    ) +
    path('M92 120Q114 142 136 120L134 132Q114 148 94 132Z', dark(hood, 0.45)) +
    line('M100 142V172M128 142V166', '#FFFFFF', 4) +
    // A cable on the shoulder, and a microphone in the hand.
    coil(62, 184, 22) +
    limb('M60 152Q24 194 46 236', hood, 32) +
    hand(56, 246, skin, 1.05) +
    g(
      rect(-6, -6, 12, 56, '#2A2F3E', 'rx="5"') +
        circle(0, -18, 17, '#8E98AB') +
        circle(4, -22, 10, '#C3CBD8') +
        line('M-15 -22H15M-16 -14H16M-6 -34V-4M6 -34V-4', '#5B6478', 2) +
        rect(-9, -6, 18, 8, Z6.orange, 'rx="3"'),
      'transform="translate(196 206) rotate(18)"',
    ) +
    hand(186, 234, skin, 1.08) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 128,
      rx: 31,
      ry: 36,
      neck: 13,
      hairBack: ell(cx, 60, 34, 32, dark(hair, 0.2)),
      beard: path(
        'M82 86Q92 100 104 96Q114 92 124 96Q136 100 146 86V112H82Z',
        mix(hair, skin, 0.62),
      ),
      hairFront:
        strands(
          'M82 66Q74 34 92 30Q96 14 118 18Q144 12 148 36Q156 48 146 68Q146 52 134 48Q112 52 98 46Q86 52 82 66Z',
          hair,
          [
            'M84 58Q88 36 108 24',
            'M98 46Q106 28 126 20',
            'M116 46Q126 28 142 28',
            'M130 46Q142 40 148 44',
          ],
          3.6,
        ) + headphones(cx, 74, 31, 36, Z6.orange),
      eyes: { gap: 12.8, brow: hair, iris: '#4A3020' },
      mouth: 10,
    }) +
    circle(144, 98, 2.6, Z6.concrete)
  );
}

// ---- The guests on the line ----------------------------------------------------------------
const bust = (cx, colour, collar) =>
  torso(cx, 120, 300, colour, { shoulder: 52, waist: 44 }) + collar;

/** Sofía, a journalist in Mexico City. */
function sofia(face) {
  const skin = '#C58E68';
  const hair = '#2A1D1C';
  const cx = 114;
  return (
    bust(
      cx,
      Z6.pink,
      path('M92 118L114 170L136 118Z', '#FBF7EF') +
        path('M92 118L78 156L114 190L150 156L136 118L114 172Z', dark(Z6.pink, 0.15)),
    ) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 128,
      rx: 30,
      ry: 36,
      neck: 11,
      hairBack: path(
        'M78 58Q58 120 74 186Q88 194 96 180L98 108H130L132 180Q140 194 154 186Q170 120 150 58Z',
        hair,
      ),
      hairFront: strands(
        'M82 80Q72 30 114 28Q156 30 147 80Q146 58 114 42Q84 58 82 80Z',
        hair,
        [
          'M84 72Q86 46 112 34',
          'M94 56Q104 44 113 36',
          'M144 72Q142 46 116 34',
          'M134 56Q124 44 115 36',
        ],
        3,
      ),
      eyes: { gap: 12, brow: hair, lash: true, iris: '#3B2418' },
      mouth: 10,
    }) +
    [83, 145].map((x) => circle(x, 90, 4, Z6.teal) + path(`M${x} 94l5 12h-10Z`, Z6.yellow)).join('')
  );
}

/** Mateo, an economist in Buenos Aires. */
function mateo(face) {
  const skin = '#E3B794';
  const hair = '#8A5A34';
  const cx = 114;
  return (
    bust(
      cx,
      '#4E6B62',
      path('M92 118L114 176L136 118Z', '#DCE9F5') +
        path('M92 118L80 154L112 186L114 172ZM136 118L148 154L116 186L114 172Z', '#3D564E') +
        path('M108 134h12l-2 10l5 34l-9 10l-9 -10l5 -34Z', Z6.orange),
    ) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 128,
      rx: 31,
      ry: 37,
      neck: 13,
      hairBack: ell(cx, 60, 33, 32, dark(hair, 0.2)),
      beard: path('M80 74Q88 94 102 90Q114 85 126 90Q140 94 148 74V116H80Z', hair),
      hairFront: strands(
        'M82 68Q76 26 112 26Q154 22 147 68Q144 52 138 46Q118 50 100 40Q86 50 82 68Z',
        hair,
        [
          'M84 60Q86 38 108 30',
          'M100 40Q116 36 130 30',
          'M112 44Q132 42 142 34',
          'M128 47Q142 48 147 60',
        ],
        3.4,
      ),
      eyes: { gap: 12.6, brow: dark(hair, 0.3), iris: '#5B7F8E', glasses: '#2A2F3E' },
      mouth: 10,
    })
  );
}

/** Valentina, an environmental scientist in Bogotá. */
function valentina(face) {
  const skin = '#A9704C';
  const hair = '#3B2219';
  const cx = 114;
  const r = rng('valentina');
  const list = Array.from({ length: 26 }, (_, i) => {
    const a = Math.PI * (0.86 + (i / 25) * 1.28);
    return [
      cx + Math.cos(a) * r.range(34, 46),
      66 + Math.sin(a) * r.range(34, 44),
      r.range(10, 14),
    ];
  });
  return (
    bust(cx, '#3E8E5A', path('M94 118Q114 146 134 118L140 132Q114 162 88 132Z', '#F4EFD8')) +
    leaves(r, 150, 186, 13, 10, 9, 8, '#A9C26A') +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 128,
      rx: 30,
      ry: 35,
      neck: 11,
      cheeks: '#C2553F',
      hairBack: curls(
        list.concat([
          [72, 92, 13],
          [156, 92, 13],
          [74, 106, 11],
          [154, 106, 11],
        ]),
        hair,
      ),
      hairFront:
        curls(
          [
            [90, 46, 10],
            [102, 39, 11],
            [116, 37, 11],
            [130, 41, 11],
            [141, 50, 9],
          ],
          hair,
        ) + line('M80 56Q114 26 148 56', Z6.yellow, 6),
      eyes: { gap: 12, brow: hair, lash: true, iris: '#3B2418' },
      mouth: 10.5,
    })
  );
}

/** Yolanda, a radio presenter in San Juan. */
function yolanda(face) {
  const skin = '#7E4F36';
  const wrap = Z6.orange;
  const cx = 114;
  return (
    bust(
      cx,
      Z6.teal,
      path('M90 118Q114 158 138 118L146 130Q114 178 82 130Z', skin) +
        [94, 101, 108, 115, 122, 129, 135]
          .map((x, i) =>
            circle(x, 140 + (3 - Math.abs(i - 3)) * 5, 4.6, i % 2 ? Z6.yellow : Z6.pink),
          )
          .join(''),
    ) +
    head({
      cx,
      cy: 76,
      skin,
      face,
      neckTo: 130,
      rx: 31,
      ry: 36,
      neck: 12,
      cheeks: '#B2453A',
      hairBack: ell(cx, 70, 35, 34, '#1E1412'),
      hairFront:
        path('M80 70Q70 28 114 26Q158 28 148 70Q132 48 114 50Q96 48 80 70Z', wrap) +
        path('M104 34Q88 4 106 2Q118 4 116 26Q124 2 138 8Q148 18 124 36Z', light(wrap, 0.2)) +
        line('M82 62Q96 40 146 50M80 54Q100 32 140 38M112 28Q116 14 110 6', dark(wrap, 0.3), 3) +
        line('M88 54Q112 40 146 60', Z6.yellow, 3.4) +
        headphones(cx, 78, 31, 34, Z6.pink),
      eyes: { gap: 12.4, brow: '#1E1412', lash: true, iris: '#2E1A10' },
      mouth: 11.5,
    }) +
    [80, 148]
      .map((x) => circle(x, 112, 9, 'none', `stroke="${Z6.yellow}" stroke-width="3.6"`))
      .join('')
  );
}

const CAST = { marta, leo, sofia, mateo, valentina, yolanda };

export const zone6People = ['marta', 'leo'].flatMap((name) =>
  FACES.map((face) => ({
    file: `art/zone6/ch_${name}_${face}.webp`,
    width: 230,
    height: 490,
    scale: 2,
    style: 'poster',
    draw: () => svg(230, 490, CAST[name](face)),
  })),
);

export const zone6Person = (name, face = 'rest') => CAST[name](face);
export const ZONE6_NAMES = Object.keys(CAST);
