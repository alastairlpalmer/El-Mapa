/**
 * The people of El Camino, and Txuri the dog.
 * Frame: 230 × 490 for people, 230 × 170 for Txuri. The feet touch the bottom edge.
 */
import { C, circle, clip, dark, ell, g, light, lin, line, path, rect, rng, svg } from '../lib.mjs';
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

/** El Camino (art bible 4.7). */
export const Z2 = {
  moss: '#5E8C4A',
  mist: '#C9D6D3',
  granite: '#8C8F94',
  shell: '#F2E6C9',
  red: '#A63A2B',
  blue: '#2B4C8C',
  leaf: '#D9A520',
};

/** The scallop shell of the pilgrims. (x, y) is its hinge, at the top. */
export function scallop(x, y, s, { cross = false } = {}) {
  const rib = (a) => {
    const t = (a * Math.PI) / 180;
    return `M${x} ${y}L${(x + Math.sin(t) * s).toFixed(1)} ${(y + Math.cos(t) * s).toFixed(1)}`;
  };
  const edge = [-62, -44, -26, -9, 9, 26, 44, 62]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      const m = ((a + 9) * Math.PI) / 180;
      const p = `${(x + Math.sin(t) * s).toFixed(1)} ${(y + Math.cos(t) * s).toFixed(1)}`;
      const q = `${(x + Math.sin(m) * s * 1.12).toFixed(1)} ${(y + Math.cos(m) * s * 1.12).toFixed(1)}`;
      return [p, q];
    })
    .reduce((d, [p], i, all) => d + (i ? `Q${all[i - 1][1]} ${p}` : `L${p}`), `M${x} ${y}`);
  return (
    path(
      `${edge}Z`,
      dark(Z2.shell, 0.4),
      `transform="translate(${s * 0.05} ${s * 0.07})" opacity="0.7"`,
    ) +
    path(`${edge}Z`, Z2.shell) +
    line([-44, -26, -9, 9, 26, 44].map(rib).join(''), '#C39B6A', Math.max(1.2, s * 0.05)) +
    path(
      `M${x - s * 0.3} ${y - s * 0.08}H${x + s * 0.3}L${x + s * 0.16} ${y + s * 0.18}H${x - s * 0.16}Z`,
      light(Z2.shell, 0.4),
    ) +
    (cross
      ? line(
          `M${x} ${y + s * 0.3}V${y + s * 0.86}M${x - s * 0.2} ${y + s * 0.46}H${x + s * 0.2}`,
          Z2.red,
          s * 0.1,
        )
      : '')
  );
}

const boot = (x, colour) =>
  path(`M${x - 17} 452H${x + 13}V476H${x - 17}Z`, dark(colour, 0.2)) +
  rect(x - 19, 447, 34, 9, light(colour, 0.35), 'rx="4"') +
  shoe(x, 488, colour, 48, '#3A2A20') +
  line(`M${x - 6} 464h14M${x - 5} 471h15`, '#E9D9B4', 2.2);

// ---- Iker -------------------------------------------------------------------------
function iker(face) {
  const skin = '#D3A07B';
  const jacket = '#2F6F9A';
  const pack = Z2.red;
  const hair = '#3A261B';
  const cx = 112;
  const [dp, fp] = lin(
    [
      [0, dark(pack, 0.35)],
      [0.6, pack],
      [1, light(pack, 0.25)],
    ],
    [0, 0, 1, 0],
  );
  return (
    dp +
    // Backpack with the sleeping mat, the pocket and the shell.
    rect(92, 84, 112, 26, dark('#6F8F5A', 0.12), 'rx="13"') +
    rect(94, 85, 104, 13, light('#6F8F5A', 0.2), 'rx="7"') +
    circle(194, 97, 11, light('#6F8F5A', 0.35)) +
    line('M194 90a7 7 0 1 1 -6 8a4 4 0 0 1 7 -1', dark('#6F8F5A', 0.3), 2.2) +
    rect(96, 106, 110, 172, fp, 'rx="24"') +
    line('M118 84V112M180 84V112', '#3B2A26', 6) +
    rect(168, 184, 44, 72, light(pack, 0.08), 'rx="11"') +
    line('M170 200H210', dark(pack, 0.5), 3) +
    rect(204, 150, 16, 54, '#7FB3C9', 'rx="6"') +
    rect(204, 146, 16, 11, C.iron, 'rx="3"') +
    scallop(190, 126, 28) +
    boot(88, '#8A5A36') +
    boot(140, '#8A5A36') +
    trousers(cx, 270, 454, '#5A5347', { hip: 40, foot: 15 }) +
    rect(70, 338, 24, 34, dark('#5A5347', 0.14), 'rx="4"') +
    line('M70 347h24', dark('#5A5347', 0.45), 2.4) +
    // Near arm by the strap.
    torso(cx, 114, 284, jacket, { shoulder: 51, waist: 41 }) +
    line('M112 124V284', dark(jacket, 0.4), 3) +
    path('M62 236Q112 250 162 236V250Q112 264 62 250Z', '#3B2A26') +
    rect(103, 238, 18, 16, C.iron, 'rx="3"') +
    line('M80 116Q74 170 72 238M144 116Q152 170 152 238', dark(pack, 0.35), 12) +
    line('M79 118Q73 170 71 236M143 118Q151 170 151 236', light(pack, 0.12), 6) +
    limb('M162 144Q186 176 172 208Q164 222 152 200', jacket, 26) +
    hand(151, 194, skin) +
    // The other hand on the walking stick.
    line('M26 150Q30 320 24 486', dark(C.wood, 0.4), 10) +
    line('M27 152Q31 320 26 484', light(C.wood, 0.3), 5) +
    line('M22 160q8 5 10 0M22 168q8 5 10 0M22 176q8 5 10 0', Z2.red, 2.6) +
    limb('M62 146Q38 186 40 214', jacket, 27) +
    limb('M40 216Q38 228 32 236', skin, 16) +
    hand(28, 240, skin, 1.05) +
    path('M86 112Q112 134 138 112L146 128Q128 144 112 142Q96 144 78 128Z', light(jacket, 0.2)) +
    path('M92 114Q112 134 132 114L134 124Q112 140 90 124Z', '#E9B949') +
    head({
      cx,
      cy: 68,
      skin,
      face,
      neckTo: 124,
      rx: 31,
      ry: 36,
      beard: path('M80 76Q90 92 102 88Q112 82 124 88Q136 92 146 76V120H78Z', hair, 'opacity="0.3"'),
      hairBack: ell(cx, 56, 34, 30, dark(hair, 0.2)),
      hairFront: strands(
        'M78 64Q70 30 96 24Q104 12 122 20Q148 18 148 46Q150 56 146 66Q142 50 132 44Q124 52 108 46Q98 54 86 50Q80 54 78 64Z',
        hair,
        [
          'M80 58Q86 34 112 24',
          'M86 50Q96 30 122 22',
          'M98 50Q108 32 138 26',
          'M108 46Q124 28 146 42',
          'M124 48Q138 38 147 58',
          'M92 40Q104 22 126 20',
        ],
        3.2,
      ),
      eyes: { gap: 12.6, brow: hair, iris: '#4E6A3E' },
      mouth: 10,
    })
  );
}

// ---- Maite -------------------------------------------------------------------------
function maite(face) {
  const skin = '#CF9C7C';
  const wool = '#8E99A3';
  const hair = '#6E5A50';
  const apron = Z2.moss;
  const cx = 114;
  const r = rng('maite');
  const [da, fa] = lin(
    [
      [0, dark(apron, 0.34)],
      [0.6, apron],
      [1, light(apron, 0.22)],
    ],
    [0, 0, 1, 0],
  );
  const size = { shoulder: 53, waist: 48, chest: 53 };
  let knit = '';
  for (let i = 0; i < 9; i += 1)
    knit += line(
      `M${66 + i * 12} 116Q${64 + i * 12} 200 ${66 + i * 12} 304`,
      i % 2 ? light(wool, 0.4) : dark(wool, 0.35),
      2.4,
      `stroke-dasharray="5 4" opacity="${(0.4 + r() * 0.2).toFixed(2)}"`,
    );
  return (
    shoe(94, 488, '#6A3F30', 42, '#2E1E18') +
    shoe(142, 488, '#6A3F30', 42, '#2E1E18') +
    trousers(cx, 280, 474, '#3E4860', { hip: 42, foot: 16 }) +
    torso(cx, 116, 300, wool, size) +
    clip(path(torsoShape(cx, 116, 300, size), '#000'), knit) +
    da +
    path('M66 224H164Q172 290 168 378Q115 394 62 378Q58 290 66 224Z', fa) +
    rect(62, 220, 106, 11, dark(apron, 0.3), 'rx="5"') +
    line('M80 262h40v44h-40Z', dark(apron, 0.4), 2.4) +
    line(
      'M76 330q4 24 0 44M150 300q-4 40 2 72M112 330q2 20 0 50',
      dark(apron, 0.4),
      2.2,
      'opacity="0.5"',
    ) +
    // The keys of the hostel.
    circle(152, 246, 9, 'none', `stroke="${C.gold}" stroke-width="3"`) +
    line('M149 254L142 286M154 255L156 290M158 252L168 280', '#B98A2C', 4) +
    line('M142 284l6 2M156 288h6M167 278l5 -3', '#B98A2C', 3.4) +
    // The pilgrim passport with stamps, and the stamp.
    limb('M168 146Q194 184 174 212Q162 224 148 220', wool, 28) +
    g(
      rect(82, 176, 78, 52, dark(Z2.shell, 0.3), 'rx="3"') +
        rect(80, 173, 78, 52, '#FFF8E6', 'rx="3"') +
        line('M106 173V225M132 173V225', '#D8C49A', 2) +
        circle(93, 190, 8, 'none', `stroke="${Z2.blue}" stroke-width="2.6"`) +
        circle(119, 206, 8, 'none', `stroke="${Z2.red}" stroke-width="2.6"`) +
        circle(119, 206, 3, Z2.red) +
        rect(138, 182, 14, 12, 'none', `stroke="${Z2.moss}" stroke-width="2.6"`) +
        scallop(145, 202, 11),
      'transform="rotate(-6 118 200)"',
    ) +
    hand(148, 220, skin) +
    limb('M62 146Q26 170 34 128', wool, 28) +
    limb('M34 124Q34 112 40 102', skin, 17) +
    rect(28, 70, 26, 16, C.wood, 'rx="4"') +
    circle(41, 62, 10, light(C.wood, 0.18)) +
    circle(44, 59, 3.4, light(C.wood, 0.55)) +
    rect(27, 84, 28, 5, Z2.red, 'rx="2"') +
    ell(41, 78, 12, 10, skin) +
    line('M31 74q10 -5 20 0M31 80q10 -4 20 0', dark(skin, 0.35), 1.6) +
    path('M90 110Q114 126 138 110L142 126Q128 140 114 140Q100 140 86 126Z', light(wool, 0.22), '') +
    line('M90 120Q114 138 138 120', dark(wool, 0.3), 2, 'opacity="0.6"') +
    head({
      cx,
      cy: 68,
      skin,
      face,
      neckTo: 122,
      rx: 32,
      ry: 36,
      hairBack: path(
        'M74 70Q70 24 114 22Q160 24 156 70Q156 88 146 92Q114 100 82 92Q72 88 74 70Z',
        dark(hair, 0.3),
      ),
      hairFront: strands(
        'M82 92Q68 84 74 56Q80 24 114 22Q152 24 155 56Q160 84 148 92Q142 84 144 66Q142 50 124 42Q110 54 90 54Q84 62 86 76Q88 86 82 92Z',
        hair,
        [
          'M80 86Q74 56 100 32',
          'M84 78Q82 52 112 28',
          'M90 54Q108 48 122 32',
          'M124 42Q146 46 150 80',
          'M118 30Q148 34 152 66',
          'M128 38Q148 52 147 90',
          'M96 50Q114 42 126 30',
        ],
        3,
      ),
      eyes: { gap: 12.8, brow: dark(hair, 0.3), lash: true, old: true, iris: '#5A4632' },
      mouth: 10.5,
    }) +
    line('M112 26Q104 30 98 40M124 25Q134 30 140 38', '#CFC6BE', 2.6, 'opacity="0.8"')
  );
}

// ---- Andrés -------------------------------------------------------------------------
function andres(face) {
  const skin = '#B97C58';
  const shirt = '#E8DFC8';
  const vest = '#6B5138';
  const cx = 116;
  const straw = '#E3BE68';
  const size = { shoulder: 56, waist: 52, chest: 59 };
  let check = '';
  for (let i = 0; i < 12; i += 1)
    check += line(
      `M${58 + i * 11} 110V310M50 ${124 + i * 17}H182`,
      i % 2 ? Z2.blue : Z2.red,
      2.4,
      'opacity="0.32"',
    );
  const [ds, fs] = lin(
    [
      [0, dark(straw, 0.34)],
      [0.6, straw],
      [1, light(straw, 0.4)],
    ],
    [0, 0, 1, 0],
  );
  return (
    // The hay fork.
    line('M206 118L196 486', dark(C.wood, 0.35), 9) +
    line('M207 120L197 484', light(C.wood, 0.3), 4.4) +
    line('M208 118Q184 108 186 54M208 118Q232 108 226 56M208 118V48', '#59524A', 5) +
    line('M209 112V52', '#B9B2A4', 1.8) +
    shoe(90, 488, '#5B3C28', 50, '#2B1B14') +
    shoe(144, 488, '#5B3C28', 50, '#2B1B14') +
    trousers(cx, 290, 472, '#4C5C52', { hip: 47, foot: 18 }) +
    rect(70, 366, 26, 30, '#66796B', 'rx="3"') +
    line('M70 366h26v30h-26Z', '#33423A', 1.8, 'stroke-dasharray="4 3"') +
    torso(cx, 116, 304, shirt, size) +
    clip(path(torsoShape(cx, 116, 304, size), '#000'), check) +
    path('M96 116Q66 118 62 146L62 302Q84 310 104 306Q112 210 98 116Z', dark(vest, 0.14)) +
    path('M136 116Q166 118 170 146L170 300Q148 310 128 306Q120 210 134 116Z', light(vest, 0.1)) +
    line('M98 118Q111 210 104 304M134 118Q121 210 128 304', dark(vest, 0.45), 2.6) +
    [200, 228, 256, 284].map((y) => circle(107, y, 3, '#D9B45A')).join('') +
    line('M72 236h20M142 236h20', dark(vest, 0.45), 3) +
    path('M146 236q4 -22 14 -22q-4 10 2 22Z', Z2.red) +
    limb('M60 150Q34 190 42 222', shirt, 31) +
    limb('M43 226Q52 246 72 250', skin, 19) +
    hand(76, 250, skin, 1.15) +
    limb('M172 150Q198 184 198 206', shirt, 31) +
    limb('M198 208Q202 220 202 230', skin, 19) +
    hand(202, 236, skin, 1.2) +
    line('M193 232h16M193 238h17M194 244h15', dark(skin, 0.38), 1.7) +
    // Neckerchief.
    path('M92 114Q116 138 140 114L145 128Q132 142 118 142L112 160L104 142Q94 138 87 128Z', Z2.red) +
    [100, 114, 128].map((x, i) => circle(x, 131 + (i % 2) * 5, 2, '#F6E3B8')).join('') +
    head({
      cx,
      cy: 78,
      skin,
      face,
      neckTo: 126,
      rx: 33,
      ry: 36,
      neck: 15,
      cheeks: '#C24E36',
      hairBack: ell(84, 80, 7, 14, '#A8A096') + ell(149, 80, 7, 14, '#CFC8BC'),
      hairFront:
        path(
          'M93 100Q104 90 116 97Q128 90 140 100Q146 106 138 107Q126 103 116 102Q106 103 95 107Q87 106 93 100Z',
          '#8F877C',
        ) +
        line('M96 102q9 -7 17 -2M119 100q9 -6 18 2', '#D6D0C4', 1.6) +
        ds +
        path('M82 54Q80 14 104 14Q116 20 130 13Q154 14 150 54Z', fs) +
        path('M81 44Q116 58 151 44L151 56Q116 68 81 56Z', '#7A3B2A') +
        ell(117, 57, 66, 12, dark(straw, 0.2)) +
        path('M51 56Q80 40 117 44Q156 40 183 56Q150 62 117 61Q82 62 51 56Z', fs) +
        path('M84 52Q116 60 150 52L150 45Q116 56 82 45Z', '#8A4030') +
        line(
          'M58 55Q88 46 117 48M70 58Q96 51 130 52M118 48Q150 46 176 55M92 24Q106 36 112 42M140 22Q134 34 122 42',
          dark(straw, 0.35),
          1.6,
          'opacity="0.6"',
        ),
      eyes: { gap: 12.8, brow: '#A09789', old: true },
      mouth: 9,
    })
  );
}

// ---- Elena ---------------------------------------------------------------------------
function elena(face) {
  const skin = '#E0B394';
  const coat = '#F7F4EC';
  const hair = '#7E3D22';
  const top = '#3E8C7C';
  const cx = 114;
  const size = { shoulder: 49, waist: 42, chest: 48 };
  const shade = '#AEBBD0';
  return (
    shoe(97, 488, '#2F5E57', 40, '#EDE6DA') +
    shoe(141, 488, '#2F5E57', 40, '#EDE6DA') +
    trousers(cx, 280, 474, '#39455F', { hip: 36, foot: 14 }) +
    // Ponytail behind.
    strands(
      'M146 40Q178 44 172 92Q170 122 156 134Q160 100 144 76Z',
      hair,
      ['M150 46Q172 60 162 122', 'M148 58Q164 74 158 126', 'M156 46Q178 72 166 116'],
      3.4,
    ) +
    torso(cx, 114, 300, top, size) +
    // The white coat, open.
    path('M96 114Q68 118 64 142L58 386Q82 396 100 390Q108 250 98 114Z', '#DDE2EA') +
    path('M132 114Q160 118 164 142L172 384Q148 396 126 390Q118 250 130 114Z', coat) +
    line('M98 116Q109 250 101 388M130 116Q118 250 126 388', shade, 2.6) +
    path('M97 114L84 134L96 146L88 156L108 206Q106 150 98 114Z', '#EDEFF2') +
    path('M131 114L145 134L132 146L141 156L120 206Q122 150 130 114Z', '#FFFFFF') +
    line('M84 134L96 146L88 156L108 206M145 134L132 146L141 156L120 206', shade, 2) +
    line('M70 296h22v36h-22ZM138 296h24v36h-24Z', shade, 2.4) +
    line('M74 344q2 24 -2 40M152 344q2 24 6 38', shade, 2.4, 'opacity="0.8"') +
    path('M136 180h26v30h-26Z', '#EDEFF2') +
    path('M145 184h8v7h7v8h-7v7h-8v-7h-7v-8h7Z', '#2E9A5B') +
    // One hand with a small medicine box, the other hand with a bandage roll.
    limb('M160 144Q188 180 178 214Q170 232 152 232', coat, 26) +
    line('M174 226q-10 8 -20 8', shade, 3) +
    hand(148, 232, skin, 0.95) +
    g(
      rect(118, 208, 40, 28, '#FFFFFF', 'rx="3"') +
        rect(118, 208, 40, 9, '#2E9A5B', 'rx="3"') +
        rect(124, 222, 20, 3.4, shade) +
        rect(124, 228, 14, 3.4, shade),
      'transform="rotate(-8 138 222)"',
    ) +
    ell(150, 234, 9, 8, skin) +
    limb('M66 144Q34 172 34 128', '#E6E9EF', 26) +
    limb('M34 124Q33 110 36 98', skin, 14) +
    ell(37, 90, 9, 10.5, skin) +
    line('M31 84l-4 -9M36 81l-1 -11M41 81l3 -10M45 88l8 -6', skin, 4.2) +
    line('M94 118Q92 150 104 172Q114 184 124 172Q136 150 134 118', '#3A4152', 4) +
    circle(114, 184, 7, '#9AA4B4') +
    circle(114, 184, 3.6, '#E5EAF0') +
    head({
      cx,
      cy: 68,
      skin,
      face,
      neckTo: 120,
      rx: 30,
      ry: 36,
      hairBack: ell(cx, 58, 35, 34, dark(hair, 0.25)) + circle(148, 46, 7, top),
      hairFront: strands(
        'M80 72Q74 28 114 25Q152 27 148 70Q146 52 134 42Q112 40 98 44Q84 52 80 72Z',
        hair,
        [
          'M82 66Q86 40 120 30',
          'M86 58Q104 36 136 36',
          'M98 46Q124 34 146 52',
          'M112 38Q138 36 147 62',
          'M90 40Q110 26 134 32',
        ],
        2.8,
      ),
      eyes: { gap: 12.2, brow: dark(hair, 0.2), lash: true, iris: '#3F6E58', glasses: '#2F5E57' },
      mouth: 10,
    })
  );
}

// ---- Martín, the pilgrim of 1211 --------------------------------------------------------
function martin(face) {
  const skin = '#C08A66';
  const cloak = '#7A5234';
  const tunic = '#B79A6A';
  const hat = '#5B4330';
  const beard = '#6B4A30';
  const cx = 116;
  const [dc, fc] = lin(
    [
      [0, dark(cloak, 0.4)],
      [0.6, cloak],
      [1, light(cloak, 0.28)],
    ],
    [0, 0, 1, 0],
  );
  const [dh, fh] = lin(
    [
      [0, dark(hat, 0.35)],
      [0.65, hat],
      [1, light(hat, 0.32)],
    ],
    [0, 0, 1, 0],
  );
  const [dt, ft] = lin(
    [
      [0, dark(tunic, 0.34)],
      [0.6, tunic],
      [1, light(tunic, 0.25)],
    ],
    [0, 0, 1, 0],
  );
  return (
    // Leather boots.
    shoe(94, 488, '#5A3A26', 46, '#2E1D13') +
    shoe(144, 488, '#5A3A26', 46, '#2E1D13') +
    rect(78, 436, 28, 44, '#6B4730', 'rx="6"') +
    rect(128, 436, 28, 44, '#7A5236', 'rx="6"') +
    line('M78 448l28 10M78 462l28 10M128 448l28 10M128 462l28 10', '#D9C29A', 2.4) +
    dc +
    dt +
    dh +
    // The cloak behind, then the tunic with a rope belt.
    path(
      'M80 118Q48 150 44 260L34 430Q70 450 116 446Q164 450 198 428L188 258Q184 150 152 118Z',
      fc,
    ) +
    path('M84 124H150L164 436Q116 450 70 436Z', ft) +
    line(
      'M84 270Q80 350 84 436M104 280Q104 360 102 440M130 280Q134 360 132 440M148 272Q154 350 152 434',
      dark(tunic, 0.4),
      2.6,
      'opacity="0.55"',
    ) +
    line('M74 432Q116 446 162 432', dark(tunic, 0.35), 4, 'opacity="0.7"') +
    line('M80 256Q116 268 154 256', '#E6D3A2', 7) +
    line('M80 256Q116 268 154 256', '#8F6F3E', 7, 'stroke-dasharray="3 5" opacity="0.55"') +
    line('M106 262Q100 290 104 312M112 263Q114 288 110 304', '#E6D3A2', 4.4) +
    // Shoulder cape with two shells.
    path(
      'M88 112Q44 124 46 196Q80 220 116 204Q152 220 186 194Q188 124 146 112Z',
      light(cloak, 0.05),
    ) +
    path(
      'M88 112Q44 124 46 196Q60 206 78 207Q72 150 100 116Z',
      dark(cloak, 0.24),
      'opacity="0.7"',
    ) +
    line('M46 196Q80 220 116 204Q152 220 186 194', dark(cloak, 0.45), 3.4) +
    scallop(82, 152, 20) +
    scallop(152, 150, 20) +
    // Leather bag.
    line('M150 118Q110 190 76 268', '#4B2F1E', 6) +
    path('M46 264Q46 258 52 258H96Q102 258 102 266L100 312Q74 324 48 312Z', '#8A5A36') +
    path('M46 264Q46 258 52 258H96Q102 258 102 266Q76 296 46 264Z', '#6F4528') +
    circle(75, 282, 4, '#D9B45A') +
    limb('M62 176Q40 210 48 238Q54 250 66 254', cloak, 27) +
    hand(70, 256, skin, 1.05) +
    // The staff with the gourd.
    line('M202 58Q196 280 200 486', dark(C.wood, 0.42), 11) +
    line('M203 60Q197 280 201 484', light(C.wood, 0.22), 5) +
    circle(202, 52, 9, light(C.wood, 0.1)) +
    circle(204, 50, 3.4, light(C.wood, 0.5)) +
    line('M202 92Q214 100 214 112', '#4B2F1E', 3) +
    path(
      'M214 110Q222 116 219 126Q230 136 224 152Q214 164 203 152Q198 136 209 126Q206 116 214 110Z',
      '#C98F45',
    ) +
    ell(219, 144, 4, 7, '#F0C98A', 'opacity="0.7"') +
    limb('M172 172Q198 196 198 214', cloak, 28) +
    hand(200, 224, skin, 1.2) +
    line('M191 220h16M191 226h17M192 232h15', dark(skin, 0.38), 1.7) +
    path('M90 108Q116 134 142 108L148 124Q134 142 116 142Q98 142 84 124Z', dark(cloak, 0.3)) +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 126,
      rx: 32,
      ry: 37,
      neck: 14,
      cheeks: '#B8573F',
      hairBack:
        path('M80 60Q72 100 84 112H104V60ZM152 60Q160 100 148 112H128V60Z', dark(beard, 0.2)) +
        path('M86 88Q86 132 116 138Q146 132 146 88Z', dark(beard, 0.1)),
      beard: path(
        'M82 74Q88 92 102 90Q116 84 130 90Q144 92 150 74V130H80Z',
        beard,
        'opacity="0.95"',
      ),
      hairFront:
        strands(
          'M87 95Q100 104 108 104Q116 107 124 104Q132 104 145 95Q148 120 134 134Q116 148 98 134Q84 120 87 95Z',
          beard,
          [
            'M92 100Q94 122 106 138',
            'M98 104Q102 124 112 140',
            'M106 106Q110 124 114 141',
            'M116 107V142',
            'M126 106Q124 126 120 141',
            'M134 104Q132 124 124 138',
            'M141 100Q140 122 130 134',
          ],
          3.4,
        ) +
        path('M76 50Q78 16 116 16Q154 16 156 50Z', fh) +
        path('M52 54Q84 36 116 40Q150 36 182 54Q178 64 116 60Q56 64 52 54Z', fh) +
        path('M52 54Q84 62 116 60Q150 62 182 54Q176 68 116 66Q58 68 52 54Z', dark(hat, 0.4)) +
        line('M60 52Q88 42 116 44Q148 42 174 52', light(hat, 0.35), 2, 'opacity="0.5"') +
        scallop(116, 20, 21),
      eyes: { gap: 12.6, brow: beard, iris: '#5B6F86' },
      mouth: 9,
    })
  );
}

// ---- Txuri, a small white dog -----------------------------------------------------------
function txuri(face) {
  const fur = '#F7F2E6';
  const shade = '#C3C4D0';
  const tan = '#D9A873';
  const r = rng('txuri');
  /** Short strokes of fur along a line of points. */
  const tufts = (points, len, colour) =>
    points
      .map(([x, y, a]) =>
        line(
          `M${x} ${y}q${(Math.cos(a) * len * 0.5 + r.range(-2, 2)).toFixed(1)} ${(Math.sin(a) * len * 0.5 + r.range(-2, 2)).toFixed(1)} ${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}`,
          colour,
          3.4,
        ),
      )
      .join('');
  const leg = (x, c, w = 19) =>
    path(
      `M${x - w * 0.6} 108Q${x - w * 0.7} 140 ${x - w * 0.42} 160H${x + w * 0.6}Q${x + w * 0.5} 134 ${x + w * 0.7} 108Z`,
      c,
    ) +
    ell(x + 3, 161, w * 0.74, 7.6, c) +
    line(`M${x + 6} 159v6M${x + 11} 159v5`, dark(shade, 0.25), 1.6);
  const [db, fb] = lin([
    [0, '#FFFDF6'],
    [0.55, fur],
    [1, shade],
  ]);
  const wag = face === 'happy' ? 14 : 0;
  const hx = 168;
  const hy = 58;
  const tilt = face === 'puzzled' ? 13 : face === 'happy' ? -5 : 0;
  const eye = (x) => {
    const ey = hy - 10;
    if (face === 'blink') return line(`M${x - 5} ${ey}q5 4 10 0`, '#2A1D18', 2.8);
    if (face === 'happy') return line(`M${x - 5} ${ey + 2}q5 -7 10 0`, '#2A1D18', 3);
    return (
      circle(x, ey, 5.4, '#2A1D18') +
      circle(x + 1.8, ey - 2, 1.8, '#FFFFFF') +
      circle(x - 1.6, ey + 2, 1, '#8B6A55')
    );
  };
  const open = face === 'talk-a' || face === 'happy' ? 11 : face === 'talk-o' ? 6 : 0;
  return (
    db +
    // The far legs, the tail and the body.
    leg(76, dark(shade, 0.12)) +
    leg(134, dark(shade, 0.12)) +
    g(
      line('M44 84Q14 74 20 38', shade, 21) +
        line('M44 82Q16 72 22 38', fur, 16) +
        tufts(
          [
            [24, 66, 4.2],
            [20, 54, 4.4],
            [21, 44, 4.7],
            [25, 42, 5.1],
          ],
          13,
          '#FFFDF6',
        ),
      `transform="rotate(${wag} 44 84)"`,
    ) +
    path(
      'M36 92Q34 62 66 62Q104 56 142 64Q164 74 158 104Q150 128 112 124Q76 132 50 122Q36 112 36 92Z',
      fb,
    ) +
    path('M58 62Q84 54 106 62Q108 84 84 88Q58 86 58 62Z', tan, 'opacity="0.75"') +
    tufts(
      Array.from({ length: 13 }, (_, i) => [52 + i * 8, 121 + Math.sin(i) * 3, 1.4]),
      9,
      shade,
    ) +
    tufts(
      Array.from({ length: 12 }, () => [r.range(52, 140), r.range(70, 108), 2.5]),
      11,
      '#FFFFFF',
    ) +
    leg(56, fur, 21) +
    leg(148, fur, 20) +
    path('M126 70Q144 124 172 98L176 80L140 62Z', '#FFFDF6') +
    tufts(
      [
        [140, 92, 1.4],
        [148, 100, 1.4],
        [156, 102, 1.3],
        [165, 98, 1.2],
      ],
      14,
      '#FFFDF6',
    ) +
    // Pilgrim scarf with a small shell.
    path('M132 74Q152 98 184 90L186 98Q152 110 128 84Z', Z2.red) +
    path('M146 90L150 118L168 97Z', dark(Z2.red, 0.1)) +
    scallop(158, 94, 14) +
    g(
      // Far ear, head, muzzle, near ear.
      path('M184 34Q198 14 206 24Q208 44 196 54Z', dark(tan, 0.18)) +
        ell(hx, hy, 34, 31, shade) +
        ell(hx + 1.4, hy - 1.6, 33, 29.4, fur) +
        path(
          `M${hx - 4} 28Q${hx - 26} 30 ${hx - 26} 58Q${hx - 6} 70 ${hx + 3} 52Z`,
          tan,
          'opacity="0.8"',
        ) +
        tufts(
          [
            [150, 80, 2.2],
            [142, 68, 2.7],
            [160, 86, 1.7],
          ],
          11,
          '#FFFDF6',
        ) +
        (open
          ? path(
              `M${hx + 6} 74Q${hx + 22} ${78 + open * 0.3} ${hx + 38} 72Q${hx + 36} ${78 + open} ${hx + 22} ${80 + open}Q${hx + 10} ${80 + open} ${hx + 6} 74Z`,
              '#6B2A2C',
            ) +
            (face === 'happy'
              ? path(
                  `M${hx + 14} 80Q${hx + 14} 104 ${hx + 24} 103Q${hx + 33} 101 ${hx + 31} 80Z`,
                  '#E98A8A',
                ) + line(`M${hx + 23} 82v15`, '#C4605F', 1.8)
              : ell(hx + 22, 78 + open * 0.8, 8, 3.4, '#E08482'))
          : '') +
        ell(hx + 22, 68, 21, 13.4, '#FFFDF6') +
        ell(hx + 20, 73, 17, 6, shade, 'opacity="0.5"') +
        line(
          `M${hx + 24} 66V73Q${hx + 14} 81 ${hx + 7} 74M${hx + 24} 73Q${hx + 32} 80 ${hx + 38} 72`,
          '#5C4A44',
          2.2,
        ) +
        path(
          `M${hx + 15} 60Q${hx + 25} 55 ${hx + 35} 60Q${hx + 33} 69 ${hx + 25} 70Q${hx + 17} 69 ${hx + 15} 60Z`,
          '#2A1D18',
        ) +
        ell(hx + 28, 61, 4, 1.7, '#9A8A86') +
        eye(hx - 2) +
        eye(hx + 24) +
        (face === 'puzzled'
          ? line(`M${hx - 9} ${hy - 20}q6 -4 12 -1M${hx + 19} ${hy - 25}q6 -4 11 1`, '#A9835B', 2.6)
          : '') +
        path('M150 32Q132 8 122 26Q116 52 132 66Q142 60 146 44Z', tan) +
        path(
          'M146 36Q134 20 127 30Q124 48 133 58Q140 52 142 42Z',
          dark(tan, 0.22),
          'opacity="0.7"',
        ),
      `transform="rotate(${tilt} ${hx - 14} ${hy + 26})"`,
    )
  );
}

const CAST = { iker, maite, andres, elena, martin, txuri };

export const zone2People = Object.entries(CAST).flatMap(([name, draw]) =>
  FACES.map((face) => {
    const h = name === 'txuri' ? 170 : 490;
    return {
      file: `art/zone2/ch_${name}_${face}.webp`,
      width: 230,
      height: h,
      scale: 2,
      style: 'figure',
      draw: () => svg(230, h, draw(face)),
    };
  }),
);

export const zone2Person = (name, face = 'rest') => CAST[name](face);
