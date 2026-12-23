/**
 * La Biblioteca: Rosa's library, and four places inside its books.
 * The bake tool engraves these drawings: ink lines with a light wash (art bible 2.2).
 * In the books, the ground is the open page: rows of text become furrows, water and paving.
 */
import {
  C,
  at,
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
  plain,
  pool,
  rad,
  rect,
  rng,
  roof,
  tree,
  windmill,
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { ground, stone } from './zone2.mjs';
import { hillCity } from './zone3.mjs';
import { tome } from './zone3-people.mjs';
import { Z5 } from './zone5-people.mjs';

const L = -320;
const R = 2240;
const W = R - L;
const n = (v) => Math.round(v * 10) / 10;
const PAGE = '#EFE4CB';

/** The darker edge of an old picture. The middle stays bright. */
const edge = (a = 0.5) => {
  const [d, f] = rad(
    [
      [0, Z5.sepia, 0],
      [0.62, Z5.sepia, 0],
      [1, Z5.sepia, a],
    ],
    [0.5, 0.44, 0.72],
  );
  return d + rect(L, -180, W, 1440, f);
};

/** One row of writing. It is only marks: art has no text. */
function writing(r, x0, x1, y, h, bend = () => 0, ink = '#94805F') {
  let out = '';
  for (let x = x0; x < x1;) {
    const w = h * r.range(1.4, 5);
    if (r() < 0.9) {
      const y0 = y + bend(x);
      const y1 = y + bend(x + w);
      let d = `M${n(x)} ${n(y0)}`;
      const steps = Math.max(2, Math.round(w / (h * 0.55)));
      for (let k = 1; k <= steps; k += 1) {
        const t = k / steps;
        d += `L${n(x + w * t)} ${n(y0 + (y1 - y0) * t + (k % 2 ? -h * r.range(0.25, 0.6) : h * 0.16))}`;
      }
      out += line(d, ink, n(Math.max(1.6, h * 0.13)));
    }
    x += w + h * 0.7;
  }
  return out;
}

/** The open page of the book, from y down to the bottom. `lift` bends the far edge. */
export function openPage(r, y, { lift = 26, colour = PAGE, first = 34 } = {}) {
  const top = (x) => -lift * Math.abs(Math.sin(((x - 960) / 1280) * Math.PI)) ** 0.8;
  let d = `M${L} ${n(y + top(L))}`;
  for (let x = L; x <= R; x += 40) d += `L${x} ${n(y + top(x))}`;
  const [dp, fp] = lin([
    [0, light(colour, 0.4)],
    [0.3, colour],
    [1, dark(colour, 0.12)],
  ]);
  let out = dp + path(`${d}V1260H${L}Z`, fp);
  let row = y + first;
  for (let k = 0; row < 1080; k += 1) {
    const h = 8 + k * 2.2;
    const bend = (x) => top(x) * Math.max(0, 1 - k * 0.12);
    const m = 40 + k * 16;
    out += writing(r, L, 960 - m, row, h, bend) + writing(r, 960 + m, R, row, h, bend);
    row += h * 2.7;
  }
  // The fold in the middle.
  const [df, ff] = lin(
    [
      [0, Z5.sepia, 0],
      [0.46, Z5.sepia, 0.34],
      [0.5, Z5.sepia, 0.62],
      [0.54, Z5.sepia, 0.3],
      [1, Z5.sepia, 0],
    ],
    [0, 0, 1, 0],
  );
  out += df + path(`M940 ${y}H980L1100 1260H820Z`, ff);
  return out;
}

/** Long flat clouds of an old engraving. */
function clouds(r, list, colour = '#FFFDF4', shade = '#C9CBD0') {
  let out = '';
  for (const [x, y, w] of list)
    for (const [k, c] of [shade, colour].entries())
      for (let i = 0; i < 9; i += 1) {
        const t = i / 8;
        const s = w * r.range(0.08, 0.13) * (0.4 + Math.sin(Math.PI * t));
        out += ell(x + (t - 0.5) * w, y - s * 0.3 + (k ? -7 : 9), s * 1.5, s * 0.72, c);
      }
  return out;
}

/** Rays of light from one point. */
function rays(cx, cy, from, to, count, colour, a) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2;
    const w = i % 2 ? 0.02 : 0.035;
    const p = (q, s) => `${n(cx + Math.cos(q) * s)} ${n(cy + Math.sin(q) * s)}`;
    out += path(
      `M${p(t - w, from)}L${p(t - w, to)}L${p(t + w, to)}L${p(t + w, from)}Z`,
      colour,
      `opacity="${a}"`,
    );
  }
  return out;
}

export const swallow = (x, y, s, turn = 0) =>
  g(
    path(
      'M0 0Q-18 -26 -52 -30Q-30 -12 -14 6L-34 34L-6 16L-2 40L6 14Q28 4 60 14Q36 -10 14 -8Q12 -20 4 -20Q-2 -16 0 0Z',
      '#2C2F40',
    ) +
      path('M-2 4Q6 -6 12 -6Q12 6 4 12Z', '#F3ECDC') +
      circle(8, -14, 4, '#A6473A'),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"`,
  );

// ---- Rosa's library ----------------------------------------------------------------------

const BOOKS = [
  '#8B3A30',
  '#4C7A5C',
  '#5F87A8',
  '#C99A45',
  '#7A5A86',
  '#A8643E',
  '#3F5570',
  '#B98B5A',
];

/** One shelf of books. Some have lost their ink: they are empty paper. */
export function shelfRow(r, x, y, w, h, lost) {
  let out = '';
  for (let bx = x + 4; bx < x + w - 12;) {
    const bw = Math.min(r.range(16, 40), x + w - 4 - bx);
    const bh = h * r.range(0.66, 0.93);
    if (r() < 0.07) {
      bx += bw;
      continue;
    }
    const empty = r() < lost;
    const c = empty ? '#EFE6D2' : r.pick(BOOKS);
    const lean = r() < 0.08 ? 7 : 0;
    const [d, f] = lin(
      [
        [0, dark(c, 0.3)],
        [0.5, light(c, 0.12)],
        [1, dark(c, 0.22)],
      ],
      [0, 0, 1, 0],
    );
    out += g(
      d +
        rect(bx, y - bh, bw - 1.6, bh, f) +
        (empty
          ? ''
          : rect(bx, y - bh * 0.86, bw - 1.6, 5, '#E5C878') +
            rect(bx, y - bh * 0.2, bw - 1.6, 4, '#E5C878') +
            (bw > 24 ? rect(bx + 5, y - bh * 0.68, bw - 12, bh * 0.2, '#F0E2BE') : '')),
      lean ? `transform="rotate(${lean} ${n(bx)} ${y})"` : '',
    );
    bx += bw + (lean ? 12 : 0);
  }
  return out;
}

export function bookcase(r, x, w, top, base, rows, lost = 0.14) {
  const c = '#8A5F3C';
  let out = rect(x, top, w, base - top, dark(c, 0.62));
  const h = (base - top - 46) / rows;
  for (let i = 0; i < rows; i += 1) {
    const y = top + 24 + (i + 1) * h - 12;
    out += shelfRow(r, x + 20, y, w - 40, h - 14, lost);
    out +=
      rect(x + 12, y, w - 24, 13, light(c, 0.12)) + rect(x + 12, y + 13, w - 24, 9, dark(c, 0.6));
  }
  for (const px of [x, x + w - 24]) {
    const [d, f] = lin(
      [
        [0, light(c, 0.2)],
        [1, dark(c, 0.3)],
      ],
      [0, 0, 1, 0],
    );
    out +=
      d +
      rect(px, top, 24, base - top, f) +
      line(`M${px + 12} ${top + 40}V${base - 40}`, dark(c, 0.4), 3);
  }
  return (
    out +
    rect(x - 14, top - 20, w + 28, 34, light(c, 0.1)) +
    rect(x - 22, top - 34, w + 44, 16, light(c, 0.3)) +
    rect(x - 10, base - 26, w + 20, 34, c)
  );
}

const biblioteca = () => {
  const r = rng('biblioteca');
  let out = rect(L, -180, W, 900, '#EBDCBB');
  // Panels on the pale wall.
  for (const x of [384, 1236]) {
    out +=
      rect(x, 60, 300, 640, '#F1E6CB') +
      rect(x, 60, 300, 640, 'none', 'stroke="#C6AF84" stroke-width="7"') +
      rect(x + 16, 76, 268, 608, 'none', 'stroke="#D9C69E" stroke-width="3"');
  }
  // The ceiling: beams that go away from us.
  out += rect(L, -180, W, 176, '#A98058');
  for (let i = 0; i < 17; i += 1) {
    const x = L + i * 160;
    out += path(
      `M${x} -180H${x + 56}L${n(960 + (x + 48 - 960) * 0.94)} -6H${n(960 + (x + 6 - 960) * 0.94)}Z`,
      dark('#8A5F3C', 0.32),
    );
  }
  out += rect(L, -10, W, 26, '#8A5F3C') + rect(L, 16, W, 10, dark('#8A5F3C', 0.4));
  // The tall window: Villaluz in the evening.
  const arch = (k) =>
    `M${724 - k} ${640 + k}V270A${236 + k} ${220 + k} 0 0 1 ${1196 + k} 270V${640 + k}Z`;
  const [ds, fs] = lin([
    [0, '#B9D0DE'],
    [0.5, '#FBE3B8'],
    [1, '#FFF3D2'],
  ]);
  out += path(arch(34), '#C9A873') + path(arch(18), '#F4E8CC');
  out += clip(
    path(arch(0), '#000'),
    ds +
      rect(700, 20, 540, 640, fs) +
      rays(1080, 330, 60, 700, 22, '#FFFFFF', 0.4) +
      circle(1080, 330, 44, '#FFF8DC') +
      plain(r, 640, 640, 470, {
        haze: '#C8C4C6',
        depth: 150,
      }) +
      [
        [760, 600, 90, 74],
        [850, 610, 80, 60],
        [1010, 606, 96, 80],
        [1120, 612, 84, 62],
      ]
        .map(
          ([x, y, w, h]) =>
            rect(x, y - h, w, h + 50, '#F7EFDD') +
            rect(x, y - h, w * 0.34, h + 50, '#CFC8BC') +
            path(
              `M${x - 8} ${y - h}L${x + w * 0.3} ${y - h - 24}H${x + w * 0.7}L${x + w + 8} ${y - h}Z`,
              C.terra,
            ) +
            rect(x + w * 0.52, y - h * 0.6, 13, 20, '#5A6480'),
        )
        .join('') +
      rect(930, 440, 58, 210, '#F1E4C6') +
      rect(930, 440, 20, 210, '#C9BDA4') +
      path('M922 440L959 384L996 440Z', C.terra) +
      path('M950 500V478A10 10 0 0 1 970 478V500Z', '#5A6480'),
  );
  out +=
    line('M960 50V640M842 78V640M1078 78V640M724 270H1196M724 450H1196', '#8A5F3C', 9) +
    line(arch(0), '#6B4628', 10) +
    rect(676, 640, 568, 26, '#D8BC8A') +
    rect(676, 640, 568, 8, '#FBF0D4');
  // Bookcases, with a ladder.
  out += bookcase(r, -300, 640, 70, 706, 5) + bookcase(r, 1590, 640, 70, 706, 5, 0.3);
  out +=
    line('M1660 716L1744 60M1748 716L1832 60', '#C99A62', 15) +
    [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .map((i) => line(`M${n(1670 + i * 9.6)} ${n(640 - i * 74)}h88`, '#DDB47C', 11))
      .join('');
  // A picture on each panel: the map of the world, and Rosa's compass.
  out +=
    rect(430, 110, 208, 82, '#8A5F3C') +
    rect(440, 120, 188, 62, '#DCE4DC') +
    path(
      'M452 140Q470 124 494 134Q500 150 484 158Q470 178 462 160ZM540 132Q570 122 606 134Q612 152 584 156Q570 172 552 164Q556 146 540 132Z',
      '#B99A62',
    ) +
    circle(1386, 150, 44, '#C99A45') +
    circle(1386, 150, 34, '#FBF4DF') +
    path('M1386 120L1394 150L1386 180L1378 150Z', Z5.red) +
    line('M1356 150h8M1408 150h8', Z5.sepia, 4);
  // The floor: boards, and a carpet.
  const [df, ff] = lin([
    [0, '#D9B582'],
    [1, '#B98B5A'],
  ]);
  out += df + rect(L, 706, W, 560, ff);
  for (let i = -16; i <= 16; i += 1)
    out += line(`M${n(960 + i * 98)} 706L${n(960 + i * 250)} 1260`, '#7F5B38', 3);
  for (const [i, y] of [734, 776, 838, 926, 1050].entries())
    for (let k = -9; k < 9; k += 1) {
      const s = 98 + ((y - 706) / 554) * 152;
      if ((k + i) % 3 === 0) out += line(`M${n(960 + k * s)} ${y}h${n(s)}`, '#7F5B38', 3);
    }
  out += ground(706, 60, 0.4);
  out +=
    path('M560 806H1360L1500 1010H420Z', '#8F3A33') +
    path('M592 822H1328L1444 990H476Z', '#D9B565') +
    path('M606 830H1314L1424 982H496Z', '#3F6478') +
    [0, 1, 2, 3, 4]
      .map((i) =>
        at(
          720 + i * 120,
          904,
          path('M0 -44L50 0L0 44L-50 0Z', '#E9D6A4') + path('M0 -24L27 0L0 24L-27 0Z', '#8F3A33'),
        ),
      )
      .join('');
  // The table, with the open book. A story comes out of it.
  out +=
    contact(960, 800, 330, 20, 0.5) +
    path('M700 690H736L728 800H708ZM1184 690H1220L1212 800H1192Z', '#6B4628') +
    rect(676, 676, 568, 28, '#A8754A') +
    rect(676, 676, 568, 8, '#D9AE78') +
    rect(700, 704, 520, 20, '#7F5535');
  const glow = pool(960, 560, 250, 190, '#FFF6D0', 0.95);
  out +=
    glow +
    path('M800 668Q880 634 960 662Q1040 634 1120 668L1134 680H786Z', Z5.red) +
    path('M808 660Q884 622 960 652V674Q884 646 808 672Z', '#FFFAEC') +
    path('M1112 660Q1036 622 960 652V674Q1036 646 1112 672Z', '#F4EAD2') +
    line(
      'M830 654Q890 632 946 652M836 662Q890 642 946 662M974 652Q1030 632 1090 654M974 662Q1030 642 1084 662',
      Z5.sepia,
      3,
      'stroke-dasharray="14 5 22 6"',
    );
  // Ink rises from the page: hills, two windmills and a rider.
  out +=
    path(
      'M826 646Q860 606 900 622Q940 588 990 614Q1040 592 1094 646Q1030 628 960 648Q890 628 826 646Z',
      '#C9B27E',
    ) +
    windmill(892, 622, 62, '#C9B6A4') +
    windmill(1040, 612, 76, '#C9B6A4') +
    g(
      path(
        'M0 0q-3 -18 8 -22h30q10 -2 14 -14l10 2l2 10l-10 4q-2 14 -10 16l2 22h-5l-5 -18h-22l-6 18h-5l2 -20Z',
        '#3A3436',
      ) +
        path('M16 -22q-2 -20 6 -26q10 2 8 26Z', '#6D7480') +
        circle(22, -55, 6, '#D8A98A') +
        path('M13 -58h18l-4 -7h-10Z', '#C99A45') +
        line('M20 -30L64 -66', '#3A3436', 3),
      'transform="translate(944 606) scale(0.92)"',
    ) +
    line('M1112 632Q1160 590 1130 556Q1106 530 1144 500', Z5.sepia, 3) +
    [
      [1140, 494, 0.32, 20],
      [806, 566, 0.3, -30],
      [780, 520, 0.24, -10],
    ]
      .map((s) => swallow(...s))
      .join('');
  // The ink pot has fallen.
  out +=
    path(
      'M1158 676Q1186 664 1216 676Q1232 712 1222 736Q1216 748 1212 734Q1208 712 1198 708Q1190 738 1182 712Q1172 696 1158 676Z',
      Z5.ink,
    ) +
    g(
      rect(-15, -28, 34, 28, '#5F87A8', 'rx="6"') + rect(-7, -38, 18, 12, '#3F5570', 'rx="3"'),
      'transform="translate(1170 676) rotate(70)"',
    ) +
    tome(724, 660, 66, 26, '#4C7A5C', 0) +
    tome(728, 636, 58, 24, '#C99A45', -4);
  return full(out + edge(0.42) + floorShade('#B98B5A'));
};

/** The near ground goes to one colour, for tall phones. */
const floorShade = (colour) => {
  const [d, f] = lin([
    [0, colour, 0],
    [0.8, colour, 1],
    [1, colour, 1],
  ]);
  return d + rect(L, 1000, W, 270, f);
};

// ---- Don Quijote: the plain with the windmills --------------------------------------------------

const mancha = () => {
  const r = rng('mancha');
  let out = sky('#8FB3CC', '#CFE0E2', '#FFF1CC', 0.34);
  out += rays(960, 330, 120, 1500, 30, '#FFFFFF', 0.3) + pool(960, 330, 430, 330, '#FFF9DE', 1);
  out += clouds(r, [
    [180, 60, 620],
    [1640, 20, 700],
    [1180, 150, 380],
    [-120, 230, 420],
    [2060, 220, 420],
  ]);
  out += plain(r, L, W, 520, { haze: '#BFC7CC', depth: 150 });
  // The hill with the windmills.
  out += path(`M${L} 640Q200 560 560 566Q900 470 1240 556Q1700 560 ${R} 640V760H${L}Z`, '#D9BE7C');
  out += path(`M${L} 690Q300 610 700 640Q1100 590 1500 650Q1900 620 ${R} 680V760H${L}Z`, '#C4A562');
  for (const [x, y, s] of [
    [1210, 556, 150],
    [720, 552, 190],
    [968, 520, 262],
  ]) {
    out += contact(x + s * 0.2, y + 4, s * 0.5, 9, 0.5) + windmill(x, y + 4, s, '#E9DFC8');
    out += path(
      `M${x - s * 0.09} ${y + 4}V${n(y - s * 0.2)}A${s * 0.09} ${s * 0.09} 0 0 1 ${n(x + s * 0.09)} ${n(y - s * 0.2)}V${y + 4}Z`,
      '#5A4632',
    );
    out += rect(x - s * 0.05, y - s * 0.55, s * 0.1, s * 0.12, '#5A4632');
  }
  // Rows of text become furrows and roads.
  for (let k = 0; k < 6; k += 1) {
    const y = 592 + k * 17;
    const bend = (x) =>
      -Math.sin(((x - L) / W) * Math.PI) * (52 - k * 7) + Math.sin(x / 210 + k) * 6;
    out += writing(r, L, R, y + 46, 7 + k * 1.2, bend);
  }
  for (const [x, y, s] of [
    [60, 660, 60],
    [250, 640, 44],
    [1720, 650, 56],
    [1900, 668, 66],
    [2090, 660, 50],
    [-180, 672, 62],
  ])
    out +=
      contact(x + 10, y, s * 0.7, 7, 0.4) +
      rect(x - 4, y - s * 0.5, 9, s * 0.5, '#6B4F36') +
      leaves(r, x, y - s * 0.8, s * 0.62, s * 0.42, 46, 8, '#7F8F58');
  // The road runs from the hill down into the page.
  out += path(
    'M940 560Q890 606 1000 640Q1070 670 890 740H1030Q1160 668 1070 630Q986 604 966 560Z',
    '#F3E3B8',
  );
  out += openPage(r, 716, { lift: 20 });
  return full(out + edge(0.5) + floorShade('#DCCBAD'));
};

// ---- Lazarillo: the bridge of Salamanca ---------------------------------------------------------

/** A tower with a small dome. */
const spire = (x, base, w, h, c, dome = true) => {
  const [d, f] = lin(
    [
      [0, dark(c, 0.3)],
      [0.6, c],
      [1, light(c, 0.3)],
    ],
    [0, 0, 1, 0],
  );
  let out = d + rect(x - w / 2, base - h, w, h, f);
  for (const k of [0.12, 0.4, 0.68])
    out += rect(x - w / 2 - 5, base - h + h * k, w + 10, 7, light(c, 0.35));
  for (const k of [0.2, 0.48])
    for (const s of [-0.22, 0.22])
      out += path(
        `M${n(x + s * w - w * 0.1)} ${n(base - h + h * (k + 0.17))}V${n(base - h + h * k + w * 0.1)}A${w * 0.1} ${w * 0.1} 0 0 1 ${n(x + s * w + w * 0.1)} ${n(base - h + h * k + w * 0.1)}V${n(base - h + h * (k + 0.17))}Z`,
        dark(c, 0.6),
      );
  const y = base - h;
  if (dome)
    out +=
      rect(x - w * 0.36, y - w * 0.3, w * 0.72, w * 0.3, f) +
      path(
        `M${x - w * 0.4} ${n(y - w * 0.3)}Q${x - w * 0.38} ${n(y - w * 0.86)} ${x} ${n(y - w * 0.92)}Q${x + w * 0.38} ${n(y - w * 0.86)} ${x + w * 0.4} ${n(y - w * 0.3)}Z`,
        light(c, 0.1),
      ) +
      rect(x - w * 0.09, y - w * 1.14, w * 0.18, w * 0.24, c) +
      line(
        `M${x} ${n(y - w * 1.14)}V${n(y - w * 1.5)}M${n(x - w * 0.1)} ${n(y - w * 1.38)}h${n(w * 0.2)}`,
        Z5.ink,
        4,
      );
  for (const s of [-1, 1])
    out += path(`M${x + s * w * 0.5 - 7} ${y}l7 ${n(-w * 0.4)}l7 ${n(w * 0.4)}Z`, light(c, 0.2));
  return out;
};

/** The old stone bull at the end of the bridge. */
const bull = (x, y, s) => {
  const c = '#8E8474';
  return (
    contact(x + 10, y + 6, 150 * s, 14, 0.5) +
    at(
      x,
      y,
      rect(-140, -26, 280, 32, '#CFC4AC') +
        rect(-150, -34, 300, 14, '#E4DAC2') +
        path(
          'M-112 -34V-92Q-124 -150 -84 -164Q-20 -182 40 -170Q62 -200 100 -190Q134 -182 134 -150Q132 -124 104 -118Q96 -98 86 -92V-34H52V-84Q0 -70 -66 -84V-34Z',
          c,
        ) +
        path('M-112 -34V-92Q-116 -112 -110 -126Q-90 -92 -66 -84V-34Z', dark(c, 0.3)) +
        path('M52 -84Q0 -70 -66 -84Q-60 -104 -20 -104Q30 -104 60 -112Z', dark(c, 0.34)) +
        path(
          'M78 -190Q74 -214 92 -222Q88 -204 98 -190ZM58 -178Q40 -186 34 -204Q52 -200 68 -190Z',
          light(c, 0.3),
        ) +
        circle(110, -160, 5, Z5.ink) +
        line('M118 -132h12M-104 -128Q-128 -96 -120 -60', dark(c, 0.5), 5) +
        line('M-70 -158Q-10 -172 44 -160', light(c, 0.6), 5),
      s,
    )
  );
};

const tormes = () => {
  const r = rng('tormes');
  let out = sky('#A9BFC8', '#DDE4DC', '#FBE8C2', 0.36);
  out += pool(560, 260, 420, 280, '#FFF8E0', 1);
  out += clouds(r, [
    [120, 30, 560],
    [900, 70, 520],
    [1760, 40, 620],
    [-160, 210, 380],
    [2080, 230, 340],
  ]);
  // The city on its hill, with the two cathedrals.
  out += hillCity(r, 480, 1640, 390, 590, { haze: '#EBD3A8', t: 0.42 });
  const gold = '#D9B27C';
  out +=
    rect(900, 330, 300, 150, gold) +
    [0, 1, 2, 3, 4, 5]
      .map(
        (i) =>
          rect(912 + i * 50, 316, 18, 164, light(gold, 0.35)) +
          path(`M${914 + i * 50} 318l7 -30l7 30Z`, gold),
      )
      .join('') +
    path('M890 332L920 296H1180L1210 332Z', '#B9785A') +
    spire(870, 500, 84, 360, gold) +
    spire(1120, 330, 104, 96, gold) +
    spire(1246, 490, 54, 190, mix(gold, '#C9BDA4', 0.4), false) +
    path('M1216 300L1246 214L1276 300Z', '#A9907A');
  // The far bank.
  out += path(`M${L} 560Q300 520 700 548Q1300 530 ${R} 556V610H${L}Z`, '#A9AF7C');
  for (let i = 0; i < 26; i += 1) {
    const x = L + 30 + i * 98 + r.range(-26, 26);
    const s = r.range(26, 52);
    if (x > 330 && x < 520) continue;
    out += leaves(
      r,
      x,
      548 - s * 0.6,
      s * 0.8,
      s * 0.8,
      40,
      8,
      r.pick(['#8C9C5E', '#A3A866', '#7B8F5E']),
    );
  }
  // The river: rows of text become small waves.
  const [dw, fw] = lin([
    [0, '#DDE6DE'],
    [0.4, '#A9C2C6'],
    [1, '#7FA3AE'],
  ]);
  out += dw + rect(L, 584, W, 160, fw);
  for (let k = 0; k < 5; k += 1)
    out += writing(r, L, R, 612 + k * 23, 6 + k, (x) => Math.sin(x / 90 + k * 1.7) * 4, '#5E8794');
  // The Roman bridge.
  const deck = 520;
  const base = 660;
  const c = '#D3BC92';
  const span = 214;
  let holes = '';
  let rings = '';
  for (let i = -2; i < 11; i += 1) {
    const x = -30 + i * span;
    holes += `M${x - 78} 700V${deck + 92}A78 62 0 0 1 ${x + 78} ${deck + 92}V700Z`;
    rings +=
      path(
        `M${x - 78} ${deck + 92}A78 62 0 0 1 ${x + 78} ${deck + 92}`,
        'none',
        `stroke="${light(c, 0.4)}" stroke-width="20" stroke-dasharray="17 3"`,
      ) +
      path(
        `M${x + 84} ${base + 14}V${deck + 72}L${x + span / 2} ${deck + 52}L${x + span - 84} ${deck + 72}V${base + 14}Q${x + span / 2} ${base + 30} ${x + 84} ${base + 14}Z`,
        dark(c, 0.14),
      );
  }
  // The stones of the bridge, cut by the arches.
  out += `<clipPath id="tormes-bridge"><path clip-rule="evenodd" d="M${L} ${deck}H${R}V${base}H${L}Z${holes}"/></clipPath>`;
  for (let i = -2; i < 11; i += 1) {
    const x = -30 + i * span;
    out += path(
      `M${x - 78} ${base}V${deck + 92}A78 62 0 0 1 ${x + 78} ${deck + 92}L${x + 52} ${deck + 98}A62 50 0 0 0 ${x - 50} ${deck + 108}V${base}Z`,
      dark(c, 0.5),
    );
  }
  out +=
    g(
      stone(r, L, deck, W, base - deck, c, { size: 24, eave: 0 }),
      'clip-path="url(#tormes-bridge)"',
    ) + rings;
  out +=
    rect(L, deck - 34, W, 40, light(c, 0.22)) +
    rect(L, deck - 40, W, 10, light(c, 0.5)) +
    rect(L, deck + 6, W, 8, dark(c, 0.42)) +
    Array.from({ length: 54 }, (_, i) =>
      line(`M${L + i * 48} ${deck - 30}v34`, dark(c, 0.3), 2.4),
    ).join('');
  // The near bank, the bull and the reeds.
  out += path(`M${L} 706Q400 676 960 694Q1500 676 ${R} 704V780H${L}Z`, '#B9AE76');
  for (let i = 0; i < 70; i += 1) {
    const x = r.pick([r.range(L, 330), r.range(1590, R), r.range(660, 760)]);
    const h = r.range(40, 120);
    const b = r.range(-14, 14);
    out +=
      line(
        `M${n(x)} 720Q${n(x)} ${n(720 - h * 0.6)} ${n(x + b)} ${n(720 - h)}`,
        r.pick(['#7F8F58', '#98A262', '#66784C']),
        4,
      ) + (r() < 0.3 ? line(`M${n(x + b)} ${n(720 - h)}v-20`, '#7A5232', 8) : '');
  }
  out += bull(960, 716, 1.06);
  out += openPage(r, 730, { lift: 14 });
  return full(out + edge(0.5) + floorShade('#DCCBAD'));
};

// ---- Bécquer: a street in Seville ----------------------------------------------------------------

/** An iron balcony. (x, y) = the left end of the floor. */
export function balcony(r, x, y, w, h) {
  let out = rect(x - 14, y, w + 28, 16, '#E9DCC0') + rect(x - 6, y + 16, w + 12, 10, '#A8977A');
  for (const k of [0.1, 0.9]) out += path(`M${x + w * k - 8} ${y + 24}h16q0 30 -16 44Z`, '#C9B48C');
  const bars = Math.round(w / 19);
  for (let i = 0; i <= bars; i += 1) {
    const bx = x + (w * i) / bars;
    out += line(`M${n(bx)} ${y}V${y - h}`, C.iron, 4.6);
    if (i < bars)
      out += circle(
        bx + w / bars / 2,
        y - h * 0.5,
        w / bars / 2.6,
        'none',
        `stroke="${C.iron}" stroke-width="3"`,
      );
  }
  return (
    out +
    line(`M${x - 6} ${y - h}H${x + w + 6}`, C.iron, 9) +
    line(`M${x} ${y - 9}H${x + w}M${x} ${n(y - h * 0.8)}H${x + w}`, C.iron, 4)
  );
}

/** A glass door with shutters. (x, y) = the left foot. */
export const glassDoor = (x, y, w, h, shutter, glow) =>
  rect(x - 14, y - h - 14, w + 28, h + 14, '#D9B56C') +
  rect(x, y - h, w, h, glow) +
  pool(x + w / 2, y - h * 0.4, w * 0.5, h * 0.4, '#FFF6D2', 0.9) +
  line(
    `M${x + w / 2} ${y}V${y - h}M${x} ${y - h * 0.36}H${x + w}M${x} ${y - h * 0.7}H${x + w}`,
    '#7A5232',
    7,
  ) +
  [x - w * 0.54, x + w + w * 0.1]
    .map(
      (sx) =>
        rect(sx, y - h, w * 0.44, h, shutter) +
        Array.from({ length: 13 }, (_, i) =>
          rect(sx + 8, y - h + 14 + i * ((h - 22) / 13), w * 0.44 - 16, 8, dark(shutter, 0.4)),
        ).join(''),
    )
    .join('');

/** The mud nests of the swallows under the roof. */
export const nest = (r, x, y, s) =>
  path(
    `M${x - s} ${y}Q${x - s} ${y + s * 1.1} ${x} ${y + s * 1.2}Q${x + s} ${y + s * 1.1} ${x + s} ${y}Z`,
    '#9C7A56',
  ) +
  Array.from({ length: 22 }, () =>
    circle(
      x + r.range(-0.7, 0.7) * s,
      y + r.range(0.15, 0.95) * s,
      s * 0.12,
      r.pick(['#7E5F40', '#B9966C']),
    ),
  ).join('') +
  ell(x + s * 0.1, y + s * 0.14, s * 0.42, s * 0.2, '#3A2A1E');

const poesia = () => {
  const r = rng('poesia');
  let out = sky('#8E8FB8', '#E7B9A6', '#FFE3B0', 0.36);
  out +=
    pool(420, 430, 420, 300, '#FFF3CC', 1) +
    clouds(
      r,
      [
        [260, 90, 560],
        [560, 190, 300],
        [1640, 40, 480],
        [1500, 170, 300],
      ],
      '#FFEFD8',
      '#C79FA8',
    );
  // Far away: the tall tower of Seville.
  const t = '#C98F62';
  out += hillCity(r, 60, 760, 560, 640, { haze: '#F1CDA0', t: 0.4 });
  out +=
    spire(470, 640, 82, 330, t, false) +
    rect(438, 262, 64, 50, light(t, 0.2)) +
    rect(448, 226, 44, 38, t) +
    path('M446 228Q470 190 494 228Z', light(t, 0.2)) +
    line('M470 208V168', Z5.ink, 5) +
    path('M470 170l18 10l-18 10Z', Z5.gold);
  // The street wall on the left with orange trees.
  out +=
    rect(L, 470, 1020, 250, '#F1E2C2') +
    rect(L, 456, 1020, 20, '#C97A4E') +
    rect(L, 660, 1020, 56, '#D9A24E');
  for (const x of [-150, 90, 300, 620]) {
    out += tree(r, x, 716, 250, { base: '#6E8A54' });
    for (let i = 0; i < 16; i += 1)
      out += circle(x + r.range(-120, 130), 716 - r.range(170, 330), 9, '#E58A2E');
  }
  // The house with the balcony.
  const [dh, fh] = lin(
    [
      [0, '#E4D6BC'],
      [0.5, '#FBF3E0'],
      [1, '#F4E6C8'],
    ],
    [0, 0, 1, 0],
  );
  out +=
    dh +
    rect(690, 10, 560, 710, fh) +
    rect(690, 640, 560, 80, '#D9A24E') +
    rect(690, 632, 560, 9, '#B97F38');
  out += rect(690, 10, 26, 630, '#D9A24E') + rect(1224, 10, 26, 630, '#D9A24E');
  out +=
    roof(r, 676, -92, 588, 92, { over: 20, slope: 26, tile: 30 }) +
    rect(676, 0, 588, 22, '#E9DCC0') +
    rect(690, 22, 560, 16, '#A8977A');
  // Three nests: the swallows came back to the balcony.
  out += nest(r, 800, 36, 28) + nest(r, 868, 36, 24) + nest(r, 1130, 36, 28);
  out += swallow(806, 106, 0.6, 30) + swallow(1096, 92, 0.52, -20);
  out += glassDoor(876, 420, 188, 318, '#5C7F6C', '#F6CF7E') + balcony(r, 756, 420, 428, 112);
  // The honeysuckle climbs the garden wall.
  for (let i = 0; i < 24; i += 1) {
    const q = i / 23;
    out += leaves(r, 734 + Math.sin(q * 5) * 24, 700 - q * 470, 42 - q * 12, 32, 34, 10, '#6E8A54');
  }
  for (let i = 0; i < 5; i += 1)
    out += leaves(r, 760 + i * 46, 404 + (i % 2) * 14, 36, 22, 28, 9, '#6E8A54');
  out +=
    flowers(r, 742, 520, 34, 190, 24, 7, '#F2D9A0') +
    flowers(r, 850, 402, 90, 16, 12, 7, '#F2D9A0');
  for (const x of [1010, 1080, 1150]) out += geranium(r, x, 420, 40);
  // The door and a street lamp.
  out +=
    rect(870, 486, 200, 234, '#D9B56C') +
    path('M888 720V560A82 60 0 0 1 1052 560V720Z', '#7A5232') +
    line('M970 502V720M888 600H1052M888 660H1052', '#4A3222', 5) +
    [910, 940, 1000, 1030]
      .map((x) => [580, 630, 690].map((y) => circle(x, y, 5, '#D9B56C')).join(''))
      .join('');
  out +=
    line('M1250 330H1196M1250 366Q1220 366 1210 334', C.iron, 7) +
    pool(1192, 384, 110, 110, C.lamp, 0.7) +
    lantern(1192, 352, 62);
  // The next houses.
  out +=
    rect(1264, 90, 420, 630, '#EFD3A4') +
    rect(1264, 640, 420, 80, '#A5493A') +
    rect(1250, 72, 434, 24, '#C97A4E');
  out +=
    rect(1684, 30, R - 1684, 690, '#F7EEDA') +
    rect(1684, 640, R - 1684, 80, '#5F87A8') +
    rect(1670, 12, R - 1670, 26, '#C97A4E');
  for (const [x, y] of [
    [1560, 340],
    [1790, 330],
    [2020, 330],
  ])
    out +=
      glassDoor(x, y, 84, 190, '#7F9C86', '#6C7A96') +
      balcony(r, x - 34, y, 152, 70) +
      geranium(r, x + 10, y, 30) +
      geranium(r, x + 66, y, 30);
  for (const x of [1800, 2030])
    out +=
      rect(x - 12, 470, 118, 176, '#D9C49A') +
      rect(x, 480, 94, 156, '#54627E') +
      Array.from({ length: 7 }, (_, i) => line(`M${x + 4 + i * 14.4} 476V642`, C.iron, 5)).join(
        '',
      ) +
      line(`M${x - 6} 520H${x + 100}M${x - 6} 590H${x + 100}`, C.iron, 5);
  // Swallows against the sky.
  for (const s of [
    [180, 250, 1.1, -12],
    [330, 150, 0.8, 16],
    [80, 120, 0.62, -30],
    [600, 90, 0.7, 6],
    [560, 330, 0.62, -20],
    [1420, 30, 0.8, 12],
    [-160, 230, 0.8, 10],
  ])
    out += swallow(...s);
  out += ground(716, 20, 0.4) + openPage(r, 722, { lift: 8, colour: '#EBDDC0' });
  return full(out + edge(0.5) + floorShade('#DCCBAD'));
};

// ---- Darío: the palace of the sad princess ---------------------------------------------------------

const column = (x, top, base, w) => {
  const [d, f] = lin(
    [
      [0, '#BFB8AC'],
      [0.6, '#FBF6EA'],
      [1, '#DDD3C0'],
    ],
    [0, 0, 1, 0],
  );
  return (
    d +
    rect(x - w / 2, top, w, base - top, f) +
    [-0.28, -0.08, 0.14, 0.32]
      .map((k) => line(`M${n(x + k * w)} ${top + 44}V${base - 34}`, '#A79F90', 2.6))
      .join('') +
    rect(x - w * 0.82, top, w * 1.64, 20, Z5.gold) +
    path(
      `M${x - w * 0.74} ${top + 20}Q${x - w * 0.4} ${top + 26} ${x - w * 0.5} ${top + 46}H${x + w * 0.5}Q${x + w * 0.4} ${top + 26} ${x + w * 0.74} ${top + 20}Z`,
      '#E9C566',
    ) +
    rect(x - w * 0.66, base - 34, w * 1.32, 14, '#E9C566') +
    rect(x - w * 0.8, base - 20, w * 1.6, 22, '#EFE6D2')
  );
};

const swan = (x, y, s, flip = 1) =>
  g(
    path(
      'M-46 0Q-66 -34 -20 -36Q10 -38 26 -18Q44 -34 34 -60Q26 -84 44 -90Q62 -92 60 -72L76 -66L60 -62Q56 -62 54 -66Q62 -30 40 -4Q0 12 -46 0Z',
      '#FFFDF6',
    ) +
      path('M-40 -8Q-30 -30 6 -28Q-2 -10 -40 -8Z', '#C9CBD0') +
      path('M60 -74L78 -66L60 -62Z', '#D9803A') +
      circle(52, -78, 2.6, Z5.ink) +
      line('M-60 8H60M-40 16H36', '#FFFFFF', 3),
    `transform="translate(${x} ${y}) scale(${s * flip} ${s})"`,
  );

const peacock = (x, y, s, flip = 1) => {
  let tail = '';
  for (let i = 0; i < 15; i += 1) {
    const a = Math.PI * (0.98 - (i / 14) * 0.96);
    const [ex, ey] = [Math.cos(a) * 128, -40 - Math.sin(a) * 132];
    tail +=
      line(
        `M0 -30Q${n(ex * 0.4)} ${n(ey * 0.7)} ${n(ex)} ${n(ey)}`,
        i % 2 ? '#3F7F6A' : '#4F9A7E',
        15,
      ) +
      circle(ex, ey, 17, '#C9A23E') +
      circle(ex, ey, 11, '#3F6FA0') +
      circle(ex, ey, 5, '#1F2C4A');
  }
  return g(
    tail +
      path(
        'M-24 0Q-34 -46 -6 -64Q-10 -104 8 -112Q26 -112 22 -92Q18 -70 24 -50Q32 -14 14 4Z',
        '#2F6FA0',
      ) +
      path('M22 -100L36 -94L22 -90Z', '#D9B14A') +
      circle(13, -101, 2.6, '#FFFFFF') +
      line('M8 -112l-8 -20M10 -112v-22M12 -112l8 -20', '#2F6FA0', 2.4) +
      line('M-6 4V30M8 4V30', '#8A6A3A', 4),
    `transform="translate(${x} ${y - 30 * s}) scale(${s * flip} ${s})"`,
  );
};

const palacio = () => {
  const r = rng('palacio');
  let out = sky('#7FA9C4', '#C9DDE0', '#FFF0D0', 0.36);
  out += rays(960, 360, 150, 1500, 34, '#FFF6D0', 0.4) + pool(960, 340, 460, 340, '#FFFBE6', 1);
  out += clouds(r, [
    [300, 60, 520],
    [1640, 70, 560],
    [-140, 190, 380],
    [2060, 200, 380],
  ]);
  // The far garden: dark trees and hedges.
  for (let i = 0; i < 22; i += 1) {
    const x = L + 40 + i * 118;
    if (x > 640 && x < 1290) continue;
    const h = r.range(190, 300);
    out += path(
      `M${x} ${620 - h}Q${x + 40} ${620 - h * 0.4} ${x + 26} 620H${x - 26}Q${x - 40} ${620 - h * 0.4} ${x} ${620 - h}Z`,
      r.pick(['#5E7A58', '#6E8A62', '#54705A']),
    );
  }
  // The palace: marble and gold domes.
  const m = '#F4EBD8';
  let house = '';
  const dome = (x, y, w) =>
    path(
      `M${x - w / 2} ${y}Q${x - w * 0.62} ${y - w * 0.5} ${x} ${y - w * 0.82}Q${x + w * 0.62} ${y - w * 0.5} ${x + w / 2} ${y}Z`,
      Z5.gold,
    ) +
    path(
      `M${x + w * 0.1} ${y - 4}Q${x + w * 0.3} ${y - w * 0.4} ${x} ${y - w * 0.78}Q${x + w * 0.5} ${y - w * 0.5} ${x + w * 0.4} ${y - 4}Z`,
      '#F3D98A',
    ) +
    line(`M${x} ${y - w * 0.8}v${-w * 0.26}`, Z5.gold, 6) +
    circle(x, y - w * 1.08, w * 0.06, Z5.gold);
  const arcade = (x, y, w, h, count) => {
    let o = '';
    const s = w / count;
    for (let i = 0; i < count; i += 1) {
      const ax = x + s * (i + 0.5);
      o += path(
        `M${n(ax - s * 0.34)} ${y + h}V${n(y + s * 0.4)}A${n(s * 0.34)} ${n(s * 0.36)} 0 0 1 ${n(ax + s * 0.34)} ${n(y + s * 0.4)}V${y + h}Z`,
        '#7C88A2',
      );
      o += path(
        `M${n(ax - s * 0.34)} ${y + h}V${n(y + s * 0.4)}A${n(s * 0.34)} ${n(s * 0.36)} 0 0 1 ${n(ax + s * 0.34)} ${n(y + s * 0.4)}V${y + h}`,
        'none',
        `stroke="${Z5.gold}" stroke-width="4"`,
      );
    }
    return o;
  };
  house +=
    rect(650, 350, 620, 280, m) +
    rect(640, 340, 640, 16, Z5.gold) +
    rect(650, 480, 620, 12, '#D9C9A4');
  house += arcade(660, 366, 600, 108, 10) + arcade(660, 500, 600, 126, 8);
  house +=
    rect(830, 220, 260, 410, light(m, 0.4)) +
    rect(820, 212, 280, 16, Z5.gold) +
    arcade(846, 240, 228, 110, 3) +
    arcade(870, 380, 180, 250, 1);
  house += dome(960, 212, 230) + dome(700, 340, 96) + dome(1220, 340, 96);
  for (const x of [640, 1280])
    house +=
      rect(x - 26, 260, 52, 370, m) +
      arcade(x - 20, 280, 40, 80, 1) +
      rect(x - 32, 252, 64, 12, Z5.gold) +
      dome(x, 252, 66);
  out += g(house, 'transform="translate(960 632) scale(0.84) translate(-960 -632)"');
  // Hedges with roses, and the lake.
  out += path(`M${L} 628H${R}V730H${L}Z`, '#A9B87C');
  const [dl, fl] = lin([
    [0, '#CFE2E4'],
    [1, '#7FAFC2'],
  ]);
  out += dl + ell(960, 672, 420, 48, '#EFE3C4') + ell(960, 670, 396, 38, fl);
  for (let k = 0; k < 4; k += 1)
    out += clip(
      ell(960, 670, 392, 36, '#000'),
      writing(r, 560, 1360, 650 + k * 14, 6, (x) => Math.sin(x / 60 + k) * 3, '#5E8794'),
    );
  for (const [x, w] of [
    [L, 640],
    [1600, 640],
  ]) {
    out += rect(x, 590, w, 96, '#66835A', 'rx="18"');
    for (let i = 0; i < 14; i += 1)
      out += leaves(r, x + 30 + (i * w) / 14, 606 + r.range(0, 50), 44, 30, 24, 9, '#6E8F5C');
    out += flowers(r, x + w / 2, 632, w * 0.46, 34, 34, 10, '#C9525A');
  }
  // The fountain.
  out +=
    path('M906 690Q960 712 1014 690L1000 660H920Z', '#E9DFC8') +
    rect(944, 560, 32, 110, '#F4EBD8') +
    path('M866 566Q960 622 1054 566Q1040 556 960 556Q880 556 866 566Z', '#EFE3C4') +
    ell(960, 564, 94, 12, '#A9CBD6') +
    rect(950, 500, 20, 60, '#F4EBD8') +
    path('M914 502Q960 536 1006 502Q990 494 960 494Q930 494 914 502Z', '#EFE3C4') +
    [-1, 1]
      .map(
        (k) =>
          [40, 66, 90]
            .map((q, i) =>
              line(
                `M960 ${488 - i * 4}Q${960 + k * q * 0.6} ${430 + i * 8} ${960 + k * q} ${560 + i * 2}`,
                '#FFFFFF',
                5,
              ),
            )
            .join('') +
          line(`M${960 + k * 80} 572Q${960 + k * 100} 590 ${960 + k * 104} 660`, '#FFFFFF', 5),
      )
      .join('') +
    line('M960 494V430', '#FFFFFF', 7);
  out += swan(740, 676, 0.8) + swan(1190, 670, 0.7, -1) + swan(660, 664, 0.5);
  // Columns in front, and two peacocks.
  for (const x of [330, 1600]) out += column(x, 90, 716, 48);
  out += rect(L, 24, W, 66, '#F4EBD8') + rect(L, 82, W, 12, Z5.gold) + rect(L, 14, W, 14, Z5.gold);
  for (let i = 0; i < 32; i += 1)
    out += at(
      L + 40 + i * 80,
      54,
      path('M0 -17L13 0L0 17L-13 0Z', Z5.gold) + circle(40, 0, 7, Z5.red),
    );
  for (const x of [-60, 1990]) out += column(x, 90, 716, 48);
  out +=
    contact(140, 716, 130, 12, 0.4) +
    peacock(140, 716, 1.15) +
    contact(1800, 716, 130, 12, 0.4) +
    peacock(1800, 716, 1.15, -1);
  out += openPage(r, 716, { lift: 0, colour: '#F0E4C6' });
  // A gold line along the edge of the page.
  out += rect(L, 716, W, 9, Z5.gold);
  return full(out + edge(0.46) + floorShade('#DCCBAD'));
};

const scene = (name, draw) => ({
  file: `art/zone5/${name}_mid_base.webp`,
  width: 2560,
  height: 1440,
  style: 'engraving',
  quality: 0.8,
  draw,
});
export const zone5Art = [
  scene('biblioteca', biblioteca),
  scene('mancha', mancha),
  scene('tormes', tormes),
  scene('poesia', poesia),
  scene('palacio', palacio),
];
