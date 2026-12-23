/**
 * The people of La Biblioteca. The bake tool engraves them: ink lines with a light wash.
 * Frame: 230 × 490. The feet touch the bottom edge.
 */
import { C, circle, dark, ell, g, light, line, mix, path, rect, svg } from '../lib.mjs';
import { FACES, hand, head, limb, shoe, strands, torso, trousers } from './characters.mjs';
import { robe, side, tome, trim } from './zone3-people.mjs';

/** Ink on paper, with one red accent (art bible, zone palettes). */
export const Z5 = {
  ink: '#1B1B1F',
  paper: '#F3ECDC',
  old: '#E2D4B7',
  sepia: '#5A4632',
  red: '#9E2B25',
  gold: '#D6A535',
  green: '#4C7A5C',
  blue: '#5F87A8',
  steel: '#A9B4BE',
};

/** A pleated white collar. */
const ruff = (cx, y, w, h) => {
  let out = ell(cx, y, w, h, '#D9D2C2');
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 12) * Math.PI;
    out += ell(cx + Math.cos(a) * w * 0.84, y + Math.sin(a) * h * 0.6, 8, 9, '#FBF7EC');
    out += line(
      `M${cx + Math.cos(a) * w * 0.4} ${y + Math.sin(a) * h * 0.2}L${cx + Math.cos(a) * w * 0.9} ${y + Math.sin(a) * h * 0.7}`,
      '#A9A08C',
      1.6,
    );
  }
  return out;
};

// ---- Aurora ---------------------------------------------------------------------------
function aurora(face) {
  const skin = '#E2B896';
  const dress = Z5.green;
  const hair = '#D8D2C8';
  const cx = 114;
  return (
    shoe(98, 488, Z5.sepia, 40, Z5.ink) +
    shoe(140, 488, Z5.sepia, 40, Z5.ink) +
    robe(cx, 116, 470, dress, { shoulder: 47, waist: 40, hem: 70 }) +
    trim('M45 460Q114 478 183 460', Z5.gold, 5) +
    // The shawl.
    path(
      'M96 116Q66 120 56 150Q50 190 64 214Q96 200 114 236Q132 200 164 214Q178 190 172 150Q162 120 132 116L114 150Z',
      '#B9524A',
    ) +
    line('M62 208Q96 194 114 230Q132 194 166 208', '#E7A08E', 3) +
    line('M70 140Q70 176 78 198M158 140Q158 176 150 198', dark('#B9524A', 0.35), 3) +
    Array.from({ length: 12 }, (_, i) => {
      const x = 62 + i * 9.4;
      const y = 214 + (1 - Math.abs(i - 5.5) / 5.5) * 20;
      return line(`M${x} ${y}v12`, '#B9524A', 3);
    }).join('') +
    // The key of the library on a chain.
    line('M100 120Q104 190 118 250Q124 190 130 120', Z5.gold, 2.4) +
    circle(118, 258, 7, 'none', `stroke="${Z5.gold}" stroke-width="4"`) +
    line('M118 265v26M118 283h9M118 290h11', Z5.gold, 4.4) +
    // Books under the arm.
    tome(62, 226, 58, 76, Z5.blue, -8) +
    tome(74, 232, 54, 70, Z5.red, 4) +
    limb('M66 148Q34 196 52 240', dress, 26) +
    hand(64, 252, skin) +
    [59, 65, 71].map((x) => circle(x, 260, 3, Z5.ink)).join('') +
    // The other hand: a quill.
    limb('M162 148Q198 176 186 204', dress, 26) +
    path('M184 214Q176 168 200 128Q208 112 224 100Q226 126 216 156Q206 190 190 216Z', '#F6F0E2') +
    line(
      'M190 190l-7 -10M197 168l-10 -10M196 184l13 -8M203 162l14 -8M205 144l-7 -9',
      '#8F897E',
      1.8,
    ) +
    line('M182 230Q198 166 222 104', Z5.sepia, 2.4) +
    hand(186, 212, skin) +
    circle(180, 220, 3, Z5.ink) +
    circle(187, 223, 3, Z5.ink) +
    path('M92 116Q114 138 136 116L132 134Q114 150 96 134Z', '#FBF7EC') +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 126,
      rx: 31,
      ry: 35,
      neck: 11,
      hairBack:
        circle(cx + 4, 28, 19, dark(hair, 0.3)) +
        circle(cx + 6, 26, 15, hair) +
        line(
          `M${cx - 6} 22Q${cx + 6} 12 ${cx + 18} 24M${cx - 4} 32Q${cx + 8} 22 ${cx + 18} 34`,
          '#8F897E',
          2.4,
        ) +
        line(`M${cx - 24} 14L${cx + 34} 38`, Z5.sepia, 4) +
        ell(cx, 66, 36, 35, dark(hair, 0.3)),
      hairFront: strands(
        'M80 82Q72 36 114 32Q156 36 149 82Q148 62 134 50Q114 58 96 50Q82 62 80 82Z',
        hair,
        [
          'M81 76Q84 48 110 36',
          'M90 56Q100 44 114 36',
          'M116 38Q140 44 148 72',
          'M126 48Q142 54 148 76',
          'M98 50Q110 46 118 36',
        ],
        3,
      ),
      eyes: {
        gap: 12.6,
        brow: '#8F897E',
        lash: true,
        old: true,
        iris: '#4F6E5C',
        glasses: Z5.sepia,
      },
      mouth: 9.5,
    })
  );
}

// ---- Don Quijote ----------------------------------------------------------------------
function quijote(face) {
  const skin = '#DDB08C';
  const steel = Z5.steel;
  const hair = '#8B8478';
  const cx = 108;
  const plate = (d) => {
    const [dg, f] = side(steel, 0.6, 0.42);
    return dg + path(d, f);
  };
  return (
    // The lance, taller than the frame.
    line('M196 6V486', dark(C.wood, 0.3), 8) +
    line('M194 30V486', light(C.wood, 0.3), 2.4) +
    path('M196 -4L204 34H188Z', '#DDE3E8') +
    path('M188 284H204L212 322H180Z', steel) +
    shoe(92, 488, dark(steel, 0.2), 40, Z5.ink) +
    shoe(130, 488, dark(steel, 0.2), 40, Z5.ink) +
    // Very thin legs in steel.
    [92, 130]
      .map(
        (x) =>
          plate(`M${x - 13} 292H${x + 12}L${x + 9} 376H${x - 9}Z`) +
          plate(`M${x - 8} 384H${x + 8}L${x + 7} 470H${x - 7}Z`) +
          circle(x, 380, 12, light(steel, 0.3)) +
          circle(x, 380, 5, dark(steel, 0.4)) +
          line(`M${x + 3} 300V366M${x + 2} 396V462`, light(steel, 0.8), 3),
      )
      .join('') +
    // Skirt of plates and breastplate.
    path('M72 252H144L154 306Q108 320 64 306Z', Z5.red) +
    line('M84 256L78 308M100 258L98 313M118 258L120 313M134 256L142 306', dark(Z5.red, 0.4), 3) +
    plate('M66 132Q108 112 152 132Q160 190 146 256Q108 268 72 256Q58 190 66 132Z') +
    line('M109 126V262', light(steel, 0.85), 4) +
    line('M106 126V262', dark(steel, 0.4), 2) +
    line('M70 226Q108 240 148 226M68 200Q108 214 152 200', dark(steel, 0.4), 2.4) +
    [78, 140].map((x) => circle(x, 150, 3, Z5.gold)).join('') +
    // The belt and the sword.
    line('M70 252Q108 266 148 252', Z5.sepia, 9) +
    rect(100, 252, 16, 13, Z5.gold, 'rx="3"') +
    line('M58 254L34 420', dark(Z5.sepia, 0.2), 9) +
    line('M46 250L74 260', Z5.gold, 6) +
    line('M60 254L64 230', Z5.sepia, 7) +
    circle(65, 226, 5, Z5.gold) +
    // Arms.
    limb('M64 148Q40 188 54 222', steel, 21) +
    circle(47, 188, 12, light(steel, 0.35)) +
    hand(58, 234, skin, 0.95) +
    limb('M154 148Q188 176 194 204', steel, 21) +
    circle(180, 178, 12, light(steel, 0.35)) +
    hand(196, 214, skin, 1.05) +
    line('M188 210h15M188 216h15', dark(skin, 0.4), 1.6) +
    ell(68, 142, 21, 17, light(steel, 0.2)) +
    ell(150, 142, 21, 17, light(steel, 0.4)) +
    line('M52 146Q68 158 86 146M134 146Q150 158 168 146', dark(steel, 0.45), 2.4) +
    ruff(cx, 118, 27, 8) +
    head({
      cx,
      cy: 74,
      skin,
      face,
      neckTo: 120,
      rx: 25,
      ry: 41,
      neck: 9,
      hairBack: path('M82 60Q74 96 84 108H132Q142 96 134 60Z', dark(hair, 0.2)),
      hairFront:
        // The barber's basin: his helmet.
        ell(cx, 44, 46, 11, dark(Z5.gold, 0.35)) +
        ell(cx, 41, 46, 9, Z5.gold) +
        path(
          `M${cx - 28} 41Q${cx - 28} 8 ${cx} 8Q${cx + 28} 8 ${cx + 28} 41Q${cx} 48 ${cx - 28} 41Z`,
          mix(Z5.gold, '#F6DC8E', 0.35),
        ) +
        line(`M${cx + 12} 14Q${cx + 20} 24 ${cx + 20} 36`, '#FFF6D8', 4) +
        line(`M${cx - 20} 38Q${cx - 20} 20 ${cx - 10} 13`, dark(Z5.gold, 0.45), 4) +
        // The long moustache and the pointed beard.
        path(
          `M${cx} 91Q${cx - 14} 84 ${cx - 30} 98Q${cx - 14} 98 ${cx} 95Q${cx + 14} 98 ${cx + 30} 98Q${cx + 14} 84 ${cx} 91Z`,
          light(hair, 0.35),
        ) +
        path(
          `M${cx - 10} 110Q${cx} 106 ${cx + 10} 110Q${cx + 7} 128 ${cx + 1} 148Q${cx - 7} 128 ${cx - 10} 110Z`,
          light(hair, 0.35),
        ) +
        line(`M${cx - 3} 112L${cx} 140M${cx + 4} 112L${cx + 1} 136`, dark(hair, 0.4), 1.6),
      eyes: { gap: 10.6, brow: '#8C8578', old: true, iris: '#4A5B6A' },
      mouth: 7,
    })
  );
}

// ---- Sancho ---------------------------------------------------------------------------
function sancho(face) {
  const skin = '#D29A74';
  const coat = '#8A6238';
  const hair = '#4A3524';
  const cx = 114;
  const top = 196;
  const [dc, fc] = side(coat);
  const [ds, fs] = side('#F1E8D4', 0.4, 0.22);
  return (
    shoe(86, 488, Z5.sepia, 48, Z5.ink) +
    shoe(144, 488, Z5.sepia, 48, Z5.ink) +
    [84, 142]
      .map((x) => {
        const [d, f] = side('#C9BDA4');
        return (
          d +
          rect(x - 13, 410, 26, 62, f) +
          line(
            `M${x - 13} 424L${x + 13} 438M${x + 13} 424L${x - 13} 438M${x - 13} 446L${x + 13} 460`,
            Z5.sepia,
            2.4,
          )
        );
      })
      .join('') +
    trousers(cx, 366, 420, '#5D6B4A', { hip: 58, foot: 22, gap: 3 }) +
    // The round belly.
    ds +
    path(
      `M${cx - 20} ${top}Q${cx - 78} ${top + 40} ${cx - 76} 320Q${cx - 60} 388 ${cx} 390Q${cx + 60} 388 ${cx + 76} 320Q${cx + 78} ${top + 40} ${cx + 20} ${top}Z`,
      fs,
    ) +
    dc +
    path(
      `M${cx - 16} ${top}Q${cx - 74} ${top + 14} ${cx - 82} 320Q${cx - 72} 384 ${cx - 34} 396Q${cx - 22} 310 ${cx - 24} ${top + 30}Z`,
      fc,
    ) +
    path(
      `M${cx + 16} ${top}Q${cx + 74} ${top + 14} ${cx + 82} 320Q${cx + 72} 384 ${cx + 34} 396Q${cx + 22} 310 ${cx + 24} ${top + 30}Z`,
      fc,
    ) +
    line(
      `M${cx - 24} ${top + 30}Q${cx - 22} 310 ${cx - 34} 396M${cx + 24} ${top + 30}Q${cx + 22} 310 ${cx + 34} 396`,
      dark(coat, 0.45),
      3,
    ) +
    line(`M${cx - 78} 330Q${cx} 366 ${cx + 78} 330`, Z5.sepia, 12) +
    rect(cx - 11, 338, 22, 18, Z5.gold, 'rx="4"') +
    rect(cx - 6, 343, 12, 8, Z5.sepia) +
    [cx, cx, cx].map((x, i) => circle(x, 250 + i * 26, 2.8, Z5.sepia)).join('') +
    // The leather wine bottle on a strap.
    line('M72 208L176 320', dark(Z5.sepia, 0.1), 6) +
    path('M168 306Q206 314 200 356Q184 380 166 362Q152 340 168 306Z', '#A4562E') +
    line('M170 308Q200 318 194 352', '#D58A5C', 3) +
    path('M162 300l16 -4l4 14l-16 4Z', Z5.sepia) +
    // Bread and cheese in one hand.
    limb('M50 236Q16 280 46 306', coat, 32) +
    ell(66, 316, 30, 15, '#B97836') +
    ell(68, 312, 28, 12, '#E0A865') +
    line('M52 308l8 10M64 305l8 11M77 306l7 9', '#F6E2B8', 3) +
    hand(56, 322, skin, 1.15) +
    // The other hand scratches the hat.
    limb('M178 236Q212 214 190 176', coat, 32) +
    hand(182, 164, skin, 1.15) +
    path(
      `M${cx - 26} ${top - 2}Q${cx} ${top + 22} ${cx + 26} ${top - 2}L${cx + 22} ${top + 18}Q${cx} ${top + 34} ${cx - 22} ${top + 18}Z`,
      Z5.red,
    ) +
    head({
      cx,
      cy: 152,
      skin,
      face,
      neckTo: 204,
      rx: 40,
      ry: 38,
      neck: 19,
      cheeks: '#D9613F',
      hairBack: ell(cx, 150, 45, 34, hair),
      beard: path(
        `M${cx - 44} 158Q${cx - 30} 172 ${cx - 14} 168Q${cx} 163 ${cx + 14} 168Q${cx + 30} 172 ${cx + 44} 158V204H${cx - 44}Z`,
        mix(hair, skin, 0.25),
      ),
      hairFront:
        strands(
          `M${cx - 42} 152Q${cx - 46} 118 ${cx} 116Q${cx + 46} 118 ${cx + 42} 152Q${cx + 36} 134 ${cx + 20} 132Q${cx} 138 ${cx - 20} 132Q${cx - 36} 134 ${cx - 42} 152Z`,
          hair,
          [
            `M${cx - 40} 146Q${cx - 34} 126 ${cx - 6} 120`,
            `M${cx + 40} 146Q${cx + 34} 126 ${cx + 6} 120`,
          ],
          3,
        ) +
        // The wide hat.
        ell(cx, 124, 66, 14, dark('#6B5A42', 0.35)) +
        ell(cx, 120, 66, 12, '#8B7656') +
        path(
          `M${cx - 36} 120Q${cx - 34} 84 ${cx - 4} 80Q${cx + 34} 82 ${cx + 36} 120Q${cx} 130 ${cx - 36} 120Z`,
          '#A08A66',
        ) +
        line(`M${cx - 36} 116Q${cx} 127 ${cx + 36} 116`, Z5.red, 7) +
        line(`M${cx - 16} 84Q${cx} 96 ${cx + 20} 86`, dark('#8B7656', 0.4), 3),
      eyes: { gap: 15, brow: '#3A281A', iris: '#4A3020' },
      mouth: 12,
    })
  );
}

// ---- Lázaro ---------------------------------------------------------------------------
function lazaro(face) {
  const skin = '#D9A47E';
  const hair = '#6B4A2C';
  const shirt = '#D9CBA8';
  const cx = 112;
  const y = 176;
  const patch = (x, py, w, h, c, a) =>
    g(
      rect(-w / 2, -h / 2, w, h, c) +
        rect(
          -w / 2,
          -h / 2,
          w,
          h,
          'none',
          `stroke="${Z5.ink}" stroke-width="1.8" stroke-dasharray="4 4"`,
        ),
      `transform="translate(${x} ${py}) rotate(${a})"`,
    );
  return (
    // Bare feet and thin legs.
    [94, 132]
      .map(
        (x) =>
          limb(`M${x} 384V474`, skin, 15) +
          path(
            `M${x - 11} 488Q${x - 12} 474 ${x} 472Q${x + 8} 476 ${x + 24} 482Q${x + 26} 488 ${x + 20} 488Z`,
            skin,
          ) +
          line(`M${x + 14} 482v5M${x + 19} 483v4`, dark(skin, 0.4), 1.6),
      )
      .join('') +
    trousers(cx, 304, 396, '#7D6B50', { hip: 36, foot: 13 }) +
    path('M76 392l6 12l7 -10l7 12l8 -12M118 394l7 12l7 -11l7 10l7 -13', '#7D6B50') +
    patch(94, 366, 20, 20, Z5.blue, -8) +
    torso(cx, y, 316, shirt, { shoulder: 42, waist: 37 }) +
    line('M84 240q10 8 16 2M140 250q-10 8 -18 4', dark(shirt, 0.4), 2.4) +
    patch(134, 268, 22, 24, '#B9774E', 9) +
    line('M74 306Q112 320 150 306', Z5.sepia, 6) +
    line('M140 310q10 14 6 30M144 310q14 8 16 22', Z5.sepia, 4) +
    // A bunch of grapes.
    limb('M154 200Q190 218 184 180', shirt, 23) +
    limb('M184 180Q182 164 184 150', skin, 12) +
    line('M184 144Q182 128 188 116', Z5.sepia, 4) +
    path('M186 122Q206 106 220 118Q212 136 190 130Z', '#7FA05A') +
    [
      [176, 156],
      [188, 154],
      [200, 157],
      [182, 168],
      [195, 168],
      [188, 180],
      [178, 146],
      [198, 145],
      [188, 142],
    ]
      .map(([a, b]) => circle(a, b, 7.6, '#7A4470') + circle(a + 2, b - 2.6, 2.6, '#D9B4D2'))
      .join('') +
    hand(186, 136, skin, 0.9) +
    limb('M70 200Q42 240 60 272', shirt, 23) +
    limb('M60 272Q66 282 76 286', skin, 12) +
    hand(80, 288, skin, 0.9) +
    path('M92 174Q112 200 132 174L136 186Q112 212 88 186Z', light(shirt, 0.4)) +
    line('M112 200v22', dark(shirt, 0.45), 2) +
    head({
      cx,
      cy: 132,
      skin,
      face,
      neckTo: 184,
      rx: 34,
      ry: 35,
      neck: 10,
      child: true,
      hairBack: ell(cx, 122, 40, 36, dark(hair, 0.3)),
      hairFront:
        strands(
          `M74 142Q64 90 112 88Q160 90 150 142Q150 126 140 116L132 124L124 112L114 122L104 110L96 122L86 116Q76 126 74 142Z`,
          hair,
          [
            'M76 132Q78 104 104 92',
            'M90 116Q96 102 110 92',
            'M112 92Q124 98 126 112',
            'M118 90Q142 96 148 126',
            'M100 110Q104 98 114 90',
            'M134 118Q136 104 122 92',
          ],
          3.4,
        ) + path('M104 90Q98 74 86 74Q96 80 98 92ZM118 88Q124 70 138 72Q128 78 128 92Z', hair),
      eyes: { gap: 14, brow: hair, iris: '#4A3524' },
      mouth: 9,
    }) +
    [96, 102, 122, 128].map((x, i) => circle(x, 146 + (i % 2) * 4, 1.3, '#A86B45')).join('')
  );
}

// ---- The blind man --------------------------------------------------------------------
function ciego(face) {
  const skin = '#CF9F7C';
  const cloak = '#6E675E';
  const hair = '#C9C2B4';
  const cx = 116;
  const [dc, fc] = side(cloak);
  return (
    line('M30 92Q22 90 26 110L40 486', dark(C.wood, 0.25), 9) +
    line('M30 110L43 480', light(C.wood, 0.3), 2.4) +
    shoe(96, 488, Z5.sepia, 42, Z5.ink) +
    shoe(142, 488, Z5.sepia, 42, Z5.ink) +
    robe(cx, 126, 474, '#B7A57F', { shoulder: 46, waist: 42, hem: 60, folds: 4 }) +
    line('M78 262Q116 274 154 262', Z5.sepia, 7) +
    // The jug of wine on the belt.
    path(
      'M128 270H156Q152 280 162 292Q170 316 154 330H130Q114 316 122 292Q132 280 128 270Z',
      '#A8643E',
    ) +
    line('M126 294Q142 300 158 294', '#E0A47C', 3) +
    dc +
    path('M100 120Q58 128 52 172L24 470Q60 484 78 474Q96 300 104 126Z', fc) +
    path('M132 120Q176 128 180 172L210 470Q176 486 156 474Q136 300 128 126Z', fc) +
    line(
      'M70 170Q52 320 46 468M164 170Q180 320 188 470M84 180Q74 330 66 472',
      dark(cloak, 0.45),
      3.4,
    ) +
    limb('M62 166Q30 190 34 214', cloak, 28) +
    hand(34, 226, skin, 1.1) +
    // One hand feels the air in front.
    limb('M172 170Q206 206 184 236', cloak, 28) +
    limb('M184 238Q172 246 164 246', skin, 14) +
    ell(158, 244, 11, 10, skin) +
    line('M150 238l-12 -6M148 243h-14M149 249l-13 3M152 253l-9 8', skin, 5) +
    path('M84 126Q116 162 148 126L158 148Q116 184 74 148Z', dark(cloak, 0.12)) +
    line('M80 140Q116 172 152 140', light(cloak, 0.35), 2.4) +
    head({
      cx,
      cy: 86,
      skin,
      // His eyes stay closed.
      face: face === 'blink' || face === 'rest' ? 'blink' : face,
      neckTo: 138,
      rx: 31,
      ry: 38,
      neck: 12,
      hairBack: path('M80 74Q70 118 84 134H148Q162 118 152 74Z', dark(hair, 0.25)),
      beard: path('M84 92Q92 104 104 101Q116 96 128 101Q140 104 148 92V140H84Z', hair),
      hairFront:
        path(
          'M88 112Q96 128 98 148Q106 166 116 172Q126 166 134 148Q136 128 144 112Q130 122 116 122Q102 122 88 112Z',
          hair,
        ) +
        line('M100 126Q104 146 114 164M116 126V168M132 126Q128 146 118 164', dark(hair, 0.4), 2) +
        // The hood.
        strands(
          'M76 92Q66 36 116 32Q166 36 156 92Q154 66 138 54Q116 48 94 54Q78 66 76 92Z',
          cloak,
          ['M78 84Q78 50 108 38', 'M154 84Q154 50 124 38', 'M90 58Q100 44 116 38'],
          4,
        ),
      eyes: { gap: 12.4, brow: '#A39B8C', old: true },
      mouth: 9,
    }).replaceAll('#FFFBF2', '#E9E2D4')
  );
}

// ---- Bécquer --------------------------------------------------------------------------
function poeta(face) {
  const skin = '#E3BC9C';
  const coat = '#3F4558';
  const hair = '#2C221E';
  const cx = 114;
  const [dc, fc] = side(coat, 0.35, 0.3);
  const page = (x, y, a) =>
    g(
      rect(-24, -32, 48, 64, '#FBF7EC') +
        [-22, -13, -4, 5, 14]
          .map((l, i) =>
            line(`M-17 ${l}h${i % 2 ? 26 : 34}`, Z5.sepia, 2.4, 'stroke-dasharray="7 3 11 3"'),
          )
          .join(''),
      `transform="translate(${x} ${y}) rotate(${a})"`,
    );
  return (
    shoe(98, 488, '#2B2624', 42, Z5.ink) +
    shoe(140, 488, '#2B2624', 42, Z5.ink) +
    trousers(cx, 262, 474, '#8D8678', { hip: 36, foot: 14 }) +
    torso(cx, 118, 282, '#B9A46C', { shoulder: 44, waist: 34 }) +
    [186, 206, 226, 246].map((y) => circle(cx, y, 2.6, Z5.sepia)).join('') +
    // The long coat, open.
    dc +
    path('M96 118Q66 120 60 148Q58 210 72 250L58 400Q80 410 98 402L102 262Q92 200 98 120Z', fc) +
    path(
      'M132 118Q162 120 168 148Q170 210 156 250L172 400Q150 410 130 402L126 262Q136 200 130 120Z',
      fc,
    ) +
    path('M96 118L82 170L104 214L100 150ZM132 118L146 170L124 214L128 150Z', light(coat, 0.22)) +
    // The cape on one shoulder.
    path('M62 134Q34 170 36 330Q50 344 66 330Q64 220 78 150Z', Z5.red) +
    line('M50 180Q44 260 46 332M64 170Q56 250 58 332', dark(Z5.red, 0.4), 3) +
    // Pages in one hand and a hand on the heart.
    limb('M164 150Q202 190 184 222', coat, 26) +
    page(196, 238, 12) +
    page(186, 234, -4) +
    hand(178, 246, skin) +
    limb('M66 150Q40 196 72 206', coat, 26) +
    limb('M74 206Q86 204 94 198', skin, 12) +
    hand(98, 194, skin, 1.02) +
    // The white shirt and the loose tie.
    path('M96 116L114 154L132 116L128 178H100Z', '#FBF7EC') +
    path('M114 130Q92 116 86 132Q90 150 114 138Q138 150 142 132Q136 116 114 130Z', Z5.ink) +
    path('M110 138L100 168L112 162L116 172L122 162L128 168L118 138Z', Z5.ink) +
    head({
      cx,
      cy: 72,
      skin,
      face,
      neckTo: 126,
      rx: 29,
      ry: 37,
      neck: 11,
      hairBack: [
        [82, 62, 14],
        [80, 80, 12],
        [146, 62, 14],
        [148, 80, 12],
      ]
        .map(([x, y, s]) => circle(x, y, s, hair))
        .join(''),
      hairFront:
        strands(
          'M80 72Q70 26 112 24Q160 22 150 74Q146 52 130 46Q104 60 92 50Q84 58 80 72Z',
          hair,
          [
            'M82 64Q82 40 108 30',
            'M92 50Q112 48 124 30',
            'M100 52Q122 48 132 32',
            'M126 44Q144 48 149 68',
            'M134 34Q150 44 150 62',
          ],
          3.4,
        ) +
        [
          [82, 48, 10],
          [92, 34, 11],
          [110, 25, 12],
          [130, 26, 12],
          [146, 40, 11],
        ]
          .map(
            ([x, y, s]) =>
              circle(x, y, s, hair) +
              line(`M${x - s * 0.5} ${y}q${s * 0.5} ${-s * 0.8} ${s} 0`, '#8A7468', 2),
          )
          .join('') +
        path(
          `M${cx} 88Q${cx - 12} 82 ${cx - 19} 90Q${cx - 8} 91 ${cx} 90Q${cx + 8} 91 ${cx + 19} 90Q${cx + 12} 82 ${cx} 88Z`,
          hair,
        ) +
        path(`M${cx - 6} 103Q${cx} 100 ${cx + 6} 103L${cx} 118Z`, hair),
      eyes: { gap: 12, brow: hair, iris: '#3B2A20', lash: true },
      mouth: 7,
    })
  );
}

// ---- The princess ---------------------------------------------------------------------
function princesa(face) {
  const skin = '#EFCDB4';
  const dress = '#E3A9AE';
  const hair = '#D9AE58';
  const cx = 114;
  const [ds, fs] = side(dress, 0.45, 0.24);
  const [du, fu] = side('#F7EEDD', 0.5, 0.18);
  return (
    // A very wide skirt.
    ds +
    path('M84 236Q30 300 14 476Q114 500 216 476Q198 300 146 236Z', fs) +
    du +
    path('M100 240Q82 320 76 484Q114 490 154 484Q148 320 130 240Z', fu) +
    line(
      'M74 270Q44 360 36 480M58 290Q34 380 24 478M156 270Q186 360 194 480M172 290Q198 380 206 478',
      dark(dress, 0.4),
      3,
    ) +
    line('M100 242Q82 320 76 484M130 242Q148 320 154 484', Z5.gold, 5) +
    [300, 350, 400, 450]
      .map((y) =>
        path(`M${cx} ${y - 12}L${cx + 10} ${y}L${cx} ${y + 12}L${cx - 10} ${y}Z`, Z5.gold),
      )
      .join('') +
    line('M16 470Q114 494 214 470', Z5.gold, 7) +
    torso(cx, 126, 250, dress, { shoulder: 41, waist: 27, chest: 38 }) +
    path('M94 132L114 244L134 132Q114 146 94 132Z', '#F7EEDD') +
    line(
      'M96 146L126 160M132 146L104 162M100 172L124 184M128 172L106 186M106 198L120 208M122 198L109 210',
      Z5.gold,
      2.4,
    ) +
    line('M86 246Q114 256 142 246', Z5.gold, 6) +
    // Sleeves with lace. One hand has a rose.
    ell(70, 154, 20, 22, light(dress, 0.25)) +
    ell(158, 154, 20, 22, light(dress, 0.35)) +
    limb('M66 166Q42 204 70 228', dress, 20) +
    ell(72, 230, 14, 9, '#FBF7EC') +
    hand(88, 238, skin, 0.92) +
    limb('M162 166Q188 196 170 210', dress, 20) +
    ell(166, 214, 13, 9, '#FBF7EC') +
    [98, 106, 114, 122, 130]
      .map((x, i) => circle(x, 132 + (2 - Math.abs(i - 2)) * 3, 3.6, '#FFFFFF'))
      .join('') +
    head({
      cx,
      cy: 80,
      skin,
      face,
      neckTo: 134,
      rx: 29,
      ry: 34,
      neck: 9.5,
      cheeks: '#EFA592',
      hairBack: strands(
        'M78 66Q58 110 68 190Q82 204 94 190Q86 140 96 110H132Q142 140 134 190Q146 204 160 190Q170 110 150 66Z',
        hair,
        [
          'M80 80Q66 130 76 194',
          'M88 90Q76 140 86 194',
          'M148 80Q162 130 152 194',
          'M140 90Q152 140 142 194',
        ],
        4,
      ),
      hairFront:
        strands(
          'M83 84Q74 42 114 38Q154 42 145 84Q144 66 132 58Q114 48 96 58Q84 66 83 84Z',
          hair,
          [
            'M84 78Q86 54 112 42',
            'M94 60Q102 48 113 42',
            'M144 78Q142 54 116 42',
            'M134 60Q126 48 115 42',
          ],
          3,
        ) +
        path('M88 46L84 16L98 30L114 6L130 30L144 16L140 46Q114 34 88 46Z', Z5.gold) +
        line('M89 44Q114 32 139 44', '#FFF0BE', 3) +
        circle(114, 26, 4, Z5.red) +
        circle(96, 34, 3, Z5.blue) +
        circle(132, 34, 3, Z5.blue),
      eyes: { gap: 11.6, brow: '#A67F35', lash: true, iris: '#5B86A6' },
      mouth: 7.5,
    }) +
    g(
      line('M146 234Q150 200 158 178', '#5B7A4A', 4) +
        path('M150 206Q138 198 132 206Q140 214 150 206Z', '#6E9455') +
        circle(159, 172, 12, Z5.red) +
        line('M151 172q8 -10 16 -1q-6 9 -11 3q2 -6 6 -3M150 178q9 8 18 0', '#E9958C', 2.4) +
        hand(152, 220, skin, 0.92),
      'transform="translate(14 -2)"',
    )
  );
}

const CAST = { aurora, quijote, sancho, lazaro, ciego, poeta, princesa };

export const zone5People = Object.entries(CAST).flatMap(([name, draw]) =>
  FACES.map((face) => ({
    file: `art/zone5/ch_${name}_${face}.webp`,
    width: 230,
    height: 490,
    scale: 2,
    style: 'engraving-figure',
    draw: () => svg(230, 490, draw(face)),
  })),
);

export const zone5Person = (name, face = 'rest') => CAST[name](face);
export const ZONE5_NAMES = Object.keys(CAST);
