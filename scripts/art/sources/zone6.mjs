/**
 * El Mundo Hoy: Radio Tiempo in Madrid, in the present day.
 * Flat shapes and few tones, like a modern poster (art bible, zone palettes). No text.
 */
import {
  at,
  circle,
  clip,
  dark,
  ell,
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
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { drone, glow, ring } from './future.mjs';
import { Z6 } from './zone6-people.mjs';

const L = -320;
const R = 2240;
const W = R - L;
const n = (v) => Math.round(v * 10) / 10;

/** The near ground goes to one colour, for tall phones. */
const floorShade = (colour) => {
  const [d, f] = lin([
    [0, colour, 0],
    [0.8, colour, 1],
    [1, colour, 1],
  ]);
  return d + rect(L, 1000, W, 270, f);
};

const stars = (r, count, top = -170, base = 260) =>
  Array.from({ length: count }, () =>
    circle(
      r.range(L, R),
      r.range(top, base),
      r.range(1.4, 3.6),
      '#FFF4D0',
      `opacity="${n(r.range(0.4, 1))}"`,
    ),
  ).join('');

/** Far buildings with some windows on. */
export function skyline(r, x0, x1, base, low, high, colour, lit) {
  let out = '';
  for (let x = x0; x < x1;) {
    const w = r.range(70, 170);
    const h = r.range(low, high);
    out += rect(x, base - h, w + 2, h, colour) + rect(x, base - h, w * 0.3, h, dark(colour, 0.25));
    if (r() < 0.4) out += rect(x + w * 0.35, base - h - 26, w * 0.3, 28, colour);
    if (r() < 0.3)
      out +=
        line(`M${n(x + w / 2)} ${n(base - h)}v-60`, colour, 5) +
        circle(x + w / 2, base - h - 60, 4, '#FF6B5E');
    for (let wy = base - h + 16; wy < base - 20; wy += 26)
      for (let wx = x + 12; wx < x + w - 14; wx += 22)
        if (r() < lit) out += rect(wx, wy, 11, 14, r.pick(['#FFD98A', '#FFC55C', '#FFE9B8']));
    x += w;
  }
  return out;
}

/** The sign of a radio station: a microphone and waves, in light. */
export function onAir(x, y, s, colour = Z6.orange) {
  const arc = (k, w) =>
    [-1, 1]
      .map((q) =>
        path(
          `M${n(x + q * s * k)} ${n(y - s * k * 0.75)}Q${n(x + q * s * (k + 0.34))} ${y} ${n(x + q * s * k)} ${n(y + s * k * 0.75)}`,
          'none',
          `stroke="${colour}" stroke-width="${n(w)}" stroke-linecap="round"`,
        ),
      )
      .join('');
  return (
    pool(x, y, s * 2.4, s * 2, colour, 0.5) +
    arc(0.62, s * 0.11) +
    arc(0.98, s * 0.11) +
    arc(1.34, s * 0.11) +
    rect(x - s * 0.24, y - s * 0.66, s * 0.48, s * 0.86, Z6.white, `rx="${n(s * 0.24)}"`) +
    line(
      `M${n(x - s * 0.14)} ${n(y - s * 0.34)}h${n(s * 0.28)}M${n(x - s * 0.14)} ${n(y - s * 0.16)}h${n(s * 0.28)}`,
      colour,
      n(s * 0.06),
    ) +
    path(
      `M${n(x - s * 0.38)} ${n(y - s * 0.08)}Q${n(x - s * 0.38)} ${n(y + s * 0.38)} ${x} ${n(y + s * 0.38)}Q${n(x + s * 0.38)} ${n(y + s * 0.38)} ${n(x + s * 0.38)} ${n(y - s * 0.08)}`,
      'none',
      `stroke="${Z6.white}" stroke-width="${n(s * 0.08)}" stroke-linecap="round"`,
    ) +
    line(
      `M${x} ${n(y + s * 0.38)}v${n(s * 0.28)}M${n(x - s * 0.22)} ${n(y + s * 0.66)}h${n(s * 0.44)}`,
      Z6.white,
      n(s * 0.09),
    )
  );
}

/** A row of tall windows. */
const windows = (r, x, y, w, count, h, frame, on) => {
  const s = w / count;
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const wx = x + i * s + s * 0.24;
    const c = r() < on ? r.pick(['#FFD98A', '#FFC55C', '#FFE3A8']) : '#4E6390';
    out +=
      rect(wx - 6, y - 6, s * 0.52 + 12, h + 12, frame) +
      rect(wx, y, s * 0.52, h, c) +
      path(
        `M${n(wx)} ${n(y + h * 0.6)}L${n(wx + s * 0.4)} ${y}H${n(wx + s * 0.52)}L${n(wx)} ${n(y + h * 0.8)}Z`,
        '#FFFFFF',
        'opacity="0.18"',
      ) +
      line(
        `M${n(wx + s * 0.26)} ${y}v${h}M${n(wx)} ${n(y + h * 0.34)}h${n(s * 0.52)}`,
        dark(frame, 0.4),
        4,
      ) +
      rect(wx - 12, y + h + 6, s * 0.52 + 24, 8, light(frame, 0.4)) +
      line(
        Array.from(
          { length: 7 },
          (_, k) => `M${n(wx - 8 + (k * (s * 0.52 + 16)) / 6)} ${y + h + 4}v-26`,
        ).join('') + `M${n(wx - 10)} ${y + h - 22}h${n(s * 0.52 + 20)}`,
        '#2A3148',
        3,
      );
  }
  return out;
};

// ---- The street ------------------------------------------------------------------------------

const emisora = () => {
  const r = rng('emisora');
  let out = sky('#1B2A56', '#B2578C', '#FFB36B', 0.42);
  out += stars(r, 50, -170, 90) + circle(300, 60, 46, '#FFF1CC') + circle(318, 50, 40, '#41407A');
  out += pool(1000, 480, 900, 260, '#FFD98A', 0.7);
  for (const [x, y, w] of [
    [420, 190, 420],
    [1500, 130, 520],
    [-120, 250, 380],
  ])
    out +=
      rect(x, y, w, 22, '#E98A9A', 'rx="11" opacity="0.8"') +
      rect(x + 70, y + 20, w * 0.6, 18, '#F7A98A', 'rx="9" opacity="0.8"');
  out += skyline(r, L, R, 640, 180, 360, '#6D5590', 0.24);
  // The corner building with a round dome and a statue.
  const cream = '#F1DFC4';
  const house = (x, y, w, c) => {
    const [d, f] = lin(
      [
        [0, dark(c, 0.26)],
        [0.5, c],
        [1, light(c, 0.3)],
      ],
      [0, 0, 1, 0],
    );
    return (
      d +
      rect(x, y, w, 706 - y, f) +
      rect(x - 12, y - 16, w + 24, 20, light(c, 0.35)) +
      rect(x - 6, y + 4, w + 12, 8, dark(c, 0.35))
    );
  };
  out +=
    house(L, 60, 560, '#C9876A') +
    windows(r, L, 110, 560, 5, 92, '#F1DFC4', 0.5) +
    windows(r, L, 270, 560, 5, 92, '#F1DFC4', 0.4);
  out += house(240, 170, 440, cream) + windows(r, 250, 214, 420, 4, 84, '#D9BE94', 0.55);
  out +=
    rect(360, 110, 200, 62, '#E3CDA8') +
    [380, 430, 480, 530].map((x) => rect(x - 7, 114, 14, 56, '#FBF0DA')).join('') +
    path('M350 112Q352 0 460 -14Q568 0 570 112Z', '#3F4A6B') +
    path('M460 -14Q530 10 542 112H570Q568 0 460 -14Z', '#5B6890') +
    line('M400 14Q382 60 382 110M460 -12V112M520 14Q538 60 538 110', Z6.yellow, 5) +
    rect(446, -40, 28, 28, Z6.yellow) +
    path('M460 -98L468 -74L492 -84L474 -60L470 -38H450L446 -60L428 -84L452 -74Z', Z6.yellow);
  // The station: a clean modern front in teal.
  out += house(680, -30, 600, '#1D7F86');
  for (const y of [40, 170])
    for (let i = 0; i < 5; i += 1) {
      const x = 712 + i * 112;
      if (y === 170 && i > 0 && i < 4) continue;
      out +=
        rect(x, y, 88, 100, r() < 0.7 ? '#FFD98A' : '#41588C', 'rx="6"') +
        path(
          `M${x} ${y + 60}L${x + 60} ${y}H${x + 88}L${x} ${y + 90}Z`,
          '#FFFFFF',
          'opacity="0.2"',
        );
    }
  out +=
    rect(790, 160, 380, 186, Z6.night, 'rx="24"') +
    rect(790, 160, 380, 186, 'none', `rx="24" stroke="${Z6.orange}" stroke-width="7"`) +
    onAir(980, 252, 78);
  // The mast on the roof.
  out += line('M980 -30V-170M950 -30L980 -150L1010 -30M958 -62H1002M966 -96H994', '#2A3148', 7);
  // The glass doors, and a red lamp above them.
  out +=
    rect(700, 380, 560, 326, '#12323F') +
    rect(714, 394, 532, 312, '#FFE3A8') +
    pool(980, 520, 260, 200, '#FFFFFF', 0.7) +
    rect(740, 430, 120, 150, Z6.pink, 'rx="4"') +
    circle(800, 490, 34, Z6.white) +
    circle(800, 490, 12, Z6.pink) +
    rect(1104, 430, 120, 150, Z6.teal, 'rx="4"') +
    line('M1126 520V492M1146 536V476M1166 550V462M1186 532V480M1206 516V494', Z6.white, 8) +
    rect(880, 640, 200, 66, '#C9876A', 'rx="6"') +
    rect(868, 630, 224, 14, '#F1DFC4', 'rx="5"') +
    leaves(r, 1150, 640, 44, 44, 44, 12, '#3E8E5A') +
    rect(1126, 666, 48, 40, Z6.orange, 'rx="5"') +
    line(
      'M714 394H1246V706M714 394V706M880 394V706M980 394V706M1080 394V706M714 600H880M1080 600H1246',
      '#12323F',
      10,
    ) +
    line('M964 540v60M996 540v60', Z6.yellow, 7) +
    rect(690, 362, 580, 24, Z6.orange, 'rx="6"') +
    pool(980, 356, 90, 60, '#FF5148', 0.8) +
    circle(980, 356, 14, '#FF5148') +
    circle(976, 352, 5, '#FFD0C8');
  // The café.
  out +=
    house(1280, 110, 560, '#E9B95C') +
    windows(r, 1290, 160, 540, 5, 96, '#FBF0DA', 0.6) +
    windows(r, 1290, 320, 540, 5, 84, '#FBF0DA', 0.4);
  out +=
    rect(1300, 470, 520, 236, '#5A2F3E') +
    rect(1318, 500, 330, 206, '#FFD08A') +
    rect(1672, 500, 128, 206, '#8C4552') +
    rect(1688, 516, 96, 100, '#FFD08A') +
    pool(1480, 560, 170, 130, '#FFF6D8', 0.8);
  out += line('M1428 500V706M1538 500V706', '#5A2F3E', 8) + rect(1318, 640, 330, 12, '#5A2F3E');
  for (let i = 0; i < 13; i += 1)
    out += path(
      `M${1290 + i * 42} 440H${1332 + i * 42}L${1338 + i * 42} 500A21 16 0 0 1 ${1290 + i * 42} 500Z`,
      i % 2 ? Z6.white : Z6.pink,
    );
  out +=
    house(1840, -40, 420, '#8C6BA8') +
    windows(r, 1850, 20, 400, 4, 100, '#F1DFC4', 0.5) +
    windows(r, 1850, 190, 400, 4, 100, '#F1DFC4', 0.5) +
    windows(r, 1850, 360, 400, 4, 100, '#F1DFC4', 0.4) +
    rect(1880, 540, 320, 166, '#FFD98A') +
    line('M1880 540H2200V706M1880 540V706M1986 540V706M2094 540V706', '#3D2F58', 9);
  // The left side: a bookshop under the pale house, so Marta is easy to see.
  out += rect(250, 380, 420, 326, '#FBEFD8') + rect(264, 640, 392, 66, '#E3CDA8');
  // The floor: a wide pavement and a zebra crossing.
  const [df, ff] = lin([
    [0, '#8E86AC'],
    [0.4, '#6B658F'],
    [1, '#4A4872'],
  ]);
  out += df + rect(L, 706, W, 560, ff) + rect(L, 706, W, 12, '#B5ADC8');
  for (let i = -14; i <= 14; i += 1)
    out += line(`M${n(960 + i * 92)} 718L${n(960 + i * 118)} 800`, '#7A7399', 3);
  out +=
    line(`M${L} 758H${R}`, '#7A7399', 3) +
    rect(L, 800, W, 14, '#C8CCD0') +
    rect(L, 814, W, 12, '#3A3860');
  for (let i = -8; i <= 8; i += 1) {
    const a = 960 + i * 150;
    const b = 960 + i * 236;
    out += path(
      `M${n(a - 38)} 846H${n(a + 38)}L${n(b + 62)} 1080H${n(b - 62)}Z`,
      '#E9E6F2',
      'opacity="0.85"',
    );
  }
  out +=
    ell(980, 770, 330, 34, '#FFD98A', 'opacity="0.45"') +
    ell(1480, 768, 220, 26, '#FFD08A', 'opacity="0.4"');
  // A white taxi with a red stripe, a street lamp, a metro sign and café tables.
  out +=
    ell(1960, 800, 250, 16, '#2A2950', 'opacity="0.6"') +
    path(
      'M1722 780V716Q1724 694 1760 690L1820 686Q1850 632 1900 630H2010Q2060 632 2098 688L2160 696Q2190 702 2190 730V780Z',
      Z6.white,
    ) +
    path('M1722 780V744H2190V780Z', '#D5DAE4') +
    path('M1846 684Q1868 646 1904 644H1946V684ZM1964 644H2006Q2044 648 2072 684H1964Z', '#41588C') +
    path('M1786 688L1830 686L1880 780H1826Z', '#D8323C') +
    rect(1930, 612, 56, 18, '#4FD08A', 'rx="6"') +
    circle(1736, 724, 11, '#FFF1B8') +
    rect(2174, 716, 16, 20, '#FF6B5E', 'rx="4"') +
    [1812, 2098]
      .map(
        (x) =>
          circle(x, 780, 36, '#23253C') +
          circle(x, 780, 18, '#C8CCD0') +
          circle(x, 780, 7, '#6B7288'),
      )
      .join('') +
    line('M1955 690V776M1982 716h20', '#A9B0C0', 4);
  out +=
    pool(100, 330, 180, 180, '#FFE3A8', 0.8) +
    line('M100 716V356', '#2A3148', 12) +
    rect(84, 690, 32, 28, '#2A3148', 'rx="4"') +
    path('M72 354Q74 300 100 296Q126 300 128 354Z', '#FFF1CC') +
    path('M66 356H134L126 370H74Z', '#2A3148') +
    line('M100 296v-16', '#2A3148', 8);
  out +=
    line('M-90 716V470', '#C8CCD0', 13) +
    path('M-90 372L-14 424L-90 476L-166 424Z', '#D8323C') +
    path('M-90 392L-44 424L-90 456L-136 424Z', Z6.white) +
    rect(-152, 408, 124, 32, '#2F6FC4', 'rx="4"');
  for (const x of [1370, 1570])
    out +=
      line(`M${x} 716V640M${x - 26} 716h52`, '#2A3148', 7) +
      ell(x, 636, 50, 10, Z6.white) +
      rect(x - 8, 612, 16, 22, Z6.teal, 'rx="3"') +
      [-1, 1]
        .map((q) =>
          line(`M${x + q * 70} 716V664H${x + q * 40}V716M${x + q * 70} 664V608`, Z6.orange, 7),
        )
        .join('');
  // Light on the roof and the kerb, and the post drones of the night.
  out +=
    glow('M672 -38H1290', 4) +
    glow('M-320 794H1700', 4) +
    drone(1560, 10, 1.15) +
    drone(150, -60, 0.9);
  return full(out + floorShade('#1B2440'));
};

// ---- The studio -------------------------------------------------------------------------------

const estudio = () => {
  const r = rng('estudio');
  let out = rect(L, -180, W, 900, '#234A66');
  // Panels of foam, to make the room quiet.
  const foam = (x, y, w, h, c) => {
    let o = rect(x, y, w, h, c);
    const s = 50;
    for (let i = 0; i < w / s; i += 1)
      for (let k = 0; k < h / s; k += 1) {
        const [a, b] = [x + i * s, y + k * s];
        o +=
          path(`M${a} ${b}h${s}l${-s / 2} ${s / 2}Z`, light(c, 0.2)) +
          path(`M${a + s} ${b}v${s}l${-s / 2} ${-s / 2}Z`, light(c, 0.08)) +
          path(`M${a} ${b + s}h${s}l${-s / 2} ${-s / 2}Z`, dark(c, 0.3)) +
          path(`M${a} ${b}v${s}l${s / 2} ${-s / 2}Z`, dark(c, 0.12));
      }
    return clip(rect(x, y, w, h, '#000', 'rx="10"'), o);
  };
  out += foam(370, 60, 300, 550, '#7CCBC4') + foam(1250, 60, 300, 550, '#2D8F92');
  // The big window: the city at night.
  const [dn, fn] = lin([
    [0, '#0E1730'],
    [0.6, '#33407A'],
    [1, '#A8568C'],
  ]);
  out +=
    rect(700, 30, 520, 440, '#0F2233', 'rx="16"') +
    clip(
      rect(716, 46, 488, 408, '#000', 'rx="8"'),
      dn +
        rect(716, 46, 488, 408, fn) +
        stars(r, 60, 50, 220) +
        skyline(r, 700, 1220, 460, 90, 210, '#4C4482', 0.3) +
        skyline(r, 700, 1220, 470, 50, 120, '#262B58', 0.45) +
        // The clock tower of the Puerta del Sol: almost midnight.
        rect(916, 200, 88, 260, '#D9A67C') +
        rect(916, 200, 28, 260, '#A8765E') +
        rect(904, 190, 112, 14, '#F1DFC4') +
        path('M924 190Q926 150 960 146Q994 150 996 190Z', '#5B6890') +
        line('M960 146v-34', '#C8CCD0', 5) +
        circle(960, 100, 13, Z6.yellow) +
        pool(960, 250, 60, 60, '#FFF1CC', 0.8) +
        circle(960, 248, 32, '#FFF9E6') +
        circle(960, 248, 32, 'none', 'stroke="#5A3A2E" stroke-width="5"') +
        line('M960 248L957 224M960 248L950 232', '#2A2230', 4.6),
    );
  out += line('M878 46V454M1042 46V454', '#0F2233', 9);
  // The red lamp: we are on the air.
  out +=
    pool(1400, 6, 190, 90, '#FF5148', 0.7) +
    rect(1320, -36, 160, 66, '#FF5148', 'rx="14"') +
    rect(1320, -36, 160, 66, 'none', 'rx="14" stroke="#FFD0C8" stroke-width="5"') +
    onAir(1400, -4, 24, '#FFFFFF');
  // A clock, records and shelves on the sides.
  out +=
    circle(520, -6, 42, Z6.white) +
    circle(520, -6, 42, 'none', `stroke="${Z6.orange}" stroke-width="8"`) +
    line('M520 -6L517 -34M520 -6L508 -24', Z6.night, 6);
  for (const x0 of [-300, 1590]) {
    out += rect(x0, 40, 630, 640, '#1A3650', 'rx="8"');
    for (let k = 0; k < 4; k += 1) {
      const y = 190 + k * 158;
      for (let x = x0 + 18; x < x0 + 590;) {
        const w = r.range(9, 20);
        if (r() < 0.05) {
          out +=
            circle(x + 56, y - 58, 54, '#15192A') +
            circle(x + 56, y - 58, 38, 'none', 'stroke="#3B4258" stroke-width="3"') +
            circle(x + 56, y - 58, 18, r.pick([Z6.pink, Z6.orange, Z6.yellow])) +
            circle(x + 56, y - 58, 4, '#15192A');
          x += 116;
          continue;
        }
        out += rect(
          x,
          y - r.range(98, 116),
          w - 2,
          116,
          r.pick([
            Z6.pink,
            Z6.orange,
            Z6.yellow,
            Z6.teal,
            '#F1DFC4',
            '#7C8FC4',
            '#D8646A',
            '#3E8E9A',
          ]),
        );
        x += w;
      }
      out +=
        rect(x0, y, 630, 14, '#3F6A86') + rect(x0, y + 14, 630, 30, '#12283C', 'opacity="0.6"');
    }
  }
  // The floor and a round carpet.
  const [df, ff] = lin([
    [0, '#3A5670'],
    [1, '#22384F'],
  ]);
  out += df + rect(L, 700, W, 560, ff) + rect(L, 690, W, 16, '#122B3E');
  out +=
    ell(960, 860, 760, 116, '#1FA6A0') +
    ell(960, 856, 700, 100, '#23B7AE') +
    ell(960, 852, 560, 74, 'none', `stroke="${Z6.yellow}" stroke-width="9"`);
  // The desk, with lights below.
  out +=
    ell(960, 806, 330, 20, '#14213D', 'opacity="0.5"') +
    path('M690 620H1230L1196 800H724Z', '#E9EDF0') +
    path('M690 620H1230L1222 664H698Z', '#C8CCD0') +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      .map((i) =>
        line(
          `M${800 + i * 32} ${738 - [10, 24, 34, 18, 40, 28, 46, 20, 32, 16, 8][i]}V${738 + [10, 24, 34, 18, 40, 28, 46, 20, 32, 16, 8][i]}`,
          i % 3 ? Z6.teal : Z6.orange,
          11,
        ),
      )
      .join('') +
    rect(664, 596, 592, 30, '#A8643E', 'rx="10"') +
    rect(664, 596, 592, 9, '#D99360', 'rx="4"');
  const mic = (x, q) =>
    line(`M${x} 598V540L${x + q * 46} 470L${x + q * 96} 500`, '#3B4258', 10) +
    circle(x, 540, 8, Z6.orange) +
    circle(x + q * 46, 470, 8, Z6.orange) +
    ell(x, 598, 26, 7, '#23283A') +
    g(
      rect(-18, -32, 36, 62, '#23283A', 'rx="18"') +
        rect(-18, -32, 36, 34, '#8E98AB', 'rx="17"') +
        line('M-16 -18h32M-17 -8h34', '#5B6478', 3) +
        rect(-20, 0, 40, 8, Z6.orange, 'rx="3"'),
      `transform="translate(${x + q * 104} 516) rotate(${q * -24})"`,
    );
  out += mic(700, 1) + mic(1220, -1);
  // The screen, the sound desk, a cup and the headphones.
  out +=
    rect(850, 478, 220, 110, '#15192A', 'rx="9"') +
    rect(860, 487, 200, 92, '#0F3A48') +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      .map((i) =>
        rect(
          872 + i * 15.4,
          566 - [20, 44, 32, 60, 38, 66, 48, 28, 56, 40, 24, 34][i],
          10,
          [20, 44, 32, 60, 38, 66, 48, 28, 56, 40, 24, 34][i],
          [Z6.teal, Z6.yellow, Z6.pink][i % 3],
        ),
      )
      .join('') +
    rect(944, 586, 32, 12, '#3B4258') +
    path('M880 598L896 580H1024L1040 598Z', '#3B4258') +
    rect(1090, 566, 34, 32, Z6.white, 'rx="5"') +
    path('M1124 572q16 2 0 18', 'none', `stroke="${Z6.white}" stroke-width="5"`) +
    line('M1100 556q6 -8 0 -16M1112 556q6 -8 0 -16', '#DDE6EE', 3.4) +
    line('M800 596Q796 560 822 560Q848 560 844 596', Z6.pink, 7) +
    rect(792, 580, 14, 20, Z6.pink, 'rx="5"') +
    rect(838, 580, 14, 20, Z6.pink, 'rx="5"');
  // Plants, and lamps from the ceiling.
  for (const [x, c] of [
    [330, Z6.orange],
    [1580, Z6.pink],
  ]) {
    for (const a of [-52, -28, -8, 14, 36, 58])
      out += g(
        path('M0 0Q-22 -80 0 -170Q22 -80 0 0Z', a % 4 ? '#3E8E5A' : '#57A86E') +
          line('M0 -6V-150', '#2C6B44', 3),
        `transform="translate(${x} 640) rotate(${a})"`,
      );
    out +=
      path(`M${x - 40} 630H${x + 40}L${x + 30} 716H${x - 30}Z`, c) +
      rect(x - 46, 622, 92, 18, light(c, 0.25), 'rx="5"');
  }
  for (const x of [780, 960, 1140])
    out +=
      line(`M${x} -180V-50`, '#0F2233', 5) +
      pool(x, -4, 120, 90, '#FFE3A8', 0.55) +
      path(`M${x - 38} -16Q${x - 34} -54 ${x} -56Q${x + 34} -54 ${x + 38} -16Z`, Z6.yellow) +
      ell(x, -16, 38, 8, '#FFF9E6');
  out += ring(960, 856, 776, 122, { part: 'near', w: 5 });
  return full(out + floorShade('#1B2440'));
};

// ---- The archive --------------------------------------------------------------------------------

export const reel = (x, y, s, c = '#C8CCD0') =>
  circle(x, y, s, '#3A2A26') +
  circle(x, y, s * 0.94, c) +
  circle(x, y, s * 0.7, '#5A3A2E') +
  [0, 120, 240]
    .map((a) =>
      g(
        path(
          `M${n(-s * 0.2)} ${n(-s * 0.26)}Q0 ${n(-s * 0.34)} ${n(s * 0.2)} ${n(-s * 0.26)}L${n(s * 0.42)} ${n(-s * 0.76)}Q0 ${n(-s * 0.98)} ${n(-s * 0.42)} ${n(-s * 0.76)}Z`,
          '#7A5242',
        ),
        `transform="translate(${x} ${y}) rotate(${a})"`,
      ),
    )
    .join('') +
  circle(x, y, s * 0.26, c) +
  circle(x, y, s * 0.1, '#2A2F3E');

const archivo = () => {
  const r = rng('archivo');
  let out = rect(L, -180, W, 900, '#3D3A66');
  // Brick arches.
  for (let y = -180; y < 706; y += 26)
    for (let x = L - (((y + 180) / 26) % 2) * 32; x < R; x += 64)
      out += rect(x, y, 60, 22, r.pick(['#4B4677', '#454170', '#524B80', '#48436F']));
  const vault = (x, w) =>
    path(`M${x} 706V150A${w / 2} ${w / 2.3} 0 0 1 ${x + w} 150V706Z`, '#2A2850') +
    path(
      `M${x} 706V150A${w / 2} ${w / 2.3} 0 0 1 ${x + w} 150V706`,
      'none',
      'stroke="#6C649C" stroke-width="22"',
    );
  out += vault(-290, 600) + vault(1610, 600);
  // Shelves with boxes and tapes.
  const rack = (x, y0, w, rows) => {
    let o = '';
    const h = (700 - y0) / rows;
    for (let k = 0; k < rows; k += 1) {
      const y = y0 + (k + 1) * h - 10;
      for (let bx = x + 16; bx < x + w - 60;) {
        const t = r();
        if (t < 0.36) {
          const s = h * 0.36;
          o += reel(bx + s, y - s, s, r.pick(['#C8CCD0', '#E3CDA8', '#9FB4C4']));
          bx += s * 2 + 8;
        } else if (t < 0.72) {
          const bw = r.range(74, 112);
          const bh = h * r.range(0.5, 0.72);
          const c = r.pick(['#C9975C', '#B98350', '#D9AE78', '#5F87A8', '#8C6BA8']);
          o +=
            rect(bx, y - bh, bw, bh, c) +
            rect(bx, y - bh, bw * 0.3, bh, dark(c, 0.2)) +
            rect(bx - 3, y - bh, bw + 6, bh * 0.24, light(c, 0.18)) +
            rect(bx + bw * 0.34, y - bh * 0.56, bw * 0.4, bh * 0.26, '#FBF0DA', 'rx="2"');
          bx += bw + 10;
        } else {
          for (let i = 0; i < 5; i += 1) {
            const bw = r.range(12, 20);
            const bh = h * r.range(0.5, 0.7);
            const c = r.pick([Z6.teal, Z6.orange, Z6.pink, Z6.yellow, '#F1DFC4']);
            o +=
              rect(bx, y - bh, bw - 2, bh, dark(c, 0.14)) +
              rect(bx + 2, y - bh * 0.8, bw - 6, bh * 0.3, '#FBF0DA');
            bx += bw;
          }
          bx += 10;
        }
      }
      o += rect(x, y, w, 10, '#8E98B4') + rect(x, y + 10, w, 12, '#1E1D3E', 'opacity="0.6"');
    }
    return o + [x, x + w - 12].map((px) => rect(px, y0 - 20, 12, 726 - y0, '#6B7698')).join('');
  };
  out += rack(-280, 120, 600, 4) + rack(1610, 120, 600, 4) + rack(1210, 60, 340, 4);
  // A clear wall for Leo, with a pin board: photos and a map.
  out +=
    rect(370, 80, 300, 210, '#B98350', 'rx="6"') +
    rect(382, 92, 276, 186, '#D9AE78') +
    g(
      rect(0, 0, 96, 70, '#FBF6E8') +
        rect(7, 7, 82, 48, '#7FB4CC') +
        path('M7 55V40Q30 26 48 40Q66 30 89 44V55Z', '#7A8450'),
      'transform="translate(400 108) rotate(-4)"',
    ) +
    g(
      rect(0, 0, 80, 92, '#FBF6E8') +
        rect(6, 6, 68, 66, '#C9BDA4') +
        circle(40, 34, 14, '#8A7764') +
        path('M16 72Q20 48 40 48Q60 48 64 72Z', '#A3404A'),
      'transform="translate(544 104) rotate(5)"',
    ) +
    rect(408, 200, 110, 62, '#E9DCC0') +
    line('M416 240Q440 210 462 232T510 216', Z6.pink, 4, 'stroke-dasharray="7 6"') +
    line('M448 112L584 110L470 206', '#D8323C', 2.6) +
    [
      [448, 112],
      [584, 110],
      [470, 206],
    ]
      .map(([x, y]) => circle(x, y, 6, '#D8323C'))
      .join('');
  // The floor.
  const [df, ff] = lin([
    [0, '#5B5688'],
    [1, '#34325C'],
  ]);
  out += df + rect(L, 706, W, 560, ff) + rect(L, 696, W, 14, '#28264C');
  for (let i = -9; i <= 9; i += 1)
    out += line(`M${n(960 + i * 170)} 710L${n(960 + i * 330)} 1260`, '#4A4676', 4);
  for (const y of [760, 850, 980]) out += line(`M${L} ${y}H${R}`, '#4A4676', 4);
  // The lamp and its light.
  const [dc, fc] = lin([
    [0, '#FFE9A8', 0.7],
    [1, '#FFE9A8', 0.08],
  ]);
  out +=
    dc +
    path('M900 116L560 830H1360L1020 116Z', fc) +
    ell(960, 830, 400, 52, '#FFE9A8', 'opacity="0.35"') +
    line('M960 -180V40', '#1E1D3E', 6) +
    path('M880 118Q886 44 960 40Q1034 44 1040 118Z', Z6.orange) +
    path('M960 40Q1034 44 1040 118H1000Q1000 60 960 40Z', light(Z6.orange, 0.3)) +
    ell(960, 118, 80, 14, '#FFF6D8');
  // The table with the old tape machine. Rosa's tape has a red label.
  out +=
    ell(960, 812, 330, 20, '#1E1D3E', 'opacity="0.6"') +
    line('M720 640L700 806M1200 640L1220 806', '#7A5232', 20) +
    rect(660, 610, 600, 34, '#B98350', 'rx="6"') +
    rect(660, 610, 600, 10, '#E3B47C', 'rx="4"') +
    rect(690, 644, 540, 18, '#7A5232') +
    rect(770, 380, 320, 232, '#8A9CA8', 'rx="16"') +
    rect(770, 380, 320, 160, '#DDE4E6', 'rx="16"') +
    rect(770, 540, 320, 72, '#4E5E72', 'rx="10"') +
    reel(852, 458, 62, '#F1F3F5') +
    reel(1008, 458, 62, '#F1F3F5') +
    line('M806 500Q850 540 930 528Q1010 540 1054 500', '#5A3A2E', 5) +
    rect(908, 512, 44, 24, '#4E5E72', 'rx="5"') +
    rect(790, 556, 90, 40, '#FFF1CC', 'rx="5"') +
    line('M835 592L856 564', '#D8323C', 4) +
    path('M800 584Q835 556 870 584', 'none', 'stroke="#4E5E72" stroke-width="3"') +
    [910, 942, 974]
      .map((x, i) => rect(x, 562, 24, 28, [Z6.concrete, Z6.concrete, '#FF5148'][i], 'rx="4"'))
      .join('') +
    circle(1032, 576, 18, Z6.concrete) +
    line('M1032 576L1042 564', '#2A2F3E', 5) +
    circle(1068, 560, 6, '#FF5148') +
    pool(1168, 560, 90, 80, '#FFE9A8', 0.7) +
    g(
      rect(-50, -40, 100, 80, '#F1DFC4', 'rx="5"') +
        rect(-50, -40, 100, 22, '#D8323C', 'rx="5"') +
        circle(-20, 12, 17, '#5A3A2E') +
        circle(-20, 12, 6, '#F1DFC4') +
        line('M8 0h30M8 12h30M8 24h20', '#A98C6A', 4),
      'transform="translate(1168 570) rotate(-5)"',
    ) +
    rect(690, 566, 54, 46, '#FBF6E8', 'rx="4"') +
    line('M700 578h34M700 588h34M700 598h22', '#8E98B4', 3.4);
  // Boxes on the floor.
  for (const [x, y, w, h, c] of [
    [1290, 610, 130, 100, '#D9AE78'],
    [1400, 640, 110, 76, '#B98350'],
    [40, 640, 150, 84, '#C9975C'],
  ])
    out +=
      rect(x, y, w, h, c) +
      rect(x, y, w * 0.34, h, dark(c, 0.2)) +
      path(
        `M${x} ${y}L${x - 24} ${y - 26}H${x + w * 0.4}L${x + w * 0.5} ${y}ZM${x + w * 0.5} ${y}L${x + w * 0.6} ${y - 24}H${x + w + 26}L${x + w} ${y}Z`,
        light(c, 0.25),
      ) +
      rect(x + w * 0.44, y + h * 0.36, w * 0.4, h * 0.3, '#FBF0DA');
  out += ring(955, 832, 402, 54, { w: 4.5 });
  return full(out + floorShade('#1B2440'));
};

// ---- Postcards ------------------------------------------------------------------------------------

/** The twelve grapes and the clock. */
export const grapes = () => {
  const r = rng('uvas');
  const [ds, fs] = lin([
    [0, '#0E1730'],
    [0.7, '#33407A'],
    [1, '#A8568C'],
  ]);
  let out =
    ds +
    rect(0, 0, 640, 400, fs) +
    Array.from({ length: 50 }, () =>
      circle(r.range(0, 640), r.range(0, 240), r.range(0.8, 2.2), '#FFF4D0'),
    ).join('');
  for (const [x, y, s, c] of [
    [110, 90, 62, Z6.pink],
    [540, 80, 72, Z6.yellow],
    [420, 40, 40, Z6.teal],
  ])
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      out +=
        line(
          `M${n(x + Math.cos(a) * s * 0.3)} ${n(y + Math.sin(a) * s * 0.3)}L${n(x + Math.cos(a) * s)} ${n(y + Math.sin(a) * s)}`,
          c,
          4,
        ) + circle(x + Math.cos(a) * s * 1.14, y + Math.sin(a) * s * 1.14, 3, light(c, 0.4));
    }
  out +=
    rect(216, 120, 156, 290, '#E3B08A') +
    rect(216, 120, 46, 290, '#B07E66') +
    rect(198, 104, 192, 20, '#F6E4C8') +
    path('M232 104Q236 40 294 34Q352 40 356 104Z', '#5B6890') +
    line('M294 34V8', '#C8CCD0', 5) +
    circle(294, 10, 13, Z6.yellow) +
    circle(294, 196, 58, '#FFF9E6') +
    circle(294, 196, 58, 'none', 'stroke="#5A3A2E" stroke-width="7"');
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    out += line(
      `M${n(294 + Math.sin(a) * 42)} ${n(196 - Math.cos(a) * 42)}L${n(294 + Math.sin(a) * 49)} ${n(196 - Math.cos(a) * 49)}`,
      '#5A3A2E',
      4,
    );
  }
  out += line('M294 196V156M294 196L292 170', '#2A2230', 7) + circle(294, 196, 6, '#D8323C');
  // A glass with twelve grapes.
  out +=
    ell(500, 384, 86, 12, '#0E1730', 'opacity="0.5"') +
    path(
      'M432 176H568Q572 290 510 302V366H548V380H452V366H490V302Q428 290 432 176Z',
      '#CFE3F0',
      'opacity="0.5"',
    );
  const at12 = [
    [466, 268],
    [500, 276],
    [534, 268],
    [452, 236],
    [484, 242],
    [516, 242],
    [548, 236],
    [462, 206],
    [496, 210],
    [530, 208],
    [478, 178],
    [514, 178],
  ];
  for (const [x, y] of at12)
    out +=
      circle(x, y, 18, '#6E9A3A') +
      circle(x + 1, y - 1, 15.6, '#A9CC5C') +
      circle(x + 5, y - 6, 4.4, '#F1F8D0');
  out +=
    line('M496 164Q500 140 520 132', '#7A5232', 5) +
    path('M518 134Q546 112 572 130Q556 156 518 134Z', '#5E8E3E') +
    line('M436 180Q434 280 500 300', '#FFFFFF', 4, 'opacity="0.8"');
  return svg(640, 400, out);
};

/** The Atlantic, with Spain on one side and the Americas on the other, and voices between them. */
export const world = () => {
  const [ds, fs] = lin([
    [0, '#1FA6A0'],
    [1, '#17707E'],
  ]);
  let out = ds + rect(0, 0, 640, 400, fs);
  for (let i = 0; i < 9; i += 1)
    out += line(
      `M0 ${24 + i * 46}Q160 ${10 + i * 46} 320 ${24 + i * 46}T640 ${24 + i * 46}`,
      '#48BDB6',
      2.4,
      'opacity="0.5"',
    );
  const land = (d, c) => g(path(d, dark(c, 0.35)), 'transform="translate(4 6)"') + path(d, c);
  // Simple shapes: not a map to measure with.
  out += land(
    'M20 0H236Q262 24 232 44Q206 50 204 76Q196 92 176 86Q150 80 132 96Q124 118 142 128Q160 126 170 118Q176 136 162 146Q172 160 190 166Q200 176 194 184Q170 178 154 162Q124 150 108 126Q82 104 66 70Q40 34 20 0Z',
    '#F1B24A',
  );
  out += land(
    'M196 184Q222 168 256 182Q290 196 306 218Q336 226 330 252Q314 284 292 296Q280 330 258 346Q246 376 238 400H206Q214 350 204 312Q176 270 178 236Q186 204 196 184Z',
    '#E9643F',
  );
  out += land(
    'M176 108Q198 100 220 114Q208 122 176 108ZM228 118Q244 114 254 122Q244 130 228 118ZM262 124h14v6h-14Z',
    '#FFD23F',
  );
  out += land(
    'M486 76Q520 62 566 70Q584 78 572 98Q566 126 540 134Q510 142 494 130Q482 104 486 76Z',
    Z6.pink,
  );
  out += land(
    'M500 0H640V62Q604 70 580 62Q560 40 534 44Q508 30 500 0ZM470 160Q520 146 576 158Q612 170 640 164V400H560Q548 330 520 290Q468 262 462 214Q456 184 470 160Z',
    '#D9C9A4',
  );
  const talk = (x, y, s, c, flip = 1) =>
    at(
      x,
      y,
      g(
        rect(-34, -46, 68, 40, c, 'rx="13"') +
          path('M-12 -10L-16 8L6 -8Z', c) +
          [-16, 0, 16].map((k) => circle(k, -26, 4.6, Z6.night)).join(''),
        `transform="scale(${flip} 1)"`,
      ),
      s,
    );
  for (const [x, y] of [
    [128, 92],
    [232, 118],
    [212, 214],
    [262, 324],
  ])
    out += line(
      `M530 100Q${(x + 530) / 2} ${y - 90} ${x} ${y}`,
      '#FFFFFF',
      3,
      'stroke-dasharray="3 10"',
    );
  out +=
    talk(534, 94, 1.15, Z6.white) +
    talk(120, 84, 0.95, Z6.yellow, -1) +
    talk(250, 112, 0.76, Z6.white, -1) +
    talk(214, 226, 0.86, '#BDE8E2', -1) +
    talk(266, 332, 0.92, Z6.white, -1);
  return svg(640, 400, out);
};

const scene = (name, draw) => ({
  file: `art/zone6/${name}_mid_base.webp`,
  width: 2560,
  height: 1440,
  style: 'poster',
  draw,
});
export const zone6Art = [
  scene('emisora', emisora),
  scene('estudio', estudio),
  scene('archivo', archivo),
];
export const zone6Cards = [
  ['uvas', grapes],
  ['espanol', world],
].map(([name, draw]) => ({
  file: `art/book/postcard-${name}.webp`,
  width: 640,
  height: 400,
  scale: 1.25,
  style: 'poster',
  draw,
}));
