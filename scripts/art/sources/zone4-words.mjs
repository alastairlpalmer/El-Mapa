/**
 * The neutral pictures of the Zone 4 words: food, nature, ships, feelings (art bible 16.4).
 * No people, buildings, clothes, objects or patterns of the Mexica or the Inca. Frame: 320 × 220. No text inside.
 */
import {
  C,
  at,
  circle,
  clip,
  cloud,
  dark,
  ell,
  flowers,
  g,
  leaves,
  light,
  lin,
  line,
  path,
  pool,
  rect,
  rng,
  svg,
  tree,
} from '../lib.mjs';
import { bust } from './zone3-words.mjs';

const W = 320;
const H = 220;
const LAKE = '#1FA6A0';
const RED = '#B5203A';
const MAIZE = '#F2B632';
const JADE = '#3E8E5A';
const ROCK = '#5A5964';
const EARTH = '#8A5A3C';
const spot = (colour = '#F3DDB0') => ell(160, 116, 150, 100, colour, 'opacity="0.85"');
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
/** A small landscape on a card with round corners. */
const view = (body, top = '#3D8FD9', low = '#FFF0C8') => {
  const [d, f] = lin([
    [0, top],
    [0.7, low],
    [1, low],
  ]);
  return d + clip(CARD, rect(0, 0, W, H, f) + body);
};
const sun = (x, y, s) => pool(x, y, s * 3, s * 3, '#FFF3C4', 0.8) + circle(x, y, s, '#FFE79A');
const shade = (x, y, rx) => ell(x, y, rx, rx * 0.14, C.shadow, 'opacity="0.4"');
const leafAt = (x, y, a, s, c = JADE, wide = 0.3) =>
  g(
    path(`M0 0Q${-s * wide} ${-s * 0.5} 0 ${-s}Q${s * wide} ${-s * 0.5} 0 0Z`, c) +
      path(`M0 0Q${s * wide} ${-s * 0.5} 0 ${-s}Z`, dark(c, 0.25)) +
      line(`M0 0V${-s * 0.9}`, light(c, 0.5), 2),
    `transform="translate(${x} ${y}) rotate(${a})"`,
  );
const mountain = (x, y, w, h, c, snow = 0.3) =>
  path(`M${x - w} ${y}L${x - w * 0.12} ${y - h}L${x + w * 0.1} ${y - h}L${x + w} ${y}Z`, c) +
  path(
    `M${x - w} ${y}L${x - w * 0.12} ${y - h}L${x - w * 0.02} ${y - h}L${x - w * 0.24} ${y - h * 0.5}L${x - w * 0.1} ${y}Z`,
    dark(c, 0.3),
  ) +
  (snow
    ? path(
        `M${x - w * 0.12} ${y - h}L${x + w * 0.1} ${y - h}L${x + w * (0.1 + 0.9 * snow)} ${y - h * (1 - snow)}L${x + w * 0.22} ${y - h * (1 - snow * 0.7)}L${x + w * 0.08} ${y - h * (1 - snow * 1.2)}L${x - w * 0.08} ${y - h * (1 - snow * 0.7)}L${x - w * 0.24} ${y - h * (1 - snow * 1.1)}L${x - w * (0.12 + 0.88 * snow)} ${y - h * (1 - snow)}Z`,
        '#FBFAF4',
      )
    : '');
const water = (y, c = LAKE) => {
  const [d, f] = lin([
    [0, light(c, 0.35)],
    [1, dark(c, 0.3)],
  ]);
  return (
    d +
    rect(0, y, W, H - y, f) +
    [12, 28, 48, 70]
      .map((q, i) =>
        line(
          `M${20 + i * 34} ${y + q}h${70 - i * 6}M${190 - i * 22} ${y + q + 7}h${60 + i * 8}`,
          light(c, 0.6),
          3,
          'opacity="0.7"',
        ),
      )
      .join('')
  );
};
const flower = (x, y, s, c) =>
  Array.from({ length: 7 }, (_, i) =>
    g(
      ell(0, -s * 0.62, s * 0.3, s * 0.46, i % 2 ? c : light(c, 0.2)),
      `transform="translate(${x} ${y}) rotate(${(i * 360) / 7})"`,
    ),
  ).join('') +
  circle(x, y, s * 0.3, MAIZE) +
  circle(x - s * 0.06, y - s * 0.06, s * 0.18, '#FFE08A');
const drops = (x, y, c = '#6FB3DC') =>
  path(`M${x} ${y - 14}Q${x + 11} ${y + 2} ${x} ${y + 9}Q${x - 11} ${y + 2} ${x} ${y - 14}Z`, c);
const arrow = (x, y, turn, c) =>
  g(path('M0 -34L24 -6H10V32H-10V-6H-24Z', c), `transform="translate(${x} ${y}) rotate(${turn})"`);
const steps = (c = '#C9A06A') =>
  [0, 1, 2, 3, 4]
    .map(
      (i) =>
        rect(42 + i * 47, 176 - i * 28, 236 - i * 47, 30, i % 2 ? c : dark(c, 0.08)) +
        rect(42 + i * 47, 176 - i * 28, 236 - i * 47, 7, light(c, 0.5)),
    )
    .join('');
const chilli = (x, y, turn, k, c = RED) =>
  g(
    path('M-14 -44Q18 -52 22 -16Q24 40 -26 70Q2 28 -16 -14Q-22 -36 -14 -44Z', c) +
      path(
        'M8 -38Q18 -10 6 24',
        'none',
        `stroke="${light(c, 0.65)}" stroke-width="6" stroke-linecap="round"`,
      ) +
      path('M-20 -38Q0 -60 18 -40Q4 -42 0 -34Q-8 -44 -20 -38Z', JADE) +
      line('M0 -48Q0 -64 12 -70', JADE, 7),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );
const rope = (d, w = 17) =>
  line(d, '#7A5A34', w + 5) +
  line(d, '#D8B277', w) +
  line(d, '#8F6A3C', w - 3, 'stroke-dasharray="3 13"');
const face = (name, extra) => bust(name, extra);
export const ship = (x, y, k) =>
  at(
    x,
    y,
    line('M-40 0V-118M26 0V-134', '#5A3A24', 7) +
      path(
        'M-78 -104Q-40 -112 -8 -104Q0 -70 -10 -34Q-42 -26 -76 -34Q-60 -70 -78 -104Z',
        '#F8EEDA',
      ) +
      path('M-10 -122Q26 -130 62 -122Q72 -80 60 -36Q26 -26 -8 -36Q6 -80 -10 -122Z', '#FFF8E6') +
      path('M36 -124Q56 -124 62 -122Q72 -80 60 -36Q50 -33 40 -32Q50 -80 36 -124Z', '#D9C8A6') +
      path('M-28 -106Q-12 -106 -8 -104Q0 -70 -10 -34L-24 -31Q-14 -70 -28 -106Z', '#D9C8A6') +
      path('M-104 -26L-92 -4H84L112 -36L98 26Q88 40 62 40H-62Q-84 38 -92 20Z', '#8A5632') +
      path('M-94 8H102L98 26Q88 40 62 40H-62Q-84 38 -92 20Z', '#5F3A24') +
      line('M-96 -2H92', '#D9A45E', 5) +
      line('M100 -28L132 -56', '#5A3A24', 6),
    k,
  );

const things = {
  'el-lago': () =>
    view(
      sun(254, 46, 18) +
        mountain(96, 122, 120, 74, '#7D8FB5', 0.34) +
        mountain(214, 122, 110, 54, '#8FA0C0', 0.3) +
        water(120) +
        leaves(rng('w4-lago'), 24, 206, 70, 22, 50, 10, JADE) +
        leaves(rng('w4-lago2'), 306, 208, 60, 20, 44, 10, JADE),
    ),
  'la-isla': () =>
    view(
      sun(62, 44, 17) +
        water(112) +
        path('M66 160Q90 122 160 116Q240 118 262 160Q230 176 160 176Q92 176 66 160Z', '#E8CD92') +
        path('M92 152Q110 118 164 114Q222 116 240 152Q160 166 92 152Z', '#7DA85A') +
        tree(rng('w4-isla'), 146, 146, 64) +
        tree(rng('w4-isla2'), 200, 148, 54),
    ),
  'el-volcan': () =>
    view(
      rect(0, 0, 0, 0, '#000') +
        [
          [158, 44, 22],
          [182, 30, 26],
          [212, 24, 24],
          [240, 20, 20],
        ]
          .map(
            ([x, y, s]) =>
              circle(x, y, s, '#B9B2B8') + circle(x - s * 0.25, y - s * 0.3, s * 0.6, '#DAD4D4'),
          )
          .join('') +
        mountain(160, 190, 150, 130, ROCK, 0) +
        ell(159, 61, 17, 5, '#5A1F1C') +
        path(
          'M146 60Q156 84 148 108Q144 126 152 142Q160 122 162 104Q172 122 178 134Q174 96 172 60Z',
          '#E2592E',
        ) +
        path('M154 62Q160 84 156 104Q166 88 166 62Z', '#FFC24E') +
        rect(0, 184, W, 40, '#7C9A56') +
        leaves(rng('w4-volcan'), 160, 198, 170, 14, 90, 9, JADE),
    ),
  enorme: () =>
    view(
      water(86, '#2F86B8') +
        path(
          'M46 150Q54 92 140 88Q226 88 252 134Q268 130 268 104Q288 96 296 78Q306 100 290 122Q284 156 252 164Q190 196 110 190Q50 186 46 150Z',
          '#3F5F88',
        ) +
        path('M50 160Q110 172 196 164Q170 192 110 190Q56 186 50 160Z', '#E4E8E4') +
        line('M66 172Q110 180 160 174M76 182Q110 186 140 182', '#A9B6BE', 3) +
        circle(84, 140, 6, '#1E2438') +
        circle(86, 138, 2, '#FFFFFF') +
        line('M128 88Q126 58 108 48M128 88Q130 58 150 48', '#D9F0F4', 7) +
        at(
          38,
          196,
          ell(0, 0, 13, 7, '#F29A3E') +
            path('M10 0L22 -8V8Z', '#F29A3E') +
            circle(-6, -2, 2, '#1E2438'),
          0.9,
        ),
    ),
  'el-mundo': () =>
    spot('#CFE3EC') +
    circle(160, 112, 82, '#2F86C4') +
    clip(
      circle(160, 112, 82, '#000'),
      path(
        'M86 60Q116 28 150 46Q160 66 140 84Q132 102 112 96Q84 92 86 60ZM128 108Q160 108 164 130Q158 172 140 188Q120 158 128 108ZM180 40Q226 34 250 78Q222 88 210 72Q186 64 180 40ZM190 96Q226 84 232 118Q220 156 200 142Q182 122 190 96Z',
        '#5FA65A',
      ) +
        path(
          'M160 30Q250 50 236 150Q210 196 160 194Q220 150 160 30Z',
          C.shadowDeep,
          'opacity="0.28"',
        ),
    ) +
    ell(130, 72, 28, 16, '#FFFFFF', 'opacity="0.35" transform="rotate(-30 130 72)"'),
  'la-flor': () =>
    spot('#DCE8C8') +
    line('M160 206Q166 160 160 104', JADE, 8) +
    leafAt(162, 176, 62, 62) +
    leafAt(161, 190, -58, 56) +
    flower(160, 84, 66, '#D8486A'),
  'el-jardin': () =>
    view(
      sun(262, 42, 16) +
        rect(0, 126, W, 100, '#8FB462') +
        tree(rng('w4-jardin'), 60, 140, 84) +
        path(
          'M136 220Q140 176 172 150Q186 138 176 126H190Q206 144 192 162Q176 184 196 220Z',
          '#EBD5A4',
        ) +
        flowers(rng('w4-jardin1'), 62, 184, 60, 22, 34, 9, '#D8486A') +
        flowers(rng('w4-jardin2'), 256, 180, 56, 26, 34, 9, '#F2B632') +
        flowers(rng('w4-jardin3'), 250, 146, 60, 12, 20, 7, '#FFFFFF'),
    ),
  flota: () =>
    view(
      water(110) +
        ell(160, 160, 84, 12, dark(LAKE, 0.4), 'opacity="0.6"') +
        path(
          'M92 128Q84 162 130 164H196Q232 160 226 122Q214 134 196 128Q176 120 160 132Q120 132 92 128Z',
          '#F7C53C',
        ) +
        circle(118, 98, 34, '#F7C53C') +
        path('M88 100Q66 98 66 108Q74 118 94 112Z', '#E9812E') +
        circle(108, 90, 5, '#1E2438') +
        path('M148 138Q176 126 200 142Q184 158 160 154Q148 150 148 138Z', '#DDA02A') +
        line('M60 172Q80 166 96 172M216 174Q236 168 254 174', '#E4F6F2', 5),
    ),
  'el-maiz': () =>
    spot('#DCE8C8') +
    g(
      ell(0, 0, 35, 86, '#C98A1E') +
        clip(
          ell(0, 0, 33, 84, '#000'),
          Array.from({ length: 13 }, (_, r) =>
            [-2, -1, 0, 1, 2]
              .map((q) =>
                rect(
                  q * 13.4 - 6,
                  -88 + r * 13.6,
                  12,
                  12,
                  (r + q) % 3 ? MAIZE : '#FFD56A',
                  'rx="4.5"',
                ),
              )
              .join(''),
          ).join(''),
        ) +
        path('M-6 98Q-66 70 -52 -22Q-34 22 -12 50ZM6 98Q66 70 54 -14Q34 26 12 50Z', '#7DA85A') +
        path('M-26 92Q-44 50 0 14Q44 50 26 92Q0 106 -26 92Z', JADE) +
        line('M0 24V94M-14 40Q-20 70 -10 92M14 40Q20 70 10 92', light(JADE, 0.5), 2.6),
      'transform="translate(160 106) rotate(14)"',
    ),
  'el-aguacate': () =>
    spot('#F3DDB0') +
    shade(160, 190, 110) +
    g(
      path(
        'M0 -84Q30 -84 36 -34Q66 10 50 52Q30 88 -8 84Q-56 76 -54 28Q-50 -4 -34 -34Q-28 -84 0 -84Z',
        '#35553A',
      ) +
        path(
          'M-30 -50Q-20 -76 0 -76',
          'none',
          'stroke="#7D9F6A" stroke-width="7" stroke-linecap="round"',
        ),
      'transform="translate(108 108) rotate(-12)"',
    ) +
    g(
      path(
        'M0 -84Q30 -84 36 -34Q66 10 50 52Q30 88 -8 84Q-56 76 -54 28Q-50 -4 -34 -34Q-28 -84 0 -84Z',
        '#35553A',
      ) +
        path(
          'M0 -76Q24 -76 29 -31Q57 10 43 48Q26 79 -8 76Q-48 69 -46 28Q-42 -2 -27 -31Q-23 -76 0 -76Z',
          '#E6E58E',
        ) +
        path(
          'M0 -76Q24 -76 29 -31Q57 10 43 48Q26 79 -8 76Q-48 69 -46 28Q-42 -2 -27 -31Q-23 -76 0 -76Z',
          'none',
          'stroke="#A9C25A" stroke-width="8"',
        ) +
        circle(0, 28, 27, '#6B3F22') +
        circle(-7, 20, 11, '#A8693C'),
      'transform="translate(212 108) rotate(10)"',
    ),
  'el-cacao': () =>
    spot('#F3DDB0') +
    shade(160, 192, 110) +
    g(
      path('M-104 0Q-76 -52 0 -50Q76 -48 108 4Q70 50 0 50Q-76 50 -104 0Z', '#A8512A') +
        line(
          'M-94 0Q0 -40 98 2M-94 2Q0 34 98 6M-80 -22Q0 -56 74 -26M-80 24Q0 56 74 28',
          '#7A3418',
          4,
        ) +
        line('M-102 0L-124 -8', '#6B4F2E', 9),
      'transform="translate(152 88) rotate(-14)"',
    ) +
    [
      [96, 176],
      [130, 186],
      [166, 178],
      [204, 184],
      [238, 170],
    ]
      .map(([x, y], i) =>
        g(
          ell(0, 0, 18, 11, '#4A2A1C') + ell(-4, -3, 9, 4, '#8A5A40'),
          `transform="translate(${x} ${y}) rotate(${i * 34 - 50})"`,
        ),
      )
      .join(''),
  'el-chile': () =>
    spot('#F3DDB0') +
    shade(160, 194, 90) +
    chilli(136, 106, 14, 1.2) +
    chilli(208, 116, -16, 1.05, JADE),
  'el-cacahuete': () =>
    spot('#F0D8BC') +
    shade(160, 188, 110) +
    g(
      path(
        'M-92 0Q-92 -42 -46 -42Q-18 -40 0 -28Q20 -42 52 -40Q94 -36 94 2Q92 42 50 42Q18 40 0 28Q-20 42 -48 42Q-92 40 -92 0Z',
        '#D9A764',
      ) +
        [-76, -56, -36, 24, 46, 68]
          .map((x) => line(`M${x} -28Q${x + 7} 0 ${x} 28`, '#A87838', 3.4))
          .join('') +
        line('M-84 -8Q-40 -16 0 -8Q50 -16 88 -6M-84 12Q-40 18 0 10Q50 18 88 12', '#A87838', 3.4) +
        path(
          'M-78 -20Q-60 -36 -36 -32',
          'none',
          'stroke="#F6DDA8" stroke-width="7" stroke-linecap="round"',
        ),
      'transform="translate(156 88) rotate(-12)"',
    ) +
    [
      [118, 170],
      [168, 178],
      [212, 166],
    ]
      .map(([x, y], i) =>
        g(
          ell(0, 0, 21, 14, '#9A4A2E') + ell(-5, -4, 10, 5, '#D08A66'),
          `transform="translate(${x} ${y}) rotate(${i * 26 - 24})"`,
        ),
      )
      .join(''),
  'la-tortilla': () =>
    spot('#F0D8BC') +
    shade(160, 190, 104) +
    [3, 2, 1]
      .map(
        (i) =>
          ell(160, 118 + i * 15, 104, 44, '#C79A52') + ell(160, 113 + i * 15, 104, 44, '#F2D592'),
      )
      .join('') +
    ell(160, 112, 104, 44, '#F7E0A6') +
    [
      [110, 104, 13],
      [150, 94, 9],
      [196, 108, 15],
      [164, 126, 12],
      [222, 122, 7],
      [126, 128, 7],
      [186, 88, 6],
    ]
      .map(([x, y, s]) => ell(x, y, s, s * 0.5, '#C98F4A', 'opacity="0.75"'))
      .join('') +
    line(
      'M128 58q-8 -10 0 -20t0 -20M160 54q-8 -10 0 -20t0 -20M192 58q-8 -10 0 -20t0 -20',
      '#FFFDF4',
      5,
    ),
  'el-pavo': () =>
    spot('#DCE8C8') +
    shade(160, 198, 90) +
    Array.from({ length: 11 }, (_, i) =>
      g(
        path('M0 0Q-20 -56 0 -92Q20 -56 0 0Z', i % 2 ? '#8A5632' : '#6B4028') +
          path('M-9 -76Q0 -98 9 -76Q0 -66 -9 -76Z', '#F0DDB8'),
        `transform="translate(178 128) rotate(${-90 + i * 18})"`,
      ),
    ).join('') +
    ell(166, 144, 58, 46, '#54382A') +
    line('M150 184V202M184 184V202M140 204H156M174 204H192', '#D98A3A', 6) +
    path('M132 150Q104 120 112 74Q118 56 132 60Q148 66 142 86Q140 116 168 132Z', '#54382A') +
    circle(120, 68, 17, '#C8505A') +
    path('M106 66L88 74L106 80Z', MAIZE) +
    path('M104 78Q98 100 108 106Q118 100 114 80Z', '#D8303A') +
    circle(116, 63, 3.6, '#1E2438') +
    path('M160 126Q206 120 212 152Q188 174 160 160Z', '#7A5038'),
  'la-calabaza': () =>
    spot('#F3DDB0') +
    shade(160, 190, 106) +
    [
      [-62, 40],
      [62, 40],
      [-34, 44],
      [34, 44],
      [0, 40],
    ]
      .map(
        ([x, w]) =>
          ell(160 + x, 128, w, 60, x === 0 ? '#F2963A' : Math.abs(x) > 50 ? '#C9661E' : '#E27F28') +
          path(
            `M${148 + x} 82Q${136 + x} 110 ${142 + x} 140`,
            'none',
            'stroke="#FFC98A" stroke-width="5" stroke-linecap="round" opacity="0.7"',
          ),
      )
      .join('') +
    path('M148 76Q146 48 172 34L184 46Q170 56 174 78Z', JADE) +
    leafAt(178, 70, 74, 62),
  'la-semilla': () =>
    view(
      rect(0, 104, W, 120, EARTH) +
        rect(0, 104, W, 11, '#6F8F46') +
        leaves(rng('w4-semilla'), 160, 106, 170, 8, 70, 7, JADE) +
        [
          [60, 150],
          [110, 196],
          [250, 144],
          [270, 192],
          [214, 202],
          [40, 200],
        ]
          .map(([x, y]) => ell(x, y, 9, 6, '#A87A54'))
          .join('') +
        ell(160, 162, 33, 24, '#5E3A22') +
        ell(160, 160, 27, 18, '#E8C98A') +
        ell(152, 154, 13, 6, '#FFF3D0') +
        line('M160 142Q158 124 160 84', '#7DA85A', 6) +
        leafAt(160, 88, 52, 40) +
        leafAt(160, 88, -52, 40) +
        line('M150 176Q144 192 148 204M164 178Q170 192 166 206', '#F0E2BC', 4),
    ),
  picante: () =>
    face('talk-o', {
      hair: '#54301F',
      top: '#4C7A8C',
      bg: '#FFC9A0',
      x: 128,
      y: 92,
      k: 1.12,
      over:
        ell(-19, 11, 11, 7, '#D8303A', 'opacity="0.55"') +
        ell(19, 11, 11, 7, '#D8303A', 'opacity="0.55"') +
        drops(-36, -16) +
        drops(38, -8),
    }) +
    chilli(248, 124, 8, 0.92) +
    path('M196 50Q190 32 204 18Q206 32 216 34Q222 50 206 56Q198 56 196 50Z', '#F2803A') +
    path('M66 48Q60 30 74 16Q76 30 86 32Q92 48 76 54Q68 54 66 48Z', '#F2803A'),
  dulce: () =>
    spot('#F6D9DA') +
    shade(160, 192, 84) +
    path('M98 118H222L206 188H114Z', '#D98A5A') +
    [116, 136, 156, 176, 196]
      .map((x) => line(`M${x} 122L${x + (160 - x) * 0.14} 184`, '#B0643A', 4))
      .join('') +
    path(
      'M88 118Q82 88 112 86Q112 58 144 60Q160 36 182 60Q212 58 210 88Q238 92 230 118Q160 134 88 118Z',
      '#F7B8C4',
    ) +
    path(
      'M108 96Q130 82 156 92M138 68Q156 58 176 70',
      'none',
      'stroke="#FFF0F0" stroke-width="7" stroke-linecap="round"',
    ) +
    circle(164, 42, 14, RED) +
    circle(160, 37, 4, '#FFD9D0') +
    [
      [112, 106, MAIZE],
      [140, 110, LAKE],
      [172, 104, MAIZE],
      [200, 108, LAKE],
      [186, 82, MAIZE],
      [128, 80, LAKE],
    ]
      .map(([x, y, c]) => line(`M${x} ${y}l7 -5`, c, 5))
      .join(''),
  amargo: () =>
    face('puzzled', {
      hair: '#3A261B',
      top: '#6F8A5A',
      bg: '#E4E3C0',
      x: 122,
      y: 92,
      k: 1.12,
      over:
        rect(-15, 14, 30, 18, '#D3A07B', 'rx="8"') +
        line('M-12 25Q-6 18 0 24T12 23', '#8E3B34', 4) +
        line('M-25 -15L-8 -9M25 -15L8 -9', '#3A261B', 4),
    }) +
    ell(248, 190, 50, 9, C.shadow, 'opacity="0.4"') +
    ell(248, 184, 48, 9, '#FFFDF4') +
    path('M214 138H282Q280 180 248 182Q216 180 214 138Z', '#FFFDF4') +
    ell(248, 138, 34, 9, '#2E1A12') +
    line('M282 146Q302 146 296 160Q290 170 276 168', '#FFFDF4', 7) +
    line('M238 120q-7 -9 0 -18t0 -18M258 120q-7 -9 0 -18t0 -18', '#A9A08C', 5),
  delicioso: () =>
    face('happy', {
      hair: '#7E3D22',
      top: '#D98A3A',
      bg: '#FFE0A8',
      long: true,
      x: 122,
      y: 90,
      k: 1.12,
      over: path('M4 24Q14 24 14 34Q8 42 2 34Z', '#E8707A'),
    }) +
    ell(246, 184, 58, 12, '#D9CDB4') +
    ell(246, 180, 56, 11, '#FFFDF4') +
    path('M206 178Q204 136 246 132Q288 136 286 178Z', '#C97A3E') +
    path('M206 158Q226 146 246 158T286 156Q284 134 246 132Q210 136 206 158Z', '#F6E3B8') +
    circle(246, 124, 10, RED) +
    line('M230 108q-7 -9 0 -18t0 -18M260 108q-7 -9 0 -18t0 -18', '#FFFDF4', 5),
  'la-nieve': () =>
    view(
      mountain(160, 170, 130, 96, '#8FA0C0', 0.6) +
        path('M0 160Q80 138 170 158T320 152V220H0Z', '#F4F7F8') +
        path('M0 186Q110 166 320 190V220H0Z', '#D3E0EA') +
        [
          [52, 168, 0.8],
          [270, 166, 0.9],
        ]
          .map(([x, y, k]) =>
            at(
              x,
              y,
              rect(-4, -10, 8, 14, '#6B4F2E') +
                [0, 1, 2]
                  .map(
                    (i) =>
                      path(
                        `M${-26 + i * 6} ${-8 - i * 20}L0 ${-44 - i * 20}L${26 - i * 6} ${-8 - i * 20}Z`,
                        '#3E6B58',
                      ) +
                      path(
                        `M${-14 + i * 3} ${-26 - i * 20}L0 ${-44 - i * 20}L${14 - i * 3} ${-26 - i * 20}Z`,
                        '#FFFFFF',
                      ),
                  )
                  .join(''),
              k,
            ),
          )
          .join('') +
        (() => {
          const r = rng('w4-nieve');
          return Array.from({ length: 44 }, () =>
            circle(r.range(10, 310), r.range(10, 200), r.range(2, 4.6), '#FFFFFF'),
          ).join('');
        })(),
      '#7D9BC4',
      '#DCE8F0',
    ),
  'el-valle': () =>
    view(
      sun(160, 66, 17) +
        mountain(66, 156, 124, 116, '#6F8AA8', 0.24) +
        mountain(258, 156, 124, 122, '#7D94B0', 0.24) +
        path('M0 150Q90 128 160 156Q230 128 320 150V220H0Z', '#7DA85A') +
        path('M0 178Q80 156 150 176L130 220H0ZM320 178Q240 156 176 176L206 220H320Z', '#5F9150') +
        path(
          'M160 156Q150 166 166 176Q180 188 158 200L148 220H196Q204 200 190 188Q170 172 166 156Z',
          LAKE,
        ),
    ),
  'la-quinoa': () =>
    spot('#DCE8C8') +
    shade(160, 200, 86) +
    line('M160 118V40', JADE, 6) +
    (() => {
      const r = rng('w4-quinoa');
      return Array.from({ length: 90 }, () => {
        const y = r.range(18, 104);
        const w = 8 + (y - 18) * 0.3;
        return circle(
          160 + r.range(-w, w),
          y,
          r.range(4, 7),
          r.pick(['#C8505A', '#D9707A', '#A83A4A']),
        );
      }).join('');
    })() +
    leafAt(160, 116, 66, 54) +
    leafAt(160, 116, -66, 54) +
    ell(160, 146, 82, 18, '#7A4E30') +
    path('M78 146Q84 198 160 200Q236 198 242 146Z', '#B9794A') +
    ell(160, 146, 74, 14, '#F6E7BE') +
    (() => {
      const r = rng('w4-grano');
      return Array.from({ length: 60 }, () =>
        circle(
          160 + r.range(-62, 62),
          144 + r.range(-8, 7),
          3,
          r.pick(['#FFF9E4', '#E4CC8C', '#D9B870']),
        ),
      ).join('');
    })(),
  'la-llama': () =>
    view(
      mountain(70, 150, 120, 90, '#8FA0C0', 0.36) +
        mountain(250, 150, 110, 70, '#A3B2CC', 0.3) +
        rect(0, 146, W, 80, '#A9B56A') +
        shade(150, 202, 84) +
        [100, 122, 172, 194]
          .map(
            (x, i) =>
              rect(x - 8, 150, 15, 50, i % 3 ? '#E9D9BC' : '#C2AC88', 'rx="5"') +
              rect(x - 8, 194, 16, 8, '#5A4636', 'rx="3"'),
          )
          .join('') +
        path(
          'M84 128Q82 100 112 102Q150 104 178 100L186 44Q188 30 204 30L228 38Q236 46 224 52L210 54Q212 96 212 128Q210 164 172 164H112Q82 162 84 128Z',
          '#F6EAD2',
        ) +
        path('M84 134Q90 164 112 164H172Q206 162 212 130Q170 154 84 134Z', '#D9C6A2') +
        path('M190 34Q182 10 192 8Q202 14 200 32ZM204 32Q202 10 212 10Q218 18 212 34Z', '#E9D9BC') +
        circle(208, 40, 3.6, '#1E2438') +
        circle(226, 43, 2.4, '#5A4636') +
        path('M86 116Q70 112 72 128Q80 138 90 132Z', '#F6EAD2') +
        line(
          'M108 118q8 8 16 0M136 122q8 8 16 0M164 116q8 8 16 0M120 140q8 8 16 0M152 142q8 8 16 0M192 92q6 6 12 0M190 72q6 6 12 0',
          '#C9B48E',
          3,
        ),
    ),
  'el-condor': () =>
    view(
      mountain(60, 220, 130, 80, '#8FA0C0', 0.4) +
        mountain(260, 220, 130, 96, '#7D8FB5', 0.4) +
        path(
          'M150 104Q104 66 28 80L12 92L34 92L16 106L42 102L30 116L58 110Q100 122 140 130ZM170 104Q216 66 292 80L308 92L286 92L304 106L278 102L290 116L262 110Q220 122 180 130Z',
          '#23242E',
        ) +
        path(
          'M142 106Q100 82 54 86Q96 96 138 120ZM178 106Q220 82 266 86Q224 96 182 120Z',
          '#E6E4DE',
        ) +
        ell(160, 122, 19, 34, '#23242E') +
        path('M146 146L138 176L160 168L182 176L174 146Z', '#23242E') +
        ell(160, 94, 15, 8, '#FFFFFF') +
        circle(160, 82, 11, '#D08A7A') +
        path('M155 78L160 62L165 78Z', '#F2E2C0') +
        circle(156, 82, 1.8, '#1E2438') +
        circle(164, 82, 1.8, '#1E2438'),
      '#3D8FD9',
      '#DCEBF0',
    ),
  'el-puma': () =>
    spot('#E9DDB4') +
    path(
      'M62 206Q66 128 106 118Q90 96 98 66Q100 40 118 38Q130 40 138 52Q160 44 182 52Q190 40 202 38Q220 40 222 66Q230 96 214 118Q254 128 258 206Z',
      '#C98F52',
    ) +
    path(
      'M104 60Q106 48 118 48Q124 52 128 60L112 74ZM216 60Q214 48 202 48Q196 52 192 60L208 74Z',
      '#7A4E34',
    ) +
    path('M124 118Q126 96 160 96Q194 96 196 118Q190 146 160 148Q130 146 124 118Z', '#FBF0DA') +
    path('M150 104H170Q170 114 160 120Q150 114 150 104Z', '#A85A50') +
    line('M160 120V130M160 130Q150 140 140 132M160 130Q170 140 180 132', '#4A2E22', 4) +
    [136, 184]
      .map(
        (x) =>
          ell(x, 86, 11, 9, '#FFF3C0') +
          circle(x, 86, 6.4, '#5A7A3A') +
          circle(x, 86, 3.4, '#1E2438') +
          circle(x + 2, 84, 1.6, '#FFFFFF'),
      )
      .join('') +
    line('M122 76Q134 68 148 78M198 76Q186 68 172 78', '#7A4E34', 5) +
    line('M130 122L98 116M130 128L100 132M190 122L222 116M190 128L220 132', '#FFFDF4', 2.4) +
    path('M124 206Q130 160 160 158Q190 160 196 206Z', '#F0DDB8'),
  colgante: () =>
    spot('#F3DDB0') +
    rect(50, 18, 220, 14, '#8A5632', 'rx="5"') +
    rope('M104 34V84', 7) +
    rope('M216 34V84', 7) +
    [104, 216]
      .map(
        (x, i) =>
          path(`M${x - 38} 96H${x + 38}L${x + 28} 146H${x - 28}Z`, i ? '#C9663A' : LAKE) +
          rect(x - 42, 88, 84, 13, i ? '#E08A5A' : light(LAKE, 0.25), 'rx="5"') +
          line(`M${x} 84L${x - 36} 92M${x} 84L${x + 36} 92`, '#7A5A34', 4) +
          leaves(rng(`w4-colgante${i}`), x, 86, 42, 16, 40, 10, JADE) +
          leaves(rng(`w4-colgante-b${i}`), x - 28, 118, 12, 34, 20, 8, JADE) +
          leaves(rng(`w4-colgante-c${i}`), x + 30, 112, 10, 26, 16, 8, JADE),
      )
      .join(''),
  'la-cuerda': () =>
    spot('#DDE6DA') +
    rope(
      'M86 150Q60 88 120 66Q200 44 240 92Q264 146 200 170Q130 186 104 142Q94 100 146 92Q206 90 208 124Q200 150 160 142',
      16,
    ) +
    rope('M86 150Q88 176 60 196', 16),
  'el-nudo': () =>
    spot('#DDE6DA') +
    rope('M20 118H112Q150 118 170 84Q192 52 212 84Q226 118 178 132', 20) +
    rope('M300 118H208Q170 118 150 152Q128 184 108 152Q94 118 142 104L176 92', 20) +
    rope('M112 118Q136 118 152 104', 20),
  subir: () => spot('#DCE8C8') + steps() + arrow(110, 72, 58, JADE),
  bajar: () =>
    spot('#F6D9C8') +
    g(steps(), 'transform="translate(320 0) scale(-1 1)"') +
    arrow(214, 72, 122, RED),
  'el-barco': () =>
    view(
      sun(268, 42, 16) +
        cloud(rng('w4-barco'), 60, 52, 80) +
        water(146, '#2F86B8') +
        ship(152, 144, 0.92) +
        line('M44 184Q64 176 84 184T124 184T164 184T204 184T244 184', '#E4F2F4', 5),
    ),
  'el-regalo': () =>
    spot('#F6D9DA') +
    shade(160, 194, 84) +
    rect(94, 98, 132, 92, LAKE, 'rx="4"') +
    rect(94, 98, 34, 92, dark(LAKE, 0.2), 'rx="4"') +
    rect(84, 76, 152, 30, light(LAKE, 0.22), 'rx="5"') +
    rect(146, 76, 28, 114, RED) +
    path(
      'M160 76Q116 78 112 50Q122 28 146 48Q158 60 160 76ZM160 76Q204 78 208 50Q198 28 174 48Q162 60 160 76Z',
      RED,
    ) +
    path(
      'M150 68Q130 66 126 52Q136 44 150 68ZM170 68Q190 66 194 52Q184 44 170 68Z',
      dark(RED, 0.35),
    ) +
    ell(160, 74, 13, 10, light(RED, 0.2)),
  'la-paz': () =>
    view(
      sun(66, 52, 18) +
        path(
          'M84 124Q92 96 126 98Q150 98 170 108Q176 56 236 30Q244 74 216 110Q252 108 288 126Q258 134 236 132Q206 164 150 158Q104 154 96 128Z',
          '#FFFFFF',
        ) +
        path(
          'M170 108Q196 92 236 30Q244 74 216 110Q196 128 170 108ZM150 158Q206 164 236 132Q190 146 128 142Q136 154 150 158Z',
          '#CFDDE8',
        ) +
        path('M96 114L74 122L96 128Z', '#E9A23E') +
        circle(108, 114, 4, '#1E2438') +
        line('M74 122Q56 134 48 156', JADE, 4) +
        [
          [70, 128, 150],
          [62, 136, 250],
          [56, 144, 140],
          [50, 152, 240],
        ]
          .map(([x, y, a]) => leafAt(x, y, a, 24, JADE))
          .join(''),
      '#5FA3DC',
      '#EAF3F0',
    ),
  peligroso: () =>
    spot('#F6E3A8') +
    path(
      'M160 28Q168 28 173 37L250 178Q254 192 238 194H82Q66 192 70 178L147 37Q152 28 160 28Z',
      '#2E2A30',
    ) +
    path('M160 48L234 182H86Z', MAIZE) +
    path('M150 88H170L166 142H154Z', '#2E2A30') +
    circle(160, 161, 10, '#2E2A30'),
  'el-miedo': () =>
    face('talk-o', {
      hair: '#7E3D22',
      top: '#5B7F86',
      bg: '#B9C0DA',
      long: true,
      x: 160,
      y: 92,
      k: 1.12,
      over: line('M-25 -14Q-14 -25 -5 -19M25 -14Q14 -25 5 -19', '#7E3D22', 4) + drops(37, -10),
    }) +
    line(
      'M50 78q-9 9 0 18t0 18M66 70q-9 9 0 18t0 18M270 78q9 9 0 18t0 18M254 70q9 9 0 18t0 18',
      '#5B6FA3',
      5,
    ),
  'la-rabia': () =>
    face('rest', {
      hair: '#2A1D1C',
      top: '#5A4A66',
      bg: '#F2A08A',
      y: 92,
      k: 1.12,
      over:
        ell(-19, 11, 11, 7, '#D8303A', 'opacity="0.6"') +
        ell(19, 11, 11, 7, '#D8303A', 'opacity="0.6"') +
        rect(-15, 13, 30, 19, '#D3A07B', 'rx="8"') +
        line('M-11 27Q0 17 11 27', '#8E3B34', 4.4) +
        line('M-26 -21L-6 -11M26 -21L6 -11', '#2A1D1C', 6),
    }) + line('M62 56L84 72M48 92H74M258 56L236 72M272 92H246', RED, 8),
  'la-alegria': () =>
    face('happy', { hair: '#54301F', top: '#E9A23E', bg: '#FFE39A', y: 96, k: 1.12 }) +
    [
      [52, 70, RED],
      [80, 36, LAKE],
      [118, 26, JADE],
      [206, 26, RED],
      [242, 40, LAKE],
      [270, 74, JADE],
      [44, 118, JADE],
      [280, 118, RED],
      [66, 98, MAIZE],
      [258, 100, MAIZE],
    ]
      .map(([x, y, c], i) =>
        g(rect(-7, -4, 14, 8, c, 'rx="2"'), `transform="translate(${x} ${y}) rotate(${i * 41})"`),
      )
      .join(''),
  'la-tristeza': () =>
    face('puzzled', {
      hair: '#3A261B',
      top: '#5B6B84',
      bg: '#B9C6DA',
      long: true,
      y: 100,
      k: 1.08,
      over:
        rect(-15, 13, 30, 19, '#D3A07B', 'rx="8"') +
        line('M-10 27Q0 16 10 27', '#8E3B34', 3.8) +
        drops(-15, 16) +
        drops(17, 22),
    }) +
    [
      [96, 40, 22],
      [122, 30, 26],
      [152, 34, 22],
    ]
      .map(([x, y, s]) => circle(x - 34, y, s, '#8E9AB4'))
      .join('') +
    line('M56 70l-6 16M80 72l-6 16M104 70l-6 16', '#5B86B4', 5),
  diferente: () =>
    spot('#E4DDEA') +
    [
      [88, 0],
      [160, 1],
      [232, 0],
    ]
      .map(([x, q]) =>
        q
          ? path(`M${x - 34} 144V84H${x + 34}V144Z`, RED) +
            rect(x - 34, 84, 13, 60, dark(RED, 0.25))
          : circle(x, 114, 34, LAKE) + circle(x - 10, 102, 11, light(LAKE, 0.5)),
      )
      .join(''),
  'el-mismo': () =>
    spot('#E4DDEA') +
    [104, 216]
      .map((x) => circle(x, 114, 42, LAKE) + circle(x - 13, 99, 13, light(LAKE, 0.5)))
      .join('') +
    line('M150 104H170M150 122H170', '#3A3444', 7),
  'el-publico': () =>
    view(
      rect(0, 0, W, 66, '#F6D98A') +
        path('M0 0H70Q60 44 0 70ZM320 0H250Q260 44 320 70Z', RED) +
        [
          [92, 0],
          [132, 7],
          [172, 14],
        ]
          .map(([y, dx], q) =>
            Array.from({ length: 8 }, (_, i) => {
              const x = -4 + i * 46 + dx * 2;
              return (
                circle(x, y, 17, ['#3A261B', '#7E5A34', '#1E1A1E', '#A86A3A'][(i + q) % 4]) +
                path(
                  `M${x - 24} ${y + 44}Q${x - 24} ${y + 14} ${x} ${y + 14}Q${x + 24} ${y + 14} ${x + 24} ${y + 44}Z`,
                  ['#5B7F86', '#C9663A', '#6F8A5A', '#7A5A86'][(i * 3 + q) % 4],
                )
              );
            }).join(''),
          )
          .join(''),
      '#5A3444',
      '#8A4A54',
    ),
  'la-ceja': () =>
    spot('#E3B48E') +
    path('M60 126Q110 78 160 84Q222 88 258 126Q214 162 160 162Q104 162 60 126Z', '#FFFDF6') +
    circle(162, 122, 36, '#6B4A2C') +
    circle(162, 122, 28, '#8F683E') +
    circle(162, 122, 16, '#1E1A1A') +
    circle(172, 111, 7, '#FFFFFF') +
    path('M58 126Q110 74 160 80Q222 84 262 126Q214 96 160 94Q110 92 58 126Z', '#3A261B') +
    path('M54 76Q100 28 164 32Q226 36 268 68Q216 56 164 56Q104 56 54 76Z', '#3A261B') +
    line(
      'M76 62l10 -12M104 50l8 -12M134 46l6 -11M166 45l4 -11M198 49l2 -11M226 55l0 -10',
      '#6B4A30',
      4,
    ) +
    path('M286 26L272 52M286 26l-2 0', 'none') +
    g(
      path('M0 -30L18 -6H7V22H-7V-6H-18Z', RED),
      'transform="translate(278 30) rotate(236) scale(0.8)"',
    ),
  'la-trenza': () =>
    spot('#E4DDEA') +
    clip(
      rect(0, 0, W, 214, '#000'),
      rect(140, 92, 40, 40, '#D3A07B') +
        path('M78 220Q80 130 160 128Q240 130 242 220Z', '#5B7F86') +
        ell(160, 72, 48, 52, '#54301F') +
        line(
          'M118 60Q134 92 158 112M202 60Q186 92 162 112M138 32Q146 74 158 110M182 32Q174 74 162 110M160 22V108',
          '#7E4E30',
          4,
        ) +
        [0, 1, 2, 3, 4]
          .map((i) => {
            const y = 118 + i * 17;
            const w = 21 - i * 2;
            return g(
              ell(-w * 0.45, 0, w, 11, '#54301F', `transform="rotate(32 ${-w * 0.45} 0)"`) +
                ell(w * 0.45, 5, w, 11, '#6E4228', `transform="rotate(-32 ${w * 0.45} 5)"`) +
                line(`M${-w * 0.9} -5L${w * 0.2} 5M${w} 0L0 9`, '#9A6A44', 2.6),
              `transform="translate(160 ${y})"`,
            );
          })
          .join('') +
        rect(148, 197, 24, 9, RED, 'rx="4"') +
        path('M150 206Q160 224 170 206Z', '#54301F'),
    ),
};

export const zone4Words = Object.entries(things).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'sprite',
  draw: () => svg(W, H, draw()),
}));
