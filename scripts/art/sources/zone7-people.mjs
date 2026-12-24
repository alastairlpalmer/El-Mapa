/**
 * The people of Cádiz during the French siege, 1810–1812.
 * Frame: 230 × 490. The feet touch the bottom edge. Clothes of the time: knee breeches,
 * long coats, high cravats, long skirts and shawls. Argüelles is a real person: this is an
 * invented, plain likeness, not a copy of a portrait.
 */
import { circle, clip, dark, ell, g, light, line, mix, path, rect, svg } from '../lib.mjs';
import { FACES, hand, head, limb, shoe, strands, torso, trousers } from './characters.mjs';
import { robe, trim } from './zone3-people.mjs';

/** Cádiz: lime white, the sea, ochre, shell stone and the red and gold of the flag. */
export const Z7 = {
  lime: '#F7F1E3',
  limeShade: '#BFC6DC',
  sea: '#2F7FA8',
  deepSea: '#1E5A82',
  bay: '#5FB3C0',
  ochre: '#E3B35B',
  stone: '#C9A877',
  red: '#B8322F',
  gold: '#F2C230',
  shutter: '#3E7D5A',
  navy: '#1F2E52',
  ink: '#2A2626',
  paper: '#F4ECD8',
};

/** A shoe with a square buckle, as men wore with knee breeches. */
const buckleShoe = (x, y, colour = '#2A2626') =>
  shoe(x, y, colour, 46, '#1A1414') + rect(x - 6, y - 21, 12, 8, '#D9C27A', 'rx="1.6"');

/** Knee breeches, stockings and buckled shoes. */
function legs(cx, top, colour, stocking, { hip = 40, shoes = '#2A2626', gap = 22 } = {}) {
  return (
    limb(`M${cx - gap} 380L${cx - gap - 2} 470`, stocking, 26) +
    limb(`M${cx + gap} 380L${cx + gap + 2} 470`, stocking, 26) +
    buckleShoe(cx - gap - 4, 488, shoes) +
    buckleShoe(cx + gap + 6, 488, shoes) +
    trousers(cx, top, 396, colour, { hip, foot: 17, gap: 6 }) +
    [-1, 1].map((s) => rect(cx + s * gap - 16, 384, 32, 9, dark(colour, 0.25), 'rx="4"')).join('')
  );
}

/** The long back of a coat, behind the legs. */
const tails = (cx, top, bottom, colour, w = 56) =>
  path(
    `M${cx - w + 6} ${top}Q${cx - w - 8} ${(top + bottom) / 2} ${cx - w + 4} ${bottom}L${cx - 6} ${bottom - 10}L${cx} ${top + 30}L${cx + 6} ${bottom - 10}L${cx + w - 4} ${bottom}Q${cx + w + 8} ${(top + bottom) / 2} ${cx + w - 6} ${top}Z`,
    dark(colour, 0.2),
  );

/** A white cravat tied high round the neck. */
const cravat = (cx, y, colour = '#FBF7EE') =>
  path(
    `M${cx - 22} ${y}Q${cx} ${y + 16} ${cx + 22} ${y}L${cx + 20} ${y + 18}Q${cx} ${y + 30} ${cx - 20} ${y + 18}Z`,
    colour,
  ) +
  path(
    `M${cx - 6} ${y + 18}L${cx - 14} ${y + 50}L${cx} ${y + 44}L${cx + 14} ${y + 50}L${cx + 6} ${y + 18}Z`,
    dark(colour, 0.08),
  ) +
  ell(cx, y + 19, 7, 6, light(colour, 0.2)) +
  line(`M${cx - 18} ${y + 8}Q${cx} ${y + 20} ${cx + 18} ${y + 8}`, dark(colour, 0.2), 1.6);

/** A sheet of printed paper: lines, not letters. (0, 0) is its middle. */
export const sheet = (x, y, w, h, turn = 0) =>
  g(
    rect(-w / 2 + 3, -h / 2 + 4, w, h, '#3A3550', 'opacity="0.25"') +
      rect(-w / 2, -h / 2, w, h, Z7.paper) +
      rect(-w / 2 + w * 0.12, -h / 2 + h * 0.1, w * 0.76, h * 0.09, '#4A4440') +
      Array.from({ length: 6 }, (_, i) =>
        rect(-w / 2 + w * 0.12, -h / 2 + h * (0.28 + i * 0.1), w * 0.76, h * 0.03, '#8A8378'),
      ).join(''),
    `transform="translate(${x} ${y}) rotate(${turn})"`,
  );

// ---- Candela ------------------------------------------------------------------------------
function candela(face) {
  const skin = '#C99372';
  const skirt = '#8E3A2C';
  const bodice = '#2F6F6A';
  const hair = '#2E1E18';
  const cx = 114;
  const shawl = Z7.ochre;
  return (
    shoe(98, 488, '#4A3022', 40, '#241712') +
    shoe(138, 488, '#4A3022', 40, '#241712') +
    robe(cx, 118, 476, skirt, { shoulder: 46, waist: 40, hem: 78, folds: 6 }) +
    trim('M38 466Q114 484 190 466', Z7.gold, 7) +
    torso(cx, 116, 250, bodice, { shoulder: 48, waist: 38 }) +
    // The apron.
    path('M78 246H150Q160 340 154 436Q114 446 74 436Q68 340 78 246Z', '#F1E6CE') +
    line('M82 300Q114 306 146 300M80 360Q114 366 148 360', '#D6C6A4', 3) +
    line('M74 246H154', '#D6C6A4', 6) +
    // The shawl over the shoulders, with fringe.
    path('M64 128Q114 110 164 128L176 176Q150 214 114 230Q78 214 52 176Z', shawl) +
    path('M114 230L98 200Q114 160 130 200Z', dark(shawl, 0.2)) +
    line('M56 176Q84 210 114 226Q144 210 172 176', dark(shawl, 0.3), 3) +
    line(
      Array.from({ length: 15 }, (_, i) => {
        const x = 58 + i * 8;
        const y = 178 + Math.sin((i / 14) * Math.PI) * 46;
        return `M${x} ${y.toFixed(1)}l${i < 7 ? -2 : 2} 12`;
      }).join(''),
      light(shawl, 0.3),
      2.2,
    ) +
    [
      [86, 150],
      [142, 150],
      [114, 196],
    ]
      .map(([x, y]) => circle(x, y, 6, Z7.red) + circle(x, y, 2.6, Z7.gold))
      .join('') +
    // A coffee pot in one hand.
    limb('M64 140Q36 184 52 222', bodice, 24) +
    limb('M52 220Q56 234 66 240', skin, 15) +
    g(
      path('M-22 30H22L16 -26Q0 -36 -16 -26Z', '#B98A3E') +
        path('M4 30H22L16 -26Q12 -30 6 -32Z', light('#B98A3E', 0.3)) +
        path('M-16 -26Q0 -40 16 -26Q0 -18 -16 -26Z', dark('#B98A3E', 0.3)) +
        circle(0, -36, 5, '#8A6230') +
        line('M-20 -8Q-40 -16 -36 -34', '#8A6230', 5) +
        line('M20 -10Q34 0 22 18', '#3A2620', 5),
      'transform="translate(70 270)"',
    ) +
    hand(66, 244, skin) +
    // The other hand on the hip.
    limb('M164 140Q196 180 174 214', bodice, 24) +
    limb('M174 212Q166 226 152 232', skin, 15) +
    hand(152, 234, skin, 0.95) +
    path('M90 116Q114 136 138 116L142 128Q114 150 86 128Z', '#F7F0E0') +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 124,
      rx: 30,
      ry: 35,
      neck: 11,
      cheeks: '#C8604A',
      hairBack:
        ell(cx, 58, 35, 33, dark(hair, 0.2)) +
        ell(cx + 4, 30, 24, 16, dark(hair, 0.1)) +
        ell(cx + 6, 26, 18, 11, hair),
      hairFront:
        strands(
          'M80 74Q74 30 114 28Q154 30 148 74Q144 52 130 44Q114 50 98 44Q84 52 80 74Z',
          hair,
          ['M82 66Q86 40 112 32', 'M96 46Q110 38 120 32', 'M118 36Q140 40 147 66'],
          3,
        ) +
        line('M100 34Q114 24 130 32', '#D9C27A', 4) +
        line('M84 54Q100 52 108 42', light(hair, 0.4), 2, 'opacity="0.5"'),
      eyes: { gap: 12.2, brow: hair, lash: true, iris: '#4A2E1E', old: true },
      mouth: 10,
    }) +
    circle(83, 86, 3.4, Z7.gold) +
    circle(145, 86, 3.4, Z7.gold)
  );
}

// ---- Fermín -------------------------------------------------------------------------------
function fermin(face) {
  const skin = '#D7A483';
  const shirt = '#ECE4D2';
  const vest = '#6B4A30';
  const apron = '#9C9686';
  const hair = '#B9B4AC';
  const cx = 116;
  const inkSpot = (x, y, s) =>
    ell(x, y, s, s * 0.7, Z7.ink, 'opacity="0.75"') + circle(x + s, y + s * 0.6, s * 0.3, Z7.ink);
  return (
    legs(cx, 286, '#4E4438', '#D9D2C2', { hip: 50, shoes: '#2A2220' }) +
    torso(cx, 114, 300, shirt, { shoulder: 62, waist: 56, chest: 64 }) +
    torso(cx, 128, 300, vest, { shoulder: 46, waist: 52, chest: 54 }) +
    path('M104 116L116 150L128 116Z', skin) +
    line('M104 116L116 150L128 116', dark(shirt, 0.3), 3) +
    // The long printer's apron, black with ink.
    path('M80 160H152L160 230Q170 320 164 430Q116 444 68 430Q62 320 72 230Z', apron) +
    clip(
      path('M80 160H152L160 230Q170 320 164 430Q116 444 68 430Q62 320 72 230Z', '#000'),
      inkSpot(96, 250, 10) +
        inkSpot(140, 300, 13) +
        inkSpot(100, 360, 9) +
        inkSpot(150, 400, 8) +
        inkSpot(120, 200, 6) +
        rect(60, 250, 120, 14, dark(apron, 0.3)),
    ) +
    line('M82 162Q90 132 104 118M150 162Q142 132 128 118', dark(apron, 0.25), 7) +
    // Sleeves up. One arm holds a fresh sheet; one finger up: "un momento".
    limb('M60 148Q30 190 48 226', shirt, 34) +
    limb('M48 222Q56 240 70 244', skin, 22) +
    sheet(54, 268, 64, 84, -10) +
    hand(70, 246, skin, 1.12) +
    circle(64, 252, 3, Z7.ink) +
    limb('M172 148Q206 176 194 138', shirt, 34) +
    limb('M194 136Q194 124 194 112', skin, 20) +
    ell(194, 104, 12, 12, skin) +
    line('M196 94l1 -20', skin, 6) +
    line('M186 104q8 6 16 0', dark(skin, 0.3), 2) +
    circle(197, 76, 3, Z7.ink) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 124,
      rx: 33,
      ry: 37,
      neck: 16,
      cheeks: '#C65A44',
      hairBack: ell(cx, 64, 36, 30, dark(hair, 0.15)),
      // Big side whiskers, as was the fashion.
      beard: path('M80 54Q84 90 92 104Q98 92 96 70ZM152 54Q148 90 140 104Q134 92 136 70Z', hair),
      hairFront:
        strands(
          'M82 66Q78 40 96 36Q116 30 136 36Q154 40 150 66Q146 50 132 46Q114 44 100 46Q86 50 82 66Z',
          hair,
          ['M84 60Q90 42 106 38', 'M110 40Q126 36 140 40', 'M132 44Q146 50 149 62'],
          3,
        ) + path('M100 36Q116 22 132 36Q116 32 100 36Z', light(skin, 0.1)),
      eyes: { gap: 13, brow: '#7A746C', iris: '#4E5A3E', old: true },
      mouth: 9,
    }) +
    // A thick frown line and spectacles pushed up on the head.
    circle(104, 38, 8, 'none', 'stroke="#7A6A50" stroke-width="2"') +
    circle(128, 38, 8, 'none', 'stroke="#7A6A50" stroke-width="2"') +
    line('M112 38h8', '#7A6A50', 2)
  );
}

// ---- Pepa ---------------------------------------------------------------------------------
function pepa(face) {
  const skin = '#DDAE8A';
  const dress = '#D9A23A';
  const hair = '#5A3422';
  const cx = 114;
  return (
    shoe(100, 488, '#5A3A26', 38, '#2A1C14') +
    shoe(136, 488, '#5A3A26', 38, '#2A1C14') +
    // The braid behind the back, with a red ribbon.
    strands(
      'M136 76Q156 110 150 150Q156 186 146 220Q140 236 134 222Q140 190 136 154Q130 118 130 84Z',
      hair,
      ['M134 100Q148 110 150 126', 'M134 130Q148 140 150 156', 'M136 162Q148 172 146 190'],
      3.4,
    ) +
    path('M130 222l14 -6l12 16l-14 6Z', Z7.red) +
    robe(cx, 120, 474, dress, { shoulder: 44, waist: 36, hem: 70, folds: 5 }) +
    torso(cx, 118, 240, dress, { shoulder: 45, waist: 36 }) +
    line('M78 240Q114 250 150 240', '#7A4A2A', 7) +
    // The work apron, with ink.
    path('M84 240H144Q152 330 148 420Q114 430 80 420Q76 330 84 240Z', '#EDE4CF') +
    path('M84 240H144Q146 214 136 200H92Q82 214 84 240Z', '#EDE4CF') +
    [
      [100, 290, 8],
      [130, 340, 6],
      [104, 380, 5],
      [126, 216, 4],
    ]
      .map(([x, y, s]) => ell(x, y, s, s * 0.7, Z7.ink, 'opacity="0.7"'))
      .join('') +
    path('M92 118Q114 138 136 118L138 128Q114 148 90 128Z', '#F7F0E0') +
    // A composing stick full of letters, held up with a laugh.
    limb('M70 142Q42 172 50 126', dress, 22) +
    limb('M50 126Q50 112 52 100', skin, 13) +
    g(
      rect(-38, -10, 76, 22, '#8A8F98', 'rx="3"') +
        rect(-36, -8, 72, 4, '#C8CCD4') +
        Array.from({ length: 9 }, (_, i) =>
          rect(-32 + i * 7.6, -18, 6, 12, i % 3 ? '#5A5E66' : '#3A3E46'),
        ).join(''),
      'transform="translate(56 86) rotate(-14)"',
    ) +
    hand(52, 98, skin, 0.95) +
    limb('M158 142Q186 180 168 216', dress, 22) +
    limb('M168 214Q162 228 152 232', skin, 13) +
    hand(152, 234, skin, 0.9) +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 126,
      rx: 29,
      ry: 34,
      neck: 10,
      cheeks: '#E0705A',
      hairBack: ell(cx, 62, 33, 31, dark(hair, 0.2)),
      hairFront:
        strands(
          'M82 78Q76 34 114 32Q152 34 146 78Q142 58 128 50Q120 58 104 52Q88 58 82 78Z',
          hair,
          ['M84 70Q88 44 112 36', 'M100 52Q110 44 118 36', 'M122 40Q142 46 145 70'],
          3,
        ) +
        path('M88 50Q80 60 84 72Q92 60 96 54Z', hair) +
        line('M90 40Q114 30 140 42', Z7.red, 5),
      eyes: { gap: 11.8, brow: hair, lash: true, iris: '#5B3A20' },
      mouth: 9.5,
    }) +
    // Ink on the cheek.
    ell(132, 92, 4, 2.4, Z7.ink, 'opacity="0.55"')
  );
}

// ---- Captain Hale -------------------------------------------------------------------------
function hale(face) {
  const skin = '#E6BFA2';
  const coat = Z7.navy;
  const hair = '#9A6A3E';
  const lace = '#E3B64A';
  const cx = 114;
  return (
    tails(cx, 230, 404, coat, 58) +
    // White breeches and black boots to the knee.
    trousers(cx, 280, 400, '#EEE8DA', { hip: 44, foot: 18, gap: 6 }) +
    [-1, 1]
      .map(
        (s) =>
          path(
            `M${cx + s * 6} 376H${cx + s * 44}L${cx + s * 42} 476H${cx + s * 8}Z`,
            s < 0 ? '#1E1A1A' : '#2E2828',
          ) +
          rect(cx + s * 25 - 20, 372, 40, 12, '#5A3E2E', 'rx="3"') +
          line(`M${cx + s * 25 - 6} 390V468`, light('#2E2828', 0.4), 3, 'opacity="0.5"'),
      )
      .join('') +
    shoe(96, 488, '#1E1A1A', 46, '#0E0C0C') +
    shoe(140, 488, '#1E1A1A', 46, '#0E0C0C') +
    torso(cx, 116, 296, coat, { shoulder: 54, waist: 42 }) +
    // White waistcoat and the lapels of the coat.
    path('M98 118L114 132L130 118V280H98Z', '#F2EEE4') +
    [200, 226, 252].map((y) => circle(cx, y, 3, lace)).join('') +
    path('M98 118L82 168L96 196L98 280L76 290L68 160Z', light(coat, 0.12)) +
    path('M130 118L146 168L132 196L130 280L152 290L160 160Z', light(coat, 0.12)) +
    line('M84 168L98 280M144 168L130 280', lace, 3) +
    [180, 210, 240, 270]
      .map(
        (y) =>
          circle(82 + (y - 160) * 0.1, y, 3.6, lace) + circle(146 - (y - 160) * 0.1, y, 3.6, lace),
      )
      .join('') +
    // A gold epaulette on each shoulder, as a captain of some years.
    [-1, 1]
      .map(
        (s) =>
          ell(cx + s * 46, 128, 20, 9, lace) +
          line(
            Array.from({ length: 7 }, (_, i) => `M${cx + s * 46 - 18 + i * 6} 134v14`).join(''),
            dark(lace, 0.2),
            3,
          ),
      )
      .join('') +
    cravat(cx, 104) +
    // A sealed letter in one hand. The other hand rests on the sword.
    line('M168 250L196 420', '#C8B37A', 7) +
    line('M168 250L196 420', '#3A3030', 3, 'opacity="0.5"') +
    path('M160 240h20l-4 12h-12Z', lace) +
    limb('M164 146Q192 190 172 232', coat, 28) +
    rect(160, 222, 24, 12, '#F2EEE4', 'rx="3"') +
    hand(170, 244, skin) +
    limb('M64 146Q34 186 52 226', coat, 28) +
    rect(40, 216, 26, 12, '#F2EEE4', 'rx="3"') +
    g(
      rect(-30, -20, 60, 40, Z7.paper) +
        path('M-30 -20L0 4L30 -20', 'none', 'stroke="#B9AE96" stroke-width="2"') +
        circle(0, 4, 8, Z7.red),
      'transform="translate(52 250) rotate(-8)"',
    ) +
    hand(56, 244, skin) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 112,
      rx: 30,
      ry: 36,
      neck: 11,
      cheeks: '#D9786A',
      hairBack: ell(cx, 60, 34, 30, dark(hair, 0.2)),
      beard: path(
        'M84 58Q84 78 86 84Q89 78 88 64ZM144 58Q144 78 142 84Q139 78 140 64Z',
        mix(hair, skin, 0.45),
      ),
      hairFront: strands(
        'M82 70Q76 30 114 28Q152 30 146 70Q140 50 128 46Q116 54 100 46Q88 52 82 70Z',
        hair,
        ['M84 62Q88 40 110 32', 'M100 46Q112 40 122 32', 'M120 34Q140 40 145 62'],
        3,
      ),
      eyes: { gap: 12.4, brow: dark(hair, 0.2), iris: '#5C7FA0' },
      mouth: 9.5,
    }) +
    // The bicorne hat, worn side to side.
    path('M62 40Q114 -6 166 40Q140 30 114 32Q88 30 62 40Z', '#1A1616') +
    path('M78 36Q90 4 114 2Q138 4 150 36Q114 26 78 36Z', '#26201F') +
    line('M64 40Q114 22 164 40', lace, 3) +
    circle(146, 22, 6, '#E8E2D2') +
    circle(146, 22, 3, Z7.red)
  );
}

// ---- Argüelles ----------------------------------------------------------------------------
function arguelles(face) {
  const skin = '#DDAA88';
  const coat = '#2C2A33';
  const hair = '#3A2A22';
  const cx = 114;
  return (
    tails(cx, 220, 420, coat, 56) +
    trousers(cx, 280, 474, '#4A4650', { hip: 42, foot: 16 }) +
    shoe(98, 488, '#1A1616', 44, '#0C0A0A') +
    shoe(140, 488, '#1A1616', 44, '#0C0A0A') +
    torso(cx, 116, 296, coat, { shoulder: 52, waist: 40 }) +
    // A pale waistcoat, a high collar and a white cravat.
    path('M100 120L114 132L128 120V262H100Z', '#D9CFA8') +
    [176, 200, 224, 248].map((y) => circle(cx, y, 2.6, '#8A7A4A')).join('') +
    path('M100 120L84 150L98 176L100 270L80 276L74 150Z', light(coat, 0.14)) +
    path('M128 120L144 150L130 176L128 270L148 276L154 150Z', light(coat, 0.14)) +
    path('M86 108L96 132L88 140L76 114ZM142 108L132 132L140 140L152 114Z', light(coat, 0.2)) +
    cravat(cx, 102) +
    // Papers of the debate in one hand; the other hand is open, to make a point.
    limb('M64 146Q36 188 54 228', coat, 26) +
    line('M44 220h22', '#FBF7EE', 6) +
    sheet(56, 262, 52, 70, 8) +
    sheet(62, 258, 52, 70, -4) +
    hand(58, 240, skin) +
    limb('M164 146Q204 166 202 132', coat, 26) +
    line('M194 140l16 -4', '#FBF7EE', 6) +
    limb('M202 128Q204 116 204 108', skin, 14) +
    ell(204, 100, 11, 13, skin) +
    line('M196 92l-4 -12M202 89l0 -14M208 90l3 -13M212 96l8 -8', skin, 5) +
    head({
      cx,
      cy: 70,
      skin,
      face,
      neckTo: 112,
      rx: 30,
      ry: 36,
      neck: 11,
      cheeks: '#C96A54',
      hairBack: ell(cx, 58, 34, 31, dark(hair, 0.2)),
      beard: path(
        'M84 60Q84 80 86 86Q89 80 88 66ZM144 60Q144 80 142 86Q139 80 140 66Z',
        mix(hair, skin, 0.4),
      ),
      // Short hair, brushed forward, as young men wore it then.
      hairFront: strands(
        'M82 72Q74 30 114 26Q154 30 146 72Q144 56 136 50Q130 58 120 50Q110 60 98 52Q88 58 82 72Z',
        hair,
        [
          'M84 64Q86 42 106 34',
          'M98 52Q104 40 112 32',
          'M120 50Q124 38 120 30',
          'M136 50Q138 40 132 32',
          'M146 66Q146 48 138 38',
        ],
        3.2,
      ),
      eyes: { gap: 12.4, brow: hair, iris: '#4A3524' },
      mouth: 9.5,
    })
  );
}

// ---- Don Anselmo --------------------------------------------------------------------------
function anselmo(face) {
  const skin = '#E2B496';
  const coat = '#6E2433';
  const gold = '#D9B45A';
  const wig = '#E6E2DA';
  const cx = 116;
  return (
    // A long old-fashioned coat with gold edges, over a long waistcoat.
    tails(cx, 220, 400, coat, 64) +
    legs(cx, 290, '#2A2226', '#F4F0E6', { hip: 44, shoes: '#1E1818' }) +
    torso(cx, 116, 300, coat, { shoulder: 54, waist: 50, chest: 60 }) +
    path('M98 124L116 136L134 124L138 312H94Z', '#E9D9A6') +
    line('M116 140V306', dark('#E9D9A6', 0.3), 2) +
    [170, 200, 230, 260, 290].map((y) => circle(116, y, 2.8, gold)).join('') +
    line('M98 124L92 320M134 124L140 320', gold, 4) +
    path('M60 300Q60 336 70 370L92 320ZM172 300Q172 336 162 370L140 320Z', coat) +
    line('M62 300Q62 336 72 368M170 300Q170 336 160 368', gold, 3) +
    // Lace at the neck.
    path('M100 112Q116 124 132 112L130 160Q116 168 102 160Z', '#FBF7EE') +
    line('M104 130q6 4 12 0q6 4 12 0M104 144q6 4 12 0q6 4 12 0', '#D9D2C2', 2) +
    // A cane with a gold knob, and lace at the wrists.
    line('M196 230L206 484', '#3A2420', 7) +
    circle(196, 228, 9, gold) +
    circle(193, 225, 3, '#FFF1C0') +
    limb('M172 148Q206 186 196 222', coat, 30) +
    rect(180, 210, 30, 12, gold, 'rx="4"') +
    path('M180 222l30 0l-4 12l-22 0Z', '#FBF7EE') +
    hand(196, 238, skin) +
    limb('M60 148Q34 192 56 230', coat, 30) +
    rect(38, 218, 30, 12, gold, 'rx="4"') +
    path('M38 230l30 0l-4 12l-22 0Z', '#FBF7EE') +
    hand(56, 246, skin) +
    // A snuffbox.
    rect(46, 250, 22, 12, gold, 'rx="3"') +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 120,
      rx: 31,
      ry: 37,
      neck: 13,
      cheeks: '#D46A5E',
      // An old powdered wig with side curls and a tied tail: the fashion of his youth.
      hairBack:
        ell(cx, 62, 36, 34, dark(wig, 0.15)) +
        path('M140 90Q158 110 150 130L142 132Q146 110 134 96Z', dark(wig, 0.2)),
      hairFront:
        path('M82 70Q76 30 116 28Q156 30 150 70Q146 46 116 42Q86 46 82 70Z', wig) +
        line('M90 44Q116 34 142 44', dark(wig, 0.15), 2.4) +
        [-1, 1]
          .map(
            (s) =>
              ell(cx + s * 34, 78, 9, 7, wig) +
              ell(cx + s * 34, 92, 9, 7, wig) +
              line(`M${cx + s * 34 - 6} 78h12M${cx + s * 34 - 6} 92h12`, dark(wig, 0.2), 1.6),
          )
          .join(''),
      eyes: { gap: 12.8, brow: '#BFB8AC', iris: '#4E4A40', old: true },
      mouth: 9,
    }) +
    // A strong nose and the lines of age.
    line('M98 112q18 6 36 0', dark(skin, 0.25), 1.6, 'opacity="0.6"')
  );
}

// ---- Rosa ---------------------------------------------------------------------------------
/** Tía Rosa at about 75, in clothes of the time, with her colours (art bible 9.2). */
function rosa(face) {
  const skin = '#CFA283';
  const scarf = '#D1343F';
  const blouse = '#EADFC8';
  const skirt = '#56613A';
  const hair = '#D9D6D0';
  const cx = 114;
  const body =
    // The map tube on her back.
    g(
      rect(-12, -110, 24, 220, '#8A5A34', 'rx="10"') +
        rect(-14, -110, 28, 16, '#6A4226', 'rx="4"') +
        rect(-12, -70, 24, 6, '#D9B45A'),
      'transform="translate(86 230) rotate(-18)"',
    ) +
    shoe(100, 488, '#5A3A26', 38, '#2A1C14') +
    shoe(136, 488, '#5A3A26', 38, '#2A1C14') +
    robe(cx, 122, 474, skirt, { shoulder: 42, waist: 36, hem: 66, folds: 5 }) +
    torso(cx, 120, 250, blouse, { shoulder: 43, waist: 36 }) +
    line('M80 250Q114 258 148 250', '#6A4226', 6) +
    // The long red scarf, moving.
    path('M88 118Q114 140 140 118L146 132Q114 156 82 132Z', scarf) +
    path(
      'M126 136Q150 150 156 196Q164 250 186 286L170 292Q146 246 140 200Q136 160 116 146Z',
      scarf,
    ) +
    line('M136 160Q148 220 178 286', dark(scarf, 0.25), 3) +
    line('M172 288l2 10M178 286l4 9M184 284l5 8', scarf, 2.4) +
    // A brass compass on a cord.
    line('M100 136Q96 170 104 196', '#7A5A36', 2) +
    circle(104, 202, 9, '#C99A3A') +
    circle(104, 202, 5.6, '#F4E8C6') +
    line('M104 198v8', Z7.red, 1.6) +
    // A hand on the strap; the other points to something outside the picture.
    limb('M74 142Q50 186 62 224', blouse, 20) +
    hand(64, 232, skin, 0.9) +
    circle(60, 236, 2.4, Z7.ink) +
    limb('M154 142Q196 150 210 120', blouse, 20) +
    limb('M210 120Q214 110 216 102', skin, 12) +
    ell(216, 96, 8, 9, skin) +
    line('M218 88l6 -12', skin, 5) +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 126,
      rx: 28,
      ry: 33,
      neck: 9,
      cheeks: '#C8705C',
      hairBack: ell(cx, 64, 32, 30, dark(hair, 0.18)) + ell(cx + 18, 52, 16, 14, hair),
      hairFront: strands(
        'M84 78Q78 38 114 36Q150 38 144 78Q140 58 126 52Q114 58 100 52Q88 60 84 78Z',
        hair,
        ['M86 70Q90 48 112 40', 'M102 52Q112 44 120 40', 'M122 42Q140 48 143 70'],
        2.6,
      ),
      eyes: {
        gap: 11.4,
        brow: '#A8A49C',
        lash: true,
        iris: '#5A6A4A',
        glasses: '#7A5A36',
        old: true,
      },
      mouth: 9,
    }) +
    // The wide straw hat. Its shadow keeps a little of the mystery.
    ell(114, 44, 66, 14, '#C99A4E') +
    path('M84 44Q86 14 114 12Q142 14 144 44Z', '#E0B868') +
    line('M86 38Q114 30 142 38', scarf, 5) +
    ell(114, 46, 62, 10, 'none', 'stroke="#A87A36" stroke-width="2"') +
    clip(ell(114, 70, 34, 30, '#000'), ell(114, 52, 40, 14, '#5B6FA3', 'opacity="0.18"'));
  // She is small: the whole figure is 0.92 of the frame, with the feet at the bottom.
  return g(body, 'transform="translate(9.2 39.2) scale(0.92)"');
}

const CAST = { candela, fermin, pepa, hale, arguelles, anselmo, rosa };

export const zone7People = Object.entries(CAST).flatMap(([name, draw]) =>
  FACES.map((face) => ({
    file: `art/zone7/ch_${name}_${face}.webp`,
    width: 230,
    height: 490,
    scale: 2,
    style: 'figure',
    draw: () => svg(230, 490, draw(face)),
  })),
);

export const zone7Person = (name, face = 'rest') => CAST[name](face);
/** Rosa is in the scenes of Zone 7 only. She has no portrait: she is a voice in the panel. */
export const ZONE7_NAMES = Object.keys(CAST).filter((name) => name !== 'rosa');
