/**
 * The things for the hall of La Casa. The player gets them with the levels
 * (content/progress/progress.json). Their places are in src/scenes/defs/casaHall.ts.
 * The light comes from the lamp on the right, as in the rest of the hall.
 */
import {
  C,
  blur,
  circle,
  clip,
  contact,
  dark,
  ell,
  g,
  leaves,
  light,
  line,
  lin,
  path,
  pot,
  rad,
  rect,
  rng,
  svg,
} from '../lib.mjs';

/** Small lights on two cords, under the beam. */
function lights() {
  const [d, glow] = rad([
    [0, '#FFE9B8', 0.95],
    [0.35, C.lamp, 0.45],
    [1, C.lamp, 0],
  ]);
  const arcs = [
    [6, 268],
    [268, 532],
    [532, 794],
  ];
  let cords = '';
  let bulbs = '';
  for (const [from, to] of arcs) {
    cords += line(`M${from} 12Q${(from + to) / 2} 92 ${to} 12`, '#4A3226', 3.4);
    cords += circle(from, 12, 5, C.iron) + circle(to, 12, 5, C.iron);
    for (let i = 1; i < 7; i += 1) {
      const t = i / 7;
      const x = from + (to - from) * t;
      const y = 12 + 160 * t * (1 - t);
      bulbs += circle(x, y + 15, 26, glow);
      bulbs += rect(x - 4, y, 8, 8, C.iron, 'rx="2"');
      bulbs += path(
        `M${x - 6} ${y + 8}Q${x - 10} ${y + 18} ${x} ${y + 26}Q${x + 10} ${y + 18} ${x + 6} ${y + 8}Z`,
        '#FFD98A',
      );
      bulbs += ell(x + 1.5, y + 15, 3, 5.5, '#FFF8E4');
    }
  }
  return svg(800, 100, d + cords + bulbs);
}

/** A ginger cat, asleep on the warm radio. */
function cat() {
  const c = '#D98B45';
  const [d, f] = lin(
    [
      [0, dark(c, 0.34)],
      [0.55, c],
      [1, light(c, 0.32)],
    ],
    [0, 0.4, 1, 0],
  );
  const body = 'M14 78Q8 40 48 28Q92 14 124 34Q148 50 140 78Q132 92 78 92Q22 92 14 78Z';
  return svg(
    154,
    100,
    d +
      contact(78, 91, 66, 6, 0.4) +
      path(body, f) +
      clip(
        path(body, '#000'),
        line(
          'M58 24Q54 40 62 54M78 20Q74 38 82 52M98 22Q94 38 102 50M118 30Q112 42 118 54',
          dark(c, 0.36),
          6,
          'opacity="0.6"',
        ) + ell(74, 92, 60, 14, dark(c, 0.4), 'opacity="0.4"'),
      ) +
      // The tail goes round to the nose.
      line('M136 72Q138 92 98 90Q72 90 58 84', dark(c, 0.3), 17) +
      line('M136 71Q136 88 98 87Q72 87 58 81', c, 13) +
      line('M70 84Q62 84 57 81', '#F6EFE2', 12) +
      // The head.
      path('M16 46L16 20L34 34Z', dark(c, 0.16)) +
      path('M48 34L64 20L64 46Z', c) +
      path('M20 40L20 28L29 35ZM53 35L61 28L61 41Z', '#E9A79A') +
      ell(40, 56, 28, 23, c) +
      ell(34, 60, 22, 18, dark(c, 0.14), 'opacity="0.4"') +
      ell(40, 65, 14, 10, '#F6EFE2') +
      line('M40 34v9M33 36v7M47 36v7', dark(c, 0.4), 3.4, 'opacity="0.7"') +
      line('M23 55q5 5 10 1M47 56q5 4 10 -1', '#3A2417', 2.6) +
      path('M37 61h6l-3 4Z', '#C4625A') +
      line('M40 65q-3 5 -7 3M40 65q3 5 7 3', '#3A2417', 1.8) +
      line('M22 64L6 62M22 68L8 71M58 64L73 61M58 68L72 70', '#F6EFE2', 1.4, 'opacity="0.85"'),
  );
}

/** A Spanish guitar on its hook. */
function guitar() {
  const c = '#C8843C';
  const [d, f] = lin(
    [
      [0, dark(c, 0.3)],
      [0.55, c],
      [1, light(c, 0.35)],
    ],
    [0, 0, 1, 0],
  );
  const body =
    'M50 126Q24 122 20 146Q18 162 26 172Q8 186 10 212Q14 244 50 244Q86 244 90 212Q92 186 74 172Q82 162 80 146Q76 122 50 126Z';
  return svg(
    100,
    252,
    d +
      blur(4, path(body, C.shadowDeep, 'opacity="0.35" transform="translate(-6 5)"')) +
      line('M50 6v10', C.iron, 5) +
      path(body, dark('#7B4A24', 0.1), 'transform="translate(-2 1)"') +
      path(body, f) +
      line(
        'M50 131Q28 128 25 147Q24 160 31 172Q14 188 15 212Q19 239 50 239Q81 239 85 212Q86 188 69 172Q76 160 75 147Q72 128 50 131Z',
        '#5B3420',
        1.8,
        'opacity="0.7"',
      ) +
      circle(50, 172, 15, '#8A5A34') +
      circle(50, 172, 12, '#2B1A14') +
      circle(
        50,
        172,
        17,
        'none',
        `stroke="${C.geranium}" stroke-width="2" stroke-dasharray="3 2.4"`,
      ) +
      rect(32, 212, 36, 6, '#4A2C17', 'rx="2"') +
      path('M44 46H56L57 160H43Z', '#4A2C17') +
      [60, 74, 88, 101, 113, 124, 134].map((y) => line(`M44 ${y}H56`, '#D8BC8A', 1.3)).join('') +
      path('M41 14Q50 8 59 14L57 48H43Z', '#7B4A24') +
      [20, 29, 38].map((y) => circle(38, y, 3, '#F6EFE2') + circle(62, y, 3, '#F6EFE2')).join('') +
      line('M46.5 46V214M50 46V214M53.5 46V214', '#FBF3E0', 0.9, 'opacity="0.9"') +
      line('M80 200Q84 226 62 234', '#FFF3D6', 3, 'opacity="0.4"'),
  );
}

/** A globe on a wooden foot. */
function globe() {
  const [d, sea] = rad(
    [
      [0, '#9CCBEA'],
      [0.6, '#4F86A8'],
      [1, '#2F5878'],
    ],
    [0.62, 0.34, 0.75],
  );
  const ball = circle(45, 46, 32, '#000');
  return svg(
    90,
    120,
    d +
      contact(45, 113, 28, 4, 0.4) +
      path('M22 112Q45 100 68 112Q66 117 45 117Q24 117 22 112Z', C.wood) +
      rect(41, 84, 8, 24, dark(C.wood, 0.15), 'rx="3"') +
      circle(45, 46, 32, sea) +
      clip(
        ball,
        g(
          path('M38 12Q58 10 60 22Q56 30 48 28Q52 36 44 38Q34 34 32 24Z', '#C9B25E') +
            path('M44 40Q62 36 66 50Q62 66 52 74Q46 64 46 54Q38 50 44 40Z', '#B98B5A') +
            path('M14 30Q26 26 28 40Q24 46 26 58Q20 70 14 60Z', '#7A8450') +
            path('M70 30Q80 34 80 46Q72 46 70 30Z', '#7A8450'),
          'opacity="0.95"',
        ) +
          line(
            'M13 46Q45 58 77 46M18 28Q45 38 72 28M20 66Q45 76 70 66',
            '#F6EFE2',
            1,
            'opacity="0.45"',
          ) +
          ell(22, 62, 22, 30, '#1F3A58', 'opacity="0.35"'),
      ) +
      ell(57, 30, 7, 5, '#FFFFFF', 'opacity="0.5" transform="rotate(30 57 30)"') +
      line('M58 9Q87 28 78 58Q68 84 45 85', C.gold, 4.4) +
      circle(58, 10, 4, C.gold) +
      circle(45, 85, 4, C.gold),
  );
}

/** A small lemon tree in a clay pot, with five lemons. */
function lemon() {
  const r = rng('lemon-tree');
  const fruit = [
    [62, 92],
    [118, 58],
    [160, 112],
    [104, 138],
    [142, 168],
  ];
  return svg(
    220,
    340,
    contact(110, 330, 62, 8, 0.4) +
      line('M110 280Q104 230 112 170', '#6B4A33', 13) +
      line('M114 278Q109 230 116 176', '#A07850', 4, 'opacity="0.7"') +
      line('M110 210Q86 190 76 160M112 200Q136 184 146 158', '#6B4A33', 6) +
      leaves(r, 110, 112, 86, 82, 150, 15, '#5F7A3E') +
      fruit
        .map(
          ([x, y]) =>
            path(
              `M${x} ${y - 17}Q${x + 15} ${y - 8} ${x + 12} ${y + 6}Q${x + 6} ${y + 14} ${x} ${y + 19}Q${x - 6} ${y + 14} ${x - 12} ${y + 6}Q${x - 15} ${y - 8} ${x} ${y - 17}Z`,
              '#F2C93A',
            ) +
            path(
              `M${x} ${y + 19}Q${x - 6} ${y + 14} ${x - 12} ${y + 6}Q${x - 15} ${y - 8} ${x} ${y - 17}Q${x - 6} ${y} ${x} ${y + 19}Z`,
              '#C9962A',
              'opacity="0.6"',
            ) +
            ell(x + 5, y - 4, 3, 5, '#FFF3B8', 'opacity="0.8"') +
            ell(x + 3, y - 18, 8, 3.6, '#7F9A4C', `transform="rotate(-24 ${x} ${y - 18})"`),
        )
        .join('') +
      pot(110, 330, 96, 66),
  );
}

/** A brass telescope on three legs. It looks out of the window. */
function telescope() {
  const c = '#C9973A';
  const [d, f] = lin([
    [0, light(c, 0.5)],
    [0.4, c],
    [1, dark(c, 0.45)],
  ]);
  const tube = (x, w, h) => rect(x, -h / 2, w, h, f, 'rx="3"');
  return svg(
    240,
    340,
    d +
      contact(130, 330, 84, 7, 0.35) +
      line('M130 142L62 328', dark(C.wood, 0.2), 9) +
      line('M130 142L134 332', C.wood, 9) +
      line('M130 142L202 328', light(C.wood, 0.12), 9) +
      line('M92 246Q132 258 170 244', C.iron, 3) +
      circle(130, 138, 11, C.iron) +
      g(
        tube(-104, 20, 52) +
          tube(-86, 96, 42) +
          tube(8, 54, 32) +
          tube(60, 34, 23) +
          rect(92, -14, 8, 28, C.iron, 'rx="3"') +
          rect(4, -23, 9, 46, dark(c, 0.3), 'rx="3"') +
          rect(56, -18, 7, 36, dark(c, 0.3), 'rx="3"') +
          rect(-80, -14, 84, 6, '#FFF3D6', 'rx="3" opacity="0.6"'),
        'transform="translate(128 112) rotate(24)"',
      ),
  );
}

const item = (id, width, height, draw, style = 'figure') => ({
  file: `art/home/${id}.webp`,
  width,
  height,
  scale: 1.5,
  style,
  draw,
});

export const homeArt = [
  item('lights', 800, 100, lights, 'clean'),
  item('cat', 154, 100, cat),
  item('guitar', 100, 252, guitar),
  item('globe', 90, 120, globe),
  item('lemon', 220, 340, lemon),
  item('telescope', 240, 340, telescope),
];
