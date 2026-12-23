/** The pictures of the Zone 3 words. Same frame as the other words: 320 × 220. No text inside. */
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
import { head, strands, torso } from './characters.mjs';
import { hills, range } from './zone2.mjs';
import {
  carpet,
  hillCity,
  horseshoe,
  jar,
  masonry,
  sack,
  starTiles,
  tower,
  voussoirs,
} from './zone3.mjs';
import { Z3, star8, tome, zone3Person } from './zone3-people.mjs';

const W = 320;
const H = 220;
const SKIN = '#D3A07B';
const spot = (colour, a = 0.8) => ell(160, 116, 150, 100, colour, `opacity="${a}"`);
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
/** A small landscape on a card with round corners. */
const view = (body, top = '#7C9CD0', low = '#FFDFA4') => {
  const [d, f] = lin([
    [0, top],
    [0.7, low],
    [1, low],
  ]);
  return (
    rect(10, 11, 306, 206, C.shadow, 'rx="22" opacity="0.28"') +
    d +
    clip(CARD, rect(0, 0, W, H, f) + body)
  );
};
const NIGHT = ['#101B3A', '#33457E'];
const stars = (r, count = 46) => {
  let out = '';
  for (let i = 0; i < count; i += 1)
    out += circle(
      r.range(8, 312),
      r.range(8, 160),
      r() ** 2 * 2.2 + 0.7,
      '#FFF6DC',
      'opacity="0.9"',
    );
  return out;
};
const moon = (x, y, s) =>
  pool(x, y, s * 2.4, s * 2.4, '#BFD0FF', 0.6) +
  circle(x, y, s, '#F3EACB') +
  circle(x + s * 0.12, y - s * 0.1, s * 0.84, '#FFFBEA') +
  circle(x - s * 0.34, y - s * 0.24, s * 0.17, '#DCD2B4', 'opacity="0.7"') +
  circle(x + s * 0.24, y + s * 0.34, s * 0.22, '#DCD2B4', 'opacity="0.7"') +
  circle(x + s * 0.4, y - s * 0.34, s * 0.12, '#DCD2B4', 'opacity="0.7"') +
  circle(x - s * 0.2, y + s * 0.44, s * 0.1, '#DCD2B4', 'opacity="0.7"');

/** A person of Toledo, from the head to the belt. */
const portrait = (name, bg, face = 'rest', extra = '', x = 160, k = 0.92) =>
  spot(bg) +
  clip(rect(0, 0, W, 214, '#000'), at(x - 114 * k, 2, zone3Person(name, face), k)) +
  extra;

/** Head and shoulders of a person of any age. */
export const bust = (
  face,
  {
    hair = '#3A261B',
    top = '#2F6F9A',
    bg = '#F3D9A4',
    long = false,
    beard = false,
    bald = false,
    over = '',
    under = '',
    eyes = {},
    skin = SKIN,
    x = 160,
    y = 92,
    k = 1.3,
    size = {},
  } = {},
) =>
  (bg ? spot(bg) : '') +
  clip(
    rect(0, 0, W, 214, '#000'),
    at(
      x,
      y,
      (long
        ? path(
            'M-38 -14Q-48 40 -42 86Q0 104 42 86Q48 40 38 -14Q20 -50 0 -48Q-20 -50 -38 -14Z',
            dark(hair, 0.28),
          )
        : '') +
        torso(0, 47, 210, top, { shoulder: 54, waist: 50, ...size }) +
        under +
        head({
          cx: 0,
          cy: 0,
          skin,
          face,
          neckTo: 58,
          rx: 32,
          ry: 37,
          hairBack: ell(0, -12, 35, 31, dark(hair, 0.2)),
          beard: beard
            ? path('M-34 6Q-26 22 -13 19Q0 14 13 19Q26 22 34 6V60H-34Z', hair, 'opacity="0.95"')
            : null,
          hairFront:
            (beard
              ? strands(
                  'M-31 18Q-15 29 -8 30Q0 33 8 30Q15 29 31 18Q32 46 18 58Q0 72 -18 58Q-32 46 -31 18Z',
                  hair,
                  [
                    'M-28 22Q-24 44 -8 62',
                    'M-20 28Q-16 46 -4 64',
                    'M-9 31Q-6 50 0 66',
                    'M4 32V66',
                    'M12 30Q10 50 4 64',
                    'M22 26Q18 46 8 62',
                  ],
                  3.2,
                )
              : '') +
            (bald
              ? ''
              : long
                ? strands(
                    'M-37 62Q-44 -10 -30 -30Q-14 -50 4 -48Q36 -46 38 -16Q44 24 38 62Q30 40 32 6Q30 -18 10 -30Q-8 -14 -26 -12Q-34 14 -37 62Z',
                    hair,
                    [
                      'M-36 50Q-40 0 -18 -34',
                      'M-32 24Q-34 -10 2 -42',
                      'M-26 -12Q-6 -18 8 -34',
                      'M8 -34Q34 -26 35 40',
                      'M14 -44Q42 -26 38 54',
                      'M2 -46Q30 -40 37 6',
                    ],
                    3.2,
                  )
                : strands(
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
                  )),
          eyes: { gap: 12.8, brow: hair, ...eyes },
          mouth: 10,
        }) +
        over,
      k,
    ),
  );

/** A gold coin with a star. */
const coin = (x, y, s) =>
  ell(x + 2, y + s * 0.2, s, s * 0.98, '#7A5A16') +
  circle(x, y, s, Z3.gold) +
  circle(x, y, s * 0.8, '#F3CB6A') +
  circle(x, y, s * 0.8, 'none', `stroke="#A8812C" stroke-width="${s * 0.08}"`) +
  star8(x, y, s * 0.52, '#C08A24') +
  line(
    `M${x - s * 0.6} ${y - s * 0.66}Q${x} ${y - s * 1.06} ${x + s * 0.6} ${y - s * 0.66}`,
    '#FFF0BE',
    s * 0.09,
  );
const pile = (x, y, count, s = 26) =>
  Array.from({ length: count }, (_, i) => {
    const cy = y - i * s * 0.38;
    return (
      ell(x + (i % 2) * 2, cy + s * 0.22, s, s * 0.36, '#7A5A16') +
      rect(x - s + (i % 2) * 2, cy, s * 2, s * 0.22, '#C08A24') +
      ell(x + (i % 2) * 2, cy, s, s * 0.36, '#F3CB6A') +
      ell(x + (i % 2) * 2, cy, s * 0.66, s * 0.22, 'none', 'stroke="#C08A24" stroke-width="2"')
    );
  }).join('');

const pillow = (x, y, k, c = Z3.tileBlue) =>
  at(
    x,
    y,
    path(
      'M-92 -46Q0 -66 92 -46Q112 0 92 48Q0 64 -92 48Q-112 0 -92 -46Z',
      dark(c, 0.45),
      'transform="translate(3 9)"',
    ) +
      path('M-92 -46Q0 -66 92 -46Q112 0 92 48Q0 64 -92 48Q-112 0 -92 -46Z', c) +
      path(
        'M-84 -40Q0 -58 84 -40Q60 -20 -50 -22Q-78 -10 -84 -40Z',
        light(c, 0.4),
        'opacity="0.4"',
      ) +
      star8(0, 0, 38, '#F1DFB4') +
      star8(0, 0, 26, '#A5322F') +
      star8(0, 0, 12, Z3.gold) +
      [-62, 62].map((q) => star8(q, 0, 15, Z3.gold)).join('') +
      line('M-88 -44Q0 -62 88 -44M-88 45Q0 60 88 45', Z3.gold, 5) +
      [
        [-94, -48],
        [94, -48],
        [-94, 50],
        [94, 50],
      ]
        .map(
          ([a, b]) =>
            circle(a, b, 8, Z3.gold) +
            line(`M${a} ${b}l${a > 0 ? 12 : -12} ${b > 0 ? 13 : -13}`, '#C08A24', 6),
        )
        .join(''),
    k,
  );

const olive = (x, y, s, c = '#6F8040') =>
  ell(x + 2, y + 3, s, s * 1.2, dark(c, 0.45)) +
  ell(x, y, s, s * 1.2, c) +
  ell(x + s * 0.34, y - s * 0.44, s * 0.28, s * 0.36, light(c, 0.65)) +
  circle(x - s * 0.1, y - s * 1.08, s * 0.13, '#3E3020');

const leaf = (x, y, a, s, c) =>
  g(
    path(`M0 0Q${-s * 0.3} ${-s * 0.5} 0 ${-s}Q${s * 0.3} ${-s * 0.5} 0 0Z`, c) +
      line(`M0 ${-s * 0.06}V${-s * 0.88}`, light(c, 0.5), s * 0.035),
    `transform="translate(${x} ${y}) rotate(${a})"`,
  );

/** A rolled sheet of the manuscript, open. */
const sheet = (x, y, k, turn, { pic = true, tone = '#F4E6C2' } = {}) =>
  g(
    rect(-64, -76, 134, 158, C.shadow, 'opacity="0.35" rx="3"') +
      rect(-68, -80, 134, 158, tone) +
      rect(-58, -70, 114, 138, 'none', `stroke="${Z3.gold}" stroke-width="3"`) +
      (pic
        ? rect(-50, -62, 46, 46, Z3.tileBlue) +
          star8(-27, -39, 20, Z3.gold) +
          star8(-27, -39, 11, '#A5322F') +
          line('M6 -56H46M6 -44H42M6 -32H46M6 -20H38', '#5A4632', 3.4)
        : line('M-48 -56H46M-48 -44H42M-48 -32H46M-48 -20H38', '#5A4632', 3.4)) +
      line('M-48 -2H46M-48 11H40M-48 24H46M-48 37H34M-48 50H44', '#5A4632', 3.4) +
      [-2, 24].map((q) => circle(-50, q, 4.4, '#A5322F')).join('') +
      path('M-76 -92H74Q82 -84 74 -76H-76Q-84 -84 -76 -92Z', '#D9C08A') +
      path('M-76 72H74Q82 80 74 88H-76Q-84 80 -76 72Z', '#D9C08A') +
      line('M-72 -88H70M-72 76H70', '#FFF6DC', 3),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );

export const quill = (x, y, k, turn) =>
  g(
    path('M0 0Q-26 -50 -8 -118Q16 -100 14 -56Q12 -26 0 0Z', '#FFFDF4') +
      path('M0 0Q14 -30 14 -56Q16 -100 -8 -118Q6 -60 0 0Z', '#C9D4E4') +
      line('M2 26Q2 -50 -8 -114', '#9A8A6E', 3) +
      path('M0 14L6 14L2 32Z', Z3.ink),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );

const candle = (x, y, k) =>
  pool(x, y - 92 * k, 130 * k, 120 * k, C.lamp, 0.75) +
  at(
    x,
    y,
    ell(0, 0, 50, 13, '#7A5A16') +
      ell(0, -4, 48, 12, '#D9A84A') +
      line('M44 -4Q72 -10 62 -28Q50 -34 44 -18', '#D9A84A', 6) +
      ell(0, -7, 28, 6, '#8A6420') +
      rect(-16, -80, 32, 74, '#F8EBCB', 'rx="5"') +
      rect(-16, -80, 11, 74, '#CDB88E', 'rx="5"') +
      path('M-16 -76Q-20 -50 -12 -44Q-8 -56 -4 -64Z', '#FFFBEA') +
      line('M0 -80v-10', '#3A2A22', 4) +
      path('M-15 -98Q-17 -124 0 -148Q17 -124 15 -98Q0 -80 -15 -98Z', '#FF9F34') +
      path('M-9 -97Q-9 -114 0 -130Q9 -114 9 -97Q0 -86 -9 -97Z', '#FFF3B8'),
    k,
  );

export const crown = (x, y, k) =>
  at(
    x,
    y,
    path('M-34 0L-40 -34L-20 -16L0 -44L20 -16L40 -34L34 0Z', '#A8812C') +
      path('M-32 -2L-37 -29L-19 -12L0 -38L19 -12L37 -29L32 -2Z', '#F0BE46') +
      rect(-35, -6, 70, 12, Z3.gold, 'rx="3"') +
      [-22, 0, 22]
        .map((q, i) => circle(q, 0, 4.4, ['#A5322F', Z3.tileBlue, Z3.tileGreen][i]))
        .join('') +
      [
        [-40, -36],
        [0, -46],
        [40, -36],
      ]
        .map(([a, b]) => circle(a, b, 5, '#FFE9A8'))
        .join(''),
    k,
  );

export const tick = (x, y, s, c) =>
  line(`M${x - s} ${y}l${s * 0.7} ${s * 0.8}L${x + s} ${y - s * 0.9}`, c, s * 0.4);

const things = {
  'la-ciudad': () => {
    const r = rng('w-ciudad');
    return view(
      hillCity(r, -40, 400, 44, 200, { t: 0.22 }) +
        tower(r, 196, 122, 34, 108) +
        leaves(r, 60, 214, 100, 18, 60, 9, '#7F9050') +
        leaves(r, 250, 214, 110, 18, 60, 9, '#8A9A58'),
    );
  },
  'la-muralla': () => {
    const r = rng('w-muralla');
    let teeth = '';
    for (let i = 0; i < 9; i += 1)
      teeth +=
        rect(4 + i * 36, 66, 22, 24, Z3.stone) +
        path(`M${1 + i * 36} 67L${15 + i * 36} 50L${29 + i * 36} 67Z`, light(Z3.stone, 0.2));
    return view(
      hills(r, 110, 20, '#A9A868', { trees: 8, depth: 60 }) +
        teeth +
        masonry(r, -10, 88, 340, 110, { box: 36, course: 9, eave: 14 }) +
        [118, 134, 150, 166].map((x) => rect(x, 26, 13, 18, Z3.stone)).join('') +
        masonry(r, 112, 42, 96, 160, { box: 38, course: 9, eave: 14 }) +
        path(horseshoe(160, 96, 10, 34), '#33426E') +
        rect(0, 196, 320, 30, '#A89A58') +
        leaves(r, 60, 200, 70, 9, 34, 7, '#7F9050') +
        leaves(r, 262, 200, 70, 9, 34, 7, '#8A9A58'),
    );
  },
  'el-oficio': () =>
    spot('#E9CE98') +
    // The tools of three trades: hammer, needle and thread, quill.
    g(
      rect(-7, -52, 14, 128, C.wood, 'rx="5"') +
        rect(-7, -52, 5, 128, light(C.wood, 0.3), 'rx="3"') +
        rect(-36, -80, 72, 36, '#59626F', 'rx="6"') +
        rect(-34, -78, 68, 11, '#AEB7C4', 'rx="5"'),
      'transform="translate(86 124) rotate(-24)"',
    ) +
    quill(248, 136, 1.12, 24) +
    path('M222 196V166H270V196Q246 204 222 196Z', Z3.ink) +
    rect(216, 160, 60, 10, '#46557E', 'rx="4"') +
    rect(132, 118, 56, 66, '#A5322F', 'rx="4"') +
    line('M134 128H186M134 138H186M134 148H186M134 158H186M134 168H186M134 178H186', '#E2705E', 3) +
    rect(124, 106, 72, 14, '#C99A62', 'rx="5"') +
    rect(124, 180, 72, 14, '#8A5E3E', 'rx="5"') +
    line('M186 150Q214 110 176 66', '#A5322F', 3.4) +
    line('M160 92L184 30', '#7F8896', 6) +
    line('M161 90L184 31', '#E3E8EE', 2.2),
  'el-herrero': () => portrait('pedro', '#F2C08E', 'rest', '', 152, 0.92),
  'la-medica': () => {
    const c = '#2C7A5E';
    return (
      bust('rest', {
        hair: '#54301F',
        top: c,
        bg: '#D3E3C8',
        eyes: { lash: true },
        over:
          path(
            'M-40 34Q-50 -62 0 -64Q50 -62 40 34Q30 50 24 40Q34 -8 26 -20Q0 -32 -26 -20Q-34 -8 -24 40Q-30 50 -40 34Z',
            '#F6EBD2',
          ) + line('M-28 -14Q0 -36 28 -14', c, 4),
        x: 126,
      }) +
      // Bottle and bunch of herbs.
      contact(256, 204, 46, 6) +
      path('M236 200Q222 176 240 156V128H270V156Q288 176 274 200Z', '#7FB3A0', 'opacity="0.9"') +
      path(
        'M233 184Q240 176 255 180Q270 184 279 180Q280 192 274 200H236Q230 192 233 184Z',
        '#C8362E',
      ) +
      rect(234, 116, 42, 15, '#B98A5A', 'rx="4"') +
      line('M244 152V188', '#FFFFFF', 5, 'opacity="0.6"') +
      [-34, -12, 10, 32]
        .map((a, i) => leaf(256, 116, a, 62 + (i % 2) * 12, i % 2 ? '#6F8F4A' : '#8DAA5C'))
        .join('')
    );
  },
  'la-escuela': () => {
    const r = rng('w-escuela');
    const a = [160, 198, 40, 118];
    return view(
      masonry(r, 26, 62, 268, 138, { box: 40, course: 9 }) +
        path('M8 66L44 22H276L312 66Z', '#A9502F') +
        line('M30 40H290M20 52H300M38 28H282', '#D68A5A', 4, 'opacity="0.7"') +
        starTiles(92, 70, 136, 26, 26) +
        voussoirs(...a, 12, ['#A5322F', '#FBEBC6'], 15) +
        path(horseshoe(...a), '#4A2F22') +
        pool(160, 150, 44, 60, '#FFD27A', 0.8) +
        [62, 258]
          .map(
            (x) =>
              path(horseshoe(x, 160, 17, 48, 4), '#F0DDB0') +
              path(horseshoe(x, 160, 17, 48), '#FFC873'),
          )
          .join('') +
        rect(0, 197, 320, 30, '#C9A877') +
        tome(160, 184, 58, 28, Z3.tileBlue),
    );
  },
  'el-traductor': () =>
    portrait('yusuf', '#CFDDEA', 'talk-a', '', 104, 0.94) +
    // One idea, two languages: two bubbles with an arrow between them.
    path(
      'M196 34H292Q302 34 302 44V84Q302 94 292 94H222L206 110V94H196Q186 94 186 84V44Q186 34 196 34Z',
      '#FFFDF6',
    ) +
    path(
      'M196 124H292Q302 124 302 134V174Q302 184 292 184H282V200L266 184H196Q186 184 186 174V134Q186 124 196 124Z',
      '#F3CB6A',
    ) +
    star8(244, 64, 21, Z3.tileBlue) +
    star8(244, 154, 21, '#A5322F') +
    line('M284 98Q300 108 288 118M288 118l-3 -9M288 118l9 -2', Z3.tileGreen, 5),
  'la-lengua': () => {
    const b = (x, y, c, turn, m) =>
      path(
        `M${x - 52} ${y - 34}H${x + 52}Q${x + 64} ${y - 34} ${x + 64} ${y - 22}V${y + 20}Q${x + 64} ${y + 32} ${x + 52} ${y + 32}H${x + turn * 30}L${x + turn * 42} ${y + 54}L${x + turn * 8} ${y + 32}H${x - 52}Q${x - 64} ${y + 32} ${x - 64} ${y + 20}V${y - 22}Q${x - 64} ${y - 34} ${x - 52} ${y - 34}Z`,
        c,
      ) +
      line(
        `M${x - 40} ${y - 14}h${m}M${x - 40} ${y}h${80}M${x - 40} ${y + 14}h${m - 16}`,
        dark(c, 0.55),
        6,
        'opacity="0.65"',
      );
    return (
      spot('#E3DCC8') +
      b(104, 58, '#F3CB6A', -1, 70) +
      b(214, 92, '#8FC0B0', 1, 60) +
      b(126, 150, '#E79A82', -1, 78)
    );
  },
  juntos: () =>
    spot('#F1D5A6') +
    clip(
      rect(0, 0, W, 214, '#000'),
      at(-24, 30, zone3Person('raquel', 'happy'), 0.8) +
        at(156, 30, zone3Person('sara', 'happy'), 0.8) +
        at(62, 16, zone3Person('yusuf', 'happy'), 0.84),
    ),
  'el-manuscrito': () => spot('#E3C48C') + sheet(152, 112, 1.08, -5) + quill(262, 164, 0.96, 20),
  'la-vendedora': () => portrait('leonor', '#F6DDA8', 'happy', '', 158, 0.92),
  'el-aceite': () =>
    spot('#E6E0A8') +
    contact(160, 206, 100, 7) +
    jar(116, 204, 1.36, '#D9A84A', {}) +
    path(
      'M196 204Q186 204 186 194V122Q188 104 206 96V60H236V96Q254 104 256 122V194Q256 204 246 204Z',
      '#C9D9A0',
      'opacity="0.75"',
    ) +
    path('M190 198V132H252V198Q250 201 246 201H196Q190 201 190 198Z', '#D9B62E') +
    path('M190 132Q206 126 221 132T252 132V144H190Z', '#F3DB6A') +
    rect(204, 44, 34, 20, '#B98A5A', 'rx="4"') +
    line('M200 128V188', '#FFFFFF', 7, 'opacity="0.6"') +
    leaf(270, 206, 34, 50, '#7F9050') +
    leaf(270, 206, -14, 44, '#8DA05C') +
    olive(280, 192, 14),
  'la-aceituna': () =>
    spot('#E3E4B4') +
    g(
      line('M34 50Q130 40 286 96', '#7A6238', 9) +
        line('M34 47Q130 37 286 92', '#A98E58', 3) +
        [
          [70, 46, -30],
          [70, 50, 150],
          [120, 48, 24],
          [160, 56, -8],
          [206, 66, 40],
          [240, 78, 4],
          [264, 86, 120],
        ]
          .map(([x, y, a], i) => leaf(x, y, a, 62, i % 2 ? '#8DA05C' : '#6F8448'))
          .join('') +
        line('M122 50V84M194 62V104M246 82V122', '#7A6238', 4) +
        olive(122, 122, 30) +
        olive(196, 144, 33, '#7F9048') +
        olive(248, 158, 28, '#4A3A50'),
      'transform="translate(6 16) scale(0.95)"',
    ),
  'el-azucar': () => {
    const r = rng('w-azucar');
    const cube = (x, y, s) =>
      path(
        `M${x} ${y - s}L${x + s} ${y - s * 0.5}V${y + s * 0.5}L${x} ${y + s}L${x - s} ${y + s * 0.5}V${y - s * 0.5}Z`,
        '#E3E8F2',
      ) +
      path(`M${x} ${y - s}L${x + s} ${y - s * 0.5}L${x} ${y}L${x - s} ${y - s * 0.5}Z`, '#FFFFFF') +
      path(`M${x} ${y}L${x + s} ${y - s * 0.5}V${y + s * 0.5}L${x} ${y + s}Z`, '#CBD3E4');
    let grains = '';
    for (let i = 0; i < 120; i += 1)
      grains += circle(r.range(40, 280), 196 + r.range(-8, 10), r.range(1.2, 2.6), '#FFFFFF');
    return (
      spot('#E9B9A0') +
      contact(160, 204, 116, 9) +
      path('M52 200Q66 40 92 28Q118 40 132 200Q92 210 52 200Z', '#D3DAE8') +
      path('M84 204Q88 60 92 28Q118 40 132 200Q110 206 84 204Z', '#FFFFFF') +
      line('M58 168Q92 178 127 168M64 128Q92 138 121 128M72 88Q92 96 112 88', '#C3CCDD', 3) +
      cube(182, 176, 28) +
      cube(240, 178, 28) +
      cube(212, 132, 28) +
      grains
    );
  },
  'el-arroz': () => {
    const r = rng('w-arroz');
    let grains = '';
    for (let i = 0; i < 70; i += 1) {
      const x = r.range(170, 292);
      const y = 204 - r() * 26 * Math.max(0.1, 1 - Math.abs(x - 232) / 66);
      grains += ell(
        x,
        y,
        5.4,
        2.8,
        r.pick(['#FFFFFF', '#F6EED8', '#E6DCC0']),
        `transform="rotate(${Math.round(r.range(-60, 60))} ${x.toFixed(1)} ${y.toFixed(1)})"`,
      );
    }
    return (
      spot('#D9C9E0') + contact(160, 206, 120, 8) + sack(r, 112, 206, 1.7, '#FBF6E6', 150) + grains
    );
  },
  'la-alfombra': () =>
    spot('#EBD3A4') +
    g(carpet(-64, -120, 128, 240), 'transform="translate(160 112) scale(1 0.92) rotate(90)"'),
  'la-almohada': () => spot('#EBD3A4') + contact(160, 176, 118, 9) + pillow(160, 112, 1.16),
  'el-algodon': () => {
    const boll = (x, y, s) =>
      [0, 1, 2, 3, 4]
        .map((i) => {
          const a = (i * 72 * Math.PI) / 180;
          return path(
            `M${x} ${y}Q${x + Math.cos(a - 0.4) * s * 1.1} ${y + Math.sin(a - 0.4) * s * 1.1} ${x + Math.cos(a) * s * 1.42} ${y + Math.sin(a) * s * 1.42}Q${x + Math.cos(a + 0.4) * s * 1.1} ${y + Math.sin(a + 0.4) * s * 1.1} ${x} ${y}Z`,
            '#8A6238',
          );
        })
        .join('') +
      [
        [-0.45, 0.3],
        [0.45, 0.3],
        [-0.4, -0.4],
        [0.42, -0.38],
        [0, 0],
      ]
        .map(
          ([a, b]) =>
            circle(x + a * s, y + b * s + s * 0.08, s * 0.62, '#CFD6E4') +
            circle(x + a * s + 1, y + b * s, s * 0.56, '#FFFFFF'),
        )
        .join('');
    return (
      spot('#B9D3E0') +
      line('M160 214Q150 150 92 84M156 170Q190 130 226 74M160 200Q200 176 248 158', '#7A5A36', 8) +
      leaf(136, 134, -86, 58, '#6F8F4A') +
      leaf(190, 134, 78, 54, '#8DAA5C') +
      leaf(168, 206, -70, 60, '#7F9F54') +
      leaf(206, 176, 160, 40, '#6F8F4A') +
      boll(90, 76, 36) +
      boll(228, 68, 38) +
      boll(256, 156, 31)
    );
  },
  caro: () =>
    spot('#F3D9A4') +
    contact(200, 204, 110, 8) +
    star8(64, 134, 48, '#7FC4D8') +
    star8(64, 134, 34, '#BFE8F0') +
    star8(58, 126, 14, '#FFFFFF') +
    pile(144, 190, 9, 28) +
    pile(206, 190, 13, 28) +
    pile(268, 190, 7, 28),
  barato: () =>
    spot('#D3E3C8') +
    contact(200, 190, 70, 7) +
    path(
      'M62 184Q40 150 50 112Q60 84 92 92Q126 82 134 112Q142 152 120 184Q92 194 62 184Z',
      '#C8362E',
    ) +
    path('M106 96Q136 96 132 132Q128 164 112 180Q128 140 106 96Z', '#E9705E') +
    line('M92 94Q90 76 98 64', '#6B4327', 6) +
    leaf(96, 80, 64, 40, '#6F8F4A') +
    ell(72, 118, 8, 13, '#F6A898', 'opacity="0.8"') +
    coin(214, 148, 34),
  'mas-que': () =>
    spot('#E6DCC0') +
    pile(228, 184, 10, 30) +
    pile(92, 176, 3, 30) +
    path('M228 14L254 44H240V58H216V44H202Z', '#2C7A5E'),
  'menos-que': () =>
    spot('#E6DCC0') +
    pile(228, 184, 10, 30) +
    pile(92, 176, 3, 30) +
    path('M92 132L118 102H104V74H80V102H66Z', '#A5322F'),
  mejor: () =>
    spot('#F6DDA0') +
    path(
      'M112 116L84 208L112 196L128 214L154 132ZM208 116L236 208L208 196L192 214L166 132Z',
      '#A5322F',
    ) +
    path('M112 116L84 208L112 196L132 130Z', '#7E2422') +
    circle(160, 90, 74, '#8A6420') +
    circle(160, 88, 70, Z3.gold) +
    circle(160, 88, 54, '#F6D27A') +
    star8(160, 88, 44, '#C08A24') +
    star8(160, 86, 38, '#FFE9A8') +
    line('M112 56Q132 26 168 26', '#FFF6D0', 6, 'opacity="0.8"'),
  compro: () => {
    const h = (body, t) => g(body, `transform="${t}"`);
    return (
      spot('#DDE3C4') +
      h(
        path(
          'M-120 -20H-40Q0 -34 40 -14Q66 -4 60 8Q50 14 30 8L-6 10Q-30 34 -120 30Z',
          dark(SKIN, 0.16),
        ) +
          path('M-120 -20H-40Q0 -34 40 -14Q62 -4 56 4Q46 8 28 2L-10 2Q-34 22 -120 20Z', SKIN) +
          rect(-140, -30, 54, 68, '#3F7F4F', 'rx="8"') +
          rect(-92, -32, 10, 72, Z3.gold, 'rx="4"'),
        'translate(120 72)',
      ) +
      coin(196, 66, 24) +
      path('M172 138H292L280 206H184Z', '#B5834A') +
      line('M176 156H288M180 174H284M183 190H281', '#7A5230', 3) +
      [190, 218, 246, 272]
        .map(
          (x, i) =>
            circle(x, 132 - (i % 2) * 7, 17, dark('#E98A2E', 0.24)) +
            circle(x + 1, 130 - (i % 2) * 7, 15, '#F09A3C'),
        )
        .join('') +
      rect(164, 136, 136, 11, '#D9A86C', 'rx="5"') +
      line('M226 54l16 -16M230 72h22', '#C08A24', 5)
    );
  },
  'el-hombre': () => bust('rest', { beard: true, hair: '#4A2C1C', top: '#8C7A5E', bg: '#CFDDEA' }),
  'la-mujer': () =>
    bust('rest', {
      long: true,
      hair: '#6B3A20',
      top: '#A5322F',
      bg: '#F6DDC4',
      eyes: { lash: true },
    }),
  joven: () =>
    bust('happy', {
      hair: '#5B3420',
      top: '#2C7A5E',
      bg: '#D9E8B8',
      over: line('M-50 -40l-13 -11M50 -40l13 -11M0 -66v-14', '#E8B33A', 6),
    }),
  mayor: () =>
    bust('rest', {
      hair: '#D9D5D0',
      top: '#5C4A78',
      bg: '#E0D3E6',
      beard: true,
      eyes: { old: true, brow: '#B5B0AA' },
    }) +
    line('M262 214V96Q262 64 238 68', dark(C.wood, 0.2), 13) +
    line('M264 212V96Q264 70 240 70', light(C.wood, 0.3), 4),
  delgado: () => {
    const body = (x, w, c, skin) =>
      contact(x, 206, w + 14, 5) +
      line(`M${x - w * 0.42} 150V200M${x + w * 0.42} 150V200`, '#3E3A44', w * 0.62) +
      path(`M${x - w} 84Q${x} 62 ${x + w} 84L${x + w * 0.9} 158H${x - w * 0.9}Z`, c) +
      path(
        `M${x} 70Q${x + w * 0.7} 72 ${x + w} 84L${x + w * 0.9} 158H${x + w * 0.2}Z`,
        light(c, 0.25),
      ) +
      line(`M${x - w} 88L${x - w * 1.24} 140M${x + w} 88L${x + w * 1.24} 140`, c, w * 0.4) +
      circle(x - w * 1.26, 146, 6, skin) +
      circle(x + w * 1.26, 146, 6, skin) +
      rect(x - 6, 54, 12, 18, dark(skin, 0.15)) +
      circle(x, 42, 20, skin) +
      path(
        `M${x - 21} 42Q${x - 22} 18 ${x} 18Q${x + 22} 18 ${x + 21} 42Q${x + 12} 30 ${x} 30Q${x - 12} 30 ${x - 21} 42Z`,
        '#3A261B',
      ) +
      line(`M${x - 9} 43v2M${x + 9} 43v2`, '#2A1D18', 4) +
      line(`M${x - 6} 52q6 4 12 0`, '#9A3A34', 2.6);
    return (
      spot('#D3E3E6') +
      g(body(228, 38, '#B9AE98', '#D9BFA6'), 'opacity="0.42"') +
      body(100, 17, Z3.tileBlue, SKIN) +
      line('M56 112h14M144 112h-14M64 106l8 6l-8 6M136 106l-8 6l8 6', '#A5322F', 4.4)
    );
  },
  'el-pelo': () =>
    spot('#F3D9B4') +
    (() => {
      const hair = '#8A4A24';
      let s = '';
      const cols = [];
      for (let i = 0; i < 22; i += 1)
        cols.push(
          `M${112 + i * 4.4} ${40 + Math.abs(i - 11) * 1.2}Q${84 + i * 7} 100 ${92 + i * 6} 150T${84 + i * 7} 214`,
        );
      s += strands(
        'M160 18Q226 18 232 90Q240 150 252 214H68Q80 150 88 90Q94 18 160 18Z',
        hair,
        cols,
        5,
      );
      return (
        s +
        // A comb.
        g(
          rect(-52, -12, 104, 20, '#B98A5A', 'rx="6"') +
            Array.from({ length: 12 }, (_, i) =>
              rect(-48 + i * 8.4, 6, 5, 30, '#A5763F', 'rx="2"'),
            ).join('') +
            star8(0, -2, 8, Z3.gold),
          'transform="translate(200 122) rotate(18)"',
        )
      );
    })(),
  moreno: () => bust('happy', { hair: '#1E1513', top: '#C98325', bg: '#E6DCC4' }),
  rubio: () =>
    bust('happy', {
      hair: '#E3B548',
      top: Z3.tileBlue,
      bg: '#DCE6EE',
      eyes: { iris: '#4C7FA8', brow: '#B98A2C' },
    }),
  'la-barba': () =>
    bust('rest', { beard: true, hair: '#8A4A24', bg: '#E6DCC4', top: '#4E6A50', y: 84, k: 1.42 }),
  'la-capa': () => {
    const c = '#2B5FA0';
    const [d, f] = lin(
      [
        [0, dark(c, 0.4)],
        [0.6, c],
        [1, light(c, 0.3)],
      ],
      [0, 0, 1, 0],
    );
    return (
      spot('#EAD3A6') +
      contact(160, 208, 96, 6) +
      d +
      path('M124 34Q88 60 78 130L56 204Q160 222 264 204L242 130Q232 60 196 34Q160 56 124 34Z', f) +
      path('M160 60L146 210Q160 212 174 210Z', dark(c, 0.55)) +
      line(
        'M112 84Q94 150 88 206M136 84Q124 150 118 210M208 84Q226 150 232 206M184 84Q196 150 202 210',
        dark(c, 0.4),
        4,
        'opacity="0.6"',
      ) +
      line('M58 200Q160 218 262 200', Z3.gold, 6) +
      path(
        'M124 34Q92 42 96 74Q130 96 160 80Q190 96 224 74Q228 42 196 34Q180 62 160 62Q140 62 124 34Z',
        light(c, 0.14),
      ) +
      path('M124 34Q134 12 160 12Q186 12 196 34Q180 62 160 62Q140 62 124 34Z', dark(c, 0.45)) +
      circle(160, 80, 12, '#7A5A16') +
      circle(160, 79, 9.6, Z3.gold) +
      star8(160, 79, 6, '#FFF0BE')
    );
  },
  simpatico: () =>
    bust('happy', { hair: '#7E3D22', top: '#E0862E', bg: '#FFE0A8' }) +
    [
      [52, 66, 16],
      [270, 58, 20],
    ]
      .map(([x, y, s]) =>
        path(
          `M${x} ${y + s}C${x - s * 1.7} ${y - s * 0.2} ${x - s * 0.8} ${y - s * 1.2} ${x} ${y - s * 0.4}C${x + s * 0.8} ${y - s * 1.2} ${x + s * 1.7} ${y - s * 0.2} ${x} ${y + s}Z`,
          '#E2523F',
        ),
      )
      .join(''),
  serio: () =>
    bust('rest', {
      hair: '#2B2320',
      top: '#4A4F60',
      bg: '#C6CCD6',
      over:
        rect(-15, 15, 30, 15, light(SKIN, 0.06), 'rx="7"') +
        line('M-10 23H10', '#8E3B34', 3.6) +
        line('M-22 -11L-7 -8M22 -11L7 -8', '#2B2320', 4.4),
    }),
  'el-aprendiz': () =>
    portrait('gonzalo', '#D3DCEA', 'rest', '', 126, 0.94) +
    tome(256, 188, 76, 26, '#8B2F2B') +
    tome(260, 162, 68, 24, Z3.tileGreen) +
    quill(262, 128, 0.72, 16),
  'el-barrio': () => {
    const r = rng('w-barrio');
    const h = (x, w, top, c, door) =>
      rect(x, top, w, 200 - top, c) +
      rect(x, top, w * 0.2, 200 - top, dark(c, 0.12)) +
      path(
        `M${x - 7} ${top + 3}L${x + 9} ${top - 20}H${x + w - 9}L${x + w + 7} ${top + 3}Z`,
        '#B5573A',
      ) +
      line(`M${x + 6} ${top - 10}H${x + w - 6}`, '#DB8E60', 3) +
      path(horseshoe(x + w / 2, 200, 14, 46, 3), '#F3DDAE') +
      path(horseshoe(x + w / 2, 200, 14, 46), door) +
      [0.28, 0.72]
        .map(
          (k) =>
            path(horseshoe(x + w * k, top + 44, 8, 25, 2.4), '#F3DDAE') +
            path(horseshoe(x + w * k, top + 44, 8, 25), r() < 0.5 ? '#FFC873' : '#4A5580'),
        )
        .join('');
    return view(
      hillCity(r, 20, 280, 36, 120, { t: 0.5 }) +
        h(-6, 84, 82, '#F6EBD2', '#2C6E8E') +
        h(78, 76, 58, '#EBC48C', '#7A4A2E') +
        h(154, 82, 76, '#F6EBD2', '#2C7A5E') +
        h(236, 90, 54, '#E0A878', '#2C6E8E') +
        rect(0, 199, 320, 30, '#C9A877') +
        tree(r, 78, 204, 60, { base: '#7F9050' }),
    );
  },
  'el-molino': () => {
    const r = rng('w-molino');
    let wheel = '';
    for (let i = 0; i < 12; i += 1)
      wheel += `<g transform="translate(108 142) rotate(${i * 30})">${rect(-8, -62, 16, 12, '#6B4A34', 'rx="2"')}${line('M0 0V-52', '#6B4A34', 5)}</g>`;
    return view(
      hills(r, 110, 20, '#A9B870', { trees: 8, depth: 60 }) +
        masonry(r, 138, 76, 150, 124, { box: 34, course: 8, eave: 14 }) +
        path('M124 80L150 34H278L304 80Z', '#B5573A') +
        line('M142 52H288M134 66H296', '#DB8E60', 4) +
        path(horseshoe(236, 200, 20, 66, 4), '#F0DDB0') +
        path(horseshoe(236, 200, 20, 66), '#5B3A28') +
        path(horseshoe(178, 136, 12, 36, 3), '#F0DDB0') +
        path(horseshoe(178, 136, 12, 36), '#FFC873') +
        rect(-4, 184, 330, 40, '#6FA3B0') +
        [190, 200, 209]
          .map((y, i) => line(`M${10 + i * 20} ${y}h60M${140 + i * 30} ${y + 2}h70`, '#DDF0EE', 3))
          .join('') +
        wheel +
        circle(108, 142, 52, 'none', 'stroke="#6B4A34" stroke-width="7"') +
        circle(108, 142, 53, 'none', 'stroke="#A87E58" stroke-width="2"') +
        circle(108, 142, 9, '#3B2A22') +
        Array.from({ length: 12 }, (_, i) =>
          circle(62 + i * 8, 194 + (i % 3) * 3, 5, '#FFFFFF', 'opacity="0.8"'),
        ).join(''),
    );
  },
  'la-nota': () =>
    spot('#E9CFA0') +
    g(
      rect(-66, -58, 136, 124, C.shadow, 'opacity="0.35"') +
        path('M-70 -62H66V42L42 64H-70Z', '#FFF6DC') +
        path('M66 42H42V64Z', '#D9C08A') +
        line('M-52 -38H46M-52 -20H40M-52 -2H48M-52 16H20', '#5A4632', 5) +
        circle(-2, -64, 9, '#8B2320') +
        circle(0, -66, 6, '#D9534A'),
      'transform="translate(156 116) rotate(-7)"',
    ) +
    quill(258, 160, 0.86, 26),
  'el-astronomo': () => {
    const r = rng('w-astro');
    return view(
      stars(r) +
        moon(262, 54, 26) +
        clip(CARD, at(6, 14, zone3Person('yusuf'), 0.96)) +
        [
          [222, 120, 9],
          [262, 142, 7],
          [290, 112, 8],
          [246, 98, 6],
        ]
          .map(([x, y, s]) => star8(x, y, s, '#FFE9A8'))
          .join('') +
        line('M246 98L222 120L262 142L290 112', '#FFE9A8', 1.8, 'opacity="0.7"'),
      ...NIGHT,
    );
  },
  'esta-noche': () => {
    const r = rng('w-noche3');
    return view(
      stars(r) +
        moon(234, 60, 32) +
        hillCity(r, -20, 360, 118, 214, { haze: '#33447A', t: 0.25, lit: 0.5, night: true }),
      ...NIGHT,
    );
  },
  'la-estrella': () => {
    const r = rng('w-estrella');
    const p = Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      const s = i % 2 ? 34 : 78;
      return `${(160 + Math.sin(a) * s).toFixed(1)} ${(114 - Math.cos(a) * s).toFixed(1)}`;
    });
    return view(
      stars(r) +
        pool(160, 110, 150, 120, '#FFE08A', 0.7) +
        path(
          `M${p.join('L')}Z`,
          '#C98F2E',
          'transform="translate(3 6)" stroke="#C98F2E" stroke-width="12" stroke-linejoin="round"',
        ) +
        path(
          `M${p.join('L')}Z`,
          '#FFD04E',
          'stroke="#FFD04E" stroke-width="12" stroke-linejoin="round"',
        ) +
        path(
          `M160 114L${p[0]}L${p[1]}ZM160 114L${p[2]}L${p[3]}ZM160 114L${p[4]}L${p[5]}ZM160 114L${p[6]}L${p[7]}ZM160 114L${p[8]}L${p[9]}Z`,
          '#FFF0AE',
        ),
      ...NIGHT,
    );
  },
  'la-luna': () =>
    view(
      stars(rng('w-luna')) +
        moon(160, 108, 72) +
        cloud(rng('w-luna2'), 70, 184, 150, { top: '#6E82BC', bottom: '#33457E' }),
      ...NIGHT,
    ),
  oscuro: () =>
    view(
      stars(rng('w-oscuro'), 8) +
        path('M0 150L80 128H240L320 150V220H0Z', '#0B1228') +
        [
          [92, 74],
          [214, 100],
          [156, 134],
        ]
          .map(
            ([x, y]) =>
              ell(x - 11, y, 7, 9, '#FFF6D0') +
              ell(x + 11, y, 7, 9, '#FFF6D0') +
              circle(x - 10, y + 1, 3.4, '#101B3A') +
              circle(x + 12, y + 1, 3.4, '#101B3A'),
          )
          .join(''),
      '#070C1C',
      '#141F40',
    ),
  'la-vela': () => view(candle(154, 200, 1.12), '#22305A', '#5B4650'),
  'la-copia': () =>
    spot('#DCE3D0') +
    sheet(98, 108, 0.84, -4) +
    sheet(226, 108, 0.84, 4, { tone: '#FFFBEE' }) +
    path('M146 20Q162 6 178 18L184 10L188 34L164 32L172 25Q162 18 152 26Z', '#2C7A5E'),
  'tenia-miedo': () =>
    bust('talk-o', {
      hair: '#54301F',
      top: '#6B7F9A',
      bg: '#B9C0DA',
      skin: '#E3C4AC',
      over:
        line('M-25 -15Q-14 -24 -5 -18M25 -15Q14 -24 5 -18', '#54301F', 4) +
        path('M34 -12q8 12 0 17q-8 -5 0 -17Z', '#7FC0E6'),
    }) +
    line(
      'M46 74q-9 9 0 18t0 18M62 66q-9 9 0 18t0 18M274 74q9 9 0 18t0 18M258 66q9 9 0 18t0 18',
      '#5B6FA3',
      5,
    ),
  'el-secreto': () =>
    bust('rest', {
      hair: '#54301F',
      long: true,
      top: '#6B3F5E',
      bg: '#D9C6E0',
      eyes: { lash: true },
      over:
        rect(-5, 6, 12, 42, dark(SKIN, 0.24), 'rx="6"') +
        rect(-4, 5, 10, 42, light(SKIN, 0.12), 'rx="5"') +
        ell(6, 54, 21, 16, dark(SKIN, 0.22)) +
        ell(7, 52, 20, 15, SKIN) +
        line('M0 46q12 -4 22 2M0 54q12 -4 24 2', dark(SKIN, 0.35), 2.4),
    }),
  'el-misterio': () =>
    spot('#C9D3DC') +
    [
      [60, 176, 24],
      [96, 130, 20],
      [58, 86, 26],
      [100, 46, 22],
    ]
      .map(([x, y, a]) =>
        g(
          ell(0, -9, 11, 17, '#6B5A4A') + ell(0, 17, 8, 8, '#6B5A4A'),
          `transform="translate(${x} ${y}) rotate(${a})"`,
        ),
      )
      .join('') +
    line('M226 134L282 196', '#4A2E1E', 21) +
    line('M228 134L282 193', '#A9713F', 8) +
    circle(190, 92, 62, '#7A5A16') +
    circle(190, 90, 58, Z3.gold) +
    circle(190, 90, 47, '#DCEEF2') +
    g(
      ell(0, -15, 17, 27, '#4A3A2E') + ell(0, 28, 13, 12, '#4A3A2E'),
      'transform="translate(190 88) rotate(20)"',
    ) +
    line('M156 72Q166 50 190 48', '#FFFFFF', 8, 'opacity="0.9"'),
  'la-biblioteca': () => {
    const r = rng('w-biblio');
    let b = rect(0, 0, W, H, '#3A2418');
    for (const y of [76, 142, 208]) {
      for (let x = 14; x < 306;) {
        const w = r.range(11, 21);
        const h = r.range(40, 54);
        const c = r.pick([
          '#8B2F2B',
          Z3.tileBlue,
          Z3.tileGreen,
          '#C98325',
          '#6B3F5E',
          '#D9C08A',
          '#3E4A6E',
        ]);
        b +=
          rect(x, y - h, w, h, c, 'rx="2"') +
          rect(x, y - h, w * 0.34, h, dark(c, 0.34), 'rx="2"') +
          rect(x, y - h + 8, w, 3, '#E5BE62') +
          rect(x, y - 12, w, 3, '#E5BE62');
        x += w + 1.6;
      }
      b += rect(0, y, W, 9, '#8A5E3E') + rect(0, y + 9, W, 6, '#000000', 'opacity="0.3"');
    }
    b += rect(152, 0, 14, H, '#7A4E2E') + rect(152, 0, 5, H, '#A9764A');
    // The ladder.
    b +=
      line('M220 214L246 10M264 214L282 10', '#C99A62', 8) +
      [40, 76, 112, 148, 184]
        .map((y) => line(`M${242 - (y - 10) * 0.127} ${y}H${280 - (y - 10) * 0.088}`, '#C99A62', 6))
        .join('');
    return view(b + pool(70, 30, 140, 110, C.lamp, 0.4));
  },
  'el-paisaje': () => {
    const r = rng('w-paisaje');
    return view(
      circle(244, 58, 25, '#FFE08A') +
        g(
          range(
            r,
            [
              [200, 260],
              [700, 160],
              [1200, 240],
              [1700, 150],
            ],
            560,
            '#8AA0B8',
          ),
          'transform="translate(40 14) scale(0.16)"',
        ) +
        hills(r, 112, 14, '#A9B870', { trees: 10, depth: 40 }) +
        path('M190 120Q120 140 170 160T120 220H210Q250 180 214 158T206 120Z', '#6FA3B8') +
        line('M184 142h24M168 176h36M150 200h44', '#DDF0EE', 3) +
        tree(r, 60, 206, 84, { base: '#7F9050' }) +
        [252, 276, 298]
          .map(
            (x, i) =>
              ell(x, 170 + i * 5, 9, 36, '#4F6B45') + ell(x + 3, 166 + i * 5, 4, 28, '#7C9A62'),
          )
          .join(''),
    );
  },
  'la-tormenta': () => {
    const r = rng('w-tormenta');
    let rain = '';
    for (let i = 0; i < 46; i += 1)
      rain += line(
        `M${r.range(14, 310)} ${r.range(100, 200)}l-8 18`,
        '#A9C0E0',
        2.6,
        'opacity="0.7"',
      );
    return view(
      cloud(r, 100, 74, 210, { top: '#7A86A4', bottom: '#38425F' }) +
        cloud(r, 236, 66, 190, { top: '#6A7694', bottom: '#2E3752' }) +
        rain +
        pool(168, 130, 110, 100, '#FFF3B0', 0.6) +
        path(
          'M184 74L132 142H162L144 204L212 124H178L204 74Z',
          '#C98F2E',
          'transform="translate(3 4)"',
        ) +
        path('M184 74L132 142H162L144 204L212 124H178L204 74Z', '#FFE26A'),
      '#3B4766',
      '#7F8CA8',
    );
  },
  gris: () => {
    const c = '#8D9198';
    const d = 'M60 118Q48 58 112 40Q166 18 224 44Q282 70 262 128Q250 188 176 186Q82 196 60 118Z';
    return (
      spot('#EDE6D6', 0.9) +
      path(d, dark(c, 0.4), 'transform="translate(5 8)" opacity="0.6"') +
      path(d, c) +
      clip(
        path(d, '#000'),
        Array.from({ length: 9 }, (_, i) =>
          line(
            `M40 ${52 + i * 17}Q160 ${36 + i * 17} 290 ${58 + i * 17}`,
            i % 2 ? '#A9ADB4' : '#767A82',
            9,
            'opacity="0.6"',
          ),
        ).join(''),
      ) +
      line('M92 78Q130 50 190 54', '#D3D6DB', 8, 'opacity="0.8"')
    );
  },
  'la-luz': () => {
    const [d, f] = lin(
      [
        [0, '#FFF3B8', 0.95],
        [1, '#FFE08A', 0.1],
      ],
      [0, 0, 1, 1],
    );
    const r = rng('w-luz');
    return view(
      masonry(r, -4, -4, 330, 180, { box: 44, course: 10, eave: 0 }) +
        rect(0, 0, W, H, '#1E1A34', 'opacity="0.6"') +
        rect(0, 172, W, 60, '#5A4252') +
        path(horseshoe(92, 128, 36, 100, 8), '#E9D3A0') +
        path(horseshoe(92, 128, 36, 100), '#FFF9DC') +
        line('M92 30V128M58 92H126', '#8A6A44', 4) +
        d +
        blur(3, path('M62 40L120 34L306 176V220H150Z', f, 'opacity="0.75"')) +
        ell(230, 198, 84, 14, '#FFF0B0', 'opacity="0.75"') +
        [
          [150, 96],
          [186, 120],
          [216, 150],
          [172, 140],
          [242, 160],
        ]
          .map(([x, y]) => circle(x, y, 2.6, '#FFFFFF'))
          .join(''),
    );
  },
  'el-rey': () =>
    bust('rest', {
      beard: true,
      hair: '#8A5A34',
      top: '#8B2F2B',
      bg: '#F3DBA4',
      under:
        path('M-54 72Q-40 48 0 58Q40 48 54 72Q30 94 0 86Q-30 94 -54 72Z', '#FBF6E8') +
        [-36, -18, 2, 22, 40]
          .map((x, i) => path(`M${x} ${70 + (i % 2) * 8}l3 8h-6Z`, '#2B2320'))
          .join(''),
      over: crown(0, -30, 0.94),
      y: 104,
      k: 1.22,
    }),
  'el-laud': () => {
    const [d, f] = lin(
      [
        [0, '#8A4E24'],
        [0.5, '#D9964E'],
        [1, '#F0BE7A'],
      ],
      [0, 0, 1, 0],
    );
    return (
      spot('#E6D3B4') +
      g(
        d +
          path('M-9 -40H9L7 -104H-7Z', '#4A2E1E') +
          path('M-9 -102L7 -106L26 -138L12 -146Z', '#6B4327') +
          line(
            'M-2 -112l-14 -6M4 -122l-14 -7M10 -132l-14 -7M10 -112l12 4M16 -122l12 4',
            '#E9D3A0',
            4,
          ) +
          path(
            'M0 -46Q34 -30 52 14Q64 74 0 82Q-64 74 -52 14Q-34 -30 0 -46Z',
            '#6B3A1C',
            'transform="translate(3 5)"',
          ) +
          path('M0 -46Q34 -30 52 14Q64 74 0 82Q-64 74 -52 14Q-34 -30 0 -46Z', f) +
          circle(0, 14, 20, '#5A3018') +
          star8(0, 14, 18, '#D9964E') +
          star8(0, 14, 9, '#5A3018') +
          rect(-26, 54, 52, 8, '#4A2E1E', 'rx="3"') +
          line('M-7 -102V56M-2.4 -102V56M2.4 -102V56M7 -102V56', '#FFF6DC', 1.5) +
          line('M-7 -58H7M-8 -72H8M-7 -86H7', '#E9D3A0', 2),
        'transform="translate(142 136) rotate(48) scale(1.06)"',
      )
    );
  },
  'la-flauta': () =>
    spot('#D3E3D0') +
    g(
      rect(-132, -8, 264, 24, dark('#C98F4E', 0.45), 'rx="11"') +
        rect(-132, -13, 264, 25, '#C98F4E', 'rx="11"') +
        rect(-128, -11, 256, 7, '#F0CB92', 'rx="4"') +
        [-114, -78, 84, 116].map((x) => rect(x, -15, 9, 29, Z3.gold, 'rx="2"')).join('') +
        ell(-96, -1, 7, 5, '#3A2418') +
        [-44, -20, 4, 28, 52].map((x) => ell(x, -1, 5.4, 5.4, '#3A2418')).join(''),
      'transform="translate(160 128) rotate(-22)"',
    ) +
    [
      [72, 54, 1],
      [128, 34, 0.8],
      [252, 166, 0.9],
    ]
      .map(([x, y, k]) =>
        at(
          x,
          y,
          ell(0, 18, 11, 8, '#A5322F', 'transform="rotate(-18 0 18)"') +
            line('M10 16V-22Q20 -15 22 -2', '#A5322F', 5),
          k,
        ),
      )
      .join(''),
  'el-tambor': () => {
    const [d, f] = lin(
      [
        [0, '#6E1E1E'],
        [0.6, '#B53A34'],
        [1, '#D9685A'],
      ],
      [0, 0, 1, 0],
    );
    let cord = '';
    for (let i = 0; i < 8; i += 1)
      cord += `M${82 + i * 20} 90L${92 + i * 20} 176L${102 + i * 20} 90`;
    return (
      spot('#E9D6A8') +
      contact(160, 198, 96, 8) +
      d +
      path('M78 82V172Q160 212 242 172V82Z', f) +
      clip(
        path('M78 82V172Q160 212 242 172V82Z', '#000'),
        g(line(cord, '#F6E6C0', 4), 'transform="translate(0 6)"'),
      ) +
      line('M78 168Q160 208 242 168', Z3.gold, 11) +
      line('M78 92Q160 130 242 92', Z3.gold, 11) +
      ell(160, 80, 84, 26, '#C9A877') +
      ell(160, 77, 80, 23, '#FBF0D4') +
      line('M118 76L46 24M202 72L276 26', '#8A5E3E', 9) +
      line('M118 74L46 22M202 70L276 24', '#C99A62', 3) +
      circle(120, 75, 9, '#F6E6C0') +
      circle(200, 72, 9, '#F6E6C0')
    );
  },
  resuelto: () =>
    spot('#D3E3C8') +
    sheet(136, 110, 0.98, -4) +
    circle(234, 156, 42, dark('#2C7A5E', 0.3)) +
    circle(234, 153, 40, '#2C7A5E') +
    tick(232, 154, 21, '#FFFDF4'),
};

export const zone3Words = Object.entries(things).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'figure',
  draw: () => svg(W, H, draw()),
}));
