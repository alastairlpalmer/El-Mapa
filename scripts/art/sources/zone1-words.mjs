/**
 * More pictures of the Prologue and Zone 1 words: numbers, days, times, greetings, places.
 * Frame 320 × 220. No words inside. Digits are allowed: they are the same in all languages.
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
  g,
  light,
  lin,
  line,
  path,
  pool,
  rad,
  rect,
  rng,
  svg,
  wood,
} from '../lib.mjs';
import { houseFront } from './casa.mjs';
import { person } from './characters.mjs';
import { puebloArt } from './pueblo.mjs';

const W = 320;
const H = 220;
const INK = '#2C4F8E';
const spot = (colour, a = 0.8) => ell(160, 116, 150, 100, colour, `opacity="${a}"`);
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
/** A small landscape on a card with round corners. */
const view = (body, top, low) => {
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

// ---- Digits ----------------------------------------------------------------------------------
/** One brush line for each digit, in a box of 36 × 64 round (0, 0). */
const SIX = 'M13 -29C-8 -36 -18 -8 -18 11C-18 39 18 38 18 12C18 -10 -12 -10 -17 9';
const DIGITS = [
  'M0 -32C-23 -32 -23 32 0 32C23 32 23 -32 0 -32Z',
  'M-11 -19L3 -32V32M-10 32H15',
  'M-16 -17C-15 -38 17 -37 16 -14C15 4 -13 16 -17 32H18',
  'M-15 -25C-8 -37 17 -34 15 -16C13 -4 1 -2 -5 -2C8 -3 19 3 17 16C15 38 -13 36 -17 23',
  'M8 32V-32L-18 12H19',
  'M14 -32H-12L-15 -5C-4 -14 18 -9 18 11C18 36 -11 36 -17 23',
  SIX,
  'M-16 -32H17L-6 32',
  'M0 -2C-19 -8 -17 -32 0 -32C17 -32 19 -8 0 -2C-22 6 -21 32 0 32C21 32 22 6 0 -2Z',
  SIX,
];
const number = (value, x, y, k, colour = INK, w = 10) => {
  const list = [...String(value)];
  return list
    .map((digit, i) =>
      g(
        line(DIGITS[digit], colour, w),
        `transform="translate(${x + (i - (list.length - 1) / 2) * 50 * k} ${y}) scale(${k})${digit === '9' ? ' rotate(180)' : ''}"`,
      ),
    )
    .join('');
};

/** A painted tile with a house number, as on the walls of many Spanish streets. */
const houseNumber = (value, y = 110, k = 1.36) => {
  const r = rng(`numero-${value}`);
  const w = 78 + String(value).length * 62;
  const h = 144 * (k / 1.36);
  const x0 = 160 - w / 2;
  const y0 = y - h / 2;
  const [d, f] = lin(
    [
      [0, '#FFFFFF'],
      [0.6, '#F8F3E6'],
      [1, '#D5DCE8'],
    ],
    [0, 0, 1, 1],
  );
  const corner = (sx, sy) =>
    g(
      path('M0 0H34Q30 10 20 12Q12 14 12 22Q10 32 0 36Z', C.gold) +
        circle(8, 8, 4.4, '#FFFFFF') +
        circle(8, 8, 2.4, INK) +
        line('M36 6Q44 6 50 11M6 38Q6 46 11 52', '#4E8A5B', 3) +
        ell(47, 6, 6, 3, '#4E8A5B', 'transform="rotate(20 47 6)"') +
        ell(6, 49, 3, 6, '#4E8A5B', 'transform="rotate(-20 6 49)"'),
      `transform="translate(${sx > 0 ? x0 + 14 : x0 + w - 14} ${sy > 0 ? y0 + 14 : y0 + h - 14}) scale(${sx * 0.8} ${sy * 0.8})"`,
    );
  return (
    spot('#F1D9A8') +
    rect(x0 + 5, y0 + 7, w, h, C.shadowDeep, 'rx="9" opacity="0.32"') +
    d +
    rect(x0, y0, w, h, f, 'rx="8"') +
    rect(x0 + 5, y0 + 5, w - 10, h - 10, 'none', `stroke="${INK}" stroke-width="5" rx="5"`) +
    rect(x0 + 12, y0 + 12, w - 24, h - 24, 'none', `stroke="${INK}" stroke-width="1.8" rx="3"`) +
    corner(1, 1) +
    corner(-1, 1) +
    corner(1, -1) +
    corner(-1, -1) +
    number(value, 160 + r.range(-1, 1), y, k) +
    path(
      `M${x0 + 8} ${y0 + 8}H${x0 + w * 0.5}L${x0 + w * 0.2} ${y0 + h - 8}H${x0 + 8}Z`,
      '#FFFFFF',
      'opacity="0.2"',
    )
  );
};
const orange = (x, y, s) => {
  const [d, f] = rad(
    [
      [0, '#FFD08A'],
      [0.5, '#F0923A'],
      [1, '#C4622A'],
    ],
    [0.36, 0.3, 0.75],
  );
  return (
    contact(x, y + s, s, s * 0.24, 0.35) +
    d +
    circle(x, y, s, f) +
    ell(x + s * 0.4, y - s, s * 0.52, s * 0.24, '#6F8F4A', `transform="rotate(-20 ${x} ${y - s})"`)
  );
};
/** 1 to 10: the number, and the same number of oranges. */
const small = (value) =>
  houseNumber(value, 88, 1.12) +
  Array.from({ length: value }, (_, i) => orange(160 + (i - (value - 1) / 2) * 27, 192, 11.5)).join(
    '',
  );

const NUMBERS = {
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
};

// ---- The week -------------------------------------------------------------------------------
/** A wall calendar: seven boxes, Monday first. The days before have a line. One has a ring. */
const day = (index) => {
  let boxes = '';
  for (let i = 0; i < 7; i += 1) {
    const x = 33 + i * 36.6;
    const weekend = i > 4;
    boxes +=
      rect(x, 104, 33, 66, i === index ? '#FFE9A8' : weekend ? '#F3D2C4' : '#FFFFFF', 'rx="5"') +
      rect(x, 104, 33, 66, 'none', 'stroke="#B9A98C" stroke-width="1.8" rx="5"') +
      number(
        i + 1,
        x + 16.5,
        i === index ? 137 : 136,
        i === index ? 0.56 : 0.4,
        i === index ? '#A5202C' : '#7C7466',
        11,
      );
    if (i < index) boxes += line(`M${x + 7} 160L${x + 26} 114`, '#4E6FA8', 3.4, 'opacity="0.75"');
  }
  const cx = 33 + index * 36.6 + 16.5;
  return (
    spot('#D8E3EC') +
    rect(24, 42, 280, 150, C.shadowDeep, 'rx="10" opacity="0.28"') +
    rect(20, 36, 280, 150, '#FFFBEF', 'rx="10"') +
    path('M20 86V46Q20 36 30 36H290Q300 36 300 46V86Z', C.geranium) +
    path('M20 86V74H300V86Z', dark(C.geranium, 0.2)) +
    [64, 128, 192, 256]
      .map(
        (x) =>
          circle(x, 40, 6, '#7A1A22') + line(`M${x} 40V20Q${x + 9} 16 ${x + 9} 28`, '#8E96A3', 4.6),
      )
      .join('') +
    boxes +
    line(
      `M${cx - 21} 142C${cx - 28} 92 ${cx + 26} 88 ${cx + 24} 138C${cx + 22} 184 ${cx - 18} 182 ${cx - 23} 140C${cx - 24} 116 ${cx - 6} 96 ${cx + 12} 98`,
      '#C8202E',
      5,
    )
  );
};
const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

// ---- The clock ------------------------------------------------------------------------------
const clock = (hour, minute, accent = '') => {
  const [d, f] = lin(
    [
      [0, '#B8814E'],
      [1, '#5A3620'],
    ],
    [0, 0, 1, 1],
  );
  const hand = (turn, length, w) =>
    g(
      line(`M0 12V${-length}`, '#1F2440', w) +
        path(`M-${w} ${-length + 6}L0 ${-length - 10}L${w} ${-length + 6}Z`, '#1F2440'),
      `transform="translate(160 110) rotate(${turn})"`,
    );
  return (
    spot('#F1D9A8') +
    ell(164, 118, 98, 97, C.shadowDeep, 'opacity="0.3"') +
    d +
    circle(160, 110, 97, f) +
    circle(160, 110, 86, C.gold) +
    circle(160, 110, 82, '#FFFBEF') +
    accent +
    Array.from({ length: 60 }, (_, i) =>
      g(
        line(i % 5 ? 'M0 -78V-75' : 'M0 -78V-70', '#4A4458', i % 5 ? 1.4 : 4),
        `transform="translate(160 110) rotate(${i * 6})"`,
      ),
    ).join('') +
    Array.from({ length: 12 }, (_, i) => {
      const a = ((i + 1) * Math.PI) / 6;
      return number(i + 1, 160 + Math.sin(a) * 57, 110 - Math.cos(a) * 57, 0.26, INK, 13);
    }).join('') +
    hand(hour * 30 + minute / 2, 32, 9) +
    hand(minute * 6, 56, 6) +
    circle(160, 110, 9, C.geranium) +
    circle(158, 108, 3, '#FFD0C0') +
    line('M96 78Q112 46 146 38', '#FFFFFF', 6, 'opacity="0.6"')
  );
};

// ---- The day: the same village, and the sun at another place ----------------------------------
const village = (tone, lit) =>
  path('M0 164Q60 138 128 152T250 146T320 156V220H0Z', dark(tone, 0.12)) +
  path('M0 184Q90 164 180 178T320 172V220H0Z', tone) +
  [
    [108, 152, 40, 26],
    [150, 142, 34, 36],
    [186, 154, 44, 26],
  ]
    .map(
      ([x, y, w, h]) =>
        rect(x, y, w, h + 12, lit ? '#6C78A8' : '#FBF2DE') +
        path(
          `M${x - 5} ${y}L${x + w / 2} ${y - 16}L${x + w + 5} ${y}Z`,
          lit ? '#5A3C52' : C.terra,
        ) +
        rect(x + w / 2 - 5, y + 10, 10, 12, lit ? '#FFD98A' : '#5C7391', 'rx="1"'),
    )
    .join('') +
  rect(159, 100, 16, 44, lit ? '#7884B0' : C.stone) +
  path('M155 101L167 82L179 101Z', lit ? '#5A3C52' : C.terraDark);
const rays = (x, y, a, b, count, colour) =>
  Array.from({ length: count }, (_, i) =>
    g(
      line(`M0 ${-a}V${-b}`, colour, 5),
      `transform="translate(${x} ${y}) rotate(${(i * 360) / count})"`,
    ),
  ).join('');
const sun = (x, y, s, colour = '#FFD45E') => {
  const [d, f] = rad([
    [0, '#FFFBE0'],
    [0.7, colour],
    [1, dark(colour, 0.1)],
  ]);
  return (
    pool(x, y, s * 3, s * 3, colour, 0.7) +
    rays(x, y, s * 1.3, s * 1.65, 12, colour) +
    d +
    circle(x, y, s, f)
  );
};
const track = (colour) =>
  line('M42 150Q160 -62 278 150', colour, 3, 'stroke-dasharray="2 10" opacity="0.9"');

// ---- People ---------------------------------------------------------------------------------
/** Head and chest of a person of the village. */
const bust = (name, face, bg, extra = '', x = 160, k = 0.94) =>
  spot(bg) + clip(rect(0, 0, W, 214, '#000'), at(x - 114 * k, 4, person(name, face), k)) + extra;
const badge = (x, y, colour, body) =>
  circle(x + 2, y + 4, 33, C.shadowDeep, 'opacity="0.3"') +
  circle(x, y, 33, '#FFFFFF') +
  circle(x, y, 28, colour) +
  at(x, y, body);
const TICK = line('M-13 1L-4 11L14 -11', '#FFFFFF', 8);
const CROSS = line('M-11 -11L11 11M11 -11L-11 11', '#FFFFFF', 8);
const starShape = (x, y, s, colour = C.gold) =>
  path(
    `M${Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      const q = i % 2 ? s * 0.46 : s;
      return `${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`;
    }).join('L')}Z`,
    colour,
    `stroke="${dark(colour, 0.25)}" stroke-width="1.5"`,
  );
const heart = (x, y, s, colour = '#D1343F') => {
  const [d, f] = rad(
    [
      [0, light(colour, 0.5)],
      [0.6, colour],
      [1, dark(colour, 0.3)],
    ],
    [0.34, 0.28, 0.8],
  );
  return (
    d +
    at(
      x,
      y,
      path(
        'M0 34C-62 -6 -40 -44 -16 -38C-6 -36 0 -28 0 -20C0 -28 6 -36 16 -38C40 -44 62 -6 0 34Z',
        f,
      ) + line('M-28 -14Q-26 -28 -14 -29', '#FFFFFF', 5, 'opacity="0.7"'),
      s,
    )
  );
};
const bubble = (x, y, w, h, body, side = 1) =>
  g(
    path(
      `M${x + 16} ${y}H${x + w - 16}Q${x + w} ${y} ${x + w} ${y + 16}V${y + h - 16}Q${x + w} ${y + h} ${x + w - 16} ${y + h}H${x + (side > 0 ? 44 : w - 20)}L${x + (side > 0 ? 10 : w - 6)} ${y + h + 22}L${x + (side > 0 ? 22 : w - 44)} ${y + h}H${x + 16}Q${x} ${y + h} ${x} ${y + h - 16}V${y + 16}Q${x} ${y} ${x + 16} ${y}Z`,
      '#FFFFFF',
      `stroke="${C.shadowDeep}" stroke-width="3"`,
    ) + body,
  );
const note = (x, y, s, colour) =>
  at(
    x,
    y,
    ell(0, 18, 11, 8, colour, 'transform="rotate(-18 0 18)"') +
      line('M10 16V-22Q20 -15 22 -2', colour, 5),
    s,
  );

// ---- Places: a window on the painted scene ---------------------------------------------------
const DRAWINGS = new Map(puebloArt.map((item) => [item.file, item.draw]));
const place = (files, box) =>
  rect(10, 11, 306, 206, C.shadow, 'rx="22" opacity="0.28"') +
  clip(
    CARD,
    files
      .map((file) =>
        DRAWINGS.get(`art/zone1/${file}.webp`)().replace(
          /^<svg [^>]*>/,
          `<svg width="320" height="220" viewBox="${box}" preserveAspectRatio="xMidYMid slice">`,
        ),
      )
      .join(''),
  );
const standing = (name, face, x, y, k) => at(x, y, person(name, face), k);

// ---- Flags ----------------------------------------------------------------------------------
const flag = (body) => {
  const wave = 'M58 40Q110 20 164 38T278 36V166Q224 184 164 168T58 170Z';
  const [d, f] = lin(
    [
      [0, '#2E3A66', 0.3],
      [0.2, '#FFFFFF', 0.25],
      [0.48, '#2E3A66', 0.24],
      [0.72, '#FFFFFF', 0.25],
      [1, '#2E3A66', 0.2],
    ],
    [0, 0, 1, 0],
  );
  return (
    spot('#CFE0EC') +
    contact(60, 208, 30, 5) +
    g(path(wave, C.shadowDeep), 'transform="translate(5 7)" opacity="0.25"') +
    clip(path(wave, '#000'), body + d + rect(50, 10, 240, 190, f)) +
    rect(48, 18, 10, 190, '#8A5E3E', 'rx="4"') +
    rect(49, 18, 4, 190, '#C99A62', 'rx="2"') +
    circle(53, 16, 9, C.gold)
  );
};

const smallTable = () => {
  const r = rng('mesita');
  return (
    contact(160, 204, 112, 8) +
    wood(r, 74, 116, 14, 88, '#7B5234', { vertical: true }) +
    wood(r, 232, 116, 14, 88, '#7B5234', { vertical: true }) +
    wood(r, 54, 102, 212, 18, '#A06B40', { rx: 5 })
  );
};
const ball = (x, y) => {
  const [d, f] = rad(
    [
      [0, '#FF9A86'],
      [0.5, C.geranium],
      [1, '#8C1E2A'],
    ],
    [0.35, 0.3, 0.8],
  );
  return (
    d +
    circle(x, y, 29, f) +
    line(`M${x - 28} ${y + 2}Q${x} ${y + 18} ${x + 28} ${y + 2}`, '#FFF6E0', 6) +
    ell(x - 10, y - 12, 7, 5, '#FFFFFF', 'opacity="0.7"')
  );
};
const arrow = (x, y1, y2) => {
  const s = y2 > y1 ? 1 : -1;
  return (
    line(`M${x} ${y1}V${y2 - s * 8}`, C.gold, 8) +
    path(`M${x - 15} ${y2 - s * 12}L${x} ${y2 + s * 8}L${x + 15} ${y2 - s * 12}Z`, C.gold)
  );
};
/** Two people beside a measure. One is pale: the word is about the other. */
const heights = (tall) =>
  spot('#DDE6D2') +
  contact(108, 208, 44, 6) +
  contact(222, 208, 34, 5) +
  g(standing('javi', tall ? 'happy' : 'rest', 62, 10, 0.4), tall ? '' : 'opacity="0.38"') +
  g(standing('lucia', tall ? 'rest' : 'happy', 190, 130, 0.22), tall ? 'opacity="0.38"' : '') +
  (tall
    ? line('M164 16H186M175 16V206M164 206H186', C.geranium, 5)
    : line('M246 130H268M257 130V206M246 206H268', C.geranium, 5));

const euro = () => {
  const [d, f] = lin(
    [
      [0, '#FFF1B8'],
      [0.5, '#E3AE3A'],
      [1, '#94661A'],
    ],
    [0, 0, 1, 1],
  );
  const [e, h] = lin(
    [
      [0, '#FFFFFF'],
      [0.5, '#C9CED6'],
      [1, '#858C98'],
    ],
    [0, 0, 1, 1],
  );
  return (
    spot('#F6E2B0') +
    circle(165, 117, 92, C.shadowDeep, 'opacity="0.3"') +
    d +
    e +
    circle(160, 110, 92, f) +
    circle(160, 110, 88, 'none', 'stroke="#8A6018" stroke-width="2"') +
    Array.from({ length: 12 }, (_, i) =>
      starShape(
        160 + Math.sin((i * Math.PI) / 6) * 77,
        110 - Math.cos((i * Math.PI) / 6) * 77,
        7,
        '#FFF1B8',
      ),
    ).join('') +
    circle(160, 110, 64, h) +
    circle(160, 110, 64, 'none', 'stroke="#7C8490" stroke-width="2"') +
    line('M192 78Q172 62 150 74Q128 88 130 112Q132 138 154 148Q174 154 192 142', '#4F5866', 12) +
    line('M114 102H172M114 120H168', '#4F5866', 9) +
    line('M100 66Q116 42 142 34', '#FFFFFF', 7, 'opacity="0.7"')
  );
};
const sheet = (x, y, k, turn) =>
  g(
    rect(-66, -84, 140, 176, C.shadowDeep, 'rx="5" opacity="0.28"') +
      rect(-72, -90, 140, 176, '#FFFDF2', 'rx="5"') +
      rect(-72, -90, 140, 20, '#E7DDC4', 'rx="5"'),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );

const things = {
  hola: () =>
    bust(
      'javi',
      'happy',
      '#F6DDA8',
      bubble(
        222,
        26,
        84,
        58,
        [0, 1, 2]
          .map((i) =>
            line(
              `M${244 + i * 14} ${66 - i * 2}Q${238 + i * 15} 54 ${246 + i * 14} 42`,
              C.geranium,
              5,
            ),
          )
          .join(''),
      ),
      140,
    ),
  adios: () => {
    const r = rng('adios');
    return view(
      cloud(r, 236, 44, 80) +
        path('M0 128Q80 104 170 120T320 112V220H0Z', '#93A66A') +
        path('M0 150Q120 128 320 144V220H0Z', '#B7B765') +
        path('M110 220Q150 170 176 138Q184 132 192 138Q196 172 240 220Z', '#EBCF96') +
        contact(184, 160, 14, 3) +
        standing('javi', 'happy', 163, 72, 0.18) +
        line('M210 78Q218 84 214 94M220 70Q232 80 226 98', '#FFFFFF', 4) +
        clip(CARD, at(-20, 60, person('lucia', 'happy'), 0.7)),
      '#8FC1E3',
      '#FCE3BE',
    );
  },
  si: () => bust('carmen', 'happy', '#D3E6CC', badge(248, 70, '#2F8F55', TICK), 138),
  'no-palabra': () => bust('paco', 'puzzled', '#F3D3C6', badge(248, 70, '#C2313C', CROSS), 138),
  'buenos-dias': () =>
    view(
      sun(66, 140, 26, '#FFC24A') +
        track('#FFFFFF') +
        village('#9DAE66') +
        line('M226 40q8 -8 14 0q7 -8 14 0M252 62q6 -6 11 0q6 -6 11 0', '#5B6FA3', 3),
      '#9CCBEA',
      '#FFD9B4',
    ),
  'buenas-tardes': () =>
    view(track('#FFF3CF') + village('#B79A55') + sun(238, 76, 28, '#FF9E3D'), '#5C9FD8', '#FFC07E'),
  'buenas-noches': () => {
    const r = rng('noches');
    return view(
      Array.from({ length: 44 }, () =>
        circle(r.range(10, 310), r.range(10, 130), r() ** 2 * 2.2 + 0.7, '#FFF6DC'),
      ).join('') +
        track('#8FA0D8') +
        pool(246, 52, 70, 70, '#BFD0FF', 0.6) +
        circle(246, 52, 26, '#FFFBEA') +
        circle(236, 46, 22, '#1C2A57') +
        village('#2F4270', true),
      '#101B3A',
      '#3A4C8C',
    );
  },
  bien: () => bust('javi', 'happy', '#D3E6CC', heart(250, 76, 0.7, '#3F9A62'), 138),
  'muy-bien': () =>
    bust(
      'lucia',
      'happy',
      '#FBE3A0',
      [
        [58, 60, 22],
        [268, 52, 26],
        [282, 124, 17],
        [40, 128, 16],
        [226, 24, 13],
      ]
        .map((s) => starShape(...s))
        .join(''),
      160,
      1.12,
    ),
  mal: () => {
    const r = rng('mal');
    return bust(
      'javi',
      'puzzled',
      '#C6CEDD',
      cloud(r, 238, 58, 96, { top: '#C9CFDD', bottom: '#76809C' }) +
        line('M206 86L200 102M226 90L220 108M246 90L240 108M266 86L260 104', '#4F78B8', 5),
      138,
    );
  },
  inglaterra: () =>
    flag(
      rect(40, 10, 260, 190, '#FFFFFF') +
        rect(150, 10, 34, 190, '#CE2430') +
        rect(40, 86, 260, 34, '#CE2430'),
    ),
  espana: () => flag(rect(40, 10, 260, 190, '#C8202E') + rect(40, 70, 260, 68, '#F6C02E')),
  londres: () =>
    view(
      cloud(rng('londres'), 74, 54, 110, { top: '#FFFFFF', bottom: '#A9B6CC' }) +
        cloud(rng('londres2'), 262, 40, 90, { top: '#FFFFFF', bottom: '#A9B6CC' }) +
        // The long palace beside the river.
        rect(0, 122, 196, 54, '#C9A56C') +
        Array.from(
          { length: 13 },
          (_, i) =>
            rect(4 + i * 15, 128, 8, 40, '#8D6E45', 'rx="4"') +
            path(`M${2 + i * 15} 122L${8 + i * 15} 104L${14 + i * 15} 122Z`, '#B48D55'),
        ).join('') +
        // The clock tower.
        rect(200, 64, 44, 112, '#D6B47A') +
        rect(200, 64, 12, 112, '#F0D7A2') +
        line('M212 96V172M222 96V172M232 96V172', '#9A7A4C', 3) +
        rect(195, 50, 54, 44, '#E0C084') +
        circle(222, 72, 17, '#FFFDF2') +
        circle(222, 72, 17, 'none', 'stroke="#2F3F6B" stroke-width="4"') +
        line('M222 72V60M222 72L230 77', '#1F2440', 3) +
        path('M197 50L208 28H236L247 50Z', '#4C5C74') +
        path('M212 28L222 4L232 28Z', '#5F7189') +
        circle(222, 6, 3, C.gold) +
        rect(0, 174, 320, 46, '#6F93A8') +
        line('M20 190H92M130 198H210M236 188H300M60 208H128', '#D6E6EC', 3, 'opacity="0.8"') +
        // A red bus.
        rect(252, 134, 74, 40, '#C8202E', 'rx="5"') +
        rect(258, 139, 62, 11, '#CFE4EE', 'rx="2"') +
        rect(258, 154, 62, 10, '#CFE4EE', 'rx="2"') +
        circle(270, 174, 6, '#22242C') +
        circle(306, 174, 6, '#22242C'),
      '#9DB7CC',
      '#E9E2D2',
    ),
  'el-senor': () => bust('tomas', 'rest', '#E3D3AE'),
  'la-panaderia': () =>
    place(['panaderia_mid_base'], '420 60 800 550').replace(
      /<\/g>$/,
      `${standing('carmen', 'happy', 176, 34, 0.39)}</g>`,
    ) + '',
  'el-mercado': () => place(['plaza_sky_day', 'mercado_mid_base'], '480 110 860 590'),
  'el-pueblo': () =>
    place(['plaza_sky_day', 'plaza_far_hills', 'plaza_mid_base'], '200 -20 1240 850'),
  'la-fiesta': () =>
    place(['fiesta_sky_night', 'fiesta_mid_base'], '480 70 960 660').replace(
      /<\/g>$/,
      `${standing('pilar', 'happy', 66, 62, 0.33)}${standing('tomas', 'happy', 132, 60, 0.33)}${standing('lucia', 'happy', 206, 96, 0.32)}</g>`,
    ),
  'la-musica': () =>
    spot('#E6D3EC') +
    line(
      'M34 78Q160 40 286 78M34 100Q160 62 286 100M34 122Q160 84 286 122M34 144Q160 106 286 144M34 166Q160 128 286 166',
      '#6B5A86',
      2.6,
      'opacity="0.7"',
    ) +
    note(76, 110, 1.6, '#B5303C') +
    note(136, 76, 1.5, '#2C6E8A') +
    note(192, 112, 1.7, '#C98A1E') +
    note(250, 86, 1.5, '#4E8A5B'),
  'la-familia': () =>
    spot('#F3D9A4') +
    contact(160, 208, 130, 7) +
    clip(
      rect(0, 0, W, 210, '#000'),
      standing('tomas', 'happy', 14, 18, 0.39) +
        standing('pilar', 'happy', 92, 22, 0.38) +
        standing('carmen', 'happy', 200, 14, 0.4) +
        standing('lucia', 'happy', 160, 94, 0.31),
    ) +
    heart(160, 34, 0.5),
  bailo: () =>
    spot('#F3CDBE') +
    contact(160, 207, 50, 6) +
    g(standing('pilar', 'happy', 118, 8, 0.4), 'transform="rotate(-9 160 200)"') +
    line(
      'M88 60Q66 104 88 150M70 76Q56 106 70 134M236 60Q258 104 236 150M254 76Q268 106 254 134',
      C.geranium,
      5,
    ) +
    note(50, 44, 1.1, '#2C6E8A') +
    note(262, 36, 1.2, '#C98A1E'),
  como: () =>
    bust(
      'lucia',
      'happy',
      '#F6DDA8',
      contact(226, 200, 78, 7) +
        ell(226, 188, 82, 20, '#AFC0D2') +
        ell(226, 183, 82, 20, '#FFFFFF') +
        ell(226, 182, 60, 13, '#E8EEF4') +
        path('M176 180Q180 146 226 146Q272 146 276 180Q226 196 176 180Z', '#C98A34') +
        path('M178 172Q184 144 226 144Q268 144 274 172Q226 186 178 172Z', '#F0BE4C') +
        path('M226 178L274 166Q276 176 270 184L232 190Z', '#FFE9A4') +
        g(
          rect(-4, 0, 8, 86, '#B9C2CE', 'rx="4"') +
            path('M-13 -44V-14Q-13 2 0 2Q13 2 13 -14V-44H7V-14H3V-44H-3V-14H-7V-44Z', '#B9C2CE'),
          'transform="translate(262 78) rotate(16)"',
        ),
      112,
    ),
  vivo: () =>
    spot('#CFE0EC') +
    contact(160, 206, 128, 7) +
    at(36, 34, houseFront(), 0.282) +
    rect(118, 82, 66, 122, C.door, 'rx="14"') +
    circle(170, 146, 4, C.gold) +
    standing('javi', 'happy', 222, 74, 0.27) +
    heart(150, 40, 0.62),
  hablo: () =>
    bust(
      'carmen',
      'talk-a',
      '#D8E3EC',
      bubble(196, 22, 112, 72, line('M214 44H290M214 58H276M214 72H284', INK, 6)),
      116,
    ),
  escribo: () =>
    spot('#E3D3AE') +
    sheet(140, 122, 0.98, -6) +
    line(
      'M88 84q8 -10 14 0t14 0t14 0t14 0t14 0t14 0M91 108q8 -10 14 0t14 0t14 0t14 0t14 0t14 0M94 132q8 -10 14 0t14 0t14 0t14 0',
      INK,
      4,
    ) +
    g(
      path('M0 0L-9 -22H9Z', '#F2D5A2') +
        path('M0 0L-3.4 -8H3.4Z', '#1F2440') +
        rect(-9, -118, 18, 96, C.gold) +
        rect(-9, -118, 6, 96, '#FFE9A8') +
        rect(-9, -128, 18, 12, '#B9C2CE') +
        rect(-9, -142, 18, 16, '#D98A8A', 'rx="5"'),
      'transform="translate(178 134) rotate(38)"',
    ),
  'un-abrazo': () =>
    spot('#F6CFC6') +
    clip(
      rect(0, 0, W, 214, '#000'),
      g(at(52, 24, person('pilar', 'happy'), 0.84), 'transform="rotate(6 150 120)"') +
        g(at(140, 78, person('lucia', 'happy'), 0.8), 'transform="rotate(-9 210 150)"'),
    ) +
    heart(232, 52, 0.8) +
    heart(276, 92, 0.4) +
    heart(58, 62, 0.45),
  'me-gusta': () => spot('#F9D6CC') + contact(160, 200, 60, 7) + heart(160, 116, 2.1),
  'no-me-gusta': () =>
    spot('#D8DBE3') +
    contact(160, 200, 60, 7) +
    heart(160, 116, 2.1, '#8E94A6') +
    line('M88 178L232 44', '#FFFFFF', 22) +
    line('M88 178L232 44', '#C2313C', 13),
  alto: () => heights(true),
  pequeno: () => heights(false),
  'encima-de': () => spot('#E8D9BC') + smallTable() + ball(160, 73) + arrow(224, 26, 78),
  'debajo-de': () =>
    spot('#E8D9BC') + smallTable() + contact(160, 204, 28, 5) + ball(160, 173) + arrow(160, 44, 88),
  'la-lista': () =>
    spot('#D3E6CC') +
    sheet(158, 112, 1.06, 3) +
    [66, 98, 130, 162]
      .map(
        (y, i) =>
          rect(102, y - 9, 20, 20, 'none', `stroke="${INK}" stroke-width="4" rx="3"`) +
          (i < 2 ? line(`M105 ${y + 1}L111 ${y + 8}L125 ${y - 12}`, '#2F8F55', 6) : '') +
          line(`M136 ${y + 1}H${[206, 192, 210, 184][i]}`, '#5C6478', 6),
      )
      .join(''),
  'un-kilo-de': () => {
    const dish = 'M66 84Q160 140 254 84Z';
    return (
      spot('#DDE6D2') +
      contact(160, 206, 86, 8) +
      path('M92 200L108 122H212L228 200Q160 210 92 200Z', '#2F7F8A') +
      path('M92 200L108 122H132L124 203Z', '#5FAAB2') +
      circle(160, 162, 33, '#FFFFFF') +
      circle(160, 162, 33, 'none', `stroke="${C.gold}" stroke-width="5"`) +
      Array.from({ length: 8 }, (_, i) =>
        g(line('M0 -27V-21', '#4A4458', 3), `transform="translate(160 162) rotate(${i * 45})"`),
      ).join('') +
      number(1, 160, 172, 0.24, INK, 14) +
      line('M160 162L178 146', C.geranium, 5) +
      rect(152, 104, 16, 20, '#8E96A3') +
      [
        [112, 72],
        [150, 66],
        [188, 68],
        [214, 74],
        [132, 48],
        [170, 44],
      ]
        .map(([x, y]) => orange(x, y, 21))
        .join('') +
      path(dish, '#C9CED6') +
      path('M66 84Q160 140 254 84L246 84Q160 124 74 84Z', '#F2F5F8')
    );
  },
  'el-euro': euro,
  'el-reloj': () => clock(10, 10),
  'es-la-una': () => clock(1, 0),
  'y-media': () => clock(4, 30, path('M160 110V32A78 78 0 0 1 160 188Z', C.gold, 'opacity="0.42"')),
};

const all = {
  ...things,
  ...Object.fromEntries(
    Object.entries(NUMBERS).map(([name, value]) => [
      `num-${name}`,
      () => (value <= 10 ? small(value) : houseNumber(value)),
    ]),
  ),
  ...Object.fromEntries(DAYS.map((name, i) => [`dia-${name}`, () => day(i)])),
};

export const zone1Words = Object.entries(all).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'figure',
  draw: () => svg(W, H, draw()),
}));
