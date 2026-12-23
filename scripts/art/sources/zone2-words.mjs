/** The pictures of the Zone 2 words. Same frame as the Zone 1 words: 320 × 220. No text inside. */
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
  leaves,
  light,
  lin,
  line,
  mix,
  path,
  patches,
  pool,
  rect,
  rng,
  svg,
  tree,
} from '../lib.mjs';
import { head, limb, strands, torso } from './characters.mjs';
import {
  arrow,
  gable,
  hills,
  leonCathedral,
  palace,
  range,
  stone,
  tallHouse,
  waymark,
  way,
} from './zone2.mjs';
import { Z2, scallop, zone2Person } from './zone2-people.mjs';

const W = 320;
const H = 220;
const SKIN = '#D3A07B';
const spot = (colour, a = 0.5) => ell(160, 116, 150, 100, colour, `opacity="${a}"`);

/** A small landscape on a card with round corners. */
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
const view = (body, top = '#7FB2D6', low = '#FBEBCB') => {
  const [d, f] = lin([
    [0, top],
    [0.75, low],
    [1, low],
  ]);
  return (
    rect(10, 11, 306, 206, C.shadow, 'rx="22" opacity="0.28"') +
    d +
    clip(CARD, rect(0, 0, W, H, f) + body)
  );
};
/** A part of a full scene, made small. (x, y) = the middle, k = scale. */
const piece = (x, y, k, body) =>
  g(body, `transform="translate(160 110) scale(${k}) translate(${-x} ${-y})"`);
const field = (y, c = Z2.moss) => {
  const [d, f] = lin([
    [0, light(c, 0.25)],
    [1, dark(c, 0.2)],
  ]);
  return d + path(`M0 ${y}Q90 ${y - 14} 170 ${y}T320 ${y - 4}V220H0Z`, f);
};
const sun = (x, y, s) =>
  pool(x, y, s * 3, s * 3, '#FFE39A', 0.8) +
  Array.from(
    { length: 12 },
    (_, i) =>
      `<path d="M0 ${-s * 1.28}V${-s * (i % 2 ? 1.6 : 1.8)}" stroke="#F2B233" stroke-width="${s * 0.16}" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${i * 30})"/>`,
  ).join('') +
  circle(x, y, s, '#F5B93A') +
  circle(x + s * 0.12, y - s * 0.12, s * 0.8, '#FFD766') +
  circle(x + s * 0.3, y - s * 0.34, s * 0.3, '#FFF1B8');

const puff = (x, y, s, c = '#FFFFFF') => {
  const low = dark(c, 0.22);
  const balls = [
    [-0.9, 0.1, 0.5],
    [-0.35, -0.3, 0.66],
    [0.35, -0.2, 0.6],
    [0.9, 0.14, 0.46],
    [0, 0.16, 0.6],
  ];
  return (
    balls.map(([a, b, r]) => circle(x + a * s, y + b * s + s * 0.1, r * s, low)).join('') +
    rect(x - s * 1.1, y + s * 0.12, s * 2.2, s * 0.56, low, `rx="${s * 0.28}"`) +
    balls
      .map(([a, b, r]) => circle(x + a * s + s * 0.05, y + b * s - s * 0.03, r * s * 0.88, c))
      .join('') +
    balls
      .slice(1, 3)
      .map(([a, b, r]) =>
        circle(
          x + a * s + s * 0.16,
          y + b * s - s * 0.2,
          r * s * 0.44,
          light(c, 0.6),
          'opacity="0.8"',
        ),
      )
      .join('')
  );
};

/** Head and shoulders with a face. */
const bust = (
  face,
  { hair = '#3A261B', top = '#2F6F9A', bg = '#F3D9A4', extra = '', over = '', eyes = {} } = {},
) =>
  spot(bg, 0.7) +
  clip(
    rect(0, 0, W, 214, '#000'),
    at(
      160,
      92,
      torso(0, 47, 210, top, { shoulder: 56, waist: 52 }) +
        extra +
        head({
          cx: 0,
          cy: 0,
          skin: SKIN,
          face,
          neckTo: 58,
          rx: 32,
          ry: 37,
          hairBack: ell(0, -12, 35, 31, dark(hair, 0.2)),
          hairFront: strands(
            'M-34 -4Q-42 -38 -16 -44Q-8 -56 10 -48Q36 -50 36 -22Q38 -12 34 -2Q30 -18 20 -24Q12 -16 -4 -22Q-14 -14 -26 -18Q-32 -14 -34 -4Z',
            hair,
            [
              'M-32 -10Q-26 -34 0 -44',
              'M-26 -18Q-16 -38 10 -46',
              'M-14 -18Q-4 -36 26 -42',
              'M-4 -22Q12 -40 34 -26',
              'M12 -20Q26 -30 35 -10',
            ],
            3.2,
          ),
          eyes: { gap: 12.8, brow: hair, ...eyes },
          mouth: 10,
        }) +
        over,
      1.3,
    ),
  );

const sign = (turn) => {
  const [d, f] = lin([
    [0, '#3E6FB5'],
    [1, '#264C8C'],
  ]);
  return (
    spot('#DDE7E4', 0.8) +
    contact(160, 208, 46, 6) +
    rect(153, 120, 14, 90, '#9BA3AE', 'rx="3"') +
    rect(153, 120, 5, 90, '#C6CCD4') +
    d +
    rect(88, 14, 148, 148, dark('#264C8C', 0.3), 'rx="20"') +
    rect(85, 10, 148, 148, f, 'rx="20"') +
    rect(93, 18, 132, 132, 'none', 'rx="14" stroke="#F6EFE2" stroke-width="5"') +
    g(
      line('M-44 0H38M8 -32L42 0L8 32', '#FFFDF6', 17),
      `transform="translate(159 84) rotate(${turn})"`,
    )
  );
};

const thermometer = (level, colour) =>
  rect(140, 20, 40, 140, dark('#EDE6D6', 0.3), 'rx="20" transform="translate(3 4)" opacity="0.5"') +
  circle(160, 172, 34, '#F8F3E6') +
  rect(140, 18, 40, 150, '#F8F3E6', 'rx="20"') +
  circle(160, 172, 25, colour) +
  rect(152, 158 - level, 16, level + 14, colour, 'rx="8"') +
  circle(168, 163, 7, '#FFFFFF', 'opacity="0.6"') +
  [40, 60, 80, 100, 120].map((y) => line(`M184 ${y}h${y % 40 ? 9 : 15}`, '#8F9AA8', 4)).join('');

const flake = (x, y, s) =>
  [0, 60, 120]
    .map((a) =>
      g(
        line(
          `M0 ${-s}V${s}M${-s * 0.3} ${-s * 0.86}L0 ${-s * 0.56}L${s * 0.3} ${-s * 0.86}M${-s * 0.3} ${s * 0.86}L0 ${s * 0.56}L${s * 0.3} ${s * 0.86}`,
          '#5E9AD0',
          s * 0.15,
        ),
        `transform="translate(${x} ${y}) rotate(${a})"`,
      ),
    )
    .join('');

/** The other way to show a body part: the person in pale colour, the part in full colour. */
const glowing = (x, y, rx, ry) => pool(x, y, rx, ry, '#FFD35A', 0.95);

const mosaicTile = (r, x, y, w, h, colours, count = 26) => {
  // Broken pieces: rows of uneven four-sided shapes with light joints.
  let out = rect(x, y, w, h, '#F3EDE0');
  const cols = Math.round(Math.sqrt((count * w) / h));
  const rows = Math.round(count / cols);
  const px = [];
  for (let i = 0; i <= rows; i += 1)
    px.push(
      Array.from({ length: cols + 1 }, (_, k) => [
        x + (k * w) / cols + (k && k < cols ? r.range(-0.26, 0.26) * (w / cols) : 0),
        y + (i * h) / rows + (i && i < rows ? r.range(-0.26, 0.26) * (h / rows) : 0),
      ]),
    );
  for (let i = 0; i < rows; i += 1)
    for (let k = 0; k < cols; k += 1) {
      const q = [px[i][k], px[i][k + 1], px[i + 1][k + 1], px[i + 1][k]];
      const cx = q.reduce((a, p) => a + p[0], 0) / 4;
      const cy = q.reduce((a, p) => a + p[1], 0) / 4;
      const c = colours(cx, cy, r);
      const s = q.map(
        ([a, b]) => `${(cx + (a - cx) * 0.9).toFixed(1)} ${(cy + (b - cy) * 0.88).toFixed(1)}`,
      );
      out +=
        path(`M${s.join('L')}Z`, c) +
        path(
          `M${s[0]}L${s[1]}L${cx.toFixed(1)} ${cy.toFixed(1)}Z`,
          light(c, 0.35),
          'opacity="0.5"',
        );
    }
  return out;
};

const shape = (d, colour) =>
  spot('#F3E3BE', 0.8) +
  g(path(d, dark(colour, 0.4)), 'transform="translate(5 6)" opacity="0.5"') +
  path(d, colour) +
  clip(path(d, '#000'), path('M60 0H190L90 220H40Z', '#FFFFFF', 'opacity="0.18"')) +
  path(d, 'none', `stroke="${light(colour, 0.4)}" stroke-width="5" stroke-linejoin="round"`);

const bootShape = (x, y, k, c) =>
  at(
    x,
    y,
    path('M-34 -78H8V-34Q14 -22 38 -18Q56 -14 54 0H-34Z', c) +
      path('M-34 -78H-20V0H-34Z', dark(c, 0.25)) +
      rect(-38, -88, 50, 16, light(c, 0.35), 'rx="7"') +
      path('M-38 -4H57Q58 12 50 12H-34Q-40 12 -38 -4Z', '#3A2A20') +
      line('M-8 -64L10 -58M-8 -52L10 -46M-8 -40L14 -32M10 -64L-8 -52M10 -52L-8 -40', '#F0DDB4', 4),
    k,
  );

export const hearts = (x, y, s, c) =>
  path(
    `M${x} ${y + s}C${x - s * 1.7} ${y - s * 0.2} ${x - s * 0.8} ${y - s * 1.2} ${x} ${y - s * 0.4}C${x + s * 0.8} ${y - s * 1.2} ${x + s * 1.7} ${y - s * 0.2} ${x} ${y + s}Z`,
    c,
  );

const openHand = (x, y, k, turn = 0, skin = SKIN) => {
  const fingers = [
    [-27, -44, -14, 46],
    [-9, -56, -4, 56],
    [10, -56, 5, 53],
    [27, -44, 14, 42],
  ];
  const f = (w, c, dx = 0) =>
    fingers
      .map(([fx, fy, a, len]) => {
        const t = (a * Math.PI) / 180;
        return line(
          `M${fx * 0.9 + dx} -8L${(fx + Math.sin(t) * (len - 20) + dx).toFixed(1)} ${(fy - Math.cos(t) * (len - 20)).toFixed(1)}`,
          c,
          w,
        );
      })
      .join('') + line(`M${-26 + dx} 18Q${-50 + dx} 6 ${-58 + dx} -20`, c, w * 1.08);
  return g(
    rect(-23, 24, 46, 74, dark(skin, 0.18), 'rx="14"') +
      rect(-17, 24, 40, 74, skin, 'rx="14"') +
      f(20, dark(skin, 0.26)) +
      rect(-37, -22, 74, 70, dark(skin, 0.26), 'rx="28"') +
      f(16, skin, 1) +
      rect(-33, -20, 69, 65, skin, 'rx="26"') +
      f(5, light(skin, 0.35), 4) +
      line(
        'M-22 10Q-4 -4 26 -8M-20 20Q0 10 26 12M-22 6Q-12 24 -14 40',
        dark(skin, 0.3),
        2.6,
        'opacity="0.7"',
      ),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );
};

const bigEye = (x, y, s, iris = '#5B7A46') =>
  path(
    `M${x - s} ${y}Q${x} ${y - s * 0.92} ${x + s} ${y}Q${x} ${y + s * 0.78} ${x - s} ${y}Z`,
    '#FFFDF6',
  ) +
  clip(
    path(
      `M${x - s} ${y}Q${x} ${y - s * 0.92} ${x + s} ${y}Q${x} ${y + s * 0.78} ${x - s} ${y}Z`,
      '#000',
    ),
    circle(x, y - s * 0.02, s * 0.42, dark(iris, 0.35)) +
      circle(x, y - s * 0.02, s * 0.36, iris) +
      Array.from(
        { length: 18 },
        (_, i) =>
          `<path d="M0 ${-s * 0.18}V${-s * 0.34}" stroke="${light(iris, 0.5)}" stroke-width="${s * 0.03}" opacity="0.7" transform="translate(${x} ${y}) rotate(${i * 20})"/>`,
      ).join('') +
      circle(x, y - s * 0.02, s * 0.18, '#1B1412') +
      circle(x + s * 0.15, y - s * 0.17, s * 0.1, '#FFFFFF') +
      path(
        `M${x - s} ${y - s * 0.7}H${x + s}V${y - s * 0.32}Q${x} ${y - s * 0.62} ${x - s} ${y - s * 0.1}Z`,
        C.shadowDeep,
        'opacity="0.2"',
      ),
  ) +
  line(`M${x - s} ${y}Q${x} ${y - s * 0.94} ${x + s} ${y}`, '#3A2620', s * 0.09) +
  line(
    `M${x - s * 0.96} ${y + s * 0.03}Q${x} ${y + s * 0.8} ${x + s * 0.96} ${y + s * 0.03}`,
    '#8A5F48',
    s * 0.04,
  ) +
  [-0.8, -0.5, -0.17, 0.17, 0.5, 0.8]
    .map((k) =>
      line(
        `M${x + k * s} ${y - s * 0.47 * (1 - k * k) - s * 0.05}q${k * s * 0.12} ${-s * 0.1} ${k * s * 0.2} ${-s * 0.22}`,
        '#3A2620',
        s * 0.05,
      ),
    )
    .join('') +
  line(
    `M${x - s * 0.9} ${y - s * 0.72}Q${x} ${y - s * 1.22} ${x + s * 0.95} ${y - s * 0.66}`,
    '#4A3226',
    s * 0.13,
  );

const skinCard = (body) => {
  const [d, f] = lin(
    [
      [0, dark(SKIN, 0.12)],
      [0.6, SKIN],
      [1, light(SKIN, 0.3)],
    ],
    [0, 0, 1, 0.2],
  );
  return (
    d +
    rect(10, 11, 306, 206, C.shadow, 'rx="22" opacity="0.28"') +
    clip(CARD, rect(0, 0, W, H, f) + body)
  );
};

const things = {
  // ---- The way ----
  camino: () => {
    const r = rng('camino');
    return view(
      piece(
        960,
        420,
        0.4,
        hills(r, 330, 50, '#7BA06A', { trees: 24 }) +
          hills(r, 450, 30, '#5F8E4B', { trees: 10, depth: 260 }) +
          way(r, [1080, 440, 26], [840, 760, 420], -140),
      ) + waymark(r, 236, 202, 0.72),
    );
  },
  peregrino: () =>
    spot('#CFE0D2', 0.9) + clip(rect(0, 0, W, 214, '#000'), at(18, -14, zone2Person('iker'), 1.24)),
  peregrina: () => {
    const hair = '#9A5B2E';
    return bust('happy', {
      hair,
      top: '#5E8C4A',
      bg: '#F0D2B8',
      eyes: { lash: true },
      extra:
        rect(38, 24, 34, 120, Z2.red, 'rx="12"') +
        line('M-30 62Q-36 110 -34 200M30 62Q36 110 34 200', dark(Z2.red, 0.2), 11) +
        scallop(0, 82, 25),
      over:
        strands(
          'M-34 -10Q-52 30 -44 66Q-32 74 -26 60Q-36 34 -30 0Z',
          hair,
          ['M-34 0Q-46 34 -36 66', 'M-32 10Q-40 40 -30 62'],
          3,
        ) +
        strands(
          'M34 -10Q52 30 44 66Q32 74 26 60Q36 34 30 0Z',
          hair,
          ['M34 0Q46 34 36 66', 'M32 10Q40 40 30 62'],
          3,
        ) +
        path('M-37 -20Q-34 -56 2 -56Q38 -54 38 -20Q0 -34 -37 -20Z', '#E8C34E') +
        path('M-40 -18Q0 -36 58 -16Q30 -14 0 -20Q-24 -18 -40 -18Z', dark('#E8C34E', 0.2)),
    });
  },
  albergue: () => {
    const r = rng('albergue-w');
    return view(
      piece(
        960,
        330,
        0.3,
        range(
          r,
          [
            [300, 60],
            [760, 10],
            [1240, 50],
            [1660, 20],
          ],
          520,
          '#7E98AE',
          { snow: 90 },
        ),
      ) +
        field(158) +
        piece(
          590,
          420,
          0.36,
          stone(r, 330, 380, 520, 260, '#B9B2A5', { size: 30 }) +
            gable(r, 330, 220, 520, 164, { size: 26, slope: 80 }) +
            [390, 730]
              .map(
                (x) =>
                  rect(x - 10, 440, 80, 92, C.stone, 'rx="4"') +
                  rect(x, 450, 60, 72, '#FFD98A') +
                  line(`M${x + 30} 450v72M${x} 486h60`, C.wood, 8),
              )
              .join('') +
            path('M524 642V520Q524 460 590 460Q656 460 656 520V642Z', light(C.stone, 0.4)) +
            path('M540 642V522Q540 476 590 476Q640 476 640 522V642Z', '#6B4128') +
            circle(622, 566, 6, C.gold) +
            scallop(590, 388, 50),
        ),
    );
  },
  mochila: () => {
    const c = Z2.red;
    const [d, f] = lin(
      [
        [0, dark(c, 0.34)],
        [0.6, c],
        [1, light(c, 0.28)],
      ],
      [0, 0, 1, 0],
    );
    return (
      spot('#DCE6D2', 0.9) +
      contact(160, 208, 82, 8) +
      d +
      path(
        'M100 70Q70 90 78 176',
        'none',
        `stroke="${dark(c, 0.4)}" stroke-width="13" stroke-linecap="round"`,
      ) +
      path(
        'M220 70Q250 90 242 176',
        'none',
        `stroke="${dark(c, 0.2)}" stroke-width="13" stroke-linecap="round"`,
      ) +
      rect(92, 14, 136, 32, '#6F8F5A', 'rx="16"') +
      rect(96, 16, 120, 13, light('#6F8F5A', 0.3), 'rx="7"') +
      circle(220, 30, 13, light('#6F8F5A', 0.4)) +
      line('M220 22a8 8 0 1 1 -7 9a4 4 0 0 1 8 -1', dark('#6F8F5A', 0.3), 2.6) +
      rect(94, 42, 132, 164, f, 'rx="34"') +
      path('M94 84Q94 42 128 42H192Q226 42 226 84Q226 106 160 108Q94 106 94 84Z', light(c, 0.12)) +
      line('M96 90Q100 106 160 108Q220 106 224 90', dark(c, 0.45), 3) +
      line('M124 14V46M196 14V46M124 96V124M196 96V124', '#3B2A26', 8) +
      rect(116, 118, 17, 13, '#D9C9A2', 'rx="3"') +
      rect(188, 118, 17, 13, '#D9C9A2', 'rx="3"') +
      rect(112, 140, 96, 54, light(c, 0.06), 'rx="14"') +
      line('M116 154H204', dark(c, 0.5), 3.4) +
      scallop(160, 60, 33)
    );
  },
  concha: () =>
    spot('#C9DCE0', 0.9) + contact(160, 200, 96, 9) + scallop(160, 24, 152, { cross: true }),
  etapa: () => {
    const r = rng('etapa');
    return (
      rect(26, 28, 272, 172, C.shadow, 'rx="6" opacity="0.3"') +
      path('M22 26L108 16L206 28L298 14V186L206 200L108 188L22 198Z', '#F4E6C2') +
      path('M108 16L206 28V200L108 188Z', '#E9D7AB') +
      path('M44 74l18 -30l12 18l10 -14l20 28Z', '#9CB08A') +
      path(
        'M214 168q20 -18 40 0t40 -4',
        'none',
        'stroke="#7FB0C6" stroke-width="7" stroke-linecap="round"',
      ) +
      Array.from({ length: 6 }, () =>
        leaves(r, r.range(130, 200), r.range(50, 86), 11, 8, 8, 5, '#7A9A5A'),
      ).join('') +
      line('M58 152Q96 100 140 132T218 104T268 62', Z2.red, 7, 'stroke-dasharray="1 15"') +
      circle(58, 152, 13, '#FFFDF4') +
      circle(58, 152, 9, Z2.blue) +
      line('M268 64V16', C.wood, 6) +
      path('M270 14L304 26L270 40Z', Z2.red) +
      circle(268, 66, 9, Z2.red)
    );
  },
  montana: () => {
    const r = rng('montana');
    return view(
      piece(
        960,
        340,
        0.31,
        range(
          r,
          [
            [560, 180],
            [920, -20],
            [1300, 130],
            [1640, 60],
          ],
          660,
          '#7E98AE',
          { snow: 170 },
        ),
      ) + field(182),
    );
  },
  // ---- Directions ----
  flecha: () => {
    const r = rng('flecha');
    return (
      rect(10, 11, 306, 206, C.shadow, 'rx="22" opacity="0.28"') +
      clip(CARD, stone(r, 0, 0, W, H, '#BDB3A2', { size: 42 })) +
      arrow(150, 112, 92)
    );
  },
  derecha: () => sign(0),
  izquierda: () => sign(180),
  recto: () => sign(-90),
  gira: () =>
    spot('#F2E2B6', 0.9) +
    line(
      'M96 196V120Q96 62 160 62H214',
      dark('#F2BE22', 0.35),
      32,
      'transform="translate(4 5)" opacity="0.4"',
    ) +
    line('M96 196V120Q96 62 160 62H214M188 22L232 62L188 102', '#F2BE22', 28) +
    line('M90 192V118Q92 56 158 54H200', '#FFE48A', 6, 'opacity="0.9"'),
  para: () => {
    const oct = Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) * Math.PI) / 4;
      return `${(160 + Math.cos(a) * 104).toFixed(1)} ${(110 + Math.sin(a) * 104).toFixed(1)}`;
    }).join('L');
    return (
      path(`M${oct}Z`, dark(Z2.red, 0.4), 'transform="translate(5 6)" opacity="0.4"') +
      path(`M${oct}Z`, '#C4322F') +
      path(
        `M${oct}Z`,
        'none',
        'stroke="#FFF6E6" stroke-width="7" transform="translate(160 110) scale(0.9) translate(-160 -110)"',
      ) +
      openHand(163, 126, 0.86)
    );
  },
  puente: () => {
    const r = rng('puente');
    const hole = (cx, w, h) =>
      `M${cx - w} 190V${190 - h * 0.4}Q${cx - w} ${190 - h} ${cx} ${190 - h}Q${cx + w} ${190 - h} ${cx + w} ${190 - h * 0.4}V190Z`;
    return view(
      piece(960, 400, 0.4, hills(r, 330, 50, '#7BA06A', { trees: 24, depth: 300 })) +
        rect(0, 150, W, 80, '#5E9AA8') +
        [160, 174, 188, 204]
          .map((y, i) => ell(60 + i * 66, y, 46, 2.6, '#DDF0EF', 'opacity="0.7"'))
          .join('') +
        clip(
          `<path clip-rule="evenodd" d="M0 112Q160 40 320 112V190H0Z${hole(76, 36, 60)}${hole(160, 42, 88)}${hole(244, 36, 60)}"/>`,
          stone(r, 0, 50, W, 150, '#C9B48E', { size: 17, eave: 0 }),
        ) +
        line('M0 108Q160 36 320 108', light('#C9B48E', 0.35), 9),
    );
  },
  calle: () => {
    const r = rng('calle');
    let road = path('M132 128H188L300 220H20Z', '#C2B4A0');
    for (let i = 0; i < 7; i += 1) {
      const y = 130 + i * i * 2.4;
      road += line(
        `M${130 - (y - 128) * 1.2} ${y}H${190 + (y - 128) * 1.2}`,
        '#9C8F7C',
        2.4,
        'opacity="0.7"',
      );
    }
    return view(
      road +
        g(
          tallHouse(r, 0, 230, 60, '#D9A26B', { ground: 640, shut: '#4E7A5C' }),
          'transform="translate(-30 -20) scale(0.4)"',
        ) +
        g(
          tallHouse(r, 0, 170, 60, '#E6C98F', { ground: 560, shut: '#3E6C86' }),
          'transform="translate(60 6) scale(0.3)"',
        ) +
        g(
          tallHouse(r, 0, 230, 60, '#C96F52', { ground: 640, shut: '#EADFC8' }),
          'transform="translate(258 -20) scale(0.4)"',
        ) +
        g(
          tallHouse(r, 0, 170, 60, '#E8D3A2', { ground: 560, shut: '#8A3A2C' }),
          'transform="translate(206 6) scale(0.3)"',
        ),
    );
  },
  rio: () => {
    const r = rng('rio');
    return view(
      piece(960, 400, 0.4, hills(r, 330, 50, '#7BA06A', { trees: 30, depth: 300 })) +
        field(120, '#6E9850') +
        path(
          'M182 112C240 128 80 140 116 166C140 184 90 200 40 224H290C300 190 232 180 222 158C214 140 270 126 206 112Z',
          '#4F8FA6',
        ) +
        path(
          'M188 114C240 128 100 142 134 166C158 184 120 200 90 224H200C230 200 190 180 176 158C168 142 250 128 200 114Z',
          '#8CC3CE',
          'opacity="0.7"',
        ) +
        line('M120 206h40M190 196h36M150 178h26M168 144h22M80 214h20', '#F1FAF9', 3.4) +
        [
          [52, 160],
          [270, 150],
          [30, 190],
          [292, 184],
        ]
          .map(([x, y]) => leaves(r, x, y, 26, 16, 26, 7, '#4F7F45'))
          .join(''),
    );
  },
  // ---- The weather ----
  'hace-sol': () => view(sun(160, 84, 40) + field(176, '#DDB352'), '#5FA8DC', '#CFE8F2'),
  'hace-calor': () =>
    spot('#FBD9A2', 1) +
    sun(74, 60, 24) +
    thermometer(118, '#D8412F') +
    line('M236 60q12 14 0 28t0 28M262 60q12 14 0 28t0 28', '#E58A3C', 6),
  'hace-frio': () =>
    spot('#D3E6F4', 1) +
    thermometer(22, '#4A86C4') +
    flake(70, 70, 34) +
    flake(256, 58, 26) +
    flake(248, 150, 34) +
    flake(84, 160, 20),
  'hace-viento': () => {
    const r = rng('viento');
    return view(
      field(178) +
        g(tree(r, 0, 0, 122), 'transform="translate(120 188) skewX(-20)"') +
        line(
          'M40 60H210q22 0 22 -16t-18 -14t-10 14M20 92H262q24 0 24 18t-20 16t-10 -14M60 124H190',
          '#FFFFFF',
          7,
          'opacity="0.95"',
        ) +
        [
          [230, 84],
          [262, 146],
          [206, 154],
          [284, 70],
        ]
          .map(([x, y], i) =>
            ell(
              x,
              y,
              9,
              4.6,
              i % 2 ? '#7A8450' : '#C9A03C',
              `transform="rotate(${i * 40 - 20} ${x} ${y})"`,
            ),
          )
          .join(''),
      '#8FB4C8',
      '#E4EDE8',
    );
  },
  llueve: () => {
    const r = rng('llueve');
    return view(
      field(188, '#5F8E4B') +
        Array.from({ length: 34 }, () => {
          const x = r.range(40, 300);
          const y = r.range(96, 190);
          return line(`M${x.toFixed(0)} ${y.toFixed(0)}l-6 17`, '#4F86B8', 4);
        }).join('') +
        puff(160, 66, 62, '#A9B4C4') +
        ell(110, 204, 40, 5, '#BFD9E6') +
        ell(224, 208, 30, 4, '#BFD9E6'),
      '#7D8FA6',
      '#CBD6DC',
    );
  },
  nublado: () =>
    view(
      field(186) +
        sun(232, 50, 22) +
        puff(208, 82, 44, '#D6DCE4') +
        puff(112, 92, 56, '#BCC6D2') +
        puff(196, 130, 34, '#E6EAEE'),
      '#92A9BE',
      '#DDE5E8',
    ),
  niebla: () => {
    const r = rng('niebla');
    const pale = (x, y, s, t) =>
      g(
        tree(r, x, y, s, {
          base: mix('#6F8468', '#D5DCD9', t),
          trunk: mix('#6B5A4C', '#D5DCD9', t),
        }),
        `opacity="${1 - t * 0.5}"`,
      );
    return view(
      field(170, '#93A58A') +
        pale(230, 170, 90, 0.7) +
        pale(130, 178, 110, 0.4) +
        blur(
          9,
          [96, 128, 156, 186]
            .map((y, i) => ell(80 + i * 60, y, 150, 13, '#F4F7F5', 'opacity="0.8"'))
            .join(''),
        ) +
        blur(5, ell(110, 150, 120, 9, '#FFFFFF', 'opacity="0.8"')),
      '#C3CDD0',
      '#E6EAE6',
    );
  },
  cielo: () => {
    const r = rng('cielo');
    return view(
      cloud(r, 110, 90, 170, { top: '#FFFFFF', bottom: '#C4D8EA' }) +
        cloud(r, 240, 140, 130, { top: '#FFFFFF', bottom: '#C4D8EA' }) +
        line('M206 46q9 -9 16 0q8 -9 16 0M250 70q7 -7 12 0q6 -7 12 0', '#3E4C66', 4) +
        field(204),
      '#3F8FD2',
      '#CFE8F6',
    );
  },
  campo: () => {
    const r = rng('campo');
    let rows = '';
    for (let i = 0; i < 170; i += 1) {
      const y = 140 + r() ** 1.2 * 76;
      const x = r.range(0, W);
      const h = 10 + (y - 140) * 0.3;
      rows += line(
        `M${x.toFixed(0)} ${y.toFixed(0)}q0 ${(-h * 0.6).toFixed(0)} 4 ${(-h).toFixed(0)}`,
        r.pick(['#F4D98A', '#C9973A', '#EFC968']),
        2.6,
      );
    }
    return view(
      path('M0 118Q90 104 170 116T320 110V220H0Z', '#B8C07A') +
        field(134, '#DDB352') +
        rows +
        tree(r, 246, 146, 84, { base: '#66803E' }) +
        [40, 92, 150, 190].map((x, i) => circle(x, 176 + (i % 2) * 18, 5, '#C8362E')).join(''),
      '#6FB0DC',
      '#F6EBCB',
    );
  },
  sombrero: () => {
    const c = '#E3BE68';
    const [d, f] = lin(
      [
        [0, dark(c, 0.3)],
        [0.6, c],
        [1, light(c, 0.4)],
      ],
      [0, 0, 1, 0],
    );
    let weave = '';
    for (let i = 0; i < 9; i += 1)
      weave += line(
        `M${20 + i * 6} ${146 + i * 2}Q160 ${100 + i * 9} ${300 - i * 6} ${146 + i * 2}`,
        dark(c, 0.3),
        1.8,
        'opacity="0.4"',
      );
    return (
      spot('#CFE0E6', 0.8) +
      d +
      contact(160, 186, 130, 9) +
      ell(160, 152, 142, 34, dark(c, 0.22)) +
      path('M18 148Q90 108 160 112Q236 108 302 148Q240 178 160 178Q80 178 18 148Z', f) +
      weave +
      path('M92 140Q86 42 128 40Q160 56 190 38Q232 42 228 140Q160 164 92 140Z', f) +
      path('M91 116Q160 142 229 116L228 142Q160 166 92 142Z', '#8A4030') +
      line('M94 122Q160 148 227 122', light('#8A4030', 0.35), 3) +
      line('M120 48Q150 76 160 84M198 46Q186 68 172 80', dark(c, 0.35), 3, 'opacity="0.6"')
    );
  },
  // ---- The body ----
  cabeza: () => bust('rest', { bg: '#FFD982', top: '#AEB9C4' }),
  pie: () =>
    spot('#FFD982', 0.9) +
    contact(168, 192, 110, 9) +
    path(
      'M84 14H148Q144 70 156 96Q176 124 226 138Q262 150 260 174Q258 190 234 190H112Q80 190 80 160Q82 90 84 14Z',
      dark(SKIN, 0.24),
    ) +
    path(
      'M96 14H148Q144 70 156 96Q176 124 226 138Q262 150 259 172Q256 184 234 184H116Q90 184 92 156Q96 90 96 14Z',
      SKIN,
    ) +
    circle(246, 166, 17, SKIN) +
    [
      [262, 172, 8],
      [250, 180, 8],
      [237, 183, 8],
    ]
      .map(
        ([x, y, s]) =>
          circle(x, y, s, SKIN) + line(`M${x - 6} ${y - 7}q6 -4 9 3`, dark(SKIN, 0.35), 2),
      )
      .join('') +
    path('M248 154q14 0 14 12q-9 2 -14 -4Z', '#F6DCC6') +
    line('M120 150q12 -12 24 0', dark(SKIN, 0.35), 3) +
    line('M134 20Q132 76 146 104Q164 128 210 142', light(SKIN, 0.4), 7, 'opacity="0.5"'),
  pierna: () =>
    spot('#FFD982', 0.9) +
    contact(150, 208, 80, 7) +
    path(
      'M104 4H190Q190 44 172 88Q184 128 158 176H122Q112 120 124 92Q104 50 104 4Z',
      dark(SKIN, 0.22),
    ) +
    path('M114 4H190Q190 44 171 88Q183 128 156 176H130Q120 120 131 92Q114 50 114 4Z', SKIN) +
    path('M94 0H200L194 42Q148 54 98 42Z', '#2F6F9A') +
    line('M98 40Q148 52 194 40', dark('#2F6F9A', 0.4), 4) +
    line('M136 92q14 10 28 -2M140 82q10 -6 20 0', dark(SKIN, 0.3), 3) +
    line('M172 50Q166 76 160 88Q168 124 152 168', light(SKIN, 0.4), 7, 'opacity="0.5"') +
    path('M122 168H160V180Q196 186 206 200Q206 208 194 208H120Z', '#8A5A36') +
    rect(116, 160, 48, 16, '#F6EFE2', 'rx="7"') +
    rect(118, 202, 90, 8, '#3A2A20', 'rx="4"'),
  mano: () => spot('#FFD982', 0.9) + openHand(164, 126, 1.12, 4),
  brazo: () =>
    spot('#FFD982', 0.9) +
    limb('M62 158Q118 172 178 156', SKIN, 50) +
    limb('M180 154Q206 118 196 72', SKIN, 38) +
    circle(196, 46, 25, dark(SKIN, 0.22)) +
    circle(197, 45, 22, SKIN) +
    line('M184 38q14 -8 26 0M183 48q14 -7 28 0M186 57q12 -5 22 0', dark(SKIN, 0.32), 3) +
    path(
      'M176 52Q168 38 180 32',
      'none',
      `stroke="${SKIN}" stroke-width="13" stroke-linecap="round"`,
    ) +
    ell(122, 140, 38, 15, light(SKIN, 0.35), 'opacity="0.5"') +
    line('M170 142q12 4 18 -8', dark(SKIN, 0.35), 3) +
    path('M20 112Q62 108 92 132Q98 164 88 192Q50 204 20 190Z', '#2F6F9A') +
    line('M91 132Q98 164 87 192', dark('#2F6F9A', 0.4), 5),
  espalda: () => {
    const c = '#2F6F9A';
    const hair = '#3A261B';
    return (
      spot('#F3D9A4', 0.8) +
      clip(
        rect(0, 0, W, 214, '#000'),
        torso(160, 82, 240, c, { shoulder: 86, waist: 66 }) +
          limb('M82 120Q56 170 62 230', c, 42) +
          limb('M238 120Q264 170 258 230', c, 42) +
          glowing(160, 154, 66, 74) +
          line('M160 100V212', dark(c, 0.4), 4, 'opacity="0.8"') +
          line(
            'M128 118Q116 142 134 158M192 118Q204 142 186 158',
            dark(c, 0.35),
            4,
            'opacity="0.7"',
          ) +
          rect(143, 62, 34, 32, dark(SKIN, 0.1), 'rx="10"') +
          path('M136 84Q160 98 184 84L188 96Q160 110 132 96Z', light(c, 0.22)) +
          ell(120, 46, 6, 9, SKIN) +
          ell(200, 46, 6, 9, SKIN) +
          strands(
            'M122 50Q116 4 160 4Q204 4 198 50Q192 78 160 80Q128 78 122 50Z',
            hair,
            [
              'M160 14Q134 30 134 70',
              'M160 14Q150 40 152 78',
              'M160 14Q172 40 170 78',
              'M160 14Q188 30 188 68',
              'M160 14Q124 24 126 54',
              'M160 14Q198 24 195 54',
            ],
            5,
          ),
      )
    );
  },
  ojo: () => skinCard(bigEye(160, 118, 96)),
  nariz: () =>
    skinCard(
      bigEye(48, 48, 40) +
        bigEye(272, 48, 40) +
        path(
          'M142 30Q148 96 118 142Q106 176 134 178Q146 192 160 190Q174 192 186 178Q214 176 202 142Q176 96 180 30Z',
          light(SKIN, 0.2),
        ) +
        path(
          'M142 30Q148 96 118 142Q106 176 134 178Q140 150 152 130Q158 80 154 30Z',
          dark(SKIN, 0.2),
          'opacity="0.5"',
        ) +
        line(
          'M118 142Q106 176 134 178M202 142Q214 176 186 178M134 178Q146 192 160 190Q174 192 186 178',
          dark(SKIN, 0.4),
          4.4,
        ) +
        ell(140, 175, 9, 5, dark(SKIN, 0.55)) +
        ell(180, 175, 9, 5, dark(SKIN, 0.55)) +
        ell(170, 142, 14, 18, light(SKIN, 0.55), 'opacity="0.6"'),
    ),
  boca: () =>
    skinCard(
      path('M118 8Q124 26 142 24Q160 34 178 24Q196 26 202 8Z', dark(SKIN, 0.16)) +
        path(
          'M50 98Q110 52 142 66Q160 74 178 66Q210 52 270 98Q240 178 160 180Q80 178 50 98Z',
          '#B5483F',
        ) +
        path('M68 98Q160 82 252 98Q226 156 160 158Q94 156 68 98Z', '#4E1A20') +
        path('M72 98Q160 82 248 98Q240 118 226 122Q160 130 94 122Q80 118 72 98Z', '#FFFBF0') +
        line('M112 94V122M136 91V125M160 90V126M184 91V125M208 94V122', '#D9D0C0', 2.4) +
        ell(160, 152, 44, 14, '#D9706A') +
        line('M106 164Q160 180 214 164', '#E9958A', 6, 'opacity="0.8"') +
        line('M96 74Q124 62 142 72', '#E08A7E', 5, 'opacity="0.7"'),
    ),
  cansado: () =>
    bust('blink', {
      bg: '#C9D0E2',
      over:
        path('M30 -30q8 12 0 17q-8 -5 0 -17Z', '#8CC3E0') +
        line('M-20 7q7 5 13 0M7 7q7 5 13 0', '#8A5A6A', 2, 'opacity="0.6"'),
    }) +
    [
      [232, 74, 20],
      [258, 46, 15],
      [280, 24, 11],
    ]
      .map(
        ([x, y, s]) =>
          circle(x, y, s, '#FFFFFF', 'opacity="0.95"') + circle(x + 2, y - 2, s * 0.6, '#E4EAF4'),
      )
      .join(''),
  farmacia: () => {
    const cross = (s, c) =>
      path(
        `M${160 - s * 0.34} ${106 - s}h${s * 0.68}v${s * 0.66}h${s * 0.66}v${s * 0.68}h${-s * 0.66}v${s * 0.66}h${-s * 0.68}v${-s * 0.66}h${-s * 0.66}v${-s * 0.68}h${s * 0.66}Z`,
        c,
      );
    return (
      spot('#DDF0E2', 1) +
      pool(160, 106, 150, 110, '#6BE39A', 0.6) +
      g(cross(94, '#1F5A40'), 'transform="translate(4 5)"') +
      cross(94, '#1F6B48') +
      cross(84, '#2FB56A') +
      cross(66, '#BDF5D0') +
      cross(50, '#34C274')
    );
  },
  // ---- Plans ----
  manana: () => {
    return view(
      pool(160, 150, 200, 130, '#FFD98A', 0.9) +
        sun(160, 146, 38) +
        field(158) +
        line('M52 60q9 -9 16 0q8 -9 16 0M232 44q8 -8 14 0q7 -8 14 0', '#7A5F7E', 4),
      '#8FA6D0',
      '#FBC98C',
    );
  },
  caminar: () =>
    spot('#DCE6D2', 0.9) +
    line('M30 204H290', '#CDB07E', 15) +
    bootShape(100, 188, 0.98, '#8A5A36') +
    g(bootShape(0, 0, 0.98, '#A06A40'), 'transform="translate(214 166) rotate(-20)"') +
    line('M34 128H62M26 152H52M156 60H184M150 84H172', '#A9B49C', 6),
  dormir: () => {
    const r = rng('dormir');
    return view(
      circle(262, 48, 25, '#FBEFC4') +
        circle(251, 42, 22, '#26345F') +
        Array.from({ length: 18 }, () =>
          circle(r.range(16, 304), r.range(14, 96), r.range(1.4, 3), '#FFF3C8'),
        ).join('') +
        rect(28, 88, 14, 106, C.wood, 'rx="5"') +
        rect(282, 126, 14, 68, C.wood, 'rx="5"') +
        rect(34, 152, 256, 30, '#8A5E3E', 'rx="5"') +
        rect(42, 122, 88, 34, '#FFFDF4', 'rx="16"') +
        g(
          ell(94, 112, 25, 22, SKIN) +
            path('M70 108Q70 86 96 87Q114 89 116 102Q92 98 80 114Z', '#3A261B') +
            line('M98 114q5 4 10 0', '#3A2620', 3) +
            line('M106 124q5 3 9 0', '#8E3B34', 2.6),
        ) +
        path('M112 126Q150 100 196 118Q250 112 288 138V170H108Z', '#4B79B0') +
        path(
          'M112 126Q150 100 196 118Q250 112 288 138L286 146Q240 126 196 132Q150 118 112 140Z',
          light('#4B79B0', 0.35),
        ),
      '#1B2750',
      '#3E4C80',
    );
  },
  llegar: () => {
    const r = rng('llegar');
    return view(
      field(120) +
        path('M196 116H214L300 222H60Z', '#D9BC8A') +
        line('M190 124V26', C.wood, 7) +
        path('M193 24Q216 14 236 26T282 24V64Q260 74 238 64T193 66Z', '#F2BE22') +
        g(scallop(0, 0, 22), 'transform="translate(236 32)"') +
        bootShape(118, 206, 0.6, '#8A5A36') +
        bootShape(176, 196, 0.6, '#A06A40') +
        leaves(r, 40, 150, 40, 26, 40, 9, '#5B8547') +
        leaves(r, 292, 142, 34, 22, 34, 8, '#5B8547'),
    );
  },
  comer: () =>
    spot('#F6DFB4', 0.9) +
    contact(160, 126, 98, 62, 0.35) +
    circle(160, 112, 88, '#E9E3D6') +
    circle(161, 110, 85, '#FFFDF6') +
    circle(160, 111, 60, '#F0EADC') +
    circle(160, 110, 56, '#E8B545') +
    circle(162, 108, 51, '#F6CF6A') +
    patches(
      rng('tortilla'),
      112,
      60,
      98,
      98,
      ['#D9923A', '#FBE3A0', '#C97F2E'],
      34,
      [5, 13],
      [0.3, 0.6],
    ) +
    path('M160 110L216 96A57 57 0 0 1 210 138Z', '#F0EADC') +
    line('M160 110L214 96M160 110L209 138', '#C98B34', 5) +
    line('M42 34V88M30 34V64Q30 84 42 86Q54 84 54 64V34M42 86V196', '#9AA6B6', 7) +
    line('M282 110V196', '#9AA6B6', 9) +
    path('M276 116V34Q300 50 294 116Z', '#C6CED8'),
  ver: () =>
    spot('#CFE3EA', 0.9) + bigEye(86, 112, 60, '#4B7FA8') + bigEye(234, 112, 60, '#4B7FA8'),
  chocolate: () => {
    const c = '#6B3E28';
    let bar = '';
    for (let i = 0; i < 4; i += 1)
      for (let k = 0; k < 3; k += 1)
        bar +=
          rect(-78 + i * 40, -56 + k * 38, 37, 35, light(c, 0.12), 'rx="4"') +
          rect(-72 + i * 40, -51 + k * 38, 25, 24, c, 'rx="3"') +
          line(`M${-76 + i * 40} ${-54 + k * 38}h32`, light(c, 0.5), 2.6);
    return (
      spot('#F3DDB8', 0.9) +
      g(
        rect(-84, -60, 172, 126, dark(c, 0.45), 'rx="8"') +
          bar +
          path('M12 -66H94V72H12L20 54L10 38L22 20L10 2L22 -16L10 -36L20 -52Z', Z2.red) +
          path('M34 -66H52V72H34Z', C.gold) +
          path(
            'M12 -66L20 -52L10 -36L22 -16L10 2L22 20L10 38L20 54L12 72',
            'none',
            'stroke="#E9EDF2" stroke-width="8"',
          ),
        'transform="translate(160 112) rotate(-9)"',
      )
    );
  },
  palacio: () => {
    const r = rng('palacio');
    return view(field(178) + palace(r, 160, 196, 0.31));
  },
  // ---- The past ----
  iglesia: () => {
    const r = rng('iglesia');
    const g0 = '#C2B89F';
    return view(
      field(170) +
        piece(
          1000,
          430,
          0.4,
          stone(r, 870, 330, 120, 340, g0, { size: 30, eave: 0 }) +
            path('M852 336L930 236L1008 336Z', C.terra) +
            path('M930 236L1008 336H946Z', light(C.terra, 0.2)) +
            path('M904 440V392Q904 366 930 366Q956 366 956 392V440Z', '#4B5E90') +
            path('M914 430Q914 396 930 394Q946 396 946 430Z', '#B9892C') +
            stone(r, 990, 470, 260, 200, g0, { size: 30, eave: 24 }) +
            path('M976 476L1010 376H1230L1266 476Z', C.terra) +
            line(
              'M1036 380V474M1080 380V474M1124 380V474M1168 380V474M1210 380V474',
              C.terraDark,
              5,
              'opacity="0.6"',
            ) +
            [1050, 1120, 1190]
              .map((x) =>
                path(
                  `M${x - 13} 600V548Q${x - 13} 530 ${x} 528Q${x + 13} 530 ${x + 13} 548V600Z`,
                  '#4B5E90',
                ),
              )
              .join('') +
            path('M898 670V590Q898 556 930 556Q962 556 962 590V670Z', '#6B4128') +
            line('M930 236V190M914 206h32', C.iron, 8),
        ),
    );
  },
  noche: () => {
    const r = rng('noche');
    return view(
      Array.from({ length: 34 }, () =>
        circle(
          r.range(10, 310),
          r.range(12, 150),
          r.range(1.2, 3.4),
          r.pick(['#FFFFFF', '#FFE9B8']),
        ),
      ).join('') +
        pool(226, 62, 100, 90, '#B9C8F0', 0.6) +
        circle(226, 62, 35, '#FBF1CC') +
        circle(212, 52, 7, '#E3D8AE') +
        circle(236, 76, 9, '#E3D8AE') +
        circle(238, 48, 5, '#E3D8AE') +
        path('M0 172Q80 140 170 166T320 156V220H0Z', '#1E2C4E') +
        rect(66, 142, 44, 40, '#141D38') +
        path('M58 144L88 116L118 144Z', '#0F1730') +
        rect(80, 154, 15, 15, '#FFC766'),
      '#0E1838',
      '#3E4A84',
    );
  },
  viaje: () => {
    const r = rng('viaje');
    return (
      spot('#D6E6EA', 0.9) +
      at(
        160,
        112,
        circle(3, 5, 94, C.shadow, 'opacity="0.35"') +
          circle(0, 0, 94, C.gold) +
          circle(0, 0, 94, 'none', `stroke="${dark(C.gold, 0.4)}" stroke-width="4"`) +
          circle(0, 0, 79, '#FBF3DC') +
          Array.from(
            { length: 24 },
            (_, i) =>
              `<path d="M0 -76V${i % 6 ? -68 : -58}" stroke="#7A6540" stroke-width="${i % 6 ? 3 : 6}" transform="rotate(${i * 15})"/>`,
          ).join('') +
          g(
            path('M0 -58L15 0H-15Z', Z2.red) +
              path('M0 58L15 0H-15Z', '#5B6B84') +
              path('M0 -58V0H-15Z', dark(Z2.red, 0.2)) +
              path('M0 58V0H15Z', light('#5B6B84', 0.2)) +
              circle(0, 0, 8, C.gold),
            `transform="rotate(${32 + r() * 4})"`,
          ) +
          path(
            'M-60 -34A70 70 0 0 1 -10 -69',
            'none',
            'stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.7"',
          ),
      )
    );
  },
  pasado: () => {
    const sand = '#E3B85A';
    const w = C.wood;
    return (
      spot('#E6D6BC', 0.9) +
      contact(160, 208, 74, 7) +
      path(
        'M108 34H212Q212 84 170 110Q212 136 212 188H108Q108 136 150 110Q108 84 108 34Z',
        '#DDEAF0',
      ) +
      path('M122 66H198Q188 92 160 106Q132 92 122 66Z', sand) +
      path('M118 186Q122 150 160 140Q198 150 202 186Z', sand) +
      line('M160 106V142', sand, 5) +
      path(
        'M118 40Q122 84 152 108',
        'none',
        'stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.8"',
      ) +
      rect(94, 14, 132, 22, w, 'rx="7"') +
      rect(94, 186, 132, 22, w, 'rx="7"') +
      rect(98, 16, 124, 6, light(w, 0.4), 'rx="3"') +
      rect(98, 188, 124, 6, light(w, 0.4), 'rx="3"') +
      line('M102 36V186M218 36V186', dark(w, 0.2), 8)
    );
  },
  catedral: () => {
    const r = rng('catedral');
    return view(field(186, '#C2B4A0') + leonCathedral(r, 160, 204, 0.27));
  },
  historia: () => {
    const r = rng('historia');
    return (
      spot('#EBD9B4', 0.9) +
      contact(160, 200, 136, 9) +
      path('M14 48Q90 26 160 52Q230 26 306 48V190Q230 170 160 194Q90 170 14 190Z', Z2.red) +
      path('M22 40Q92 20 160 46V184Q92 160 22 178Z', '#FFF8E6') +
      path('M298 40Q228 20 160 46V184Q228 160 298 178Z', '#F6ECD2') +
      path('M160 46V184Q140 172 128 170V38Q146 40 160 46Z', '#D9C7A0', 'opacity="0.55"') +
      g(
        line(
          'M36 62Q84 48 142 64M36 80Q84 66 142 82M36 98Q84 84 142 100M36 116Q84 102 142 118M36 134Q84 120 116 128',
          '#A79A84',
          4,
        ),
      ) +
      path('M180 150Q206 96 226 124Q246 72 284 142Q230 132 180 150Z', '#8FAF82') +
      circle(258, 72, 13, '#F2BE22') +
      line('M188 146Q214 128 232 134T276 136', Z2.red, 4, 'stroke-dasharray="6 6"') +
      flowers(r, 204, 72, 10, 8, 2, 6)
    );
  },
  contento: () => bust('happy', { bg: '#FFE08A', top: '#D9742B' }),
  final: () => {
    let squares = '';
    for (let i = 0; i < 8; i += 1)
      for (let k = 0; k < 5; k += 1)
        squares += rect(
          116 + i * 20,
          26 + k * 20 + Math.sin(i * 0.8) * 7,
          20.6,
          20.6,
          (i + k) % 2 ? '#2B2F3A' : '#FFFDF6',
        );
    return (
      spot('#D9E6D2', 0.9) +
      contact(110, 206, 42, 6) +
      squares +
      rect(104, 12, 12, 196, C.wood, 'rx="4"') +
      rect(105, 12, 4, 196, light(C.wood, 0.4)) +
      circle(110, 12, 11, C.gold)
    );
  },
  // ---- La Galería del Tiempo ----
  retrato: () => {
    const f = C.gold;
    return (
      rect(78, 8, 172, 208, C.shadow, 'opacity="0.35" rx="4"') +
      rect(72, 4, 172, 208, dark(f, 0.2), 'rx="4"') +
      rect(76, 8, 164, 200, light(f, 0.12), 'rx="3"') +
      rect(90, 22, 136, 172, dark(f, 0.42)) +
      clip(
        rect(94, 26, 128, 164, '#000'),
        rect(94, 26, 128, 164, '#6E8C92') +
          pool(180, 80, 90, 90, '#DCE8DC', 0.6) +
          at(-2, 6, bust('rest', { bg: '#6E8C92', top: '#7A3B4E', hair: '#4A3226' }), 1),
      ) +
      [
        [82, 14],
        [234, 14],
        [82, 202],
        [234, 202],
      ]
        .map(([x, y]) => circle(x, y, 7, light(f, 0.4)))
        .join('')
    );
  },
  cara: () =>
    bust('rest', {
      bg: '#FFD982',
      top: '#D8C9AE',
      hair: '#7E3D22',
      eyes: { lash: true, iris: '#3F6E58' },
    }),
  cuadrado: () => shape('M82 32H238V188H82Z', '#3E6FB5'),
  circulo: () => shape('M160 26A84 84 0 1 1 159.9 26Z', '#C8362E'),
  triangulo: () => shape('M160 24L254 188H66Z', '#E0A52E'),
  mosaico: () => {
    const r = rng('mosaico');
    const col = (x, y, q) => {
      const d = Math.hypot(x - 160, y - 110);
      if (d < 26) return '#F0C23C';
      if (d < 62) return q.pick(['#D9572F', '#E8863A']);
      if (d < 96) return q.pick(['#2F7D6B', '#58A88A']);
      return q.pick(['#2B5CA0', '#4B86C4', '#7FB6DC']);
    };
    return (
      rect(12, 12, 304, 204, C.shadow, 'rx="16" opacity="0.3"') +
      clip(rect(8, 8, 304, 204, '#000', 'rx="16"'), mosaicTile(r, 4, 4, 312, 212, col, 104))
    );
  },
  azulejo: () => {
    const b = '#2B5CA0';
    const petal =
      path('M0 -10Q-24 -42 0 -68Q24 -42 0 -10Z', b) +
      path('M0 -22Q-10 -42 0 -56Q10 -42 0 -22Z', '#F0C23C');
    return (
      rect(66, 16, 196, 196, C.shadow, 'opacity="0.35" rx="6"') +
      rect(62, 10, 196, 196, '#D8D2C2', 'rx="6"') +
      rect(64, 11, 191, 190, '#FBF7EA', 'rx="5"') +
      [0, 90, 180, 270]
        .map((a) =>
          g(
            petal +
              path('M-92 -92H-42Q-46 -46 -92 -42Z', b) +
              path('M-92 -92H-60Q-64 -64 -92 -60Z', '#F0C23C') +
              path('M0 -10Q-14 -28 0 -44Q14 -28 0 -10Z', '#2F7D6B', 'transform="rotate(45)"'),
            `transform="translate(160 106) rotate(${a})"`,
          ),
        )
        .join('') +
      circle(160, 106, 13, '#D9572F') +
      circle(160, 106, 6, '#FBF7EA') +
      path('M70 16H150L78 100H70Z', '#FFFFFF', 'opacity="0.35"')
    );
  },
  roto: () => {
    const b = '#2B5CA0';
    const half = (dx, dy, a, d) =>
      g(
        g(path(d, C.shadow, 'opacity="0.3"'), 'transform="translate(5 6)"') +
          path(d, '#FBF7EA') +
          clip(
            path(d, '#000'),
            circle(0, 0, 66, b) +
              circle(0, 0, 48, '#FBF7EA') +
              circle(0, 0, 34, '#F0C23C') +
              circle(0, 0, 15, '#D9572F') +
              [45, 135, 225, 315]
                .map((k) =>
                  circle(
                    Math.cos((k * Math.PI) / 180) * 96,
                    Math.sin((k * Math.PI) / 180) * 96,
                    28,
                    '#2F7D6B',
                  ),
                )
                .join(''),
          ) +
          path(d, 'none', 'stroke="#C9BFA8" stroke-width="3"'),
        `transform="translate(${160 + dx} ${108 + dy}) rotate(${a})"`,
      );
    return (
      spot('#E9DCC2', 0.8) +
      half(-24, 0, -8, 'M-84 -84H6L-12 -40L14 -12L-10 24L8 84H-84Z') +
      half(24, 4, 9, 'M84 -84H6L-12 -40L14 -12L-10 24L8 84H84Z') +
      path('M150 196l16 -12l10 15Z', b) +
      path('M124 206l9 -13l12 11Z', '#F0C23C')
    );
  },
  arquitecto: () =>
    spot('#D3E0EA', 0.9) +
    rect(40, 52, 246, 150, C.shadow, 'opacity="0.3" rx="4"') +
    rect(34, 46, 246, 150, '#2F5C96', 'rx="4"') +
    line(
      'M34 84H280M34 122H280M34 160H280M84 46V196M134 46V196M184 46V196M234 46V196',
      '#6E94C2',
      1.8,
      'opacity="0.6"',
    ) +
    line(
      'M84 180V104L128 70L172 104V180ZM114 180V140H142V180M172 180V92L196 58L220 92V180Z',
      '#FFFFFF',
      4.4,
    ) +
    g(
      rect(-7, -84, 14, 128, '#F0B93A') +
        rect(-7, -84, 5, 128, '#FFDC82') +
        path('M-7 44H7L0 66Z', '#F1D9B2') +
        path('M-3 57H3L0 66Z', '#2B2F3A') +
        rect(-7, -98, 14, 16, '#D9706A', 'rx="4"'),
      'transform="translate(252 112) rotate(34)"',
    ),
  palmas: () =>
    spot('#F6D5B0', 0.9) +
    g(openHand(0, 0, 0.98, 24, dark(SKIN, 0.12)), 'transform="translate(136 134)"') +
    g(openHand(0, 0, 0.98, -24), 'transform="translate(192 134) scale(-1 1) rotate(0)"') +
    line('M160 40V14M118 46L104 22M202 46L216 22M80 70L58 54M240 70L262 54', '#E0862E', 8),
  triste: () =>
    bust('puzzled', {
      bg: '#B9C6DA',
      top: '#5B6B84',
      over:
        rect(-15, 13, 30, 19, SKIN, 'rx="8"') +
        line('M-10 27Q0 16 10 27', '#8E3B34', 3.4) +
        path('M-15 10q9 15 0 20q-9 -5 0 -20Z', '#6FB3DC'),
    }),
  alegre: () =>
    bust('happy', { bg: '#FFD0A0', top: '#C8362E', hair: '#7E3D22', eyes: { lash: true } }) +
    hearts(54, 60, 17, '#E2523F') +
    hearts(272, 50, 21, '#E2523F') +
    hearts(280, 118, 12, '#F08A6A'),
  cante: () =>
    bust('talk-a', { bg: '#E9C6B8', top: '#2B2F3A', hair: '#1E1A1A' }) +
    [
      [52, 78, 1],
      [264, 60, 1.2],
      [280, 132, 0.8],
    ]
      .map(([x, y, k]) =>
        at(
          x,
          y,
          ell(0, 20, 12, 9, Z2.red, 'transform="rotate(-18 0 20)"') +
            line('M11 18V-28Q22 -20 24 -4', Z2.red, 5.4),
          k,
        ),
      )
      .join(''),
  baile: () => {
    const c = '#C8242E';
    const skirt = (y, w, h, k) =>
      path(
        `M${160 - w} ${y}${Array.from({ length: 8 }, () => `q${w / 8} ${h} ${w / 4} 0`).join('')}L${160 + w * 0.7} ${y - 34}H${160 - w * 0.7}Z`,
        k,
      );
    return (
      spot('#F6DDB0', 0.9) +
      contact(160, 210, 92, 6) +
      skirt(196, 98, 18, dark(c, 0.2)) +
      skirt(172, 80, 17, c) +
      skirt(148, 60, 15, light(c, 0.12)) +
      path('M140 72H180Q178 98 192 130H128Q142 98 140 72Z', c) +
      [
        [176, 188],
        [120, 184],
        [206, 190],
        [150, 164],
        [186, 160],
      ]
        .map(([x, y]) => circle(x, y, 4.4, '#FFF3E0'))
        .join('') +
      limb('M142 80Q100 66 116 24', SKIN, 11) +
      limb('M178 80Q222 60 194 16', SKIN, 11) +
      circle(118, 18, 7, SKIN) +
      circle(192, 11, 7, SKIN) +
      rect(153, 52, 14, 22, dark(SKIN, 0.12)) +
      circle(160, 42, 18, SKIN) +
      path('M141 42Q138 20 160 20Q182 20 179 42Q174 30 160 29Q146 30 141 42Z', '#1E1A1A') +
      circle(160, 17, 9, '#1E1A1A') +
      flowers(rng('baile'), 176, 24, 5, 4, 2, 7, '#E9707A') +
      line('M151 44q3 3 6 0M163 44q3 3 6 0', '#2A1D18', 2) +
      line('M155 51q5 4 10 0', '#9A2F2C', 2.6)
    );
  },
};

export const zone2Words = Object.entries(things).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'figure',
  draw: () => svg(W, H, draw()),
}));
