/**
 * The people of Toledo, about 1200.
 * Frame: 230 × 490. The feet touch the bottom edge.
 */
import { C, circle, clip, dark, ell, g, light, lin, line, path, rect, svg } from '../lib.mjs';
import { FACES, hand, head, limb, shoe, strands, torso, trousers } from './characters.mjs';

/** Toledo: gold, stone and tiles (design/PLAN.md, zone styles). */
export const Z3 = {
  gold: '#D9A02B',
  brick: '#B8694A',
  stone: '#CDAE7C',
  tileBlue: '#1F5C8F',
  tileGreen: '#2C7A5E',
  tileWhite: '#F5EBD3',
  honey: '#C98325',
  ink: '#263352',
};

/** An eight-point star: the pattern of Toledo. */
export const star8 = (x, y, s, fill, extra = '') => {
  const p = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const k = i % 2 ? s * 0.765 : s;
    return `${(x + Math.sin(a) * k).toFixed(1)} ${(y - Math.cos(a) * k).toFixed(1)}`;
  });
  return path(`M${p.join('L')}Z`, fill, extra);
};

export const side = (c, l = 0.25, d = 0.36) =>
  lin(
    [
      [0, dark(c, d)],
      [0.6, c],
      [1, light(c, l)],
    ],
    [0, 0, 1, 0],
  );

/** A long medieval dress or robe, from the shoulders to near the floor. */
export function robe(
  cx,
  top,
  bottom,
  colour,
  { shoulder = 48, waist = 42, hem = 74, folds = 5 } = {},
) {
  const [d, f] = side(colour);
  const mid = top + 132;
  const shape = `M${cx - 16} ${top}Q${cx - shoulder * 0.8} ${top + 4} ${cx - shoulder} ${top + 26}Q${cx - shoulder} ${top + 80} ${cx - waist} ${mid}Q${cx - waist - 10} ${mid + 90} ${cx - hem} ${bottom - 6}Q${cx} ${bottom + 10} ${cx + hem} ${bottom - 6}Q${cx + waist + 10} ${mid + 90} ${cx + waist} ${mid}Q${cx + shoulder} ${top + 80} ${cx + shoulder} ${top + 26}Q${cx + shoulder * 0.8} ${top + 4} ${cx + 16} ${top}Z`;
  let creases = '';
  for (let i = 0; i < folds; i += 1) {
    const t = (i + 0.5) / folds - 0.5;
    const x0 = cx + t * waist * 1.7;
    const x1 = cx + t * hem * 1.8;
    creases +=
      line(
        `M${x0.toFixed(1)} ${mid + 12}Q${(x0 + (x1 - x0) * 0.3).toFixed(1)} ${mid + 100} ${x1.toFixed(1)} ${bottom}`,
        dark(colour, 0.42),
        4.4,
        'opacity="0.5"',
      ) +
      line(
        `M${(x0 + 6).toFixed(1)} ${mid + 20}Q${(x0 + 8 + (x1 - x0) * 0.3).toFixed(1)} ${mid + 104} ${(x1 + 8).toFixed(1)} ${bottom}`,
        light(colour, 0.4),
        3,
        'opacity="0.4"',
      );
  }
  return d + path(shape, f) + clip(path(shape, '#000'), creases);
}

/** A trim with small stars or diamonds along a hem. */
export const trim = (d, colour, w = 9) =>
  line(d, dark(colour, 0.4), w + 3) +
  line(d, colour, w) +
  line(d, light(colour, 0.6), w * 0.34, 'stroke-dasharray="1 9"');

/** A closed book with a clasp and a star. (0, 0) is its middle. */
export const tome = (x, y, w, h, colour, turn = 0) =>
  g(
    rect(-w / 2 + 3, -h / 2 + 5, w, h, dark(colour, 0.5), 'rx="3"') +
      rect(-w / 2 + 3, -h / 2 + 3, w - 1, h - 3, '#F1E2BF', 'rx="2"') +
      line(`M${-w / 2 + 6} ${h / 2 - 3}H${w / 2}M${-w / 2 + 6} ${h / 2}H${w / 2}`, '#C8AE7C', 1.2) +
      rect(-w / 2, -h / 2, w, h - 4, colour, 'rx="3"') +
      rect(-w / 2, -h / 2, w * 0.14, h - 4, dark(colour, 0.35), 'rx="3"') +
      rect(
        -w / 2 + w * 0.2,
        -h / 2 + 4,
        w * 0.74,
        h - 12,
        'none',
        `stroke="${Z3.gold}" stroke-width="2"`,
      ) +
      star8(w * 0.07, -2, Math.min(w, h) * 0.24, Z3.gold) +
      circle(w * 0.07, -2, Math.min(w, h) * 0.09, dark(colour, 0.2)),
    `transform="translate(${x} ${y}) rotate(${turn})"`,
  );

// ---- Raquel ---------------------------------------------------------------------------
function raquel(face) {
  const skin = '#D6A581';
  const dress = '#3F7F4F';
  const hair = '#3B2318';
  const cx = 114;
  return (
    shoe(98, 488, '#6A4128', 40, '#2E1D13') +
    shoe(140, 488, '#6A4128', 40, '#2E1D13') +
    // The long braid behind the back.
    robe(cx, 114, 466, '#EADBB8', { shoulder: 44, waist: 38, hem: 66, folds: 4 }) +
    robe(cx, 114, 432, dress, { shoulder: 47, waist: 38, hem: 70 }) +
    trim('M45 424Q114 442 183 424', Z3.gold) +
    line('M76 244Q114 256 152 244', '#7A4A2A', 9) +
    line('M77 242Q114 253 151 242', '#A9713F', 3) +
    circle(118, 249, 7, Z3.gold) +
    circle(118, 249, 3.4, '#7A4A2A') +
    // The pouch with quills.
    line('M140 250V270', '#7A4A2A', 4) +
    line('M150 292Q158 252 172 232', '#F7F1E2', 7) +
    line('M150 292Q158 252 172 232', '#B9A98A', 1.6) +
    line('M146 292Q148 256 156 238', '#8FA9C4', 7) +
    path('M126 268H162Q168 296 156 312Q144 318 132 312Q120 296 126 268Z', '#8A5630') +
    path('M126 268H162Q164 284 144 288Q124 284 126 268Z', '#6B3F22') +
    circle(144, 286, 3.4, Z3.gold) +
    // The book under the arm.
    tome(70, 208, 62, 78, '#8B2F2B', -8) +
    limb('M68 144Q36 186 50 226', dress, 26) +
    line('M44 214q8 8 16 4', Z3.gold, 5) +
    hand(62, 238, skin) +
    circle(66, 242, 3.4, Z3.ink) +
    circle(60, 246, 2.6, Z3.ink) +
    // The other hand waves: ink on the fingers.
    limb('M162 144Q198 166 190 124', dress, 26) +
    line('M178 126q12 6 24 -2', Z3.gold, 5) +
    limb('M190 118Q190 108 190 100', skin, 14) +
    line('M183 88l-5 -11M188 86l-1 -14M194 86l3 -13M198 90l8 -9', skin, 5) +
    ell(190, 93, 10, 11, skin) +
    circle(187, 73, 3.2, Z3.ink) +
    circle(197, 74, 3.2, Z3.ink) +
    circle(178, 78, 3, Z3.ink) +
    circle(192, 95, 2.4, Z3.ink, 'opacity="0.8"') +
    // Neck of the dress.
    path('M92 114Q114 138 136 114L141 126Q114 154 87 126Z', '#EADBB8') +
    line('M87 126Q114 154 141 126', Z3.gold, 4) +
    line('M114 142V176', dark(dress, 0.4), 3) +
    [152, 164].map((y) => circle(114, y, 2.6, Z3.gold)).join('') +
    head({
      cx,
      cy: 68,
      skin,
      face,
      neckTo: 124,
      rx: 30,
      ry: 35,
      neck: 11,
      hairBack:
        ell(cx, 58, 36, 35, dark(hair, 0.25)) +
        strands(
          'M144 70Q160 96 152 122Q160 148 150 174Q152 196 142 212Q134 196 138 176Q130 150 138 126Q132 100 138 78Z',
          hair,
          [
            'M140 90Q152 98 154 112',
            'M136 112Q150 120 154 134',
            'M136 138Q148 146 154 158',
            'M138 162Q148 168 150 182',
            'M152 96Q140 104 136 118',
            'M154 122Q142 130 136 144',
          ],
          3.4,
        ) +
        rect(134, 194, 18, 8, Z3.gold, 'rx="3"'),
      hairFront:
        strands(
          'M79 74Q72 26 114 24Q156 26 150 76Q148 54 134 42Q122 46 114 38Q104 50 90 50Q82 58 79 74Z',
          hair,
          [
            'M80 66Q84 36 112 28',
            'M88 54Q96 38 114 32',
            'M116 34Q140 36 148 64',
            'M126 42Q142 46 149 70',
            'M96 48Q108 42 114 32',
          ],
          3,
        ) +
        line('M80 48Q114 26 149 48', '#C8362E', 6.4) +
        line('M82 46Q114 25 147 46', '#EE8068', 2),
      eyes: { gap: 12.2, brow: hair, lash: true, iris: '#5B3A20' },
      mouth: 10,
    })
  );
}

// ---- Yusuf ----------------------------------------------------------------------------
function yusuf(face) {
  const skin = '#AD7A53';
  const white = '#F4ECD9';
  const coat = Z3.tileBlue;
  const beard = '#8B8580';
  const cx = 116;
  const [dt, ft] = side(white, 0.6, 0.24);
  return (
    path('M70 486Q72 470 94 470H104V488H72Z', '#8B2F2B') +
    path('M128 470H138Q164 470 168 486L166 488H126Z', '#A63A33') +
    robe(cx, 116, 480, white, { shoulder: 52, waist: 48, hem: 78, folds: 6 }) +
    // The open coat, with a gold border.
    (() => {
      const [dc, fc] = side(coat);
      return (
        dc +
        path('M98 116Q66 120 62 146L40 452Q64 464 86 460Q100 280 100 118Z', fc) +
        path('M134 116Q166 120 170 146L194 450Q170 464 148 460Q132 280 132 118Z', fc)
      );
    })() +
    trim('M100 120Q101 290 86 458', Z3.gold, 7) +
    trim('M132 120Q132 290 148 458', Z3.gold, 7) +
    trim('M42 446Q64 456 84 452M150 452Q172 456 192 444', Z3.gold, 7) +
    [190, 240, 290, 340, 390]
      .map(
        (y, i) =>
          star8(74 - i * 4, y, 9, light(coat, 0.45), 'opacity="0.55"') +
          star8(158 + i * 5, y, 9, light(coat, 0.55), 'opacity="0.6"'),
      )
      .join('') +
    // Sash.
    path('M98 250Q116 258 134 250V270Q116 279 97 270Z', '#A63A33') +
    line('M98 257Q116 265 134 257', '#E58A6C', 2) +
    path('M110 272L104 330H116L120 274Z', '#8B2F2B') +
    // The left hand with a book.
    limb('M64 150Q36 196 54 232', coat, 30) +
    tome(84, 226, 66, 82, Z3.tileGreen, -6) +
    trim('M42 224q10 10 22 6', Z3.gold, 5) +
    hand(66, 244, skin, 1.05) +
    // The right hand with the astrolabe.
    limb('M168 150Q202 184 186 212', coat, 30) +
    trim('M174 208q12 10 24 2', Z3.gold, 5) +
    line('M178 222V236', '#8A6420', 3) +
    circle(178, 262, 29, '#7A5A16') +
    circle(178, 261, 27, Z3.gold) +
    circle(178, 261, 21, '#F3D27A') +
    circle(178, 261, 21, 'none', 'stroke="#8A6420" stroke-width="1.8"') +
    circle(181, 265, 12, 'none', 'stroke="#8A6420" stroke-width="2.4"') +
    line('M160 270L197 251', '#7A5A16', 4) +
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      return line(
        `M${(178 + Math.cos(a) * 23).toFixed(1)} ${(261 + Math.sin(a) * 23).toFixed(1)}L${(178 + Math.cos(a) * 26).toFixed(1)} ${(261 + Math.sin(a) * 26).toFixed(1)}`,
        '#7A5A16',
        1.6,
      );
    }).join('') +
    circle(178, 261, 3.4, '#7A5A16') +
    circle(178, 232, 5, 'none', 'stroke="#8A6420" stroke-width="3"') +
    hand(180, 220, skin, 1.05) +
    path('M96 114Q116 130 136 114L138 124Q116 142 94 124Z', dark(white, 0.12)) +
    head({
      cx,
      cy: 76,
      skin,
      face,
      neckTo: 124,
      rx: 31,
      ry: 37,
      cheeks: '#B8573F',
      hairBack: path('M87 84Q86 128 116 142Q146 128 145 84Z', dark(beard, 0.25)),
      beard: path('M84 80Q90 94 103 91Q116 86 129 91Q142 94 148 80V130H84Z', beard),
      hairFront:
        strands(
          'M87 96Q100 103 107 103Q116 107 125 103Q132 103 145 96Q148 118 134 132Q124 148 116 152Q108 148 98 132Q84 118 87 96Z',
          beard,
          [
            'M91 100Q94 120 108 142',
            'M98 104Q102 124 113 148',
            'M107 106Q110 126 115 150',
            'M116 108V150',
            'M125 106Q122 128 118 150',
            'M134 104Q130 124 121 146',
            'M141 100Q138 120 126 142',
          ],
          3.2,
        ) +
        path('M98 93Q108 86 116 92Q124 86 134 93Q126 98 116 96Q106 98 98 93Z', light(beard, 0.2)) +
        // The turban: folds of white cloth.
        dt +
        path('M78 58Q68 16 116 10Q164 16 154 58Q136 46 116 47Q96 46 78 58Z', ft) +
        path('M80 57Q84 34 122 24Q146 20 156 36Q158 48 153 58Q120 34 80 57Z', light(white, 0.7)) +
        line(
          'M80 50Q92 26 130 16M86 54Q100 34 146 22M78 40Q88 20 112 13M104 48Q124 34 156 40M150 50Q132 38 112 40',
          dark(white, 0.3),
          2.6,
          'opacity="0.75"',
        ) +
        circle(117, 34, 7, '#7A5A16') +
        circle(117, 33, 5.6, Z3.gold) +
        circle(117, 33, 2.8, '#A63A33'),
      eyes: { gap: 12.6, brow: '#7C756E', old: true, iris: '#3B2A20' },
      mouth: 8.5,
    })
  );
}

// ---- Pedro ----------------------------------------------------------------------------
function pedro(face) {
  const skin = '#C48A66';
  const shirt = '#B9A98C';
  const leather = '#6E4526';
  const hair = '#4A2C1C';
  const cx = 116;
  const [da, fa] = side(leather, 0.22, 0.4);
  const [dh, fh] = lin([
    [0, '#9AA3AE'],
    [0.5, '#6A727E'],
    [1, '#3E4550'],
  ]);
  return (
    shoe(88, 488, '#4A3022', 52, '#241712') +
    shoe(146, 488, '#4A3022', 52, '#241712') +
    trousers(cx, 280, 474, '#51493F', { hip: 50, foot: 19 }) +
    torso(cx, 114, 300, shirt, { shoulder: 62, waist: 54, chest: 63 }) +
    line('M100 116L116 158L132 116', dark(shirt, 0.45), 3) +
    path('M102 114L116 152L130 114Z', skin) +
    line('M108 130l14 6M124 128l-14 10', '#7A5C3A', 2.4) +
    // The leather apron: burn marks and tools.
    da +
    path('M84 156H148L156 226Q172 300 164 404Q116 422 66 404Q58 300 76 226Z', fa) +
    line('M84 158Q90 126 100 116M148 158Q142 126 132 116', dark(leather, 0.2), 8) +
    line('M84 160H148', light(leather, 0.35), 4) +
    line('M70 250Q116 262 162 250', dark(leather, 0.45), 9) +
    line('M71 247Q116 259 161 247', light(leather, 0.3), 2.4) +
    [
      [96, 330, 9],
      [138, 368, 7],
      [120, 300, 5],
      [88, 382, 6],
    ]
      .map(
        ([x, y, s]) =>
          ell(x, y, s, s * 0.7, '#3A2216', 'opacity="0.6"') +
          ell(x + 1, y - 1, s * 0.5, s * 0.3, '#A06A3C', 'opacity="0.6"'),
      )
      .join('') +
    // The horseshoe in one hand.
    limb('M58 150Q26 188 40 212', shirt, 34) +
    limb('M40 210Q46 232 62 244', skin, 22) +
    line('M48 262Q40 226 66 222Q92 226 84 262', '#3E4550', 11) +
    line('M49 260Q42 229 66 225Q90 229 83 260', '#8D96A3', 4) +
    [
      [49, 246],
      [55, 231],
      [77, 231],
      [84, 246],
    ]
      .map(([x, y]) => circle(x, y, 1.8, '#20242C'))
      .join('') +
    hand(66, 244, skin, 1.12) +
    // The hammer.
    line('M196 292L196 134', dark(C.wood, 0.3), 12) +
    line('M198 290L198 136', light(C.wood, 0.3), 4) +
    dh +
    rect(168, 104, 60, 36, dark('#3E4550', 0.3), 'rx="5"') +
    rect(168, 101, 60, 36, fh, 'rx="5"') +
    rect(170, 104, 11, 30, '#C1C8D2', 'rx="3"') +
    limb('M174 150Q208 184 202 206', shirt, 34) +
    limb('M202 204Q206 216 200 226', skin, 22) +
    hand(198, 232, skin, 1.24) +
    line('M189 228h17M189 234h18M190 240h15', dark(skin, 0.4), 1.8) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 122,
      rx: 34,
      ry: 37,
      neck: 18,
      cheeks: '#C24E36',
      hairBack: ell(cx, 58, 37, 31, dark(hair, 0.25)),
      beard: path(
        'M82 72Q90 88 104 87Q116 82 128 87Q142 88 150 72V126H82Z',
        hair,
        'opacity="0.95"',
      ),
      hairFront:
        strands(
          'M84 88Q100 99 107 99Q116 103 125 99Q132 99 148 88Q150 110 134 120Q116 128 98 120Q82 110 84 88Z',
          hair,
          [
            'M88 92Q92 108 106 120',
            'M96 98Q102 112 112 122',
            'M106 101Q110 114 115 123',
            'M117 103V123',
            'M127 100Q124 114 119 122',
            'M137 97Q132 112 124 121',
            'M145 92Q142 108 130 119',
          ],
          3.4,
        ) +
        strands(
          'M80 66Q72 26 106 22Q124 14 144 26Q160 38 151 68Q148 52 140 46Q126 50 114 44Q98 50 90 48Q82 54 80 66Z',
          hair,
          [
            'M80 60Q84 36 108 26',
            'M88 50Q98 34 120 24',
            'M100 48Q112 34 138 28',
            'M114 44Q130 34 148 44',
            'M128 47Q144 44 151 62',
          ],
          3.4,
        ),
      eyes: { gap: 13.2, brow: dark(hair, 0.2), iris: '#5E6E4A' },
      mouth: 9,
    }) +
    path('M134 80l10 5l-7 5Z', '#4A4440', 'opacity="0.3"')
  );
}

// ---- Leonor ---------------------------------------------------------------------------
function leonor(face) {
  const skin = '#CF9A78';
  const dress = '#A5322F';
  const linen = '#F3E7CC';
  const hair = '#8D827A';
  const cx = 114;
  const [ds, fs] = side(linen, 0.6, 0.26);
  const [dv, fv] = side('#D8A84A', 0.4);
  return (
    shoe(94, 488, '#5B3826', 42, '#2B1B14') +
    shoe(142, 488, '#5B3826', 42, '#2B1B14') +
    robe(cx, 116, 470, dress, { shoulder: 53, waist: 49, hem: 80, folds: 6 }) +
    trim('M36 462Q114 482 192 462', Z3.gold) +
    // The apron with a woven border.
    ds +
    path('M74 240Q114 252 154 240L166 420Q114 434 62 420Z', fs) +
    line(
      'M84 256Q80 340 76 416M114 260V424M144 256Q150 340 154 416',
      dark(linen, 0.35),
      2.4,
      'opacity="0.5"',
    ) +
    line('M65 392Q114 406 164 392', Z3.tileBlue, 6) +
    line('M64 404Q114 418 165 404', dress, 5) +
    line('M65 392Q114 406 164 392', '#FFFFFF', 2, 'stroke-dasharray="3 7"') +
    line('M72 240Q114 254 156 240', Z3.tileGreen, 10) +
    line('M73 237Q114 250 155 237', light(Z3.tileGreen, 0.4), 2.4) +
    // An oil jar with a tile pattern.
    limb('M60 150Q30 190 48 232', dress, 30) +
    dv +
    path(
      'M50 206H92Q90 216 98 226Q112 244 102 276Q96 290 86 294H56Q46 290 40 276Q30 244 44 226Q52 216 50 206Z',
      fv,
    ) +
    rect(47, 198, 48, 11, light('#D8A84A', 0.3), 'rx="5"') +
    clip(
      path('M36 236H106V264H36Z', '#000'),
      rect(35, 238, 71, 25, Z3.tileBlue) +
        [44, 62, 80, 98].map((x) => star8(x, 250.5, 9, Z3.tileWhite)).join('') +
        [44, 62, 80, 98].map((x) => circle(x, 250.5, 3, Z3.honey)).join(''),
    ) +
    line('M52 218Q42 236 46 268', '#FBE3A8', 4, 'opacity="0.6"') +
    hand(52, 272, skin, 1.08) +
    limb('M168 150Q206 184 192 214', dress, 30) +
    // An olive branch in the hand.
    g(
      line('M188 214Q178 160 194 108', '#6A5A36', 5) +
        [
          [186, 188, -50],
          [184, 188, 50],
          [183, 166, -56],
          [184, 164, 48],
          [186, 142, -52],
          [187, 140, 46],
          [191, 120, -44],
          [193, 116, 30],
        ]
          .map(([x, y, a]) =>
            g(
              path('M0 0Q-9 -14 0 -30Q9 -14 0 0Z', a < 0 ? '#5F7440' : '#8DA05C') +
                line('M0 -2V-26', '#C9D2A0', 1.2),
              `transform="translate(${x} ${y}) rotate(${a})"`,
            ),
          )
          .join('') +
        [
          [178, 176],
          [194, 154],
          [180, 130],
        ]
          .map(([x, y]) => ell(x, y, 6, 7.4, '#3F4A2A') + ell(x + 1.8, y - 2, 2, 2.6, '#A9B878'))
          .join(''),
      'transform="translate(8 6) rotate(5 190 214)"',
    ) +
    hand(188, 218, skin, 1.08) +
    path('M90 112Q114 136 138 112L146 130Q114 158 82 130Z', linen) +
    line('M82 130Q114 158 146 130', Z3.gold, 4) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 124,
      rx: 32,
      ry: 36,
      cheeks: '#D8644A',
      hairBack:
        path('M72 60Q66 116 84 134H146Q162 116 156 60Z', dark(linen, 0.24)) +
        path('M116 64H156Q160 116 146 134H126Z', dark(linen, 0.08)),
      hairFront:
        strands(
          'M83 62Q86 42 114 38Q142 42 146 62Q132 50 114 50Q96 50 83 62Z',
          hair,
          ['M84 60Q94 44 114 42', 'M92 52Q108 44 122 44', 'M114 48Q134 46 145 60'],
          2.8,
        ) +
        ds +
        path(
          'M80 98Q70 74 76 48Q86 18 114 17Q144 18 153 48Q159 74 148 98Q150 70 142 56Q130 42 114 42Q98 42 87 56Q78 70 80 98Z',
          fs,
        ) +
        line(
          'M78 84Q74 48 104 24M84 62Q92 36 122 24M112 22Q144 30 151 74M122 30Q142 40 148 66',
          dark(linen, 0.35),
          2.2,
          'opacity="0.7"',
        ) +
        line('M87 55Q98 42 114 42Q130 42 142 55', Z3.tileGreen, 4),
      eyes: { gap: 12.8, brow: hair, lash: true, old: true, iris: '#4C5F38' },
      mouth: 11,
    })
  );
}

// ---- Gonzalo --------------------------------------------------------------------------
function gonzalo(face) {
  const skin = '#D2A17E';
  const cape = '#2B5FA0';
  const tunic = '#8C7A5E';
  const hair = '#241713';
  const cx = 114;
  const [dc, fc] = side(cape, 0.3, 0.42);
  return (
    dc +
    // The blue cape, open in front.
    path(
      'M82 112Q50 136 46 250L28 446Q72 466 114 456Q158 466 202 446L184 250Q180 136 146 112Z',
      dark(cape, 0.42),
    ) +
    shoe(98, 488, '#5B3B28', 42, '#2B1B14') +
    shoe(138, 488, '#5B3B28', 42, '#2B1B14') +
    trousers(cx, 300, 474, '#3E3A44', { hip: 32, foot: 12 }) +
    torso(cx, 114, 346, tunic, { shoulder: 42, waist: 40, chest: 38 }) +
    line('M78 340Q114 352 152 340', dark(tunic, 0.35), 5) +
    line('M78 250Q114 261 151 250', '#4A2E1E', 9) +
    rect(107, 249, 16, 15, Z3.gold, 'rx="3"') +
    rect(111, 253, 8, 7, '#4A2E1E') +
    line('M96 270Q92 300 92 338M134 270Q138 300 138 338', dark(tunic, 0.4), 2.6, 'opacity="0.6"') +
    path('M84 112Q52 128 48 200L30 446Q56 460 78 454Q74 290 92 170Q98 138 104 122Z', fc) +
    path('M144 112Q178 128 182 200L200 446Q176 460 154 454Q154 290 140 170Q134 138 126 122Z', fc) +
    line(
      'M64 210Q54 330 50 450M76 190Q66 330 66 452M166 200Q176 330 180 448M152 190Q162 330 164 450',
      dark(cape, 0.45),
      4,
      'opacity="0.5"',
    ) +
    line('M92 172Q75 290 79 452M140 172Q153 290 154 452', light(cape, 0.45), 3) +
    line('M31 440Q56 454 78 449M154 449Q176 454 199 440', Z3.gold, 4) +
    // The roll of the manuscript, held close.
    limb('M70 200Q66 240 92 246', tunic, 24) +
    g(
      rect(-46, -13, 92, 26, dark('#EAD8AC', 0.3), 'rx="8"') +
        rect(-46, -14, 92, 24, '#F2E3BE', 'rx="8"') +
        rect(-42, -11, 84, 6, '#FFF9E6', 'rx="3"') +
        ell(-46, -2, 6, 12, '#CDB681') +
        ell(-46, -2, 3, 7, '#EAD8AC') +
        rect(-4, -15, 9, 27, '#A5322F') +
        circle(0, 0, 7, '#8B2320') +
        star8(0, 0, 5, '#E9A08C'),
      'transform="translate(118 214) rotate(-20)"',
    ) +
    hand(96, 240, skin) +
    limb('M162 200Q176 226 150 226', tunic, 24) +
    hand(144, 216, skin) +
    circle(98, 246, 2.4, Z3.ink) +
    // The hood on the shoulders, and the clasp.
    path(
      'M80 112Q62 122 66 142Q92 160 114 152Q138 160 164 142Q166 122 148 112Q132 136 114 136Q96 136 80 112Z',
      light(cape, 0.08),
    ) +
    path('M80 112Q62 122 66 142Q78 150 90 153Q82 132 90 120Z', dark(cape, 0.35)) +
    line('M66 142Q92 160 114 152Q138 160 164 142', dark(cape, 0.45), 3) +
    circle(114, 152, 8, '#7A5A16') +
    circle(114, 151, 6.4, Z3.gold) +
    star8(114, 151, 4, '#FFF0BE') +
    head({
      cx,
      cy: 66,
      skin,
      face,
      neckTo: 128,
      rx: 28,
      ry: 37,
      neck: 11,
      hairBack: path('M80 56Q76 90 86 104H142Q152 90 148 56Z', dark(hair, 0.15)),
      beard: path(
        'M84 76Q92 88 104 84Q114 80 124 84Q136 88 144 76V116H84Z',
        hair,
        'opacity="0.75"',
      ),
      hairFront:
        strands(
          'M90 88Q102 96 107 95Q114 99 121 95Q126 96 138 88Q138 102 126 108Q114 114 102 108Q90 102 90 88Z',
          hair,
          [
            'M94 93Q100 104 110 109',
            'M104 97Q108 106 113 110',
            'M124 97Q120 106 116 110',
            'M134 93Q130 103 120 108',
          ],
          2.6,
        ) +
        strands(
          'M82 82Q70 40 92 26Q112 12 138 26Q156 44 146 82Q144 60 136 48Q124 54 108 40Q96 50 90 52Q82 62 82 82Z',
          hair,
          [
            'M80 70Q80 42 104 26',
            'M88 54Q94 36 116 22',
            'M108 40Q124 28 142 38',
            'M118 46Q136 40 147 66',
            'M100 44Q112 26 132 26',
          ],
          3,
        ),
      eyes: { gap: 11.8, brow: hair, iris: '#4A3524' },
      mouth: 9,
    })
  );
}

// ---- Sara -----------------------------------------------------------------------------
function sara(face) {
  const skin = '#CE9F80';
  const dress = '#5C4A78';
  const shawl = '#C98F3F';
  const hair = '#D9D5D0';
  const cx = 112;
  const [ds, fs] = side(shawl, 0.35);
  return (
    shoe(92, 488, '#4A3440', 40, '#241A20') +
    shoe(138, 488, '#4A3440', 40, '#241A20') +
    robe(cx, 128, 474, dress, { shoulder: 49, waist: 50, hem: 78, folds: 6 }) +
    trim('M36 466Q112 486 188 466', '#C9CDD8') +
    // The walking stick.
    line('M200 250V484', dark(C.wood, 0.35), 10) +
    line('M202 250V482', light(C.wood, 0.3), 4) +
    line('M200 252Q200 226 180 230', dark(C.wood, 0.35), 11) +
    line('M201 250Q200 230 182 232', light(C.wood, 0.3), 4) +
    limb('M158 170Q188 206 190 238', dress, 28) +
    // The shawl with a fringe.
    ds +
    path(
      'M82 122Q48 136 42 196Q40 236 58 262Q88 250 112 300Q136 250 166 262Q186 236 182 196Q176 136 144 122Q112 152 82 122Z',
      fs,
    ) +
    line('M52 200Q92 214 112 268Q132 214 172 200', '#8A2F3A', 6) +
    line('M50 216Q90 230 112 284Q134 230 174 216', Z3.tileBlue, 3.4) +
    line('M112 150V298', dark(shawl, 0.4), 3) +
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const l = [58 + t * 54, 262 + t * 38 - Math.sin(t * Math.PI) * 14];
      const rr = [166 - t * 54, l[1]];
      return [l, rr]
        .map(([x, y]) => line(`M${x.toFixed(1)} ${y.toFixed(1)}v15`, dark(shawl, 0.15), 3))
        .join('');
    }).join('') +
    circle(112, 158, 9, '#8D96A8') +
    circle(112, 157, 7, '#D3D9E4') +
    circle(112, 157, 3.6, Z3.tileBlue) +
    hand(188, 238, skin, 1.05) +
    // A small key of an old house.
    limb('M64 196Q44 236 74 246', dress, 27) +
    g(
      circle(0, 0, 11, 'none', 'stroke="#3E4550" stroke-width="5.4"') +
        line('M0 11V56M0 44h12M0 55h14', '#3E4550', 6) +
        line('M-1.4 12V54', '#AEB7C4', 1.8),
      'transform="translate(80 258) rotate(8)"',
    ) +
    hand(84, 246, skin, 1.05) +
    head({
      cx,
      cy: 82,
      skin,
      face,
      neckTo: 134,
      rx: 31,
      ry: 35,
      neck: 11,
      hairBack:
        circle(cx + 6, 38, 17, dark(hair, 0.28)) +
        circle(cx + 9, 36, 13, hair) +
        ell(cx, 74, 36, 35, dark(hair, 0.32)),
      hairFront:
        strands(
          'M78 88Q70 44 112 40Q154 44 147 88Q146 70 136 60Q122 62 112 54Q102 62 90 62Q80 70 78 88Z',
          hair,
          [
            'M79 82Q82 54 108 44',
            'M88 66Q98 52 112 46',
            'M114 50Q138 52 146 78',
            'M124 60Q142 62 147 82',
            'M96 62Q108 56 112 46',
          ],
          3,
        ) +
        line('M80 62Q112 38 146 62', dress, 7) +
        line('M82 60Q112 37 144 60', '#B9A6D8', 1.8, 'stroke-dasharray="3 6"'),
      eyes: { gap: 12.4, brow: '#A8A39C', lash: true, old: true, iris: '#5E6B7A' },
      mouth: 9.5,
    }) +
    circle(80, 98, 3.4, Z3.gold) +
    circle(145, 98, 3.4, Z3.gold)
  );
}

const CAST = { raquel, yusuf, pedro, leonor, gonzalo, sara };

export const zone3People = Object.entries(CAST).flatMap(([name, draw]) =>
  FACES.map((face) => ({
    file: `art/zone3/ch_${name}_${face}.webp`,
    width: 230,
    height: 490,
    scale: 2,
    style: 'figure',
    draw: () => svg(230, 490, draw(face)),
  })),
);

export const zone3Person = (name, face = 'rest') => CAST[name](face);
