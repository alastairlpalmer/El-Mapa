/**
 * The player's own character (art bible 9.6). It is made of layers that the game puts
 * on top of each other, so each choice is one small image. Order, from back to front:
 *
 *   hair-back, body, outfit, face (head and hands), beard, hair, glasses, keepsake
 *
 * All layers have the frame of an adult: 230 × 490, feet on the bottom edge.
 * The option ids are the ids in src/player/look.ts. A test compares the two lists.
 */
import {
  C,
  blur,
  circle,
  clip,
  dark,
  ell,
  g,
  light,
  lin,
  line,
  mix,
  path,
  rect,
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

const W = 230;
const H = 490;
/** The middle of the figure, and the centre of the head. */
const X = 115;
const Y = 68;
const RX = 31;
const RY = 37;

export const SKINS = {
  s1: '#EBC4A6',
  s2: '#D9A985',
  s3: '#C48A66',
  s4: '#A66E4C',
  s5: '#80533A',
  s6: '#5B3A2B',
};
export const HAIR_COLOURS = {
  black: '#241E1E',
  brown: '#4A3226',
  chestnut: '#7A4A2C',
  blond: '#DDB05A',
  red: '#A84E2A',
  grey: '#B9B4AC',
};
export const CLOTH_COLOURS = {
  terracotta: '#C4623A',
  mustard: '#D9A03A',
  olive: '#7A8450',
  sky: '#6F9BC4',
  indigo: '#3F5E9A',
  plum: '#7D4F78',
};

const BODY = { shoulder: 48, waist: 39 };

// ---- Skin -------------------------------------------------------------------------

/** The arms and legs. Clothes cover the parts that do not show. */
const body = (skin) =>
  limb('M95 330Q96 400 95 462', skin, 22) +
  limb('M135 330Q134 400 135 462', skin, 22) +
  limb('M71 146Q56 190 60 228', skin, 18) +
  limb('M159 146Q174 190 170 228', skin, 18);

const face = (skin, mood) =>
  hand(60, 240, skin) +
  hand(170, 240, skin) +
  // Fingers.
  line(
    'M55 246q1 5 3 6M61 248q0 4 2 5M166 248q0 4 -1 5M173 246q0 5 -2 6',
    dark(skin, 0.34),
    1.5,
    'opacity="0.6"',
  ) +
  head({
    cx: X,
    cy: Y,
    rx: RX,
    ry: RY,
    skin,
    face: mood,
    neckTo: 124,
    neck: 12.5,
    cheeks: skin === SKINS.s5 || skin === SKINS.s6 ? '#B5503C' : '#E07A5F',
    eyes: { gap: 12.4, brow: browOf(skin) },
    mouth: 9.8,
  });

/** A brow colour that goes with every hair colour: a deep, warm brown. */
function browOf(skin) {
  return mix(skin, '#241712', skin === SKINS.s6 ? 0.85 : 0.72);
}

// ---- Clothes ----------------------------------------------------------------------

const sleeves = (colour, w = 24, to = 226) =>
  limb(`M76 135Q57 176 60 ${to}`, colour, w) + limb(`M154 135Q173 176 170 ${to}`, colour, w);
const shortSleeves = (colour) =>
  limb('M77 135Q64 154 62 178', colour, 25) + limb('M153 135Q166 154 168 178', colour, 25);
const jeans = (colour = '#3C4B6E') => trousers(X, 270, 472, colour, { hip: 38, foot: 15 });
const trainers = (colour = '#EFE8DC', sole = '#B9C3D6') =>
  shoe(92, 488, colour, 43, sole) + shoe(142, 488, colour, 43, sole);
const folds = (colour) =>
  line(
    'M84 236q14 8 26 2M146 250q-12 8 -20 6M80 200q4 14 2 26',
    dark(colour, 0.42),
    2.3,
    'opacity="0.5"',
  );

const OUTFITS = {
  /** A T-shirt, jeans and trainers. */
  tshirt: (c) =>
    trainers() +
    jeans() +
    torso(X, 114, 278, c, BODY) +
    shortSleeves(c) +
    line('M51 177q11 6 22 1M157 178q11 5 22 -1', dark(c, 0.35), 2.6, 'opacity="0.7"') +
    folds(c) +
    path('M97 115Q115 136 133 115L138 121Q115 146 92 121Z', light(c, 0.3)),

  /** A warm hooded top. */
  hoodie: (c) =>
    trainers('#D9D2C6', '#8E97A8') +
    jeans('#4A4F5E') +
    torso(X, 114, 286, c, { shoulder: 51, waist: 44 }) +
    sleeves(c, 26) +
    limb('M60 220V228', dark(c, 0.25), 21) +
    limb('M170 220V228', dark(c, 0.25), 21) +
    path('M84 228H146L156 270Q115 280 74 270Z', dark(c, 0.14)) +
    line('M84 228H146M84 228L74 270M146 228L156 270', dark(c, 0.4), 2.2) +
    line('M72 281Q115 293 158 281', dark(c, 0.35), 7, 'opacity="0.7"') +
    path(
      'M80 128Q84 108 100 110Q115 136 130 110Q146 108 150 128Q134 150 115 150Q96 150 80 128Z',
      dark(c, 0.2),
    ) +
    path(
      'M86 126Q92 114 101 114Q115 138 129 114Q138 114 144 126Q130 142 115 142Q100 142 86 126Z',
      light(c, 0.14),
    ) +
    line('M104 142Q102 160 104 176M126 142Q128 158 125 170', '#F6EFE2', 3) +
    line('M104 176v6M125 170v6', '#D8BC8A', 4),

  /** A shirt with a collar, worn open over white. */
  shirt: (c) => {
    const shape = path(torsoShape(X, 114, 288, { shoulder: 49, waist: 42 }), '#000');
    let checks = '';
    for (let i = 0; i < 8; i += 1) {
      checks += line(`M${68 + i * 14} 110V300`, light(c, 0.55), 2.6, 'opacity="0.5"');
      checks += line(`M56 ${124 + i * 22}H176`, dark(c, 0.4), 2.6, 'opacity="0.4"');
    }
    return (
      shoe(92, 488, '#7B5234', 43, '#3A2417') +
      shoe(142, 488, '#7B5234', 43, '#3A2417') +
      jeans('#5B5348') +
      torso(X, 114, 288, c, { shoulder: 49, waist: 42 }) +
      clip(shape, checks) +
      sleeves(c, 24, 206) +
      line('M50 212q10 6 20 1M160 213q10 5 20 -1', light(c, 0.35), 6) +
      path('M100 114L106 286Q115 289 124 286L130 114Z', '#F6EFE2') +
      line('M112 150q4 60 0 120', '#C9C0B0', 2, 'opacity="0.6"') +
      line('M100 118L106 288M130 118L124 288', dark(c, 0.45), 2.6) +
      path('M98 112L86 122L96 146L107 128Z', light(c, 0.24)) +
      path('M132 112L144 122L134 146L123 128Z', light(c, 0.34))
    );
  },

  /** A summer dress with a belt. */
  dress: (c) => {
    const [d, f] = lin(
      [
        [0, dark(c, 0.36)],
        [0.35, dark(c, 0.06)],
        [0.7, c],
        [1, light(c, 0.26)],
      ],
      [0, 0, 1, 0.1],
    );
    const skirt = 'M79 222Q115 232 151 222Q164 300 176 384Q115 408 54 384Q66 300 79 222Z';
    let dots = '';
    for (let y = 0; y < 8; y += 1)
      for (let x = 0; x < 9; x += 1)
        dots += circle(52 + x * 16 + (y % 2) * 8, 238 + y * 20, 2.3, '#FFF3D6', 'opacity="0.75"');
    return (
      shoe(94, 488, '#8A5A3A', 40, '#5A3A24') +
      shoe(140, 488, '#8A5A3A', 40, '#5A3A24') +
      d +
      path(skirt, f) +
      clip(path(skirt, '#000'), dots) +
      line(
        'M92 240Q86 310 80 384M115 240V392M138 240Q146 310 152 384',
        dark(c, 0.4),
        2.6,
        'opacity="0.5"',
      ) +
      torso(X, 114, 230, c, { shoulder: 46, waist: 36 }) +
      shortSleeves(c) +
      line('M51 177q11 6 22 1M157 178q11 5 22 -1', light(c, 0.4), 3) +
      line('M80 226Q115 237 150 226', '#7B5234', 9) +
      rect(109, 224, 13, 12, 'none', 'rx="2" stroke="#E8C77A" stroke-width="2.6"') +
      path('M95 114Q115 148 135 114L140 122Q115 162 90 122Z', light(c, 0.32))
    );
  },

  /** A jacket for the road, with a striped top below. */
  jacket: (c) => {
    let stripes = '';
    for (let i = 0; i < 10; i += 1) stripes += rect(84, 134 + i * 15, 62, 5.5, C.indigo);
    return (
      shoe(92, 488, '#6B4A33', 45, '#2F2620') +
      shoe(142, 488, '#6B4A33', 45, '#2F2620') +
      jeans('#4C5240') +
      torso(X, 114, 280, '#F6EFE2', { shoulder: 46, waist: 38 }) +
      clip(path(torsoShape(X, 114, 280, { shoulder: 46, waist: 38 }), '#000'), stripes) +
      path('M97 113Q66 118 63 142L68 292Q86 298 102 294Q108 210 99 113Z', dark(c, 0.14)) +
      path('M133 113Q164 118 167 142L162 292Q144 298 128 294Q122 210 131 113Z', light(c, 0.08)) +
      line('M99 116Q107 210 102 294M131 116Q123 210 128 294', dark(c, 0.45), 2.6) +
      sleeves(c, 25) +
      limb('M60 221V228', dark(c, 0.3), 20) +
      limb('M170 221V228', dark(c, 0.3), 20) +
      rect(73, 232, 24, 26, dark(c, 0.22), 'rx="3"') +
      rect(133, 232, 24, 26, dark(c, 0.06), 'rx="3"') +
      line('M72 236H98M132 236H158', dark(c, 0.45), 3) +
      path('M98 110L80 124L92 152L106 130Z', dark(c, 0.3)) +
      path('M132 110L150 124L138 152L124 130Z', light(c, 0.2))
    );
  },
};

// ---- Hair -------------------------------------------------------------------------

/** The hair on the top of the head, for the styles that lie flat. */
const CAP = 'M80 70Q75 28 116 26Q156 27 151 70Q147 52 132 46Q108 46 94 52Q84 57 80 70Z';
const CAP_LINES = [
  'M83 62Q92 42 118 35',
  'M87 57Q102 40 128 36',
  'M97 50Q118 38 142 45',
  'M128 42Q146 46 150 62',
  'M110 44Q132 37 148 56',
  'M104 33Q124 27 140 38',
];

const curl = (c, x, y, r) =>
  circle(x, y, r, dark(c, 0.2)) +
  circle(x + 1, y - 1, r * 0.8, c) +
  line(
    `M${x - r * 0.4} ${y - r * 0.2}q${r * 0.5} ${-r * 0.6} ${r * 0.9} ${-r * 0.1}q${r * 0.1} ${r * 0.5} ${-r * 0.35} ${r * 0.5}`,
    light(c, 0.3),
    1.8,
    'opacity="0.65"',
  );
const curls = (c, list) => list.map((p) => curl(c, ...p)).join('');

/** Each style: the part behind the body, and the part over the face. */
const HAIR = {
  short: {
    back: (c) => ell(X, 58, 34, 30, dark(c, 0.25)),
    front: (c) =>
      strands(
        'M79 66Q73 26 112 23Q124 14 138 24Q158 34 152 66Q148 50 138 44Q124 52 104 46Q88 50 86 58Q82 60 79 66Z',
        c,
        [
          'M83 58Q92 36 116 28',
          'M88 52Q104 34 130 28',
          'M100 45Q120 34 142 40',
          'M128 44Q144 40 150 58',
          'M112 42Q132 32 146 46',
          'M106 30Q122 20 138 28',
        ],
      ),
  },
  buzz: {
    back: () => '',
    front: (c) =>
      path(
        'M83 60Q80 30 115 29.5Q150 30 147 60Q142 47 128 45Q115 43 102 45Q88 47 83 60Z',
        c,
        'opacity="0.86"',
      ) + line('M92 44Q114 32 138 43', light(c, 0.3), 2.4, 'opacity="0.35"'),
  },
  curly: {
    back: (c) =>
      curls(c, [
        [82, 58, 11],
        [149, 58, 11],
      ]),
    front: (c) =>
      curls(c, [
        [84, 46, 12],
        [93, 34, 13],
        [107, 26, 14],
        [123, 25, 14],
        [138, 33, 13],
        [147, 45, 12],
        [101, 42, 9],
        [116, 39, 10],
        [131, 42, 9],
        [84, 57, 7],
        [147, 57, 7],
      ]),
  },
  afro: {
    back: (c) =>
      circle(X, 52, 52, dark(c, 0.22)) +
      curls(
        c,
        Array.from({ length: 16 }, (_, i) => {
          const a = Math.PI * (0.82 + (i / 15) * 1.36);
          return [X + Math.cos(a) * 45, 54 + Math.sin(a) * 43, 13];
        }),
      ),
    front: (c) =>
      curls(c, [
        [86, 48, 12],
        [94, 36, 14],
        [109, 29, 15],
        [125, 29, 15],
        [138, 37, 14],
        [145, 49, 12],
        [104, 42, 9],
        [118, 40, 10],
        [131, 44, 8],
      ]),
  },
  bob: {
    back: (c) =>
      path(
        'M76 64Q72 20 115 20Q158 20 154 64Q158 92 150 104Q115 112 80 104Q72 92 76 64Z',
        dark(c, 0.3),
      ),
    front: (c) =>
      strands(
        'M81 104Q70 86 75 58Q80 22 115 21Q151 22 155 58Q160 86 149 104Q143 96 146 74Q144 56 130 48Q106 48 92 58Q84 66 85 84Q85 96 81 104Z',
        c,
        [
          'M80 98Q74 62 98 36',
          'M84 92Q80 62 108 33',
          'M89 60Q104 42 132 31',
          'M97 52Q121 40 147 52',
          'M117 33Q147 38 150 76',
          'M127 29Q155 46 149 98',
          'M104 48Q127 42 145 62',
        ],
        3,
      ),
  },
  long: {
    back: (c) =>
      strands(
        'M75 64Q70 20 115 20Q160 20 155 64Q158 120 168 178Q142 192 115 188Q88 192 62 178Q72 120 75 64Z',
        dark(c, 0.16),
        [
          'M80 80Q80 130 70 180',
          'M88 90Q88 140 84 186',
          'M100 110Q100 150 98 188',
          'M130 110Q130 150 132 188',
          'M142 90Q142 140 146 186',
          'M150 80Q152 130 160 180',
        ],
        4,
      ),
    front: (c) =>
      strands(
        'M80 120Q69 88 75 57Q80 22 115 21Q151 22 156 57Q162 90 152 120Q145 100 147 74Q144 55 130 46Q112 57 96 57Q85 64 86 84Q86 104 80 120Z',
        c,
        [
          'M80 110Q74 66 122 29',
          'M83 92Q82 62 126 36',
          'M90 58Q108 52 128 42',
          'M128 30Q154 52 152 110',
          'M130 40Q148 58 150 92',
          'M100 54Q116 50 128 44',
        ],
        3,
      ),
  },
  ponytail: {
    back: (c) =>
      strands(
        'M136 30Q172 26 178 66Q182 110 164 146Q160 118 152 100Q146 70 130 50Z',
        c,
        [
          'M140 36Q166 40 168 80Q170 110 164 138',
          'M138 44Q158 56 160 90Q162 112 162 130',
          'M144 32Q174 40 175 80Q176 108 167 134',
        ],
        3.4,
      ) +
      ell(X, 58, 35, 32, dark(c, 0.25)) +
      ell(141, 36, 7, 8, C.geranium),
    front: (c) => strands(CAP, c, CAP_LINES),
  },
  bun: {
    back: (c) =>
      circle(X + 1, 19, 19, dark(c, 0.2)) +
      circle(X + 2, 17, 16, c) +
      line(
        'M105 16q10 -12 22 -2M105 23q12 -10 23 0M109 29q10 -6 16 -1',
        light(c, 0.3),
        2.2,
        'opacity="0.75"',
      ) +
      ell(X, 60, 35, 33, dark(c, 0.22)),
    front: (c) => strands(CAP, c, CAP_LINES) + line('M149 64q6 10 2 20', c, 2.4),
  },
  braids: {
    back: (c) => ell(X, 60, 36, 34, dark(c, 0.25)),
    front: (c) => {
      let out = '';
      for (const s of [-1, 1]) {
        for (let i = 0; i < 7; i += 1) {
          const x = X + s * (38 + Math.sin(i * 0.6) * 2);
          const y = 86 + i * 13;
          out += ell(x, y, 8.6 - i * 0.35, 9, dark(c, 0.25));
          out += ell(x + 1, y - 1, 7 - i * 0.3, 7.4, c);
          out += line(`M${x - 4} ${y - 3}q4 5 8 1`, light(c, 0.3), 1.7, 'opacity="0.6"');
        }
        out += rect(X + s * 38 - 5, 172, 10, 6, C.geranium, 'rx="2.5"');
        out += path(`M${X + s * 38 - 5} 177h10l2 13q-7 5 -14 0Z`, dark(c, 0.1));
      }
      return out + strands(CAP, c, CAP_LINES) + line('M115 27Q113 36 114 46', dark(c, 0.55), 1.8);
    },
  },
  none: { back: () => '', front: () => '' },
};

/** A headscarf. It uses the colours of the clothes. */
const SCARF = {
  back: (c) => path('M72 62Q70 18 115 18Q160 18 158 62L166 132Q115 158 64 132Z', dark(c, 0.3)),
  front: (c) => {
    const [d, f] = lin(
      [
        [0, dark(c, 0.3)],
        [0.55, c],
        [1, light(c, 0.3)],
      ],
      [0, 0.1, 1, 0],
    );
    return (
      d +
      path(
        'M115 17Q74 18 74 64Q72 100 62 126Q86 158 115 156Q146 158 168 126Q158 100 156 64Q156 18 115 17Z' +
          'M115 38Q140 38 141 66Q142 92 128 104Q115 112 102 104Q88 92 89 66Q90 38 115 38Z',
        f,
        'fill-rule="evenodd"',
      ) +
      line(
        'M89 66Q88 92 102 104Q115 112 128 104Q142 92 141 66Q140 38 115 38Q90 38 89 66Z',
        dark(c, 0.34),
        2.2,
        'opacity="0.7"',
      ) +
      line(
        'M80 104Q100 130 150 120M72 122Q104 146 160 126M94 30Q116 22 140 32M148 48Q154 80 150 108',
        dark(c, 0.38),
        2.4,
        'opacity="0.5"',
      ) +
      line('M96 28Q118 20 138 27', light(c, 0.5), 2.6, 'opacity="0.5"')
    );
  },
};

// ---- Beard, glasses, keepsakes -------------------------------------------------------

const JAW = `M${X - RX} ${Y - 6}Q${X - RX} ${Y + RY * 0.48} ${X - 14.2} ${Y + RY * 0.86}Q${X} ${Y + RY * 1.1} ${X + 14.2} ${Y + RY * 0.86}Q${X + RX} ${Y + RY * 0.48} ${X + RX} ${Y - 6}Z`;
const BEARDS = {
  short: (c) =>
    clip(
      path(JAW, '#000'),
      blur(
        0.7,
        path(
          // The mouth stays free.
          'M82 72Q88 84 99 83Q115 77 131 83Q142 84 148 72V116H82ZM101 90Q100 97 105 100Q115 104 125 100Q130 97 129 90Q124 84 115 86Q106 84 101 90Z',
          c,
          'fill-rule="evenodd" opacity="0.9"',
        ),
      ),
    ),
  full: (c) =>
    strands(
      'M83 72Q86 86 99 82Q115 76 131 82Q144 86 147 72Q152 100 136 116Q115 128 94 116Q78 100 83 72ZM102 89Q101 98 106 101Q115 104 124 101Q129 98 128 89Q123 84 115 86Q107 84 102 89Z',
      c,
      [
        'M86 82Q88 100 98 114',
        'M92 88Q96 106 106 118',
        'M138 88Q134 106 124 118',
        'M144 82Q142 100 132 114',
        'M110 104Q112 114 114 120',
        'M120 104Q119 114 117 120',
        'M100 85Q108 80 114 82M130 85Q122 80 116 82',
      ],
      2.4,
    ).replaceAll('<path d="M83 72', '<path fill-rule="evenodd" clip-rule="evenodd" d="M83 72'),
  moustache: (c) =>
    path('M95 91Q103 81 115 85Q127 81 135 91Q125 92 115 89.5Q105 92 95 91Z', dark(c, 0.1)) +
    line('M99 89q7 -5 13 -2M118 87q7 -3 13 2', light(c, 0.3), 1.4, 'opacity="0.7"'),
};

const GLASSES = {
  round: [-1, 1]
    .map(
      (s) =>
        circle(X + s * 12.6, 70.6, 10.4, '#FFFFFF', 'opacity="0.16"') +
        circle(X + s * 12.6, 70.6, 10.4, 'none', 'stroke="#5B4636" stroke-width="2.3"') +
        line(`M${X + s * 23} 69L${X + s * 32} 67`, '#5B4636', 2.2),
    )
    .join(''),
  square: [-1, 1]
    .map((s) => {
      const x = X + s * 13 - 11;
      return (
        rect(x, 61.5, 22, 17, '#FFFFFF', 'rx="4" opacity="0.16"') +
        rect(x, 61.5, 22, 17, 'none', 'rx="4" stroke="#1F2A44" stroke-width="3"') +
        line(`M${X + s * 24} 67L${X + s * 32} 66`, '#1F2A44', 2.8)
      );
    })
    .join(''),
  sun: [-1, 1]
    .map((s) => {
      const x = X + s * 13;
      return (
        path(
          `M${x - 11.5} 63Q${x} 59 ${x + 11.5} 63Q${x + 12} 80 ${x} 80.5Q${x - 12} 80 ${x - 11.5} 63Z`,
          '#3B2A24',
        ) +
        line(`M${x - 6} 67l7 7`, '#B98B5A', 2.6, 'opacity="0.75"') +
        line(`M${X + s * 24} 67L${X + s * 32} 66`, '#3B2A24', 2.8)
      );
    })
    .join(''),
};
const BRIDGE = {
  round: line(`M${X - 2.6} 69q2.6 -3 5.2 0`, '#5B4636', 2.3),
  square: line(`M${X - 2} 67q2 -2 4 0`, '#1F2A44', 3),
  sun: line(`M${X - 2} 66q2 -2 4 0`, '#3B2A24', 3),
};

/** One keepsake from each region. The player gets it at the end of the region. */
const KEEPSAKES = {
  // Villaluz: a geranium from Rosa's window.
  geranium: () => {
    let petals = '';
    for (let k = 0; k < 3; k += 1) {
      const [x, y] = [
        [142, 158],
        [152, 151],
        [150, 163],
      ][k];
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + k;
        petals += circle(
          x + Math.cos(a) * 4.6,
          y + Math.sin(a) * 4.6,
          4.4,
          i % 2 ? C.geranium : light(C.geranium, 0.22),
        );
      }
      petals += circle(x, y, 2.2, C.sun);
    }
    return (
      line('M147 164Q144 178 138 186', C.oliveDark, 3) +
      ell(138, 176, 8, 5, C.olive, 'transform="rotate(-30 138 176)"') +
      ell(154, 176, 7, 4.6, C.oliveDark, 'transform="rotate(35 154 176)"') +
      petals
    );
  },
  // El Camino: the shell of the pilgrims.
  shell: () =>
    line('M93 120Q98 160 115 176Q132 160 137 120', '#7B5234', 2.8) +
    path('M115 206Q98 200 97 186Q100 172 115 172Q130 172 133 186Q132 200 115 206Z', '#EFDDC0') +
    path('M115 206Q98 200 97 186Q100 172 115 172Z', '#D9BF98', 'opacity="0.6"') +
    line(
      'M115 204V174M112 204Q105 192 105 176M118 204Q125 192 125 176M109 203Q100 194 99 184M121 203Q130 194 131 184',
      '#A8794E',
      1.8,
    ) +
    rect(110, 202, 10, 6, '#D9BF98', 'rx="2"'),
  // Toledo: a star of eight points, in gold on steel.
  star: () => {
    const square = (turn) => rect(-10, -10, 20, 20, C.gold, `rx="1.5" transform="rotate(${turn})"`);
    return (
      line('M94 120Q100 154 115 168Q130 154 136 120', '#9AA3AE', 2.2) +
      g(
        circle(0, 0, 17, '#2F3A4C') +
          circle(0, 0, 17, 'none', 'stroke="#D8BC8A" stroke-width="2"') +
          square(0) +
          square(45) +
          circle(0, 0, 5, '#2F3A4C') +
          circle(0, 0, 2.4, '#FFE9B8'),
        'transform="translate(115 184)"',
      )
    );
  },
  // Las Américas: a woven scarf from the Andes.
  scarf: () => {
    const wrap = 'M86 116Q115 144 144 116L150 132Q115 164 80 132Z';
    const tail = 'M126 138L150 134L158 216L134 220Z';
    const bands = (y0, step, count) =>
      Array.from({ length: count }, (_, i) =>
        line(
          `M60 ${y0 + i * step}Q115 ${y0 + 24 + i * step} 170 ${y0 + i * step}`,
          ['#E8B33A', '#1F6F78', '#F6EFE2', '#D1343F'][i % 4],
          4,
        ),
      ).join('');
    return (
      path(tail, '#A83A4E') +
      clip(path(tail, '#000'), bands(126, 11, 9)) +
      line('M136 220l-1 11M142 219l0 11M148 218l1 11M154 217l2 11', '#A83A4E', 3) +
      path(wrap, '#B8455A') +
      clip(path(wrap, '#000'), bands(104, 9, 4)) +
      line('M86 117Q115 145 144 117', dark('#B8455A', 0.4), 2, 'opacity="0.6"')
    );
  },
  // La Biblioteca: a quill for the writer.
  quill: () =>
    g(
      path('M0 0Q-13 -22 -3 -52Q12 -36 9 -10Z', '#F6EFE2') +
        path('M0 0Q-13 -22 -3 -52Q0 -26 3 -4Z', '#B9C3D6', 'opacity="0.8"') +
        line('M4 14L-2 -46', '#7B5234', 2) +
        line('M-7 -18l6 4M-8 -28l6 4M8 -16l-6 4M7 -26l-6 4', '#8E97A8', 1.5) +
        circle(3, 2, 4.4, C.gold) +
        circle(4, 1, 1.6, '#FFE9B8'),
      'transform="translate(146 178) rotate(14)"',
    ),
  // El Mundo Hoy: the headphones of the night show.
  headphones: () =>
    line('M88 122Q88 146 115 148Q142 146 142 122', '#2F3338', 7) +
    line('M90 124Q91 142 115 144Q139 142 140 124', '#6E7787', 2, 'opacity="0.8"') +
    [-1, 1]
      .map(
        (s) =>
          rect(
            X + s * 27 - 9,
            112,
            18,
            26,
            '#2F3338',
            `rx="8" transform="rotate(${s * -14} ${X + s * 27} 125)"`,
          ) +
          rect(
            X + s * 27 - 5,
            117,
            10,
            16,
            C.geranium,
            `rx="5" transform="rotate(${s * -14} ${X + s * 27} 125)"`,
          ),
      )
      .join(''),
};

// ---- The list ---------------------------------------------------------------------

const layer = (name, draw) => ({
  file: `art/player/${name}.webp`,
  width: W,
  height: H,
  scale: 1.5,
  style: 'figure',
  draw: () => svg(W, H, draw()),
});
const each = (table, make) => Object.entries(table).flatMap(([id, value]) => make(id, value));

export const playerArt = [
  ...each(SKINS, (id, skin) => [
    layer(`body-${id}`, () => body(skin)),
    ...FACES.map((mood) => layer(`face-${id}-${mood}`, () => face(skin, mood))),
  ]),
  ...each(OUTFITS, (id, draw) =>
    each(CLOTH_COLOURS, (colour, hex) => [layer(`outfit-${id}-${colour}`, () => draw(hex))]),
  ),
  ...each(HAIR, (id, { back, front }) =>
    id === 'none'
      ? []
      : each(HAIR_COLOURS, (colour, hex) => [
          ...(id === 'buzz' ? [] : [layer(`hair-${id}-${colour}-back`, () => back(hex))]),
          layer(`hair-${id}-${colour}`, () => front(hex)),
        ]),
  ),
  ...each(CLOTH_COLOURS, (colour, hex) => [
    layer(`hair-scarf-${colour}-back`, () => SCARF.back(hex)),
    layer(`hair-scarf-${colour}`, () => SCARF.front(hex)),
  ]),
  ...each(BEARDS, (id, draw) =>
    each(HAIR_COLOURS, (colour, hex) => [layer(`beard-${id}-${colour}`, () => draw(hex))]),
  ),
  ...each(GLASSES, (id, body) => [layer(`glasses-${id}`, () => body + BRIDGE[id])]),
  ...each(KEEPSAKES, (id, draw) => [layer(`keepsake-${id}`, draw)]),
];
