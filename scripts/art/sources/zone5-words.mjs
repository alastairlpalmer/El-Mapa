/** The pictures of the Zone 5 words, engraved like the books. Frame: 320 × 220. No text inside. */
import {
  C,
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
  windmill,
} from '../lib.mjs';
import { bust, crown, quill } from './zone3-words.mjs';
import { tome } from './zone3-people.mjs';
import { balcony, bookcase, glassDoor, nest, swallow } from './zone5.mjs';
import { Z5, zone5Person } from './zone5-people.mjs';

const W = 320;
const H = 220;
const spot = (colour = '#EFE0BC') => ell(160, 114, 150, 100, colour);
const CARD = rect(6, 6, 308, 208, '#000', 'rx="22"');
/** A small scene on a card with round corners. */
const view = (body, top = '#A9C6D6', low = '#FFF1CC') => {
  const [d, f] = lin([
    [0, top],
    [0.75, low],
    [1, low],
  ]);
  return d + clip(CARD, rect(0, 0, W, H, f) + body);
};
const marks = (x, y, w, rows, gap = 11, c = '#8A7655') =>
  Array.from({ length: rows }, (_, i) =>
    line(
      `M${x} ${y + i * gap}h${w * [1, 0.86, 0.96, 0.7, 0.9][i % 5]}`,
      c,
      3,
      'stroke-dasharray="13 4 21 5 9 4"',
    ),
  ).join('');

/** An open book from the front. (x, y) = the middle of the lower edge. */
const openBook = (x, y, k = 1, { cover = Z5.red, text = true } = {}) =>
  at(
    x,
    y,
    path('M-122 -4Q-60 -26 0 -2Q60 -26 122 -4V8Q60 -12 0 10Q-60 -12 -122 8Z', cover) +
      path('M-116 -78Q-56 -100 0 -76V-2Q-56 -26 -116 -6Z', '#FFFAEC') +
      path('M116 -78Q56 -100 0 -76V-2Q56 -26 116 -6Z', '#F6ECD4') +
      line('M0 -76V-2', '#A98C5C', 4) +
      (text
        ? g(marks(-102, -72, 86, 5, 12), 'transform="skewY(4)"') +
          g(marks(16, -72, 86, 5, 12), 'transform="skewY(-4)"')
        : ''),
    k,
  );

/** A person of the zone, from the head to the belt. y = how far down. */
const portrait = (name, bg, face = 'rest', { y = 2, k = 0.92, x = 160, extra = '' } = {}) =>
  spot(bg) +
  clip(rect(0, 0, W, 214, '#000'), at(x - 114 * k, y, zone5Person(name, face), k)) +
  extra;

const grape = (x, y, s) =>
  circle(x, y, s, '#6B3B66') +
  circle(x + s * 0.08, y - s * 0.08, s * 0.84, '#93578A') +
  circle(x + s * 0.32, y - s * 0.36, s * 0.24, '#F0D6EA');
const stalk = (x, y, k = 1) =>
  at(
    x,
    y,
    line('M0 0Q2 -16 12 -26', '#6B4F2E', 6) +
      path('M8 -22Q30 -44 56 -30Q42 -6 8 -22Z', '#7FA05A') +
      line('M12 -22Q30 -28 48 -28', '#4F6B36', 2),
    k,
  );
const heart = (x, y, s, c = Z5.red) =>
  path(
    `M${x} ${y + s * 0.9}C${x - s * 1.7} ${y - s * 0.1} ${x - s * 0.9} ${y - s * 1.2} ${x} ${y - s * 0.4}C${x + s * 0.9} ${y - s * 1.2} ${x + s * 1.7} ${y - s * 0.1} ${x} ${y + s * 0.9}Z`,
    c,
  ) +
  path(
    `M${x - s * 0.8} ${y - s * 0.3}Q${x - s * 0.7} ${y - s * 0.7} ${x - s * 0.35} ${y - s * 0.66}`,
    'none',
    `stroke="${light(c, 0.7)}" stroke-width="${s * 0.13}" stroke-linecap="round"`,
  );

/** A horse or a donkey that stands. */
const horse = (c, mane, ears = 0) =>
  path(
    'M-84 -10Q-104 20 -96 62',
    'none',
    `stroke="${mane}" stroke-width="13" stroke-linecap="round"`,
  ) +
  [
    [-66, 0],
    [-44, 4],
    [36, 4],
    [56, 0],
  ]
    .map(
      ([x, y], i) =>
        path(
          `M${x - 9} ${20 + y}L${x - 6} 84H${x + 7}L${x + 11} ${20 + y}Z`,
          i % 3 ? c : dark(c, 0.3),
        ) + rect(x - 8, 80, 17, 10, Z5.ink),
    )
    .join('') +
  path(
    'M-84 -14Q-60 -36 0 -26Q40 -24 52 -40L74 -84Q84 -96 98 -88L128 -62Q134 -50 122 -46L98 -50Q86 -20 74 14Q60 38 10 34Q-60 42 -80 24Q-92 4 -84 -14Z',
    c,
  ) +
  path('M44 -34Q58 -70 78 -96L90 -92Q74 -66 66 -22Z', mane) +
  path(
    `M80 -90L${78 - ears * 0.2} ${-112 - ears}L92 -92ZM92 -90L${96 + ears * 0.2} ${-110 - ears}L102 -86Z`,
    c,
  ) +
  circle(100, -74, 4, Z5.ink) +
  circle(122, -54, 2.6, Z5.ink);

const sword = (x, y, turn, k = 1) =>
  g(
    path('M-6 0L-5 -110L0 -124L5 -110L6 0Z', '#C9D2DA') +
      line('M0 -4V-112', '#FFFFFF', 2) +
      rect(-24, 0, 48, 9, Z5.gold, 'rx="4"') +
      rect(-5, 9, 10, 28, Z5.sepia, 'rx="3"') +
      circle(0, 42, 7, Z5.gold),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"`,
  );
const note = (x, y, s, c = Z5.ink) =>
  ell(x, y, s, s * 0.74, c, `transform="rotate(-20 ${x} ${y})"`) +
  line(`M${x + s * 0.86} ${y - 2}V${y - s * 3.4}`, c, s * 0.3) +
  path(
    `M${x + s * 0.8} ${y - s * 3.4}q${s * 1.4} ${s * 0.5} ${s * 1.1} ${s * 1.8}q0 ${-s * 0.9} ${-s * 1.1} ${-s * 0.9}Z`,
    c,
  );
const hill = (y, c) => path(`M0 ${y}Q90 ${y - 26} 180 ${y - 4}T320 ${y - 8}V220H0Z`, c);

const things = {
  'la-estanteria': () => spot() + bookcase(rng('w-estante'), 78, 164, 34, 204, 3, 0),
  'la-novela': () =>
    spot('#DCE6E0') +
    tome(160, 112, 122, 158, '#3F6478', -7) +
    at(166, 118, windmill(0, 34, 52, '#F1E6CB') + line('M-36 36H36', Z5.gold, 4), 0.86),
  'el-autor': () =>
    portrait('poeta', '#E6D3C0', 'happy', { x: 128, extra: quill(262, 172, 1, 24) }),
  'el-lector': () =>
    bust('rest', {
      hair: '#6B4A2C',
      top: '#4C7A5C',
      bg: '#EAD9B4',
      y: 78,
      k: 1.1,
      eyes: { look: 0 },
    }) +
    openBook(160, 212, 0.86, { text: false, cover: '#3F6478' }) +
    marks(80, 156, 64, 3) +
    marks(178, 156, 64, 3),
  'la-tinta': () =>
    spot() +
    ell(168, 188, 92, 16, Z5.ink) +
    path('M96 184Q74 188 66 200Q84 210 110 198Z', Z5.ink) +
    path('M112 96H208V170Q206 188 190 188H130Q114 188 112 170Z', '#7FA3BC') +
    path('M118 124H202V170Q200 182 190 182H130Q120 182 118 170Z', Z5.ink) +
    rect(132, 74, 56, 26, '#C99A45', 'rx="6"') +
    ell(160, 75, 28, 7, Z5.ink) +
    line('M124 106V160', '#FFFFFF', 6) +
    quill(176, 72, 0.9, 26),
  'la-pagina': () =>
    spot('#E4DCC4') +
    g(
      rect(-66, -88, 132, 176, '#FFFAEC') +
        path('M66 60V88H36Z', '#D9C69E') +
        rect(-50, -72, 36, 36, Z5.red) +
        circle(-32, -54, 11, Z5.gold) +
        marks(-4, -66, 56, 3) +
        marks(-50, -22, 100, 8, 12),
      'transform="translate(160 112) rotate(5)"',
    ),
  'el-poema': () =>
    spot('#EBD5CF') +
    g(
      rect(-66, -90, 132, 180, '#FFFAEC') +
        marks(-42, -66, 62, 4, 13) +
        marks(-42, -6, 70, 4, 13) +
        heart(30, 66, 15),
      'transform="translate(150 112) rotate(-5)"',
    ) +
    quill(248, 176, 0.9, 20),
  'el-caballero': () => portrait('quijote', '#DCE3E4', 'rest', { y: -2, k: 0.8 }),
  'el-escudero': () => portrait('sancho', '#EAD9B4', 'happy', { y: -72, k: 0.9 }),
  'el-personaje': () =>
    spot() +
    openBook(160, 208, 1, { text: false }) +
    clip(rect(0, 0, W, 148, '#000'), at(98, 6, zone5Person('quijote', 'happy'), 0.56)) +
    line('M70 96q-14 -10 -4 -24M250 96q14 -10 4 -24M92 60l-10 -10M228 60l10 -10', Z5.gold, 5),
  'el-burro': () =>
    view(
      hill(178, '#D9BE7C') +
        at(
          146,
          128,
          horse('#9A9488', '#5B564E', 26) +
            ell(121, -53, 7, 6, '#C4BDAE') +
            path('M-34 -32Q0 -22 26 -30L30 8Q-4 16 -36 6Z', Z5.red) +
            line('M-34 -6Q0 4 28 -6', Z5.gold, 4),
          0.9,
        ),
    ),
  'el-caballo': () => view(hill(182, '#A9B87C') + at(146, 124, horse('#9A5E38', '#3A2418'), 0.96)),
  'la-aventura': () =>
    view(
      rect(0, 0, 0, 0, '#000') +
        pool(160, 80, 150, 110, '#FFFFFF', 0.9) +
        path('M0 150L60 74L104 124L170 46L236 122L280 84L320 130V220H0Z', '#A9B7B4') +
        path('M170 46L150 74L168 68L182 80L192 70Z', '#FFFFFF') +
        hill(168, '#C9B26A') +
        path('M150 220Q110 190 170 172Q220 158 172 134Q196 158 150 168Q70 188 70 220Z', '#FBEFD0') +
        at(246, 158, horse('#EFE6D2', '#8A7C68'), 0.36) +
        g(zone5Person('quijote'), 'transform="translate(212 58) scale(0.2)"'),
    ),
  'el-gigante': () =>
    view(
      hill(186, '#C9B26A') +
        g(bustGiant(), '') +
        at(
          56,
          196,
          rect(-16, -24, 32, 26, '#F7EFDD') + path('M-21 -23L0 -40L21 -23Z', C.terra),
          1,
        ) +
        at(
          268,
          200,
          rect(-13, -20, 26, 22, '#F7EFDD') + path('M-18 -19L0 -34L18 -19Z', C.terra),
          1,
        ),
    ),
  luchar: () =>
    spot('#EBD5CF') +
    sword(118, 170, 40, 1.1) +
    sword(202, 170, -40, 1.1) +
    line('M160 62V42M134 74l-14 -14M186 74l14 -14', Z5.gold, 7),
  'el-viento': () =>
    view(
      hill(190, '#A9B87C') +
        line(
          'M30 60H190Q222 58 220 34Q214 16 196 24Q188 32 198 40M20 96H250Q288 96 284 126Q276 146 256 136Q248 126 260 118M50 130H170Q196 132 192 154Q184 168 170 160',
          '#FFFFFF',
          10,
        ) +
        line('M30 66H190M20 102H250M50 136H170', '#6F8FA3', 3) +
        [
          [90, 80, 20],
          [150, 116, -30],
          [226, 74, 50],
          [70, 152, 10],
        ]
          .map(([x, y, a]) =>
            g(
              ell(0, 0, 13, 6, '#C9803A') + line('M-12 0h24', '#8A4E1E', 2),
              `transform="translate(${x} ${y}) rotate(${a})"`,
            ),
          )
          .join(''),
    ),
  'el-ciego': () => portrait('ciego', '#E0D8C6', 'rest', { y: -4, k: 0.86 }),
  'el-hambre': () =>
    spot('#EAD9B4') +
    ell(160, 172, 96, 22, '#C9BDA4') +
    ell(160, 166, 94, 20, '#FBF7EC') +
    ell(160, 164, 62, 12, '#E9E0CC') +
    circle(150, 162, 3, '#B98350') +
    circle(172, 166, 2.4, '#B98350') +
    line('M44 90V186M36 90V116Q44 124 52 116V90', '#8E98A2', 6) +
    line('M276 118V186', '#8E98A2', 6) +
    ell(276, 104, 10, 17, '#A9B4BE') +
    at(
      160,
      74,
      circle(0, 0, 44, '#E3B48E') +
        line('M-20 -6q6 -8 12 0M8 -6q6 -8 12 0', Z5.ink, 4) +
        path(
          'M-16 22Q0 8 16 22',
          'none',
          `stroke="${Z5.ink}" stroke-width="5" stroke-linecap="round"`,
        ) +
        line('M-24 -20l14 -4M24 -20l-14 -4', '#6B4A2C', 5),
    ),
  'el-racimo': () =>
    spot('#E3E6CC') +
    stalk(158, 56, 1.2) +
    [
      [112, 78],
      [142, 72],
      [174, 72],
      [206, 80],
      [122, 106],
      [154, 102],
      [188, 106],
      [136, 134],
      [170, 134],
      [152, 162],
      [164, 190],
    ]
      .map(([x, y]) => grape(x, y, 19))
      .join(''),
  'la-uva': () => spot('#E3E6CC') + grape(158, 126, 62) + stalk(160, 68, 1.4),
  'una-a-una': () => counted(1),
  'de-dos-en-dos': () => counted(2),
  'de-tres-en-tres': () => counted(3),
  'la-golondrina': () =>
    view(
      path(
        'M20 60h110q-8 -26 -40 -22q-30 -20 -52 6q-22 -2 -18 16ZM190 176h110q-8 -24 -38 -20q-28 -18 -48 6q-22 -2 -24 14Z',
        '#FFFFFF',
      ) + swallow(170, 112, 1.9, 6),
      '#8FB3CC',
      '#E9F0E4',
    ),
  'el-balcon': () =>
    view(
      rect(0, 0, W, H, '#F7EEDA') +
        glassDoor(120, 168, 80, 140, '#5C7F6C', '#F6CF7E') +
        balcony(rng('w-balcon'), 52, 168, 216, 68),
      '#F7EEDA',
      '#F7EEDA',
    ),
  'el-nido': () =>
    view(
      rect(0, 0, W, 52, '#C9A06A') +
        rect(0, 46, W, 14, '#8A5F3C') +
        nest(rng('w-nido'), 160, 60, 88) +
        [116, 160, 204]
          .map(
            (x, i) =>
              circle(x, 56 - (i % 2) * 8, 17, '#2C2F40') +
              path(
                `M${x - 11} ${50 - (i % 2) * 8}L${x} ${28 - (i % 2) * 8}L${x + 11} ${50 - (i % 2) * 8}Z`,
                '#E9A23E',
              ) +
              circle(x - 8, 60 - (i % 2) * 8, 2.6, '#FFFFFF') +
              circle(x + 8, 60 - (i % 2) * 8, 2.6, '#FFFFFF'),
          )
          .join(''),
      '#DCE6E0',
      '#F3ECDC',
    ),
  'el-corazon': () => spot('#F3DDD6') + heart(160, 112, 66),
  'el-amor': () =>
    spot('#F3DDD6') +
    bust('happy', { hair: '#6B4A2C', top: '#4C7A5C', bg: null, x: 106, y: 116, k: 0.82 }) +
    bust('happy', {
      hair: '#2A1D1C',
      top: '#C97A7E',
      bg: null,
      long: true,
      x: 214,
      y: 116,
      k: 0.82,
    }) +
    heart(160, 40, 24),
  enamorado: () =>
    bust('happy', { hair: '#3A261B', top: '#5F87A8', bg: '#F3DDD6', y: 104, k: 1.1 }) +
    heart(72, 60, 17) +
    heart(250, 48, 22) +
    heart(262, 116, 13),
  'la-princesa': () => portrait('princesa', '#F0DADA', 'rest', { y: -2, k: 0.86 }),
  'el-principe': () =>
    bust('happy', {
      hair: '#8A5A34',
      top: '#3F6478',
      bg: '#DCE6E0',
      y: 112,
      k: 1.08,
      under:
        path('M-54 66Q-80 100 -74 210H-40V70ZM54 66Q80 100 74 210H40V70Z', Z5.red) +
        line('M0 74V200', Z5.gold, 7) +
        [96, 124, 152].map((y) => line(`M-20 ${y}H20`, Z5.gold, 4)).join(''),
    }) + crown(160, 66, 1.05),
  'la-fresa': () =>
    spot('#E3E6CC') +
    path('M96 86Q92 60 160 62Q228 60 224 86Q222 150 160 202Q98 150 96 86Z', dark('#D23B36', 0.25)) +
    path('M102 86Q100 66 160 66Q220 66 218 86Q214 146 160 194Q106 146 102 86Z', '#E04A40') +
    [
      [128, 100],
      [160, 94],
      [192, 100],
      [142, 124],
      [178, 124],
      [160, 148],
      [130, 142],
      [190, 142],
      [160, 172],
    ]
      .map(([x, y]) => ell(x, y, 3.4, 5.4, '#FCE7A8'))
      .join('') +
    path('M160 70L112 46L140 48L132 24L160 42L188 24L180 48L208 46Z', '#6E9455') +
    line('M160 44Q160 24 172 14', '#4F6B36', 7),
  aburrido: () =>
    bust('blink', { hair: '#6B4A2C', top: '#A08A66', bg: '#E0D8C6', y: 100, k: 1.12 }) +
    line('M212 202Q236 176 206 134', '#D3A07B', 26) +
    ell(200, 128, 16, 13, '#D3A07B') +
    [
      [250, 74, 4],
      [264, 60, 6],
      [282, 42, 8],
    ]
      .map(([x, y, s]) => circle(x, y, s, '#B8AE98'))
      .join(''),
  sueno: () =>
    view(
      starsAt() +
        path('M20 150Q20 120 60 120H100V160H20Z', '#FBF7EC') +
        rect(16, 156, 288, 44, '#8A5F3C', 'rx="6"') +
        path('M92 156Q100 112 170 116Q270 114 296 156Z', '#5F87A8') +
        line('M110 140Q180 126 280 146', '#9DBAD0', 5) +
        circle(76, 124, 26, '#E3B48E') +
        path('M50 118Q54 92 82 96Q104 100 102 120Q84 108 50 118Z', '#4A3524') +
        line('M70 128q6 5 12 0', Z5.ink, 4) +
        circle(120, 86, 5, '#FFFFFF') +
        circle(134, 70, 8, '#FFFFFF') +
        ell(210, 52, 70, 34, '#FFFFFF') +
        at(206, 66, windmill(0, 6, 34, '#F1E6CB'), 1),
      '#33457E',
      '#7F8DBA',
    ),
  'la-mancha': () =>
    spot('#E4DCC4') +
    g(
      rect(-88, -74, 176, 148, '#FFFAEC') + marks(-70, -54, 140, 10, 12),
      'transform="translate(160 112) rotate(-3)"',
    ) +
    path(
      'M150 76Q178 62 196 84Q226 80 222 108Q240 128 214 140Q206 166 180 152Q156 168 146 144Q116 142 128 116Q116 88 150 76Z',
      Z5.ink,
    ) +
    circle(238, 84, 7, Z5.ink) +
    circle(118, 160, 8, Z5.ink) +
    circle(232, 164, 5, Z5.ink) +
    ell(164, 94, 12, 5, '#7C8296'),
  'la-sombra': () =>
    view(
      rect(0, 128, W, 92, '#E9CF94') +
        path(
          'M118 184Q190 150 262 150Q292 142 300 152Q296 164 268 162Q200 168 134 192Z',
          '#4A4660',
        ) +
        path('M222 150L206 132M232 160L228 178', '#4A4660', 'stroke="#4A4660" stroke-width="8"') +
        clip(rect(0, 0, W, 194, '#000'), at(78, 48, zone5Person('lazaro', 'rest'), 0.29)) +
        circle(46, 44, 22, '#FFF6D0') +
        line('M46 12V4M14 44H6M22 20L16 14M70 20l6 -6', Z5.gold, 5),
      '#A9C6D6',
      '#F3E6C4',
    ),
  'el-piano': () =>
    spot('#DCE3E4') +
    path('M58 118Q56 60 120 54Q176 50 200 84Q222 108 262 106V136H58Z', '#2C2826') +
    path('M70 112Q72 70 122 64Q170 62 192 94Q212 114 252 114V120H70Z', '#7A4E30') +
    path('M74 60L196 22L236 98L200 84Q176 50 120 54Z', '#3E3835') +
    line('M196 84L186 40', '#8A7C68', 4) +
    rect(54, 134, 212, 12, '#1F1C1B') +
    rect(54, 146, 212, 18, '#FFFAEC') +
    Array.from(
      { length: 15 },
      (_, i) =>
        line(`M${68 + i * 13.4} 146v18`, '#8A8478', 1.6) +
        (i % 7 !== 2 && i % 7 !== 6 ? rect(64 + i * 13.4, 146, 8, 11, Z5.ink) : ''),
    ).join('') +
    line('M70 164V206M250 164V206M160 164V200', '#2C2826', 9),
  'el-compositor': () =>
    bust('rest', {
      hair: '#8B8478',
      top: '#3F4558',
      bg: '#E6D3C0',
      x: 116,
      y: 96,
      k: 1.04,
      under: path('M-14 50L0 84L14 50Z', '#FBF7EC'),
    }) +
    g(
      rect(-48, -58, 96, 116, '#FFFAEC') +
        [-40, -4, 32]
          .map(
            (y) =>
              [0, 6, 12, 18].map((q) => line(`M-40 ${y + q}h80`, '#A98C5C', 1.4)).join('') +
              note(-22, y + 14, 5) +
              note(8, y + 8, 5),
          )
          .join(''),
      'transform="translate(242 140) rotate(8)"',
    ),
  'la-melodia': () =>
    spot('#E6D3C0') +
    [0, 14, 28, 42, 56]
      .map((q) => line(`M26 ${92 + q}Q100 ${54 + q} 160 ${88 + q}T294 ${76 + q}`, '#8A7655', 3))
      .join('') +
    note(74, 118, 12) +
    note(126, 92, 12, Z5.red) +
    note(182, 142, 12) +
    note(236, 116, 12, '#3F6478'),
  nadie: () =>
    view(
      rect(0, 150, W, 70, '#C9A06A') +
        ell(160, 194, 74, 10, '#8A5F3C') +
        line('M116 130V196M204 130V196M122 60V130M198 60V130', '#6B4628', 11) +
        rect(108, 122, 104, 18, '#A8754A', 'rx="6"') +
        rect(118, 56, 84, 15, '#A8754A', 'rx="6"') +
        rect(120, 86, 80, 11, '#A8754A', 'rx="5"'),
      '#EBDCBB',
      '#F3ECDC',
    ),
};

/** The head and the arms of a giant behind the hill. */
function bustGiant() {
  return (
    clip(
      rect(0, 0, W, 178, '#000'),
      bust('puzzled', { hair: '#5A4632', top: '#A08A66', bg: null, beard: true, y: 76, k: 1.12 }),
    ) +
    line('M78 178Q34 150 42 98', '#D3A07B', 30) +
    line('M242 178Q286 150 278 98', '#D3A07B', 30) +
    circle(42, 88, 22, '#D3A07B') +
    circle(278, 88, 22, '#D3A07B') +
    hill(192, '#C9B26A')
  );
}
/** Grapes in groups: 1, 2 or 3 in each group. */
function counted(size) {
  let out = spot('#E3E6CC');
  for (let i = 0; i < 3; i += 1) {
    const x = 64 + i * 96;
    out += ell(x, 160, 42, 12, '#C9BDA4') + ell(x, 156, 40, 10, '#FBF7EC');
    const places = {
      1: [[0, 132]],
      2: [
        [-18, 136],
        [18, 136],
      ],
      3: [
        [-19, 138],
        [19, 138],
        [0, 106],
      ],
    }[size];
    out += places.map(([dx, y]) => grape(x + dx, y, 18)).join('');
  }
  return out;
}
function starsAt() {
  const r = rng('w-sueno');
  return Array.from({ length: 24 }, () =>
    circle(r.range(12, 308), r.range(12, 110), r.range(1, 2.6), '#FFF6DC'),
  ).join('');
}

export const zone5Words = Object.entries(things).map(([name, draw]) => ({
  file: `art/objects/${name}.webp`,
  width: W,
  height: H,
  scale: 1.8,
  style: 'engraving-word',
  draw: () => svg(W, H, draw()),
}));
