/** The pictures of the Zone 6 words, flat like a modern poster. Frame: 320 × 220. No text inside. */
import {
  at,
  circle,
  clip,
  dark,
  ell,
  g,
  light,
  lin,
  line,
  path,
  pool,
  rect,
  rng,
  svg,
} from '../lib.mjs';
import { bust, tick } from './zone3-words.mjs';
import { onAir, reel, skyline } from './zone6.mjs';
import { Z6, zone6Person } from './zone6-people.mjs';

const W = 320;
const H = 220;
const INK = '#1D2340';
const NAVY = '#2B3564';
const CREAM = '#F6EEDD';
const RED = '#D8453A';
const STEEL = '#C4CAD2';
const spot = (colour = '#F0DDBE') => ell(160, 114, 150, 100, colour);
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
/** A small scene on a card with round corners. */
const view = (body, top = '#8EC3D8', low = '#FCE6BE') => {
  const [d, f] = lin([
    [0, top],
    [0.75, low],
    [1, low],
  ]);
  return d + clip(CARD, rect(0, 0, W, H, f) + body);
};
const rows = (x, y, w, count, gap = 13, c = '#8B8FA6') =>
  Array.from({ length: count }, (_, i) =>
    rect(x, y + i * gap, w * [1, 0.84, 0.94, 0.68][i % 4], 5, c, 'rx="2.5"'),
  ).join('');
const stroke = (d, c, w) =>
  path(
    d,
    'none',
    `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`,
  );
const cog = (x, y, s, c) =>
  Array.from({ length: 8 }, (_, i) =>
    g(
      rect(-s * 0.2, -s * 1.24, s * 0.4, s * 2.48, c, 'rx="3"'),
      `transform="translate(${x} ${y}) rotate(${i * 22.5})"`,
    ),
  ).join('') +
  circle(x, y, s, c) +
  circle(x, y, s * 0.42, CREAM);
/** Curves of sound or signal. side = 1 to the right, -1 to the left. */
const waves = (x, y, s, side, c = Z6.orange, count = 3) =>
  Array.from({ length: count }, (_, i) => {
    const q = s * (i + 1);
    return stroke(
      `M${x + side * q * 0.7} ${y - q * 0.8}Q${x + side * q * 1.3} ${y} ${x + side * q * 0.7} ${y + q * 0.8}`,
      c,
      7,
    );
  }).join('');
const portrait = (name, bg, face = 'rest', { y = 2, k = 0.92, x = 160 } = {}) =>
  spot(bg) + clip(rect(0, 0, W, 214, '#000'), at(x - 114 * k, y, zone6Person(name, face), k));

const mic = (x, y, k = 1, c = NAVY) =>
  at(
    x,
    y,
    rect(-30, -78, 60, 100, STEEL, 'rx="30"') +
      rect(-30, -78, 24, 100, light(STEEL, 0.5), 'rx="12"') +
      [-54, -40, -26, -12].map((q) => rect(-30, q, 60, 5, '#7E8798')).join('') +
      rect(-34, -4, 68, 14, Z6.orange, 'rx="5"') +
      stroke('M-46 -14V0Q-46 40 0 40Q46 40 46 0V-14', c, 9) +
      line('M0 40V74', c, 10) +
      rect(-40, 70, 80, 12, c, 'rx="6"'),
    k,
  );
const phone = (x, y, k, screen, body, turn = 0) =>
  g(
    rect(-44, -84, 88, 168, INK, 'rx="14"') +
      rect(-37, -70, 74, 136, screen, 'rx="4"') +
      circle(0, 75, 4, '#7E8798') +
      body,
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );
const thermometer = (x, y, level, k = 1) =>
  at(
    x,
    y,
    rect(-17, -92, 34, 136, CREAM, 'rx="17"') +
      circle(0, 56, 30, CREAM) +
      circle(0, 56, 21, RED) +
      rect(-8, 48 - level, 16, level + 8, RED, 'rx="8"') +
      circle(-7, 49, 6, '#FFC9BC') +
      [-66, -46, -26, -6, 14].map((q) => line(`M22 ${q}H36`, INK, 4)).join(''),
    k,
  );
const arrow = (x, y, k, c, turn = 0) =>
  g(
    path('M0 -60L36 -18H15V56H-15V-18H-36Z', c),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );
const bubble = (x, y, w, h, c, side = 1) =>
  rect(x - w / 2, y - h / 2, w, h, c, `rx="${h * 0.3}"`) +
  path(
    `M${x + side * w * 0.12} ${y + h * 0.46}L${x + side * w * 0.36} ${y + h * 0.84}L${x + side * w * 0.36} ${y + h * 0.4}Z`,
    c,
  );
const thumb = (x, y, k, c, down) =>
  g(
    rect(-52, -6, 30, 62, NAVY, 'rx="5"') +
      path(
        'M-18 -4L4 -58Q22 -62 22 -40L16 -14H50Q62 -8 54 4Q62 14 51 21Q56 32 45 37Q46 50 32 52H-4L-18 46Z',
        c,
      ) +
      line('M24 4H52M24 21H50M22 37H44', dark(c, 0.3), 3),
    `transform="translate(${x} ${y}) scale(${k} ${down ? -k : k})"`,
  );
const tree = (x, y, k, c = '#4E9A6B') =>
  at(
    x,
    y,
    rect(-5, -34, 10, 36, '#7A5234') +
      circle(0, -58, 30, c) +
      circle(-20, -44, 20, dark(c, 0.15)) +
      circle(19, -42, 19, light(c, 0.15)),
    k,
  );
const turbine = (x, y, k, turn) =>
  at(
    x,
    y,
    path('M-4 0L-2 -100H2L4 0Z', '#FFFFFF') +
      [0, 120, 240]
        .map((a) =>
          g(
            path('M-3 0Q-8 -30 0 -56Q5 -28 3 0Z', '#FFFFFF'),
            `transform="translate(0 -100) rotate(${a + turn})"`,
          ),
        )
        .join('') +
      circle(0, -100, 5, STEEL),
    k,
  );
const earth = (x, y, s) =>
  circle(x, y, s, '#3F86B5') +
  clip(
    circle(x, y, s, '#000'),
    at(
      x,
      y,
      path(
        'M-50 -34Q-30 -60 -4 -46Q6 -30 -12 -18Q-20 0 -34 -6Q-54 -10 -50 -34ZM-24 4Q0 2 2 18Q-4 44 -14 50Q-28 34 -24 4ZM12 -40Q40 -56 60 -30V6Q40 6 34 -8Q14 -14 12 -40ZM20 14Q44 8 44 26Q34 48 24 40Q14 26 20 14Z',
        '#5DAA6A',
      ),
      s / 56,
    ) + ell(x - s * 0.36, y - s * 0.42, s * 0.4, s * 0.24, '#FFFFFF', 'opacity="0.25"'),
  );
const crowd = (y, c, count = 9, hands = true) =>
  Array.from({ length: count }, (_, i) => {
    const x = 14 + i * (292 / (count - 1));
    const q = y + (i % 3) * 7;
    return (
      circle(x, q, 17, c) +
      rect(x - 24, q + 15, 48, 80, c, 'rx="20"') +
      (hands && i % 2
        ? stroke(`M${x + 18} ${q + 34}Q${x + 30} ${q} ${x + 22} ${q - 32}`, c, 11)
        : '')
    );
  }).join('');
const record = (x, y, s) =>
  circle(x, y, s, INK) +
  [0.86, 0.74, 0.62, 0.5]
    .map((q) => circle(x, y, s * q, 'none', 'stroke="#4A5278" stroke-width="2.4"'))
    .join('') +
  path(
    `M${x} ${y}L${x - s * 0.5} ${y - s * 0.84}A${s * 0.98} ${s * 0.98} 0 0 1 ${x - s * 0.1} ${y - s * 0.97}Z`,
    '#FFFFFF',
    'opacity="0.16"',
  ) +
  circle(x, y, s * 0.36, Z6.orange) +
  circle(x, y, s * 0.07, CREAM);
const paper = (x, y, w, h, turn, body) =>
  g(
    rect(-w / 2 + 5, -h / 2 + 6, w, h, INK, 'opacity="0.2" rx="4"') +
      rect(-w / 2, -h / 2, w, h, '#FFFDF6', 'rx="4"') +
      body,
    `transform="translate(${x} ${y}) rotate(${turn})"`,
  );

/** An animal of four legs, from the side. */
const bull = (c) =>
  stroke('M-88 -30Q-108 -10 -98 34', c, 6) +
  ell(-98, 40, 7, 12, c) +
  [-72, -46, 30, 52]
    .map(
      (x, i) =>
        path(`M${x - 11} 10L${x - 7} 72H${x + 8}L${x + 12} 10Z`, i % 3 ? c : dark(c, 0.3)) +
        rect(x - 9, 68, 18, 10, '#101428'),
    )
    .join('') +
  path(
    'M-90 -34Q-50 -44 -16 -44Q20 -78 58 -62Q84 -56 98 -36Q116 -24 112 -4Q104 10 88 2Q76 24 44 28Q-20 40 -76 26Q-98 0 -90 -34Z',
    c,
  ) +
  stroke('M76 -56Q72 -84 94 -92M94 -46Q112 -62 124 -56', CREAM, 9) +
  circle(90, -28, 4, '#FFFFFF') +
  circle(106, -7, 3, '#FFC9BC');
const elephant = () => {
  const c = '#8E97AC';
  return (
    stroke('M-88 -20Q-106 4 -98 26', dark(c, 0.2), 6) +
    [-66, -36, 18, 44]
      .map(
        (x, i) =>
          rect(x - 14, 8, 28, 72, i % 3 ? c : dark(c, 0.22), 'rx="7"') +
          rect(x - 13, 72, 26, 8, CREAM, 'rx="3"'),
      )
      .join('') +
    path('M-90 -10Q-88 -64 -20 -64Q50 -66 60 -20V22Q-10 46 -84 26Q-94 10 -90 -10Z', c) +
    circle(68, -42, 38, c) +
    stroke('M96 -36Q116 0 104 40Q98 62 114 62', c, 20) +
    path('M84 -14Q92 12 116 8Q100 2 98 -18Z', CREAM) +
    path('M44 -76Q4 -82 8 -36Q14 0 42 -8Q60 -20 58 -50Z', dark(c, 0.18)) +
    circle(82, -48, 4.4, INK)
  );
};
/** A soft clock that hangs on an edge. */
const softClock = () =>
  path(
    'M66 70Q160 44 238 66Q256 74 250 104Q252 150 240 176Q226 196 216 170Q212 134 196 132Q120 140 74 122Q48 96 66 70Z',
    '#D9A441',
  ) +
  path(
    'M76 76Q160 54 230 74Q242 80 238 106Q240 146 232 166Q226 170 224 158Q220 122 200 120Q124 128 84 112Q64 94 76 76Z',
    '#FFFDF6',
  ) +
  [
    [96, 82],
    [130, 74],
    [168, 70],
    [206, 76],
    [226, 96],
    [230, 128],
    [180, 116],
    [136, 116],
    [98, 106],
  ]
    .map(([x, y]) => circle(x, y, 3.6, INK))
    .join('') +
  stroke('M156 94L118 88M156 94Q190 88 214 104', INK, 5) +
  circle(156, 94, 5, RED);

const things = {
  'la-emisora': () =>
    view(
      skyline(rng('w-emisora'), -10, 330, 200, 30, 84, '#4B5B94', 0) +
        rect(92, 112, 136, 96, NAVY) +
        [0, 1, 2]
          .map((i) =>
            [0, 1]
              .map((q) =>
                rect(
                  106 + i * 39,
                  126 + q * 34,
                  28,
                  20,
                  q || i !== 1 ? '#FFD27A' : '#5B6AA6',
                  'rx="3"',
                ),
              )
              .join(''),
          )
          .join('') +
        stroke('M140 112L160 34L180 112M147 86H173M152 64H168', RED, 5) +
        waves(160, 36, 17, 1, CREAM) +
        waves(160, 36, 17, -1, CREAM) +
        circle(160, 34, 8, Z6.orange) +
        rect(0, 200, W, 20, INK),
      '#3A4B86',
      '#F3A26B',
    ),
  'el-programa': () =>
    spot('#F0DDBE') +
    mic(98, 116, 0.86) +
    paper(
      212,
      114,
      116,
      148,
      4,
      [0, 1, 2, 3]
        .map(
          (i) =>
            circle(-38, -48 + i * 32, 10, [Z6.orange, '#3F86B5', '#4E9A6B', RED][i]) +
            rows(-20, -54 + i * 32, 62, 2, 11),
        )
        .join(''),
    ),
  'el-oyente': () =>
    bust('blink', {
      hair: '#3A261B',
      top: '#3F86B5',
      bg: '#CFE3E6',
      x: 128,
      y: 96,
      k: 1.1,
      over:
        stroke('M-37 -4Q-40 -52 0 -54Q40 -52 37 -4', INK, 8) +
        rect(-46, -14, 17, 34, Z6.orange, 'rx="8"') +
        rect(29, -14, 17, 34, Z6.orange, 'rx="8"'),
    }) +
    line('M284 112L298 62', INK, 4) +
    rect(212, 112, 88, 62, RED, 'rx="10"') +
    circle(238, 143, 20, CREAM) +
    circle(238, 143, 12, NAVY) +
    rect(266, 124, 26, 9, CREAM, 'rx="3"') +
    circle(279, 152, 8, CREAM),
  'en-directo': () =>
    view(pool(160, 104, 170, 120, RED, 0.7) + onAir(160, 112, 66, RED), '#232B52', '#3A3560'),
  'el-locutor': () =>
    portrait('leo', '#CFE3E6', 'happy', { x: 128, y: 2, k: 0.84 }) + mic(262, 128, 0.7),
  'el-microfono': () => spot('#F6CDB0') + mic(160, 114, 1.06),
  grabar: () =>
    spot('#CFE3E6') +
    rect(72, 58, 176, 112, NAVY, 'rx="14"') +
    circle(160, 114, 42, CREAM) +
    circle(160, 114, 31, RED) +
    ell(150, 100, 11, 7, '#FFB9A8') +
    rect(90, 76, 16, 76, '#4A5278', 'rx="4"') +
    rect(90, 112, 16, 40, '#7FD08F', 'rx="4"') +
    rect(214, 76, 16, 76, '#4A5278', 'rx="4"') +
    rect(214, 92, 16, 60, '#7FD08F', 'rx="4"'),
  'el-periodista': () =>
    portrait('marta', '#F0DDBE', 'happy', { x: 118, y: 2, k: 0.84 }) +
    paper(250, 134, 74, 96, 8, rows(-26, -34, 50, 6, 12)) +
    g(
      rect(-5, -40, 10, 62, Z6.orange) + path('M-5 22H5L0 36Z', INK),
      'transform="translate(276 158) rotate(28)"',
    ),
  'el-guion': () =>
    spot('#D9D8EA') +
    paper(172, 116, 122, 162, 7, '') +
    paper(
      154,
      112,
      122,
      162,
      -4,
      rows(-46, -62, 40, 1, 13, Z6.orange) +
        rows(-46, -46, 90, 3) +
        rows(-46, 0, 40, 1, 13, '#3F86B5') +
        rows(-46, 16, 90, 4),
    ),
  'la-entrevista': () =>
    bust('happy', {
      hair: '#6B4A2C',
      top: Z6.orange,
      bg: '#CFE3E6',
      x: 86,
      y: 104,
      k: 0.94,
      eyes: { look: 1 },
    }) +
    bust('happy', {
      hair: '#2A1D1C',
      top: NAVY,
      bg: null,
      long: true,
      x: 238,
      y: 104,
      k: 0.94,
      eyes: { look: -1 },
    }) +
    mic(162, 146, 0.62, INK),
  'el-jefe': () =>
    spot('#D9D8EA') +
    bust('rest', {
      hair: '#7E7A78',
      top: NAVY,
      bg: null,
      y: 82,
      k: 1.02,
      under: path('M-15 50L0 84L15 50Z', '#FFFFFF') + path('M-5 58H5L8 96L0 106L-8 96Z', RED),
    }) +
    rect(48, 176, 224, 36, '#9A6440', 'rx="6"') +
    rect(48, 176, 224, 9, '#C08A5C', 'rx="4"') +
    rect(206, 162, 44, 14, CREAM, 'rx="3"'),
  'el-correo': () =>
    spot('#CFE3E6') +
    rect(66, 58, 188, 118, '#FFFDF6', 'rx="8"') +
    path('M66 170L138 112H182L254 170Q252 176 246 176H74Q68 176 66 170Z', '#E6DFCF') +
    path('M66 62Q68 58 74 58H246Q252 58 254 62L160 134Z', Z6.orange) +
    path('M82 58H238L160 118Z', light(Z6.orange, 0.2)) +
    circle(252, 60, 19, RED) +
    circle(247, 54, 5, '#FFB9A8'),
  'la-reunion': () =>
    spot('#F0DDBE') +
    [
      [84, '#6B4A2C', '#3F86B5', false],
      [160, '#2A1D1C', RED, true],
      [236, '#8B8478', '#4E9A6B', false],
    ]
      .map(([x, hair, top, long]) => bust('rest', { hair, top, long, bg: null, x, y: 84, k: 0.76 }))
      .join('') +
    path('M34 164Q160 134 286 164L300 206H20Z', '#9A6440') +
    path('M34 164Q160 134 286 164L290 176Q160 148 30 176Z', '#C08A5C') +
    [92, 160, 228].map((x) => rect(x - 17, 172, 34, 20, '#FFFDF6', 'rx="2"')).join(''),
  'el-titular': () =>
    spot('#D9D8EA') +
    paper(
      160,
      114,
      168,
      156,
      -3,
      rect(-72, -66, 144, 22, INK, 'rx="3"') +
        rect(-72, -36, 100, 12, INK, 'rx="3"') +
        rect(-72, -14, 66, 48, '#3F86B5') +
        path('M-72 34L-46 4L-30 20L-20 10L-6 34Z', '#4E9A6B') +
        circle(-22, 0, 6, '#FFD27A') +
        rows(4, -14, 66, 4) +
        rows(-72, 44, 142, 2),
    ),
  'el-gobierno': () =>
    view(
      path('M62 92L160 40L258 92Z', CREAM) +
        path('M92 86L160 52L228 86Z', '#D9CDB0') +
        rect(62, 92, 196, 12, '#D9CDB0') +
        rect(72, 104, 176, 74, '#B9AC90') +
        [80, 112, 144, 176, 208, 232].map((x) => rect(x - 1, 104, 15, 74, CREAM)).join('') +
        rect(56, 178, 208, 12, CREAM) +
        rect(44, 190, 232, 14, '#D9CDB0') +
        line('M160 44V12', INK, 4) +
        rect(162, 12, 42, 8, '#C8362E') +
        rect(162, 20, 42, 12, '#F2C230') +
        rect(162, 32, 42, 8, '#C8362E') +
        rect(0, 204, W, 16, '#8FA864'),
    ),
  'la-ley': () =>
    spot('#F0DDBE') +
    rect(64, 136, 128, 48, RED, 'rx="5"') +
    rect(70, 142, 118, 34, '#FFFDF6') +
    rect(64, 176, 128, 9, dark(RED, 0.2), 'rx="4"') +
    line('M160 60V122M104 72H216', INK, 6) +
    circle(160, 58, 8, Z6.orange) +
    [104, 216]
      .map(
        (x) =>
          line(`M${x} 72L${x - 24} 110M${x} 72L${x + 24} 110`, INK, 3) +
          path(`M${x - 30} 110H${x + 30}Q${x} 142 ${x - 30} 110Z`, Z6.orange),
      )
      .join('') +
    rect(136, 122, 48, 12, INK, 'rx="4"') +
    g(
      rect(-24, -14, 48, 28, '#9A6440', 'rx="5"') + rect(-5, 12, 10, 56, '#C08A5C', 'rx="4"'),
      'transform="translate(236 146) rotate(-42)"',
    ),
  'la-sequia': () =>
    view(
      circle(250, 54, 32, '#FFF2B8') +
        circle(250, 54, 25, '#FFD45E') +
        rect(0, 120, W, 100, '#C98A54') +
        stroke(
          'M0 146L52 138L88 158L148 140L196 160L250 142L320 156M88 158L72 220M52 138L60 120M148 140L156 120M196 160L180 220M250 142L262 120M250 142L278 220M20 220L36 176L78 190M180 188L128 196L120 220M264 184L320 196',
          '#7A4A2C',
          5,
        ) +
        stroke(
          'M98 142V84M98 110L74 88M98 98L122 72M98 84L88 58M98 88L110 56M74 88L62 86M122 72L134 72',
          '#5A3A26',
          7,
        ),
      '#F2B46C',
      '#FCE3AE',
    ),
  'el-cambio-climatico': () =>
    view(
      pool(160, 110, 170, 140, '#FFB25E', 0.8) +
        earth(136, 116, 68) +
        thermometer(250, 114, 112, 0.92) +
        stroke('M44 78Q30 64 44 50T44 22M80 44Q68 32 80 20M222 40Q212 28 222 16', RED, 6),
      '#F08A56',
      '#FBD9A0',
    ),
  'la-temperatura': () =>
    spot('#CFE3E6') +
    thermometer(160, 104, 66, 1) +
    circle(248, 76, 22, '#FFD45E') +
    Array.from({ length: 8 }, (_, i) =>
      g(line('M0 -29V-37', Z6.orange, 5), `transform="translate(248 76) rotate(${i * 45})"`),
    ).join('') +
    stroke('M76 58V102M57 69L95 91M95 69L57 91', '#3F86B5', 6),
  'ha-subido': () =>
    spot('#F6CDB0') +
    stroke('M58 54V174H264', INK, 6) +
    [
      [76, 32],
      [116, 50],
      [156, 74],
      [196, 102],
    ]
      .map(([x, h], i) => rect(x, 171 - h, 28, h, light('#3F86B5', 0.4 - i * 0.13), 'rx="3"'))
      .join('') +
    stroke('M74 116L124 96L166 74L240 40', RED, 9) +
    path('M224 28L258 30L240 60Z', RED),
  'el-informe': () =>
    spot('#CFE3E6') +
    paper(
      160,
      114,
      128,
      164,
      3,
      rect(-50, -68, 72, 11, INK, 'rx="3"') +
        [0, 1, 2, 3]
          .map((i) =>
            rect(
              -46 + i * 25,
              2 - [18, 32, 26, 44][i],
              17,
              [18, 32, 26, 44][i],
              [Z6.orange, '#3F86B5', '#4E9A6B', RED][i],
            ),
          )
          .join('') +
        line('M-52 3H54', INK, 3) +
        rows(-50, 18, 100, 4),
    ),
  'la-mitad': () =>
    spot('#D9D8EA') +
    circle(160, 114, 76, '#FFFDF6') +
    path('M160 38A76 76 0 0 1 160 190Z', Z6.orange) +
    circle(160, 114, 76, 'none', `stroke="${INK}" stroke-width="6"`) +
    line('M160 38V190', INK, 6),
  'la-encuesta': () =>
    spot('#F0DDBE') +
    rect(94, 32, 132, 168, '#9A6440', 'rx="9"') +
    rect(104, 46, 112, 144, '#FFFDF6', 'rx="3"') +
    rect(134, 24, 52, 22, STEEL, 'rx="6"') +
    [0, 1, 2, 3]
      .map(
        (i) =>
          rect(114, 62 + i * 31, 19, 19, 'none', `stroke="${INK}" stroke-width="3.4" rx="3"`) +
          (i !== 2 ? tick(124, 70 + i * 31, 10, '#4E9A6B') : '') +
          rows(144, 65 + i * 31, 60, 1),
      )
      .join('') +
    g(
      rect(-6, -52, 12, 72, Z6.orange) + path('M-6 20H6L0 36Z', INK),
      'transform="translate(246 142) rotate(30)"',
    ),
  'el-archivo': () =>
    spot('#CFE3E6') +
    rect(98, 24, 124, 184, NAVY, 'rx="6"') +
    [0, 1, 2]
      .map(
        (i) =>
          rect(106, 32 + i * 58, 108, 52, i === 1 ? '#7F8FC4' : '#5B6AA6', 'rx="4"') +
          rect(140, 44 + i * 58, 40, 13, CREAM, 'rx="2"') +
          rect(144, 66 + i * 58, 32, 7, STEEL, 'rx="3"'),
      )
      .join('') +
    path('M92 90H228L240 124H80Z', INK) +
    [100, 122, 144, 166, 188, 206]
      .map((x, i) =>
        rect(x, 66 + (i % 2) * 7, 17, 38, [CREAM, '#FFD27A', '#F6CDB0'][i % 3], 'rx="2"'),
      )
      .join('') +
    rect(80, 100, 160, 46, '#7F8FC4', 'rx="5"') +
    rect(138, 110, 44, 13, CREAM, 'rx="2"') +
    rect(143, 130, 34, 7, STEEL, 'rx="3"'),
  'la-cinta': () =>
    spot('#F6CDB0') +
    rect(54, 52, 212, 130, NAVY, 'rx="12"') +
    rect(70, 64, 180, 78, CREAM, 'rx="6"') +
    rect(70, 64, 180, 17, Z6.orange, 'rx="5"') +
    rect(98, 90, 124, 40, INK, 'rx="20"') +
    [120, 200]
      .map(
        (x) =>
          circle(x, 110, 16, CREAM) +
          circle(x, 110, 8, INK) +
          line(`M${x - 13} 110H${x + 13}M${x} 97V123`, INK, 3),
      )
      .join('') +
    rect(144, 100, 32, 20, '#8A5F3C') +
    path('M94 182L104 154H216L226 182Z', '#4A5278') +
    circle(126, 170, 5, INK) +
    circle(194, 170, 5, INK),
  'la-grabacion': () =>
    spot('#D9D8EA') +
    rect(44, 44, 232, 142, STEEL, 'rx="12"') +
    rect(44, 150, 232, 36, NAVY, 'rx="10"') +
    reel(104, 98, 42) +
    reel(216, 98, 42) +
    stroke('M80 134L146 144H174L240 134', '#6B4A2C', 4) +
    circle(72, 168, 9, RED) +
    [104, 130, 156, 182].map((x) => rect(x, 161, 18, 14, CREAM, 'rx="3"')).join('') +
    rect(216, 160, 46, 16, '#FFD27A', 'rx="3"'),
  'la-maquina-del-tiempo': () =>
    view(
      pool(160, 110, 160, 120, '#FFD27A', 0.9) +
        stroke(
          'M160 110Q176 96 184 114Q184 142 154 142Q118 138 122 100Q132 62 176 66Q226 76 222 128Q208 182 146 178Q76 166 84 94',
          CREAM,
          6,
        ) +
        rect(102, 58, 116, 142, NAVY, 'rx="18"') +
        rect(114, 74, 92, 74, '#FFFDF6', 'rx="37"') +
        Array.from({ length: 12 }, (_, i) =>
          g(line('M0 -31V-25', INK, 3.4), `transform="translate(160 111) rotate(${i * 30})"`),
        ).join('') +
        stroke('M160 111V88M160 111L176 120', RED, 5) +
        circle(160, 111, 5, INK) +
        cog(132, 172, 13, Z6.orange) +
        cog(164, 174, 10, '#FFD27A') +
        circle(194, 172, 9, RED) +
        line('M218 120H236V92', STEEL, 7) +
        circle(236, 88, 9, RED) +
        line('M160 58V36', STEEL, 6) +
        circle(160, 30, 10, Z6.orange),
      '#4B3F86',
      '#F3A26B',
    ),
  'el-debate': () =>
    bust('puzzled', {
      hair: '#6B4A2C',
      top: '#3F86B5',
      bg: '#D9D8EA',
      x: 82,
      y: 128,
      k: 0.84,
      eyes: { look: 1 },
    }) +
    bust('puzzled', {
      hair: '#2A1D1C',
      top: RED,
      bg: null,
      long: true,
      x: 238,
      y: 128,
      k: 0.84,
      eyes: { look: -1 },
    }) +
    bubble(110, 42, 92, 44, '#3F86B5', -1) +
    rows(78, 32, 62, 2, 13, '#FFFFFF') +
    bubble(212, 42, 92, 44, RED, 1) +
    rows(180, 32, 62, 2, 13, '#FFFFFF'),
  'el-turismo': () =>
    view(
      rect(0, 130, W, 40, '#3F9AB5') +
        path('M0 164Q160 146 320 164V220H0Z', '#F2D49A') +
        circle(264, 48, 24, '#FFE08A') +
        g(
          path('M-56 0Q-40 -11 32 -9Q54 -7 58 1Q52 9 32 8H-40Z', '#FFFFFF') +
            path('M-6 0L-32 36H-18L20 2ZM-52 -2L-66 -26H-54L-34 -5Z', NAVY) +
            [-20, -6, 8, 22].map((x) => circle(x, -3, 2.6, NAVY)).join(''),
          'transform="translate(108 62) rotate(-12)"',
        ) +
        rect(178, 118, 74, 82, Z6.orange, 'rx="10"') +
        stroke('M200 118V96H230V118', INK, 6) +
        [194, 215, 236]
          .map((x) => rect(x - 3, 126, 6, 66, dark(Z6.orange, 0.2), 'rx="3"'))
          .join('') +
        circle(192, 204, 6, INK) +
        circle(238, 204, 6, INK) +
        path('M70 200V146', 'none', 'stroke="#FFFFFF" stroke-width="5"') +
        path('M22 152Q34 110 70 110Q106 110 118 152Q94 142 70 152Q46 142 22 152Z', RED) +
        path('M50 148Q54 116 70 110Q86 116 90 148Q80 144 70 152Q60 144 50 148Z', CREAM),
    ),
  'a-favor': () =>
    spot('#CDE6CF') +
    thumb(154, 116, 1.24, '#E3B48E', false) +
    circle(248, 62, 24, '#4E9A6B') +
    tick(248, 62, 13, '#FFFFFF'),
  'en-contra': () =>
    spot('#F6CDC4') +
    thumb(154, 112, 1.24, '#E3B48E', true) +
    circle(248, 158, 24, RED) +
    line('M239 149L257 167M257 149L239 167', '#FFFFFF', 6),
  'el-alquiler': () =>
    spot('#F0DDBE') +
    path('M46 98L122 38L198 98Z', RED) +
    rect(62, 96, 120, 92, CREAM) +
    rect(108, 130, 32, 58, NAVY, 'rx="3"') +
    rect(72, 112, 26, 26, '#7FB6D0') +
    rect(150, 112, 26, 26, '#7FB6D0') +
    [0, 1, 2, 3]
      .map(
        (i) =>
          ell(238, 184 - i * 14, 34, 11, '#A8762A') + ell(238, 179 - i * 14, 34, 11, '#F2C230'),
      )
      .join('') +
    ell(238, 137, 22, 6, '#D9A441') +
    stroke('M222 88a14 14 0 1 1 1 0M223 84L262 84M250 84V96M260 84V94', INK, 6),
  'el-vecino': () =>
    spot('#CFE3E6') +
    rect(16, 0, 0, 0, INK) +
    [
      [84, 'happy', '#8B8478', '#4E9A6B', '#F6CDB0'],
      [236, 'happy', '#3A261B', Z6.orange, '#F0DDBE'],
    ]
      .map(
        ([x, face, hair, top, wall]) =>
          rect(x - 66, 24, 132, 172, wall, 'rx="4"') +
          rect(x - 46, 44, 92, 122, NAVY, 'rx="4"') +
          clip(
            rect(x - 46, 44, 92, 122, '#000'),
            bust(face, {
              hair,
              top,
              bg: null,
              x,
              y: 104,
              k: 0.78,
              eyes: { look: x < 160 ? 1 : -1 },
            }),
          ) +
          rect(x - 54, 162, 108, 11, CREAM, 'rx="3"'),
      )
      .join('') +
    rect(152, 24, 16, 172, '#9A6440'),
  'el-medio-ambiente': () =>
    view(
      path('M0 134Q80 88 170 126T320 112V220H0Z', '#7DBB74') +
        path('M0 170Q120 134 320 170V220H0Z', '#5DA468') +
        path(
          'M150 220Q170 184 214 170Q250 158 236 142Q270 156 252 174Q216 190 216 220Z',
          '#5FB4D6',
        ) +
        tree(56, 168, 0.98) +
        tree(110, 152, 0.7, '#3F8A5C') +
        tree(280, 158, 0.86) +
        circle(258, 46, 24, '#FFE08A') +
        stroke('M148 60q10 -12 18 0q8 -12 18 0M190 38q8 -10 14 0q6 -10 14 0', INK, 4),
    ),
  sostenible: () =>
    view(
      path('M0 150Q90 108 190 140T320 134V220H0Z', '#7DBB74') +
        turbine(74, 156, 1.04, 14) +
        turbine(136, 144, 0.76, 50) +
        path('M206 144L252 108L298 144Z', '#9A6440') +
        rect(216, 142, 72, 46, CREAM) +
        path('M222 138L250 114L284 138Z', '#3B6FA8') +
        line('M236 126H270M252 114V138', '#9CC3E6', 2.6) +
        rect(242, 156, 20, 32, '#4E9A6B') +
        path('M0 188Q160 166 320 188V220H0Z', '#5DA468') +
        circle(268, 48, 22, '#FFE08A'),
    ),
  contamina: () =>
    view(
      rect(38, 128, 168, 72, NAVY) +
        path('M38 128L78 104V128L118 104V128L158 104V128Z', '#3A477E') +
        [56, 96, 136, 176].map((x) => rect(x, 148, 18, 20, '#FFD27A')).join('') +
        rect(166, 76, 22, 56, '#4A5278') +
        rect(130, 90, 20, 42, '#4A5278') +
        [
          [178, 56, 20],
          [202, 40, 26],
          [238, 30, 30],
          [278, 26, 32],
          [140, 74, 15],
          [150, 52, 18],
        ]
          .map(([x, y, s]) => circle(x, y, s, '#6E6A72'))
          .join('') +
        rect(0, 198, W, 22, '#5A5660') +
        path('M222 190Q222 172 240 172L250 156H282L294 172Q306 174 306 190Z', RED) +
        path('M246 171L253 160H264V171ZM268 171V160H280L287 171Z', '#CFE3E6') +
        circle(244, 191, 10, INK) +
        circle(286, 191, 10, INK) +
        circle(214, 186, 7, '#6E6A72') +
        circle(202, 180, 9, '#6E6A72'),
      '#B5A68E',
      '#D9C8A0',
    ),
  'la-llamada': () =>
    spot('#CDE6CF') +
    phone(
      160,
      114,
      1.08,
      '#4E9A6B',
      circle(0, -30, 21, CREAM) +
        circle(0, -36, 8, NAVY) +
        path('M-13 -18Q0 -32 13 -18Q0 -8 -13 -18Z', NAVY) +
        circle(-18, 40, 12, '#7FE09A') +
        circle(18, 40, 12, RED),
    ) +
    waves(208, 100, 16, 1, INK) +
    waves(112, 100, 16, -1, INK),
  'se-corta': () =>
    spot('#F6CDC4') +
    phone(
      90,
      116,
      0.9,
      '#7F8FC4',
      circle(0, -6, 20, CREAM) + stroke('M-8 -10h1M8 -10h1M-8 6Q0 -3 8 6', INK, 4),
      -6,
    ) +
    phone(
      232,
      116,
      0.9,
      '#7F8FC4',
      circle(0, -6, 20, CREAM) + stroke('M-8 -10h1M8 -10h1M-8 6Q0 -3 8 6', INK, 4),
      6,
    ) +
    stroke('M134 106h8M178 106h8', INK, 7) +
    line('M148 92L174 120M174 92L148 120', RED, 9),
  'la-cobertura': () =>
    spot('#CFE3E6') +
    phone(
      104,
      114,
      1,
      CREAM,
      [0, 1, 2, 3]
        .map((i) => rect(-28 + i * 15, 6 - i * 10, 11, 14 + i * 10, '#4E9A6B', 'rx="2"'))
        .join(''),
    ) +
    stroke('M208 190L232 66L256 190M216 150H248M222 116H242', INK, 6) +
    circle(232, 58, 9, RED) +
    waves(232, 58, 15, 1, Z6.orange, 2) +
    waves(232, 58, 15, -1, Z6.orange, 2),
  'el-mensaje': () =>
    spot('#D9D8EA') +
    phone(
      112,
      114,
      1.04,
      CREAM,
      rect(-30, -56, 46, 20, '#C9CCD6', 'rx="8"') +
        rect(-14, -28, 44, 20, '#7FC79A', 'rx="8"') +
        rect(-30, 0, 40, 20, '#C9CCD6', 'rx="8"'),
    ) +
    bubble(222, 92, 116, 74, '#4E9A6B', -1) +
    rows(182, 72, 78, 3, 15, '#FFFFFF'),
  'el-ritmo': () =>
    spot('#F6CDB0') +
    [26, 58, 40, 84, 48, 100, 48, 84, 40, 58, 26]
      .map((h, i) =>
        rect(44 + i * 21.6, 114 - h / 2, 14, h, [Z6.orange, RED, NAVY][i % 3], 'rx="7"'),
      )
      .join(''),
  'la-cita': () =>
    spot('#F0DDBE') +
    rect(74, 46, 148, 146, '#FFFDF6', 'rx="10"') +
    path('M74 82V56Q74 46 84 46H212Q222 46 222 56V82Z', RED) +
    [106, 190].map((x) => rect(x - 5, 32, 10, 28, INK, 'rx="5"')).join('') +
    Array.from({ length: 15 }, (_, i) =>
      rect(88 + (i % 5) * 25, 94 + Math.floor(i / 5) * 31, 18, 20, '#D9DCE6', 'rx="3"'),
    ).join('') +
    circle(172, 135, 19, 'none', `stroke="${RED}" stroke-width="6"`) +
    circle(240, 162, 36, NAVY) +
    circle(240, 162, 28, CREAM) +
    stroke('M240 162V144M240 162L254 170', INK, 5),
  'la-despedida': () =>
    bust('happy', {
      hair: '#8B8478',
      top: '#1FA6A0',
      bg: '#F6CDB0',
      long: true,
      x: 138,
      y: 90,
      k: 1.12,
    }) +
    stroke('M226 208Q262 176 254 128', '#E3B48E', 22) +
    ell(252, 108, 19, 22, '#E3B48E') +
    stroke('M240 96L234 74M249 90L247 64M259 90L262 66M267 98L276 78', '#E3B48E', 9) +
    stroke('M288 92q10 14 2 30M216 88q-8 14 -2 28', INK, 5),
  blando: () =>
    spot('#D9D8EA') +
    rect(66, 132, 188, 48, '#8A9BD0', 'rx="18"') +
    path(
      'M58 100Q60 62 112 66Q160 60 210 66Q262 62 262 100Q266 142 214 140Q184 140 176 118Q160 104 144 118Q136 140 106 140Q56 142 58 100Z',
      '#FFFDF6',
    ) +
    stroke('M144 118Q160 104 176 118M128 96Q144 92 150 104M192 96Q178 92 170 104', '#B9BDD0', 4) +
    arrow(160, 58, 0.5, Z6.orange, 180),
  'se-derrite': () =>
    view(
      rect(0, 178, W, 42, '#C98A54') +
        rect(40, 118, 178, 90, '#9A6440') +
        rect(40, 118, 178, 12, '#C08A5C') +
        softClock(),
      '#6FA6C4',
      '#FBDDA0',
    ),
  'el-elefante': () => spot('#CFE3E6') + at(148, 118, elephant(), 1.02),
  'en-blanco-y-negro': () =>
    spot('#E3E3E3') +
    g(
      rect(-96, -74, 192, 148, '#FFFFFF', 'rx="4"') +
        rect(-84, -62, 168, 112, '#BDBDBD') +
        clip(
          rect(-84, -62, 168, 112, '#000'),
          circle(46, -30, 16, '#F5F5F5') +
            path('M-84 50L-30 -26L10 26L36 0L84 50Z', '#6A6A6A') +
            path('M-30 -26L-44 -6L-30 -10L-18 -8Z', '#FFFFFF') +
            rect(-84, 34, 168, 20, '#2A2A2A') +
            path('M-52 36V10L-36 -4L-20 10V36Z', '#EFEFEF') +
            path('M-58 12L-36 -8L-14 12Z', '#1A1A1A'),
        ),
      'transform="translate(160 112) rotate(-4)"',
    ),
  'el-toro': () => spot('#F6CDB0') + at(148, 126, bull('#2A2740'), 1.06),
  'la-protesta': () =>
    view(
      skyline(rng('w-protesta'), -10, 330, 220, 70, 130, '#A9C4D6', 0) +
        [
          [70, 64, -6, RED],
          [164, 48, 3, CREAM],
          [254, 66, 7, Z6.orange],
        ]
          .map(([x, y, a, c]) =>
            g(
              rect(-4, 0, 8, 120, '#9A6440') +
                rect(-42, -30, 84, 54, c, 'rx="4"') +
                (c === CREAM
                  ? path('M0 14C-26 -4 -14 -26 0 -12C14 -26 26 -4 0 14Z', RED)
                  : rows(-28, -16, 56, 2, 15, '#FFFFFF')),
              `transform="translate(${x} ${y}) rotate(${a})"`,
            ),
          )
          .join('') +
        crowd(134, NAVY, 9),
    ),
  'el-cantante': () =>
    bust('happy', { hair: '#2A1D1C', top: RED, bg: '#D9D8EA', x: 146, y: 88, k: 1.14 }) +
    stroke('M220 208Q244 178 206 148', '#E3B48E', 22) +
    g(
      rect(-8, -6, 16, 58, INK, 'rx="6"') +
        circle(0, -16, 17, STEEL) +
        rect(-15, -8, 30, 7, '#7E8798'),
      'transform="translate(190 138) rotate(34)"',
    ) +
    [
      [52, 72, Z6.orange],
      [270, 62, NAVY],
      [286, 112, Z6.orange],
    ]
      .map(
        ([x, y, c]) =>
          ell(x, y, 10, 8, c) +
          stroke(`M${x + 8} ${y}V${y - 34}Q${x + 22} ${y - 30} ${x + 20} ${y - 16}`, c, 5),
      )
      .join(''),
  'el-disco': () =>
    spot('#F6CDB0') +
    record(196, 114, 74) +
    rect(48, 40, 146, 148, NAVY, 'rx="4"') +
    circle(121, 106, 42, Z6.orange) +
    path('M48 188V156Q90 122 124 152T194 142V188Z', '#3F86B5'),
  'la-gira': () =>
    spot('#CFE3E6') +
    path('M40 60L106 44L160 62L214 44L280 60V176L214 160L160 178L106 160L40 176Z', '#CDE6B8') +
    path('M106 44L160 62V178L106 160ZM214 44L280 60V176L214 160Z', '#B4D6A0') +
    stroke('M70 146L118 92L168 132L212 84L252 110', RED, 5) +
    [
      [70, 146],
      [118, 92],
      [168, 132],
      [212, 84],
      [252, 110],
    ]
      .map(([x, y]) => circle(x, y, 10, CREAM) + circle(x, y, 6, RED))
      .join('') +
    rect(116, 170, 92, 34, NAVY, 'rx="8"') +
    [124, 144, 164, 184].map((x) => rect(x, 176, 15, 12, '#FFD27A', 'rx="2"')).join('') +
    circle(138, 205, 8, INK) +
    circle(188, 205, 8, INK),
  'el-concierto': () =>
    view(
      [
        [70, '#FFD27A'],
        [160, '#F08A56'],
        [250, '#C58AD8'],
      ]
        .map(([x, c]) => path(`M${x} 0L${x - 62} 190H${x + 62}Z`, c, 'opacity="0.35"'))
        .join('') +
        rect(0, 150, W, 14, Z6.orange) +
        bust('happy', { hair: '#2A1D1C', top: RED, bg: null, x: 160, y: 86, k: 0.66 }) +
        rect(178, 98, 6, 54, STEEL) +
        circle(181, 96, 8, STEEL) +
        rect(18, 82, 44, 70, INK, 'rx="4"') +
        circle(40, 100, 11, '#5B6AA6') +
        circle(40, 130, 15, '#5B6AA6') +
        rect(258, 82, 44, 70, INK, 'rx="4"') +
        circle(280, 100, 11, '#5B6AA6') +
        circle(280, 130, 15, '#5B6AA6') +
        crowd(168, INK, 9),
      '#2B2A5C',
      '#6A4A8C',
    ),
};

export const zone6Words = Object.entries(things).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'poster',
  draw: () => svg(W, H, draw()),
}));
