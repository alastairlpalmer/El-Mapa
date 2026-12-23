/**
 * The people of Villaluz (art bible 9.2). One drawing per face, so the game can blink and talk.
 * Frame: 230 × 490 for adults, 180 × 360 for Lucía. The feet touch the bottom edge.
 */
import { C, blur, circle, clip, dark, ell, g, light, lin, line, path, rect, svg } from '../lib.mjs';

/** The faces. `rest` is the default. */
export const FACES = ['rest', 'blink', 'talk-a', 'talk-o', 'happy', 'puzzled'];

export const limb = (d, colour, w) =>
  line(d, dark(colour, 0.34), w) +
  g(line(d, colour, w * 0.84), `transform="translate(${w * 0.06} ${-w * 0.03})"`) +
  g(
    line(d, light(colour, 0.35), w * 0.3, 'opacity="0.28"'),
    `transform="translate(${w * 0.2} ${-w * 0.05})"`,
  );

export const hand = (x, y, skin, s = 1) =>
  ell(x, y, 11 * s, 12.5 * s, dark(skin, 0.18)) + ell(x + 1.4, y - 1, 9.6 * s, 11 * s, skin);

export const shoe = (x, y, colour, w = 44, sole = '#EDE6DA') =>
  path(
    `M${x - w * 0.36} ${y - 3}Q${x - w * 0.42} ${y - 21} ${x - w * 0.12} ${y - 22}Q${x + w * 0.1} ${y - 20} ${x + w * 0.34} ${y - 12}Q${x + w * 0.56} ${y - 8} ${x + w * 0.52} ${y - 3}Z`,
    colour,
  ) +
  line(
    `M${x - w * 0.1} ${y - 18}L${x + w * 0.24} ${y - 12}`,
    light(colour, 0.4),
    2.4,
    'opacity="0.6"',
  ) +
  rect(x - w * 0.4, y - 5, w * 0.94, 5, sole, 'rx="2.5"');

/** Legs as two shaded trouser shapes. */
export function trousers(cx, top, bottom, colour, { hip = 40, foot = 17, gap = 4 } = {}) {
  let out = '';
  for (const s of [-1, 1]) {
    const x0 = cx + s * gap * 0.4;
    const x1 = cx + s * hip;
    const f0 = cx + s * (gap + 2);
    const f1 = cx + s * (gap + 2 + foot * 2);
    const [d, f] = lin(
      [
        [0, dark(colour, s < 0 ? 0.35 : 0.3)],
        [0.6, colour],
        [1, light(colour, s > 0 ? 0.22 : 0.08)],
      ],
      [0, 0, 1, 0],
    );
    out +=
      d +
      path(
        `M${x0} ${top}L${x1} ${top}Q${x1 + s * 2} ${(top + bottom) / 2} ${f1} ${bottom}H${f0}Q${x0 + s * 2} ${(top + bottom) / 2} ${x0} ${top + 26}Z`,
        f,
      );
    out += line(
      `M${(f0 + f1) / 2 - s * 4} ${bottom - 60}q${s * 5} 16 ${-s * 3} 34`,
      dark(colour, 0.4),
      2,
      'opacity="0.6"',
    );
    out += line(
      `M${x0 + s * 8} ${top + 22}q${s * 14} 6 ${s * 22} -6`,
      dark(colour, 0.4),
      2,
      'opacity="0.5"',
    );
  }
  return out;
}

export const torsoShape = (cx, top, bottom, { shoulder = 50, waist = 42, chest = shoulder } = {}) =>
  `M${cx - 16} ${top}Q${cx - shoulder * 0.8} ${top + 4} ${cx - shoulder} ${top + 24}Q${cx - chest - 1} ${(top + bottom) / 2} ${cx - waist} ${bottom}Q${cx} ${bottom + 9} ${cx + waist} ${bottom}Q${cx + chest + 1} ${(top + bottom) / 2} ${cx + shoulder} ${top + 24}Q${cx + shoulder * 0.8} ${top + 4} ${cx + 16} ${top}Z`;

/** A torso with a soft shaded side. */
export function torso(cx, top, bottom, colour, size) {
  const [d, f] = lin(
    [
      [0, dark(colour, 0.36)],
      [0.3, dark(colour, 0.08)],
      [0.62, colour],
      [0.9, light(colour, 0.3)],
      [1, light(colour, 0.12)],
    ],
    [0, 0, 1, 0.1],
  );
  return d + path(torsoShape(cx, top, bottom, size), f);
}

export function eyes(
  cx,
  y,
  { gap, face, iris = '#3B2A20', brow, lash = false, glasses = null, look = 1.2, old = false },
) {
  let out = '';
  for (const s of [-1, 1]) {
    const x = cx + s * gap;
    if (face === 'blink') {
      out += line(`M${x - 5.6} ${y}q5.6 4.4 11.2 0`, '#3A2620', 2.4);
    } else if (face === 'happy') {
      out += line(`M${x - 5.8} ${y + 2}q5.8 -7.4 11.6 0`, '#3A2620', 2.7);
    } else {
      out += ell(x, y, 5.8, 5.2, '#FFFBF2');
      out += circle(x + look, y + 0.3, 3.9, iris) + circle(x + look, y + 0.3, 2.1, '#1B1412');
      out += circle(x + look + 1.4, y - 1.4, 1.25, '#FFFFFF');
      out += line(`M${x - 6.2} ${y - 1.6}Q${x} ${y - 7.6} ${x + 6.2} ${y - 1.6}`, '#3A2620', 2);
      if (lash) out += line(`M${x + s * 5.6} ${y - 2.6}l${s * 3} -2.4`, '#3A2620', 1.7);
    }
    const lift = face === 'puzzled' ? (s > 0 ? -5 : 1.5) : face === 'happy' ? -2.4 : 0;
    const tilt = face === 'puzzled' ? s * -1.4 : 0;
    out += line(`M${x - 7} ${y - 11.5 + lift + tilt}q7 -4.6 14 ${-tilt}`, brow, old ? 3.6 : 3);
    if (old)
      out += line(
        `M${x + s * 8.4} ${y + 1}l${s * 4} -2M${x + s * 8.4} ${y + 3.4}l${s * 4} 1`,
        '#8E6650',
        1,
        'opacity="0.6"',
      );
    if (glasses) {
      out += circle(x, y + 0.4, 10, '#FFFFFF', 'opacity="0.14"');
      out += circle(x, y + 0.4, 10, 'none', `stroke="${glasses}" stroke-width="2"`);
    }
  }
  if (glasses)
    out += line(`M${cx - gap + 10} ${y - 1}q${gap - 10} -4 ${2 * (gap - 10)} 0`, glasses, 2);
  return out;
}

export function mouth(cx, y, face, w = 10, lips = '#8E3B34') {
  if (face === 'talk-a') {
    return (
      path(
        `M${cx - w * 0.8} ${y - 2}Q${cx} ${y - 5} ${cx + w * 0.8} ${y - 2}Q${cx + w * 0.7} ${y + 12} ${cx} ${y + 12}Q${cx - w * 0.7} ${y + 12} ${cx - w * 0.8} ${y - 2}Z`,
        '#5A1F22',
      ) +
      path(
        `M${cx - w * 0.66} ${y - 1.8}Q${cx} ${y - 4} ${cx + w * 0.66} ${y - 1.8}L${cx + w * 0.56} ${y + 1.2}H${cx - w * 0.56}Z`,
        '#FFF8EC',
      ) +
      ell(cx, y + 9, w * 0.44, 3.2, '#C85D5A')
    );
  }
  if (face === 'talk-o') {
    return ell(cx, y + 3, 5.4, 6.2, lips) + ell(cx, y + 3.2, 3.6, 4.4, '#4E1A1E');
  }
  if (face === 'happy') {
    return (
      path(
        `M${cx - w * 1.15} ${y - 2.5}Q${cx} ${y + 2} ${cx + w * 1.15} ${y - 2.5}Q${cx + w * 0.7} ${y + 10} ${cx} ${y + 10}Q${cx - w * 0.7} ${y + 10} ${cx - w * 1.15} ${y - 2.5}Z`,
        '#6A2426',
      ) +
      path(
        `M${cx - w} ${y - 1.4}Q${cx} ${y + 2.6} ${cx + w} ${y - 1.4}L${cx + w * 0.8} ${y + 2.8}Q${cx} ${y + 5} ${cx - w * 0.8} ${y + 2.8}Z`,
        '#FFF8EC',
      )
    );
  }
  if (face === 'puzzled')
    return line(`M${cx - w * 0.7} ${y + 1.5}q${w * 0.6} 2.6 ${w * 1.4} -2`, lips, 2.8);
  return line(`M${cx - w} ${y - 0.5}Q${cx} ${y + 7} ${cx + w} ${y - 0.5}`, lips, 2.8);
}

/** A head: neck, ears, face shape, cheeks, nose. Hair comes from the character. */
export function head(o) {
  const {
    cx,
    cy,
    rx = 32,
    ry = 37,
    skin,
    face,
    cheeks = '#E07A5F',
    neck = 13,
    neckTo = cy + 62,
    hairBack = '',
    hairFront = '',
    child = false,
  } = o;
  const [d, f] = lin(
    [
      [0, dark(skin, 0.24)],
      [0.35, skin],
      [0.8, light(skin, 0.24)],
      [1, light(skin, 0.1)],
    ],
    [0, 0.15, 1, 0],
  );
  const jaw = child ? 0.86 : 0.74;
  const shape = `M${cx - rx} ${cy - 6}Q${cx - rx} ${cy - ry} ${cx} ${cy - ry}Q${cx + rx} ${cy - ry} ${cx + rx} ${cy - 6}Q${cx + rx} ${cy + ry * 0.48} ${cx + rx * jaw * 0.62} ${cy + ry * 0.86}Q${cx} ${cy + ry * 1.1} ${cx - rx * jaw * 0.62} ${cy + ry * 0.86}Q${cx - rx} ${cy + ry * 0.48} ${cx - rx} ${cy - 6}Z`;
  const eyeY = cy + (child ? 5 : 2);
  let out = d + hairBack;
  out += rect(
    cx - neck,
    cy + 20,
    neck * 2,
    neckTo - cy - 20,
    dark(skin, 0.2),
    `rx="${neck * 0.6}"`,
  );
  out += clip(
    rect(cx - neck, cy + 20, neck * 2, neckTo - cy - 20, '#000'),
    ell(cx, cy + ry + 1, neck * 1.6, 9, dark(skin, 0.42), 'opacity="0.6"') +
      rect(cx + neck * 0.3, cy + ry, neck * 0.7, 40, skin),
  );
  for (const s of [-1, 1]) {
    out += ell(cx + s * (rx + 1), cy + 4, 6, 9, s < 0 ? dark(skin, 0.24) : skin);
    out += ell(cx + s * (rx + 1.6), cy + 4.6, 2.8, 5, dark(skin, 0.3), 'opacity="0.5"');
  }
  out += path(shape, f);
  out += clip(
    path(shape, '#000'),
    blur(
      4,
      ell(cx - rx * 0.58, cy + 14, 8, 6, cheeks, 'opacity="0.42"') +
        ell(cx + rx * 0.58, cy + 14, 8, 6, cheeks, 'opacity="0.42"'),
    ) +
      blur(
        3,
        path(
          `M${cx - rx - 4} ${cy - ry}H${cx - rx * 0.76}Q${cx - rx * 0.86} ${cy + 20} ${cx - rx * 0.3} ${cy + ry + 6}H${cx - rx - 4}Z`,
          C.shadow,
          'opacity="0.24"',
        ),
      ),
  );
  if (o.beard) out += clip(path(shape, '#000'), blur(1.6, o.beard));
  out += line(
    `M${cx + 1.5} ${eyeY + 3}q4.6 7 ${child ? 1 : 0.4} ${child ? 7 : 9.6}q-3 1.4 -5 -0.6`,
    dark(skin, 0.4),
    2.2,
    'opacity="0.75"',
  );
  out += circle(cx + 2.4, eyeY + 9.4, 2, light(skin, 0.5), 'opacity="0.7"');
  out += eyes(cx, eyeY, { ...o.eyes, face });
  out += mouth(cx, cy + ry * 0.58, face, o.mouth ?? 9.5);
  out += hairFront;
  return out;
}

/** Hair as many strands inside a shape. */
export function strands(shape, colour, lines, w = 2.6) {
  let out = path(shape, dark(colour, 0.25));
  out += clip(
    path(shape, '#000'),
    lines
      .map((d, i) =>
        line(
          d,
          i % 3 === 0 ? light(colour, 0.32) : i % 3 === 1 ? colour : dark(colour, 0.45),
          w,
          'opacity="0.8"',
        ),
      )
      .join(''),
  );
  return out;
}

// ---- Javi -------------------------------------------------------------------------
function javi(face) {
  const skin = '#C98F6B';
  const hair = '#2B211C';
  const polo = '#E3A72F';
  const cx = 122;
  const bag = '#A8733F';
  const curl = (x, y, r) =>
    circle(x, y, r, dark(hair, 0.2)) +
    circle(x + 1, y - 1, r * 0.8, hair) +
    line(
      `M${x - r * 0.4} ${y - r * 0.2}q${r * 0.5} ${-r * 0.6} ${r * 0.9} ${-r * 0.1}q${r * 0.1} ${r * 0.5} ${-r * 0.35} ${r * 0.5}`,
      '#6B4F3E',
      1.8,
      'opacity="0.75"',
    );
  const [db, fb] = lin([
    [0, light(bag, 0.22)],
    [0.5, bag],
    [1, dark(bag, 0.35)],
  ]);
  const envelope = (x, y, w, a, c) =>
    g(
      rect(x, y, w, w * 0.66, c, 'rx="2"') +
        line(
          `M${x + 2} ${y + 2}L${x + w / 2} ${y + w * 0.36}L${x + w - 2} ${y + 2}`,
          C.stoneDark,
          1.6,
        ) +
        rect(x, y + w * 0.6, w, w * 0.06, C.stoneDark, 'opacity="0.4"'),
      `transform="rotate(${a} ${x + w / 2} ${y + w / 3})"`,
    );
  return (
    shoe(98, 488, '#E9E2D6', 44, '#C9BFAE') +
    shoe(150, 488, '#E9E2D6', 44, '#C9BFAE') +
    trousers(cx, 262, 472, '#27365A', { hip: 37, foot: 15 }) +
    // Far arm holds the strap.
    limb('M162 140Q184 176 176 214Q170 232 158 238', polo, 25) +
    torso(cx, 114, 276, polo, { shoulder: 49, waist: 38 }) +
    line('M92 232q14 8 26 2M150 246q-12 8 -20 6', dark(polo, 0.4), 2.4, 'opacity="0.5"') +
    rect(116, 122, 12, 40, light(polo, 0.2), 'rx="3"') +
    circle(122, 136, 2, C.iron) +
    circle(122, 149, 2, C.iron) +
    line('M84 122L184 262', dark(bag, 0.35), 12) +
    line('M85 121L185 261', light(bag, 0.12), 8.5) +
    envelope(144, 218, 40, -9, '#F4E9D0') +
    envelope(170, 220, 38, 8, '#FFFBF1') +
    envelope(158, 214, 36, 2, '#E8D9B8') +
    db +
    path(
      'M136 240Q136 234 142 234H210Q217 234 217 241L214 306Q213 316 203 316H150Q140 316 139 306Z',
      fb,
    ) +
    path('M136 240Q136 234 142 234H210Q217 234 217 241L215 262Q178 284 138 262Z', dark(bag, 0.14)) +
    line('M138 262Q178 284 215 262', dark(bag, 0.5), 2.4) +
    line('M141 238H212', light(bag, 0.5), 2, 'opacity="0.7"') +
    rect(170, 266, 14, 12, '#D9B45A', 'rx="3"') +
    hand(160, 236, skin) +
    // Near arm, up with the letter.
    limb('M82 142Q48 158 38 128', polo, 27) +
    limb('M38 128Q30 108 32 84', skin, 17) +
    g(
      rect(0, 30, 62, 42, '#F8EED8', 'rx="3"') +
        rect(0, 66, 62, 6, C.stoneDark, 'opacity="0.3" rx="3"') +
        line('M3 33L31 54L59 33', C.stoneDark, 2) +
        line('M3 69L24 50M59 69L38 50', C.stoneDark, 1.4, 'opacity="0.6"') +
        circle(31, 55, 6.4, '#B32A35') +
        circle(32.4, 53.6, 2.6, '#DB6B66'),
      'transform="rotate(-15 30 50)"',
    ) +
    ell(33, 78, 11, 12, dark(skin, 0.15)) +
    line('M26 72q8 -5 15 1M25 78q8 -4 16 0M26 84q8 -3 14 0', dark(skin, 0.35), 1.6) +
    path('M100 112Q122 134 144 112L150 124Q136 134 122 132Q108 134 94 124Z', light(polo, 0.28)) +
    head({
      cx,
      cy: 66,
      skin,
      face,
      neckTo: 124,
      hairBack: curl(88, 56, 11) + curl(156, 56, 11),
      hairFront:
        [
          [91, 44, 12],
          [100, 32, 13],
          [114, 25, 14],
          [130, 24, 14],
          [145, 32, 13],
          [154, 44, 12],
          [108, 40, 9],
          [123, 37, 10],
          [138, 40, 9],
          [92, 54, 7],
          [153, 54, 7],
        ]
          .map((c) => curl(...c))
          .join('') +
        line('M152 52L164 42', '#2E5F9E', 3.4) +
        line('M164 42l3 -2.6', '#D9B45A', 3),
      eyes: { gap: 12.6, brow: hair },
    })
  );
}

// ---- Carmen -----------------------------------------------------------------------
function carmen(face) {
  const skin = '#B97F5C';
  const hair = '#3A2A22';
  const jacket = '#F6EFE2';
  const apron = C.terra;
  const cx = 116;
  const [da, fa] = lin(
    [
      [0, dark(apron, 0.3)],
      [0.55, apron],
      [1, light(apron, 0.25)],
    ],
    [0, 0, 1, 0.1],
  );
  const loaf = (x, y, w, a) =>
    g(
      ell(x, y, w, w * 0.36, dark('#C98A45', 0.3)) +
        ell(x + 1, y - 2, w * 0.94, w * 0.3, '#D79A52') +
        ell(x + w * 0.15, y - w * 0.14, w * 0.6, w * 0.12, '#F0C283', 'opacity="0.8"') +
        [-0.5, -0.1, 0.3]
          .map((k) =>
            line(
              `M${x + w * k} ${y - w * 0.22}q${w * 0.12} ${w * 0.12} ${w * 0.2} ${w * 0.3}`,
              '#F6DDB0',
              2.6,
            ),
          )
          .join(''),
      `transform="rotate(${a} ${x} ${y})"`,
    );
  return (
    shoe(94, 488, '#5B6B7A', 42) +
    shoe(142, 488, '#5B6B7A', 42) +
    trousers(cx, 280, 474, '#4A5266', { hip: 40, foot: 16 }) +
    torso(cx, 116, 292, jacket, { shoulder: 53, waist: 46 }) +
    // Hand on the hip.
    limb('M66 146Q38 182 40 206', jacket, 28) +
    limb('M42 212Q50 232 74 240', skin, 19) +
    da +
    path(
      'M84 152Q116 164 148 152L152 214Q176 226 172 262L170 398Q116 414 64 398L60 262Q58 226 80 214Z',
      fa,
    ) +
    line('M88 154Q84 130 94 116M144 154Q148 130 138 116', dark(apron, 0.2), 7) +
    rect(62, 214, 108, 9, dark(apron, 0.28), 'rx="4"') +
    path('M88 284H146V326Q117 338 88 326Z', light(apron, 0.1)) +
    line('M88 284H146V326Q117 338 88 326Z', dark(apron, 0.35), 2.2) +
    line(
      'M78 340q4 30 0 50M156 336q-4 30 2 54M104 352q2 20 -1 44',
      dark(apron, 0.35),
      2.4,
      'opacity="0.55"',
    ) +
    blur(
      1.4,
      ell(126, 250, 16, 8, '#FFF8EA', 'opacity="0.5"') +
        ell(96, 356, 12, 7, '#FFF8EA', 'opacity="0.4"') +
        ell(140, 190, 8, 6, '#FFF8EA', 'opacity="0.45"'),
    ) +
    hand(76, 240, skin, 1.05) +
    // Tray of bread on the other arm.
    limb('M166 146Q196 172 192 206', jacket, 28) +
    limb('M191 212Q182 226 160 226', skin, 19) +
    loaf(150, 200, 30, -6) +
    loaf(196, 200, 28, 8) +
    loaf(174, 190, 30, 2) +
    path('M116 206H228L220 219H124Z', C.wood) +
    rect(114, 203, 116, 6, light(C.wood, 0.35), 'rx="3"') +
    ell(170, 224, 12, 8, skin) +
    path('M98 117Q116 140 134 117L142 128L118 152L90 128Z', dark(jacket, 0.08)) +
    line('M98 118L117 150L135 118', dark(jacket, 0.3), 2) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 130,
      rx: 33,
      ry: 37,
      hairBack:
        circle(118, 22, 20, dark(hair, 0.2)) +
        circle(119, 20, 17, hair) +
        line(
          'M108 18q10 -12 22 -2M108 26q12 -10 23 0M112 32q10 -6 16 -1',
          '#7A5A48',
          2.2,
          'opacity="0.8"',
        ) +
        ell(cx, 62, 38, 36, dark(hair, 0.15)),
      hairFront:
        strands(
          'M80 66Q78 34 116 32Q154 34 152 66Q148 50 132 46Q104 44 90 54Q82 58 80 66Z',
          hair,
          [
            'M82 62Q90 44 116 38',
            'M86 58Q100 40 126 38',
            'M96 50Q116 36 142 44',
            'M130 42Q146 46 151 62',
            'M112 44Q132 38 148 54',
          ],
          2.4,
        ) +
        path('M82 48Q116 26 150 48L148 39Q116 18 84 39Z', C.door) +
        line('M85 43Q116 23 147 43', light(C.door, 0.35), 2) +
        circle(82, 86, 3, C.gold) +
        circle(151, 86, 3, C.gold) +
        line('M150 62q6 10 2 20', hair, 2.4),
      eyes: { gap: 13, brow: hair, lash: true },
      mouth: 11,
    })
  );
}

// ---- Don Tomás ---------------------------------------------------------------------
function tomas(face) {
  const skin = '#D2A07E';
  const cardigan = '#6E7A4A';
  const shirt = '#E9E1CF';
  const cap = '#5B5F66';
  const cx = 112;
  let knit = '';
  for (let i = 0; i < 13; i += 1)
    knit += line(
      `M52 ${150 + i * 13}Q112 ${160 + i * 13} 172 ${150 + i * 13}`,
      dark(cardigan, 0.35),
      1.6,
      'opacity="0.35"',
    );
  let check = '';
  for (let i = 0; i < 6; i += 1)
    check += line(
      `M${94 + i * 8} 128V300M86 ${140 + i * 22}H140`,
      '#8B5E3C',
      1.6,
      'opacity="0.45"',
    );
  const [dc, fc] = lin(
    [
      [0, dark(cap, 0.3)],
      [0.6, cap],
      [1, light(cap, 0.3)],
    ],
    [0, 0, 1, 0],
  );
  return (
    line('M194 236L200 486', dark(C.wood, 0.4), 9) +
    line('M195 236L201 484', light(C.wood, 0.2), 5) +
    shoe(88, 488, '#6B4226', 46, '#3A2417') +
    shoe(140, 488, '#6B4226', 46, '#3A2417') +
    trousers(cx, 300, 472, '#75736F', { hip: 46, foot: 17 }) +
    torso(cx, 126, 308, cardigan, { shoulder: 57, waist: 54, chest: 61 }) +
    clip(path(torsoShape(cx, 126, 308, { shoulder: 57, waist: 54, chest: 61 }), '#000'), knit) +
    path('M96 126L112 262L130 126Z', shirt) +
    clip(path('M96 126L112 262L130 126Z', '#000'), check) +
    line('M95 126L111 264V312M131 126L113 264', dark(cardigan, 0.3), 5) +
    [276, 292].map((y) => circle(118, y, 3, C.wood)).join('') +
    line('M70 270h26M134 270h22', dark(cardigan, 0.4), 3) +
    // Glasses in the pocket.
    line('M134 188h22', dark(cardigan, 0.4), 3) +
    circle(141, 183, 5.4, 'none', 'stroke="#4A4037" stroke-width="1.8"') +
    circle(151, 183, 5.4, 'none', 'stroke="#4A4037" stroke-width="1.8"') +
    limb('M58 158Q38 200 48 238Q54 258 74 262', cardigan, 30) +
    hand(78, 262, skin, 1.1) +
    limb('M166 158Q192 190 190 226', cardigan, 30) +
    path(
      'M178 238Q180 226 196 226Q212 226 214 238',
      'none',
      `stroke="${light(C.wood, 0.1)}" stroke-width="9" stroke-linecap="round"`,
    ) +
    hand(194, 236, skin, 1.15) +
    path('M94 122Q112 140 132 122L136 134L113 148L90 134Z', light(shirt, 0.4)) +
    head({
      cx,
      cy: 80,
      skin,
      face,
      neckTo: 132,
      rx: 34,
      ry: 38,
      neck: 14,
      cheeks: '#D9695A',
      hairBack: ell(80, 82, 8, 15, '#ECE8E0') + ell(145, 82, 8, 15, '#FAF7F0'),
      hairFront:
        path('M94 104Q103 95 112 101Q121 95 131 104Q121 105 112 104Q103 105 94 104Z', '#ECE8E0') +
        line('M98 103q7 -5 13 -1M115 102q7 -4 12 1', '#C9C3B8', 1.4) +
        dc +
        path('M74 62Q74 32 112 30Q152 32 150 60Q130 50 104 54Q84 56 74 62Z', fc) +
        path('M70 66Q84 52 116 52Q142 52 152 60Q132 60 112 63Q88 66 70 66Z', dark(cap, 0.32)) +
        line('M82 46Q104 34 138 42M88 52Q112 42 146 52', light(cap, 0.35), 1.8, 'opacity="0.5"') +
        circle(114, 31, 3, light(cap, 0.1)),
      eyes: { gap: 13, brow: '#DAD5CB', old: true },
      mouth: 9,
    }) +
    line('M94 96q-4 6 -2 12M130 96q4 6 2 12', '#9A6E54', 1.5, 'opacity="0.55"')
  );
}

// ---- Doña Pilar --------------------------------------------------------------------
function pilar(face) {
  const skin = '#D9AE90';
  const blazer = C.indigo;
  const hair = '#B9A68A';
  const scarf = '#B5673C';
  const cx = 114;
  return (
    shoe(96, 488, '#3A2C2A', 40, '#241A18') +
    shoe(140, 488, '#3A2C2A', 40, '#241A18') +
    trousers(cx, 280, 474, '#363B4A', { hip: 38, foot: 15 }) +
    // Folder under the arm.
    g(
      rect(154, 178, 52, 74, dark(C.stone, 0.25), 'rx="4"') +
        rect(150, 176, 52, 74, C.stone, 'rx="4"') +
        rect(156, 172, 44, 6, '#FFFBF1') +
        rect(162, 196, 28, 4, C.stoneDark) +
        rect(162, 206, 20, 4, C.stoneDark),
      'transform="rotate(8 178 214)"',
    ) +
    torso(cx, 112, 302, blazer, { shoulder: 54, waist: 44, chest: 48 }) +
    path('M96 114L114 226L134 114Z', '#F3EBDC') +
    line('M114 150V222', '#CFC4AF', 1.6) +
    path('M92 112L82 128L92 150L84 156L113 232L114 300H108L100 220Z', dark(blazer, 0.22)) +
    path('M136 112L147 128L137 150L146 156L115 232L116 300H120L130 220Z', light(blazer, 0.18)) +
    circle(118, 246, 3.2, C.gold) +
    circle(118, 270, 3.2, C.gold) +
    line('M72 262h24M136 262h22', dark(blazer, 0.4), 3) +
    g(
      circle(0, 0, 4.6, C.gold) +
        [0, 45, 90, 135, 180, 225, 270, 315]
          .map(
            (a) =>
              `<path d="M0 -6.2V-9" stroke="${C.gold}" stroke-width="2" transform="rotate(${a})"/>`,
          )
          .join(''),
      'transform="translate(148 168)"',
    ) +
    limb('M164 142Q184 184 178 220Q172 240 158 246', blazer, 27) +
    hand(156, 246, skin) +
    // Open hand.
    limb('M64 142Q40 178 42 214', blazer, 27) +
    limb('M42 222Q34 236 22 236', skin, 15) +
    ell(18, 232, 10, 8, skin) +
    line('M14 228L4 220M12 231L1 227M12 235L2 236M20 226L17 215', skin, 4.6) +
    path('M88 114Q114 140 142 112L146 126Q132 146 114 146Q96 146 84 128Z', scarf) +
    [96, 108, 120, 132].map((x, i) => circle(x, 130 + (i % 2) * 6, 2.6, '#F0D9A8')).join('') +
    path('M104 142L98 178L112 172L116 144Z', dark(scarf, 0.12)) +
    path('M112 144L122 176L132 166L122 142Z', scarf) +
    head({
      cx,
      cy: 66,
      skin,
      face,
      neckTo: 122,
      rx: 31,
      ry: 37,
      hairBack: path(
        'M76 66Q72 22 114 22Q158 22 154 66Q156 90 148 98Q114 106 80 98Q72 88 76 66Z',
        dark(hair, 0.28),
      ),
      hairFront:
        strands(
          'M80 98Q70 80 76 56Q82 24 114 23Q150 24 153 58Q157 82 149 98Q143 90 145 70Q144 54 128 46Q104 46 90 56Q84 66 86 82Q86 92 80 98Z',
          hair,
          [
            'M80 92Q74 60 98 36',
            'M84 88Q80 60 108 34',
            'M88 60Q104 40 132 32',
            'M96 52Q120 40 146 52',
            'M116 34Q146 38 149 74',
            'M126 30Q154 46 148 92',
            'M104 48Q126 42 144 62',
          ],
          3,
        ) + line('M84 76Q82 104 98 122M145 76Q148 104 132 122', C.gold, 1.3, 'opacity="0.9"'),
      eyes: { gap: 12.4, brow: dark(hair, 0.35), glasses: '#5B4636', iris: '#4B6272' },
      mouth: 8.5,
    })
  );
}

// ---- Paco (the market seller) ---------------------------------------------------------
function paco(face) {
  const skin = '#C48A66';
  const shirt = '#8FB0C9';
  const apron = '#4E6B3C';
  const cx = 115;
  const beard = '#5A4334';
  const [da, fa] = lin(
    [
      [0, dark(apron, 0.35)],
      [0.55, apron],
      [1, light(apron, 0.22)],
    ],
    [0, 0, 1, 0],
  );
  let stripes = '';
  for (let i = 0; i < 9; i += 1)
    stripes += line(
      `M${64 + i * 13} 114Q${62 + i * 13} 200 ${66 + i * 12} 300`,
      '#F3F6F8',
      3,
      'opacity="0.55"',
    );
  const orange = (x, y, r) =>
    circle(x, y, r, '#D9772B') +
    circle(x + r * 0.2, y - r * 0.2, r * 0.75, '#F09A3E') +
    circle(x + r * 0.35, y - r * 0.4, r * 0.22, '#FFE0A8');
  return (
    shoe(90, 488, '#4A3A2E', 46, '#2B211C') +
    shoe(144, 488, '#4A3A2E', 46, '#2B211C') +
    trousers(cx, 288, 474, '#4C5A73', { hip: 46, foot: 17 }) +
    torso(cx, 116, 300, shirt, { shoulder: 58, waist: 54, chest: 60 }) +
    clip(path(torsoShape(cx, 116, 300, { shoulder: 58, waist: 54, chest: 60 }), '#000'), stripes) +
    da +
    path(
      'M84 160Q115 170 146 160L152 222Q174 232 170 268L168 392Q115 406 62 392L60 268Q56 232 78 222Z',
      fa,
    ) +
    line('M88 162Q84 134 96 116M142 162Q146 134 134 116', dark(apron, 0.25), 6) +
    rect(60, 222, 110, 8, dark(apron, 0.35), 'rx="4"') +
    path('M84 288H146V334Q115 344 84 334Z', light(apron, 0.1)) +
    line('M84 288H146V334Q115 344 84 334ZM115 290V338', dark(apron, 0.4), 2.2) +
    limb('M60 150Q34 186 42 214', shirt, 31) +
    limb('M43 220Q52 244 76 246', skin, 20) +
    hand(80, 246, skin, 1.15) +
    limb('M170 150Q202 168 198 138', shirt, 31) +
    limb('M198 132Q200 112 194 96', skin, 19) +
    orange(192, 72, 17) +
    line('M192 56q3 -5 8 -5', C.oliveDark, 3) +
    ell(194, 88, 13, 9, skin) +
    line('M182 84q-3 -8 1 -13M204 84q5 -6 3 -13', skin, 6) +
    path('M94 114Q115 136 136 114L142 124L117 146L88 126Z', light(shirt, 0.45)) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 126,
      rx: 34,
      ry: 37,
      neck: 15,
      hairBack: ell(cx, 58, 36, 30, '#4A372B'),
      beard: path(
        `M78 72Q84 92 98 88Q115 80 132 88Q146 92 152 72V120H78Z`,
        beard,
        'opacity="0.92"',
      ),
      hairFront: strands(
        'M80 62Q76 30 116 30Q154 30 151 62Q146 48 128 48Q104 52 88 50Q82 54 80 62Z',
        '#5A4334',
        [
          'M84 54Q96 36 120 34',
          'M92 50Q110 36 136 38',
          'M110 48Q130 38 148 54',
          'M126 46Q144 44 150 60',
        ],
        2.6,
      ),
      eyes: { gap: 13, brow: '#4A372B' },
      mouth: 10,
    })
  );
}

// ---- Lucía ---------------------------------------------------------------------------
function lucia(face) {
  const skin = '#C68E6A';
  const hair = '#4A3226';
  const top = C.geranium;
  const pack = '#F2C14E';
  const cx = 86;
  let stripes = '';
  for (let i = 0; i < 6; i += 1)
    stripes += rect(60, 132 + i * 15, 54, 6, C.indigo, 'opacity="0.8"');
  const ball = (x, y, r) => {
    const [d, f] = lin(
      [
        [0, '#FFFFFF'],
        [1, '#B9C3D6'],
      ],
      [0.7, 0, 0.2, 1],
    );
    let out = d + circle(x, y, r, f);
    const pent = (px, py, s) =>
      path(
        Array.from(
          { length: 5 },
          (_, i) =>
            `${i ? 'L' : 'M'}${px + Math.sin((i * 2 * Math.PI) / 5) * s} ${py - Math.cos((i * 2 * Math.PI) / 5) * s}`,
        ).join('') + 'Z',
        C.iron,
      );
    out += clip(
      circle(x, y, r, '#000'),
      pent(x, y, r * 0.34) +
        pent(x - r * 0.85, y - r * 0.35, r * 0.3) +
        pent(x + r * 0.85, y - r * 0.35, r * 0.3) +
        pent(x - r * 0.5, y + r * 0.85, r * 0.3) +
        pent(x + r * 0.5, y + r * 0.85, r * 0.3) +
        line(
          `M${x} ${y - r * 0.34}V${y - r}M${x - r * 0.3} ${y - r * 0.1}L${x - r * 0.7} ${y - r * 0.3}M${x + r * 0.3} ${y - r * 0.1}L${x + r * 0.7} ${y - r * 0.3}M${x - r * 0.2} ${y + r * 0.3}L${x - r * 0.4} ${y + r * 0.7}M${x + r * 0.2} ${y + r * 0.3}L${x + r * 0.4} ${y + r * 0.7}`,
          C.iron,
          1.6,
        ),
    );
    return out;
  };
  return (
    // Backpack behind.
    rect(44, 116, 84, 104, dark(pack, 0.22), 'rx="24"') +
    rect(48, 114, 80, 100, pack, 'rx="24"') +
    ball(140, 336, 23) +
    shoe(68, 358, '#EFE8DC', 38, '#B9C3D6') +
    limb('M72 226Q70 280 68 336', '#2F3E6B', 25) +
    limb('M102 226Q124 258 134 300', '#2F3E6B', 25) +
    g(shoe(136, 318, '#EFE8DC', 38, '#B9C3D6'), 'transform="rotate(8 136 310)"') +
    line('M58 341q-8 4 -6 10M60 343q-4 8 2 12', '#FFFFFF', 1.8) +
    g(
      rect(-9, -4, 18, 8, '#EBC9A0', 'rx="3"') + rect(-3, -3, 6, 6, '#D9AE80'),
      'transform="translate(117 262) rotate(40)"',
    ) +
    torso(cx, 116, 234, '#FFF8EC', { shoulder: 36, waist: 31 }) +
    clip(path('M56 116H118V236H56Z', '#000'), stripes) +
    path('M70 116Q50 122 48 142L50 236H72Q78 180 76 118Z', dark(top, 0.12)) +
    path('M100 116Q122 122 125 142L122 236H100Q94 180 96 118Z', light(top, 0.08)) +
    line('M76 118Q79 180 72 236M96 118Q94 180 100 236', '#FFF3E0', 2.4) +
    line('M52 226h20M101 226h20', dark(top, 0.4), 4) +
    line('M62 118Q60 160 62 196M112 118Q114 160 112 196', dark(pack, 0.1), 7) +
    limb('M53 138Q34 162 42 186Q48 196 60 186', top, 21) +
    hand(63, 184, skin, 0.82) +
    limb('M121 138Q146 130 152 102', top, 21) +
    hand(153, 91, skin, 0.86) +
    line('M147 84l-3 -9M152 81l0 -10M158 83l4 -9', skin, 4.4) +
    path('M72 114Q86 130 102 114L106 124Q88 138 68 124Z', dark(top, 0.2)) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 120,
      rx: 32,
      ry: 34,
      neck: 10,
      child: true,
      hairBack:
        strands(
          'M96 30Q124 -4 150 18Q164 38 150 66Q148 44 134 38Q116 34 104 44Z',
          hair,
          [
            'M100 34Q126 6 148 26',
            'M106 38Q130 16 152 40',
            'M112 40Q136 26 154 54',
            'M118 30Q144 14 158 40',
          ],
          3.2,
        ) +
        circle(103, 34, 7, C.geranium) +
        ell(cx, 62, 36, 34, dark(hair, 0.15)),
      hairFront: strands(
        'M51 70Q46 32 86 30Q124 30 121 70Q117 52 104 46Q88 58 66 54Q56 58 51 70Z',
        hair,
        [
          'M54 64Q60 40 84 35',
          'M58 58Q70 40 98 34',
          'M68 54Q86 48 100 38',
          'M80 54Q96 48 106 40',
          'M100 40Q116 44 120 64',
          'M94 36Q112 38 118 54',
        ],
        2.8,
      ),
      eyes: { gap: 13, brow: hair, lash: false, iris: '#4A2F1E' },
      mouth: 9.5,
    }) +
    circle(70, 82, 1, '#9A5F42') +
    circle(75, 84, 1, '#9A5F42') +
    circle(97, 84, 1, '#9A5F42') +
    circle(102, 82, 1, '#9A5F42')
  );
}

// ---- Inés (La Galería del Tiempo) -----------------------------------------------------
function ines(face) {
  const skin = '#8E5E43';
  const over = '#6B4C7A';
  const hair = '#1E1A1A';
  const cx = 112;
  const curl = (x, y, r) =>
    circle(x, y, r, hair) +
    line(
      `M${x - r * 0.5} ${y}q${r * 0.5} ${-r * 0.9} ${r} ${-r * 0.1}`,
      '#5A4640',
      1.8,
      'opacity="0.8"',
    );
  return (
    shoe(92, 488, '#F6EFE2', 42) +
    shoe(140, 488, '#F6EFE2', 42) +
    trousers(cx, 268, 474, '#3A3D45', { hip: 40, foot: 21 }) +
    limb('M158 144Q186 158 206 140', over, 25) +
    limb('M208 138L218 116', skin, 14) +
    ell(219, 108, 8, 10, skin) +
    line('M214 102l-4 -9M219 99l0 -10M224 101l4 -9', skin, 4) +
    torso(cx, 114, 280, '#FBF6EA', { shoulder: 47, waist: 38 }) +
    path('M92 114Q64 118 62 142L70 292H92Q102 200 98 116Z', dark(over, 0.12)) +
    path('M132 114Q160 118 162 142L156 292H134Q124 200 126 116Z', light(over, 0.14)) +
    line('M96 116Q102 200 92 290M128 116Q124 200 134 290', dark(over, 0.4), 2.4) +
    line('M98 116L112 206L126 116', C.door, 4) +
    rect(101, 204, 22, 30, '#FFFBF1', 'rx="3"') +
    rect(105, 209, 14, 10, C.shade) +
    rect(105, 223, 14, 3, C.stoneDark) +
    line('M70 122Q80 200 60 262', '#D9C7A2', 7) +
    path('M26 258H86L82 330Q56 340 30 330Z', '#E4D5B4') +
    path('M26 258H48L46 334L30 330Z', '#C4B38E') +
    line('M28 266H84', '#B7A47C', 2) +
    circle(60, 298, 10, 'none', `stroke="${C.door}" stroke-width="3"`) +
    limb('M66 144Q46 190 60 226', over, 25) +
    limb('M61 230Q66 244 70 250', skin, 15) +
    hand(70, 254, skin, 0.95) +
    head({
      cx,
      cy: 68,
      skin,
      face,
      neckTo: 122,
      rx: 30,
      ry: 36,
      cheeks: '#C4553F',
      hairBack: [
        [80, 60, 14],
        [146, 60, 14],
        [80, 78, 11],
        [146, 78, 11],
      ]
        .map((c) => curl(...c))
        .join(''),
      hairFront: [
        [84, 44, 14],
        [94, 31, 14],
        [110, 25, 15],
        [127, 27, 14],
        [140, 40, 14],
        [100, 42, 9],
        [115, 39, 10],
        [130, 44, 8],
        [80, 54, 9],
        [146, 54, 9],
      ]
        .map((c) => curl(...c))
        .join(''),
      eyes: { gap: 12, brow: hair, lash: true },
      mouth: 10,
    })
  );
}

const CAST = { javi, carmen, tomas, pilar, paco, ines, lucia };

export const characterArt = Object.entries(CAST).flatMap(([name, draw]) => {
  const [w, h] = name === 'lucia' ? [180, 360] : [230, 490];
  return FACES.map((face) => ({
    file: `art/zone1/ch_${name}_${face}.webp`,
    width: w,
    height: h,
    scale: 2,
    style: 'figure',
    draw: () => svg(w, h, draw(face)),
  }));
});

/** One person as a drawing, for word pictures. Same frame as the scene sprite. */
export const person = (name, face = 'rest') => CAST[name](face);
