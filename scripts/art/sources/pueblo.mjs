/** The village: plaza, bakery, Carmen's home, market, clock tower, festival. */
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
  flowers,
  g,
  geranium,
  lantern,
  leaves,
  light,
  lin,
  line,
  mix,
  path,
  patches,
  paving,
  plain,
  pool,
  pot,
  rad,
  rect,
  rng,
  roof,
  svg,
  tiles,
  tree,
  wall,
  windowBox,
  wood,
} from '../lib.mjs';
import { full, sky } from './casa.mjs';
import { AMBER, drone, glow, ring, solarRoof } from './future.mjs';

const vignette = (a = 0.35) => {
  const [d, f] = rad(
    [
      [0, C.shadowDeep, 0],
      [0.68, C.shadowDeep, 0],
      [1, C.shadowDeep, a],
    ],
    [0.5, 0.42, 0.74],
  );
  return d + rect(-320, -180, 2560, 1440, f);
};
/** The front of the lower part: soft shade under the walls. */
const groundShade = (y, h = 90, a = 0.45) => {
  const [d, f] = lin([
    [0, C.shadowDeep, a],
    [1, C.shadowDeep, 0],
  ]);
  return d + rect(-320, y, 2560, h, f);
};

function balcony(r, x, y, w, h, opts = {}) {
  let out = windowBox(r, x, y, w, h, { sill: false, ...opts });
  const bx = x - w * 0.32;
  const bw = w * 1.64;
  out +=
    rect(bx, y + h + 4, bw, 14, C.stone, 'rx="3"') +
    rect(bx + 6, y + h + 18, bw - 12, 12, C.shadow, 'opacity="0.4"');
  for (let i = 0; i <= 11; i += 1)
    out += line(`M${bx + 4 + (i * (bw - 8)) / 11} ${y + h * 0.5}V${y + h + 4}`, C.iron, 4);
  out += line(`M${bx} ${y + h * 0.5}h${bw}M${bx} ${y + h * 0.94}h${bw}`, C.iron, 6);
  for (let i = 0; i < 3; i += 1) out += geranium(r, bx + bw * (0.2 + i * 0.3), y + h + 4, w * 0.24);
  return out;
}

/** An arcade: a wall on stone arches, with windows and a roof. */
function arcade(
  r,
  x,
  w,
  { top = 60, spring = 420, ground = 702, arches = 3, lit = 'right', lamps = 0 } = {},
) {
  let out = '';
  const shadeIn = mix('#6B5A6E', C.shadowDeep, 0.35);
  out += rect(x, spring - 120, w, ground - spring + 120, mix(shadeIn, C.white, 0.14));
  const aw = w / arches;
  // Doors and windows in the shade behind the arches.
  for (let i = 0; i < arches; i += 1) {
    const cx = x + aw * (i + 0.5);
    if (i % 2 === 0)
      out +=
        wood(r, cx - 46, ground - 190, 92, 190, mix(C.oliveDark, shadeIn, 0.35), {
          vertical: true,
          boards: 4,
        }) + rect(cx - 54, ground - 200, 108, 12, mix(C.stone, shadeIn, 0.45));
    else
      out +=
        rect(cx - 56, ground - 190, 112, 110, mix(C.lamp, shadeIn, lamps ? 0.15 : 0.5)) +
        rect(
          cx - 56,
          ground - 190,
          112,
          110,
          'none',
          `stroke="${mix(C.wood, shadeIn, 0.4)}" stroke-width="9"`,
        ) +
        line(`M${cx} ${ground - 190}v110`, mix(C.wood, shadeIn, 0.4), 6);
  }
  const [ds, fs] = lin([
    [0, C.shadowDeep, 0.6],
    [1, C.shadowDeep, 0.05],
  ]);
  out += ds + rect(x, spring - 120, w, 260, fs);
  // The wall with arch holes.
  let holes = '';
  for (let i = 0; i < arches; i += 1) {
    const x0 = x + aw * i + 26;
    const x1 = x + aw * (i + 1) - 26;
    holes += `M${x0} ${ground}V${spring}Q${x0} ${spring - 104} ${(x0 + x1) / 2} ${spring - 106}Q${x1} ${spring - 104} ${x1} ${spring}V${ground}Z`;
  }
  const shape = `<path clip-rule="evenodd" d="M${x} ${top}H${x + w}V${ground}H${x}Z${holes}"/>`;
  out += clip(shape, wall(r, x, top, w, ground - top, { lit, warm: 0.12, eave: 60 }));
  for (let i = 0; i < arches; i += 1) {
    const x0 = x + aw * i + 26;
    const x1 = x + aw * (i + 1) - 26;
    out +=
      line(
        `M${x0 - 8} ${spring}Q${x0 - 8} ${spring - 114} ${(x0 + x1) / 2} ${spring - 116}Q${x1 + 8} ${spring - 114} ${x1 + 8} ${spring}`,
        C.stone,
        18,
      ) +
      line(
        `M${x0 - 14} ${spring}Q${x0 - 14} ${spring - 120} ${(x0 + x1) / 2} ${spring - 122}`,
        light(C.stone, 0.5),
        3.5,
      );
  }
  for (let i = 0; i <= arches; i += 1) {
    const px = x + aw * i - 24;
    const [dp, fp] = lin(
      [
        [0, dark(C.stone, 0.32)],
        [0.6, C.stone],
        [0.85, light(C.stone, 0.45)],
        [1, C.stone],
      ],
      [0, 0, 1, 0],
    );
    out +=
      dp +
      rect(px, spring, 48, ground - spring, fp) +
      patches(
        r,
        px,
        spring,
        48,
        ground - spring,
        [C.stoneDark, light(C.stone, 0.4)],
        14,
        [8, 20],
        [0.2, 0.4],
      );
    out +=
      rect(px - 8, spring - 8, 64, 18, light(C.stone, 0.12), 'rx="3"') +
      rect(px - 8, spring + 10, 64, 7, C.shadow, 'opacity="0.35"') +
      rect(px - 8, ground - 26, 64, 26, dark(C.stone, 0.14), 'rx="3"');
  }
  for (let i = 0; i < arches; i += 1) {
    const cx = x + aw * (i + 0.5);
    out += balcony(r, cx - 40, top + 64, 80, 118, {
      glow: lamps,
      shutters: i % 2 ? null : C.olive,
    });
  }
  out += roof(r, x, top - 74, w, 76, { over: 24, slope: 18, tile: 30, lit });
  out += solarRoof(x, top - 74, w, 76, { over: 24, slope: 18 });
  out += glow(`M${x} ${ground + 3}H${x + w}`, 4);
  return out;
}

function church(r, x, ground, s = 1) {
  const st = C.stone;
  const block = (bx, by, bw, bh) => {
    const [d, f] = lin(
      [
        [0, dark(st, 0.3)],
        [0.5, st],
        [1, light(st, 0.35)],
      ],
      [0, 0, 1, 0],
    );
    let out =
      d +
      rect(bx, by, bw, bh, f) +
      patches(
        r,
        bx,
        by,
        bw,
        bh,
        [C.stoneDark, light(st, 0.45), '#C9A36B'],
        Math.round((bw * bh) / 1500),
        [8, 26],
        [0.15, 0.4],
      );
    for (let y = by + 24; y < by + bh; y += 24)
      out += line(`M${bx} ${y}H${bx + bw}`, C.stoneDark, 1.4, 'opacity="0.45"');
    return out;
  };
  let out = '';
  out +=
    block(-160, -300, 320, 300) + roof(r, -170, -352, 340, 56, { over: 14, slope: 60, tile: 22 });
  out +=
    block(-66, -620, 132, 330) +
    rect(-76, -628, 152, 14, light(st, 0.3)) +
    rect(-74, -470, 148, 12, light(st, 0.3)) +
    rect(-74, -458, 148, 8, C.shadow, 'opacity="0.4"');
  // Belfry with the bell.
  out +=
    path('M-34 -490V-560Q-34 -596 0 -596Q34 -596 34 -560V-490Z', '#49557F') +
    path('M-15 -520Q-15 -556 0 -558Q15 -556 15 -520L20 -512H-20Z', '#A87A20') +
    line('M-15 -522Q-14 -548 -2 -555', '#F4D77E', 2.4) +
    circle(0, -509, 4, '#6B4700') +
    rect(-34, -494, 68, 8, st);
  // Slate spire, with two rings of light around it.
  out += ring(0, -664, 112, 21, { part: 'far' });
  out +=
    path('M-72 -628L0 -742L72 -628Z', '#5D6A8C') +
    path('M0 -742L72 -628H14Z', '#8492B2') +
    line('M0 -742V-780M-11 -768H11', C.iron, 4);
  out +=
    ring(0, -664, 112, 21, { part: 'near' }) +
    ring(0, -656, 142, 28, { part: 'near', w: 2.2, colour: AMBER });
  // Stork nest: common on church towers.
  out +=
    ell(44, -634, 30, 9, dark(C.wood, 0.1)) +
    line('M20 -634q20 -8 46 0M24 -638q22 6 44 -2', light(C.wood, 0.3), 2.4);
  out +=
    path('M34 -644Q38 -664 56 -660L68 -650Q52 -640 34 -644Z', '#FFFDF5') +
    path('M54 -660L70 -649L54 -646Z', C.iron) +
    line('M38 -656Q32 -670 36 -678', '#FFFDF5', 5) +
    line('M36 -678L22 -673', '#E07A3A', 3);
  // Door and rose window.
  out +=
    path('M-40 0V-104Q-40 -152 0 -154Q40 -152 40 -104V0Z', dark(st, 0.3)) +
    wood(r, -28, -104, 56, 104, C.wood, { vertical: true, boards: 4 }) +
    path('M-28 -103Q-28 -138 0 -140Q28 -138 28 -103Z', C.wood);
  out +=
    circle(0, -212, 30, light(st, 0.3)) +
    circle(0, -212, 23, '#4B5E90') +
    [0, 45, 90, 135]
      .map(
        (a) =>
          `<path d="M0 -235V-189" stroke="${st}" stroke-width="3.4" transform="rotate(${a} 0 -212)"/>`,
      )
      .join('') +
    circle(0, -212, 6, C.gold);
  return at(x, ground, out, s);
}

export function fountain(r, water = true) {
  const st = C.stone;
  const [d, f] = lin(
    [
      [0, dark(st, 0.34)],
      [0.6, st],
      [0.85, light(st, 0.45)],
      [1, st],
    ],
    [0, 0, 1, 0],
  );
  const [dw, fw] = lin([
    [0, '#A9D2E4'],
    [1, '#4F86AE'],
  ]);
  let out = d + dw + contact(0, 28, 290, 40, 0.5);
  out +=
    path('M-240 -28V14Q-236 44 0 46Q236 44 240 14V-28Z', f) +
    patches(r, -236, -20, 472, 60, [C.stoneDark, light(st, 0.5)], 30, [12, 32], [0.15, 0.4]);
  for (let i = -3; i <= 3; i += 1)
    out += line(
      `M${i * 66} ${-8 + 26 - Math.abs(i) * 2}V${38 - Math.abs(i) * 2.4}`,
      C.stoneDark,
      3,
      'opacity="0.6"',
    );
  out +=
    ell(0, -30, 246, 32, light(st, 0.3)) +
    ell(0, -31, 218, 24, dark(st, 0.3)) +
    ell(0, -28, 214, 21, fw);
  if (water)
    for (let i = 0; i < 16; i += 1)
      out += ell(
        r.range(-180, 180),
        r.range(-42, -16),
        r.range(14, 46),
        2.4,
        '#E9F7FC',
        'opacity="0.6"',
      );
  out += path('M-26 -30L-18 -128H18L26 -30Z', f) + ell(0, -30, 34, 8, dark(st, 0.2));
  out +=
    path('M-104 -140Q-92 -108 0 -106Q92 -108 104 -140Z', f) +
    ell(0, -140, 106, 15, light(st, 0.35)) +
    ell(0, -140, 92, 10, fw);
  out +=
    path('M-13 -142L-9 -196H9L13 -142Z', f) +
    circle(0, -206, 17, f) +
    circle(5, -211, 5, light(st, 0.7));
  if (water) {
    for (const s of [-1, 1]) {
      out +=
        line(`M${s * 4} -208Q${s * 34} -232 ${s * 48} -146`, '#D7EEF7', 6, 'opacity="0.85"') +
        line(`M${s * 4} -208Q${s * 32} -226 ${s * 44} -146`, '#FFFFFF', 2.2, 'opacity="0.9"');
      for (const k of [96, 70])
        out +=
          line(
            `M${s * k} -136Q${s * (k + 14)} -100 ${s * (k + 12)} -34`,
            '#D7EEF7',
            7,
            'opacity="0.75"',
          ) +
          line(
            `M${s * k} -136Q${s * (k + 12)} -100 ${s * (k + 10)} -34`,
            '#FFFFFF',
            2.2,
            'opacity="0.85"',
          );
      out +=
        ell(s * 108, -31, 26, 6, '#F4FBFE', 'opacity="0.8"') +
        ell(s * 82, -29, 20, 5, '#F4FBFE', 'opacity="0.7"');
    }
  }
  return out;
}

export function plazaBench(r) {
  let out = contact(180, 116, 190, 10, 0.45);
  const [d, f] = lin([
    [0, light(C.stone, 0.35)],
    [1, dark(C.stone, 0.22)],
  ]);
  for (const x of [34, 286]) out += d + path(`M${x} 34H${x + 42}L${x + 36} 116H${x + 6}Z`, f);
  out +=
    rect(8, 34, 344, 10, C.shadow, 'opacity="0.4"') +
    rect(0, 8, 360, 28, f, 'rx="7"') +
    rect(2, 9, 356, 8, light(C.stone, 0.6), 'rx="4"') +
    patches(r, 4, 14, 352, 22, [C.stoneDark, light(C.stone, 0.5)], 22, [8, 20], [0.2, 0.4]);
  return out;
}

const daySky = () => {
  const r = rng('day');
  let out = sky('#4F9BD9', '#8CC2EA', '#E3F1F6', 0.4) + pool(1500, -60, 700, 460, '#FFF6DC', 0.55);
  for (let i = 0; i < 9; i += 1)
    out += blur(
      8,
      ell(
        r.range(-300, 2240),
        r.range(-40, 380),
        r.range(140, 380),
        r.range(5, 15),
        '#FFFFFF',
        'opacity="0.4"',
      ),
    );
  return full(out);
};
const dayHills = () =>
  full(
    plain(rng('dayhills'), -320, 2560, 430, {
      haze: '#B9CBE0',
      sunny: C.wheat,
      depth: 170,
      mills: [
        [1130, 74],
        [1190, 54],
      ],
    }),
  );

const plazaBase = () => {
  const r = rng('plaza');
  let out = paving(r, -320, 692, 2560, 1262, { base: '#C9A57A', warm: '#F3DDB4' });
  out += church(r, 800, 700, 0.98);
  // Low houses between the church and the arcades.
  out +=
    wall(r, 976, 470, 250, 232, { band: 46 }) +
    roof(r, 970, 402, 262, 70, { over: 14, slope: 16, tile: 26 }) +
    solarRoof(970, 402, 262, 70, { over: 14, slope: 16 }) +
    windowBox(r, 1010, 526, 62, 80, { reja: true, pots: 1 }) +
    wood(r, 1130, 560, 64, 142, C.olive, { vertical: true, boards: 4 }) +
    rect(1122, 550, 80, 12, C.stone);
  out +=
    wall(r, 556, 490, 118, 212, { band: 46 }) +
    roof(r, 550, 424, 130, 68, { over: 12, slope: 14, tile: 26 }) +
    solarRoof(550, 424, 130, 68, { over: 12, slope: 14 }) +
    windowBox(r, 588, 540, 50, 70, { shutters: null, pots: 1 });
  out += arcade(r, -340, 880, { top: 100, arches: 4 });
  out += arcade(r, 1232, 1030, { top: 70, arches: 4 });
  // Striped awning of the bar, with small tables. No text (art bible 3).
  for (let i = 0; i < 9; i += 1)
    out +=
      path(`M${1700 + i * 26} 336h26l6 74h-30Z`, i % 2 ? '#F6EFE2' : '#4C7A5E') +
      path(`M${1704 + i * 26.6} 410h28q-4 16 -14 16t-14 -16Z`, i % 2 ? '#E3DCCB' : '#3D654D');
  out += rect(1696, 330, 242, 10, C.iron, 'rx="4"');
  out += groundShade(700, 80, 0.4);
  for (const x of [1744, 1880])
    out +=
      contact(x, 744, 66, 9) +
      ell(x, 672, 44, 9, '#E9E6DE') +
      rect(x - 3, 676, 6, 64, C.iron) +
      ell(x, 742, 24, 5, C.iron) +
      line(`M${x + 58} 690v54M${x + 90} 690v54M${x + 90} 628v64`, '#B6512F', 6) +
      rect(x + 52, 684, 44, 9, '#D06A42', 'rx="3"');
  // The big tree gives shade.
  out += contact(420, 742, 270, 34, 0.45) + tree(r, 300, 740, 480, { base: '#7C8F4C' });
  out += blur(
    3,
    Array.from({ length: 36 }, () =>
      ell(
        r.range(180, 660),
        r.range(716, 770),
        r.range(10, 26),
        r.range(3, 7),
        C.sunPale,
        'opacity="0.5"',
      ),
    ).join(''),
  );
  // Round stone wall with flowers at the foot of the tree.
  const [dk, fk] = lin(
    [
      [0, dark(C.stone, 0.28)],
      [0.6, C.stone],
      [1, light(C.stone, 0.3)],
    ],
    [0, 0, 1, 0],
  );
  out +=
    dk +
    path('M186 716Q186 752 300 754Q414 752 414 716V690H186Z', fk) +
    ell(300, 690, 114, 18, light(C.stone, 0.3)) +
    ell(300, 688, 98, 13, '#7A5A3C') +
    leaves(r, 300, 682, 90, 13, 60, 9, C.olive) +
    flowers(r, 300, 678, 88, 11, 12, 9);
  out += ring(960, 716, 206, 30, { part: 'far' });
  out += at(960, 716, fountain(r));
  out += ring(960, 716, 206, 30, { part: 'near', w: 4.6 });
  out += drone(1120, 210, 1.15);
  out += at(1236, 606, plazaBench(r));
  // Pigeons.
  for (const [x, y, s] of [
    [620, 780, 1],
    [668, 800, -1],
    [1190, 812, 1],
    [1140, 790, -1],
  ])
    out +=
      contact(x, y + 2, 20, 3) +
      g(
        ell(0, -10, 16, 9, '#8794AE') +
          path('M-10 -12Q-26 -10 -28 -4L-8 -6Z', '#5D6A8C') +
          circle(13, -20, 6, '#5D7A86') +
          path('M18 -20l7 2l-7 2Z', C.lamp) +
          circle(14.6, -21, 1.3, '#12151A') +
          line('M-2 -2v4M4 -2v4', '#C4623A', 2),
        `transform="translate(${x} ${y}) scale(${s} 1)"`,
      );
  out += geranium(r, 1218, 720, 54) + geranium(r, 1624, 722, 60) + geranium(r, 556, 722, 50);
  out += pool(1050, 900, 1000, 220, '#FFF3D0', 0.28);
  return full(out);
};

// ---- The bakery -----------------------------------------------------------------------------
const crust = ['#C98A45', '#D79A52', '#B87635', '#E0A963'];
export function loaf(r, x, y, w, kind = 'round') {
  const c = r.pick(crust);
  if (kind === 'barra') {
    return (
      path(
        `M${x - w} ${y}Q${x - w} ${y - w * 0.24} ${x} ${y - w * 0.27}Q${x + w} ${y - w * 0.24} ${x + w} ${y}Q${x} ${y + 5} ${x - w} ${y}Z`,
        dark(c, 0.3),
      ) +
      path(
        `M${x - w * 0.96} ${y - 4}Q${x - w * 0.9} ${y - w * 0.23} ${x} ${y - w * 0.26}Q${x + w * 0.9} ${y - w * 0.23} ${x + w * 0.96} ${y - 4}Q${x} ${y - w * 0.08} ${x - w * 0.96} ${y - 4}Z`,
        c,
      ) +
      [-0.6, -0.25, 0.1, 0.45]
        .map((k) =>
          path(
            `M${x + w * k} ${y - w * 0.09}Q${x + w * (k + 0.1)} ${y - w * 0.22} ${x + w * (k + 0.24)} ${y - w * 0.2}Q${x + w * (k + 0.16)} ${y - w * 0.1} ${x + w * k} ${y - w * 0.09}Z`,
            '#F6DDB0',
          ),
        )
        .join('')
    );
  }
  return (
    path(
      `M${x - w} ${y}Q${x - w * 1.02} ${y - w * 0.74} ${x} ${y - w * 0.78}Q${x + w * 1.02} ${y - w * 0.74} ${x + w} ${y}Q${x} ${y + 6} ${x - w} ${y}Z`,
      dark(c, 0.3),
    ) +
    path(
      `M${x - w * 0.95} ${y - 6}Q${x - w * 0.92} ${y - w * 0.7} ${x} ${y - w * 0.75}Q${x + w * 0.95} ${y - w * 0.7} ${x + w * 0.96} ${y - 6}Q${x} ${y - w * 0.16} ${x - w * 0.95} ${y - 6}Z`,
      c,
    ) +
    line(
      `M${x - w * 0.42} ${y - w * 0.26}Q${x - w * 0.2} ${y - w * 0.56} ${x + w * 0.06} ${y - w * 0.6}M${x + w * 0.02} ${y - w * 0.22}Q${x + w * 0.2} ${y - w * 0.5} ${x + w * 0.46} ${y - w * 0.52}`,
      '#F6DDB0',
      w * 0.1,
    ) +
    ell(x + w * 0.3, y - w * 0.6, w * 0.3, w * 0.07, '#FBE8C4', 'opacity="0.6"')
  );
}

const basket = (r, x, y, w, h) => {
  let out = path(`M${x} ${y}H${x + w}L${x + w - 16} ${y + h}H${x + 16}Z`, '#8A5F34');
  let weave = '';
  for (let k = 0; k < h / 10; k += 1)
    for (let i = 0; i < w / 18; i += 1)
      weave += ell(
        x + i * 18 + (k % 2 ? 9 : 0),
        y + 6 + k * 10,
        9.5,
        4.4,
        mix('#C39455', r.pick(['#E3BE80', '#A5753B']), r()),
      );
  out +=
    clip(path(`M${x} ${y}H${x + w}L${x + w - 16} ${y + h}H${x + 16}Z`, '#000'), weave) +
    rect(x - 6, y - 7, w + 12, 13, '#D6A866', 'rx="6"') +
    line(`M${x - 2} ${y - 3}H${x + w + 2}`, '#F2D5A2', 3);
  return out;
};

const bakeryBase = () => {
  const r = rng('panaderia');
  const [d1, f1] = lin(
    [
      [0, '#EFCF9A'],
      [0.5, '#F7E3BC'],
      [1, '#E6C595'],
    ],
    [0, 0, 1, 0.1],
  );
  let out =
    d1 +
    rect(-320, -180, 2560, 880, f1) +
    patches(
      r,
      -320,
      -60,
      2560,
      740,
      ['#FFF3D8', '#E2BD84', C.shade, '#FBE9C6'],
      150,
      [40, 130],
      [0.14, 0.35],
    );
  // White tiles behind the shelves.
  for (let y = 0; y < 8; y += 1)
    for (let x = 0; x < 22; x += 1)
      out += rect(
        322 + x * 58,
        66 + y * 58,
        55,
        55,
        mix('#FBF5E8', r.pick([C.shade, '#F3E2C0', '#FFFFFF']), r() * 0.4),
        'rx="2"',
      );
  out += pool(960, 200, 760, 360, '#FFD48A', 0.4);
  // Beams.
  out += wood(r, -320, -180, 2560, 196, '#6B452C', { boards: 3 });
  for (let i = 0; i < 9; i += 1)
    out += wood(r, -260 + i * 300, -180, 84, 214, '#8A5C3A', { vertical: true });
  out += wood(r, -320, 12, 2560, 34, '#7D5233') + groundShade(46, 60, 0.5);
  // Oven with a warm fire, on the left.
  const [db] = lin([
    [0, '#A9583A'],
    [1, '#7E3E28'],
  ]);
  out +=
    db +
    path('M-120 700V250Q-120 90 90 90Q300 90 300 250V700Z', '#E9D3A8') +
    patches(r, -120, 110, 420, 590, ['#D8BC8A', '#FFF3D8', '#C9A36B'], 50, [20, 60], [0.2, 0.4]);
  for (let i = 0; i < 13; i += 1)
    out += `<rect x="78" y="204" width="24" height="44" rx="3" fill="${mix('#B9603F', '#8E4530', r())}" stroke="#D8BC8A" stroke-width="3" transform="rotate(${-90 + i * 15} 90 384)"/>`;
  out +=
    path('M-46 420V384Q-46 250 90 250Q226 250 226 384V420Z', '#2B1712') +
    pool(90, 392, 128, 96, '#FF9B3D', 0.95) +
    clip(
      path('M-46 420V384Q-46 250 90 250Q226 250 226 384V420Z', '#000'),
      [
        [40, 1],
        [74, 1.35],
        [108, 1.1],
        [142, 1.3],
        [170, 0.8],
      ]
        .map(
          ([x, s]) =>
            path(
              `M${x - 20 * s} 420Q${x - 24 * s} 384 ${x} ${420 - 84 * s}Q${x + 6 * s} 392 ${x + 20 * s} 420Z`,
              '#F2792B',
            ) +
            path(
              `M${x - 11 * s} 420Q${x - 12 * s} 396 ${x} ${420 - 50 * s}Q${x + 6 * s} 400 ${x + 11 * s} 420Z`,
              '#FFD36B',
            ),
        )
        .join('') + wood(r, 10, 408, 160, 14, '#5A3420'),
    );
  out +=
    rect(-66, 418, 312, 22, C.stone, 'rx="4"') +
    rect(-66, 418, 312, 6, light(C.stone, 0.5), 'rx="3"') +
    rect(-60, 440, 300, 12, C.shadowDeep, 'opacity="0.35"');
  for (let y = 0; y < 5; y += 1)
    for (let x = 0; x < 6; x += 1)
      out += rect(
        -116 + x * 69 + (y % 2) * 20,
        462 + y * 42,
        64,
        37,
        mix('#B9603F', '#8E4530', r()),
        'rx="3" opacity="0.75"',
      );
  out +=
    line('M330 700L356 210', '#A87A4A', 9) +
    ell(357, 190, 26, 44, '#C79A64') +
    ell(360, 188, 20, 37, '#DDB684');
  // Shelves with bread.
  for (const [y, kinds] of [
    [190, 'round'],
    [330, 'barra'],
  ]) {
    out += rect(420, y + 16, 1250, 22, C.shadowDeep, 'opacity="0.28"');
    let x = 470;
    while (x < 1640) {
      const w = kinds === 'round' ? r.range(40, 54) : r.range(70, 88);
      if (x > 1500 && kinds === 'round') {
        out +=
          basket(r, x - 34, y - 46, 110, 46) +
          [0, 1, 2, 3].map((i) => loaf(r, x - 10 + i * 24, y - 44, 17)).join('');
        break;
      }
      out += loaf(r, x, y, w, kinds);
      if (kinds === 'barra' && r() < 0.7) out += loaf(r, x + 12, y - w * 0.2, w * 0.9, kinds);
      x += w * 2 + r.range(8, 20);
    }
    out +=
      wood(r, 410, y, 1270, 20, '#9A6C46', { rx: 4 }) +
      rect(412, y + 1, 1266, 4, light('#9A6C46', 0.5), 'opacity="0.7"') +
      glow(`M424 ${y + 25}H1666`, 5);
    for (const bx of [450, 1036, 1620])
      out += path(`M${bx} ${y + 20}h16v34q-12 -4 -16 -22Z`, C.iron);
  }
  // Door to the plaza, on the right.
  out +=
    rect(1746, 150, 270, 552, C.stone, 'rx="10"') +
    rect(1766, 172, 230, 530, '#9FCDEB') +
    clip(
      rect(1766, 172, 230, 530, '#000'),
      at(
        1766,
        172,
        plain(r, 0, 230, 300, { haze: '#B9CBE0', depth: 90 }) +
          rect(0, 380, 230, 160, '#D9B98C') +
          at(150, 400, church(rng('mini'), 0, 0, 0.42)),
      ),
    ) +
    line('M1881 172V702M1766 420H1996', '#5B7A52', 12) +
    rect(1766, 172, 230, 530, 'none', 'stroke="#5B7A52" stroke-width="16"') +
    path('M1770 560L1880 172H1960L1800 700H1770Z', '#FFFFFF', 'opacity="0.14"');
  // Hanging lamps and garlic.
  for (const x of [640, 1290])
    out +=
      line(`M${x} 40V78`, C.iron, 4) +
      path(`M${x - 46} 112Q${x - 40} 78 ${x} 76Q${x + 40} 78 ${x + 46} 112Z`, '#3E6B62') +
      path(`M${x - 38} 104Q${x - 30} 84 ${x - 4} 82`, 'none', 'stroke="#8FBDB2" stroke-width="4"') +
      ell(x, 112, 46, 8, '#FFE9B8') +
      pool(x, 150, 190, 130, C.lamp, 0.4);
  out +=
    line('M1700 60V84', C.wood, 4) +
    Array.from(
      { length: 11 },
      (_, i) =>
        circle(1692 + (i % 2) * 17, 92 + i * 11, 10, i % 3 ? '#F4ECDC' : '#E3D2D6') +
        line(`M${1692 + (i % 2) * 17} ${84 + i * 11}v7`, '#B9A07E', 2),
    ).join('');
  // Floor.
  out +=
    tiles(r, -320, 690, 2560, 1262, { base: '#B9704A', step: 118 }) + groundShade(690, 60, 0.4);
  out +=
    contact(1840, 730, 130, 18) +
    path('M1760 612H1920L1902 736H1778Z', '#E9DABB') +
    path('M1760 612H1800L1806 736H1778Z', '#C9B48E') +
    ell(1840, 612, 80, 18, '#D8C49C') +
    ell(1840, 608, 66, 13, '#FFFDF5') +
    line('M1800 660q40 16 84 0', '#C9B48E', 3);
  out += vignette(0.4);
  return full(out);
};

/** The counter is a separate sprite: Carmen stands behind it. 1200 × 200. */
const counter = () => {
  const r = rng('counter');
  let out = contact(600, 192, 590, 10, 0.5);
  out += wood(r, 14, 30, 1172, 162, '#8A5C3A', { vertical: true, boards: 1 });
  for (let i = 0; i < 6; i += 1) {
    const x = 34 + i * 191;
    out +=
      rect(x, 52, 172, 118, dark('#8A5C3A', 0.4), 'rx="8"') +
      wood(r, x + 7, 59, 158, 104, '#9A6A44', { rx: 5 }) +
      rect(x + 7, 59, 158, 4, '#E3B98A', 'opacity="0.5"');
    out +=
      path(`M${x + 86} 82q16 12 0 40q-16 -28 0 -40Z`, light('#9A6A44', 0.35), 'opacity="0.7"') +
      line(
        `M${x + 86} 140V104M${x + 86} 128q-20 -2 -22 -18M${x + 86} 128q20 -2 22 -18`,
        light('#9A6A44', 0.35),
        4,
        'opacity="0.7"',
      );
  }
  const [d, f] = lin([
    [0, '#FFFDF6'],
    [0.5, '#EDE6DA'],
    [1, '#B9B6BE'],
  ]);
  out +=
    d +
    rect(6, 26, 1188, 12, C.shadowDeep, 'opacity="0.4"') +
    rect(0, 4, 1200, 26, f, 'rx="8"') +
    line(
      'M80 10q60 12 140 4t150 8M560 24q90 -14 190 -4M900 12q80 12 200 2',
      '#AEB2BE',
      2,
      'opacity="0.6"',
    ) +
    rect(4, 5, 1192, 5, '#FFFFFF', 'rx="2"') +
    rect(14, 184, 1172, 10, '#4A2C17');
  return svg(1200, 200, out);
};

// ---- Carmen's living room ---------------------------------------------------------------------
const carmenBase = () => {
  const r = rng('carmencasa');
  const [d1, f1] = lin(
    [
      [0, '#E3C9A8'],
      [0.6, '#F3DFC0'],
      [1, '#FBEBCB'],
    ],
    [0, 0, 1, 0.1],
  );
  let out =
    d1 +
    rect(-320, -180, 2560, 860, f1) +
    patches(
      r,
      -320,
      -180,
      2560,
      860,
      ['#FFF4DE', '#DDBB92', C.shade, '#F4D9B0'],
      160,
      [40, 130],
      [0.12, 0.32],
    );
  out +=
    wood(r, -320, -180, 2560, 190, '#6B452C', { boards: 3 }) +
    wood(r, -320, 8, 2560, 26, '#8A5C3A') +
    groundShade(34, 60, 0.45);
  // Painted lower wall.
  out +=
    rect(-320, 540, 2560, 134, '#6F8FB4') +
    patches(r, -320, 540, 2560, 134, ['#8FAACB', '#53739B', '#A9BED6'], 90, [20, 60], [0.15, 0.4]) +
    rect(-320, 530, 2560, 14, '#F6EFE2') +
    rect(-320, 544, 2560, 8, C.shadowDeep, 'opacity="0.25"') +
    glow('M-320 524H2240', 5);
  // Family photos: painted people, no text.
  const person = (x, y, s, skin, hair, top, old) =>
    at(
      x,
      y,
      path('M-26 46Q-26 14 0 12Q26 14 26 46Z', top) +
        rect(-6, 0, 12, 16, dark(skin, 0.15)) +
        ell(0, -8, 14, 17, skin) +
        path('M-15 -8Q-16 -28 0 -28Q16 -28 15 -8Q10 -18 0 -19Q-10 -18 -15 -8Z', hair) +
        circle(-5, -7, 1.6, '#2B211C') +
        circle(5, -7, 1.6, '#2B211C') +
        line('M-5 2Q0 6 5 2', '#8E3B34', 1.8) +
        (old ? line('M-11 -7h22', '#5B4636', 1.2) : ''),
      s,
    );
  const frame = (x, y, w, h, bg, body, c = '#7A4E30') =>
    rect(x + 6, y + 10, w, h, C.shadow, 'opacity="0.35"') +
    wood(r, x, y, w, h, c, { rx: 4 }) +
    rect(x + 10, y + 10, w - 20, h - 20, '#FBF4E4') +
    rect(x + 18, y + 18, w - 36, h - 36, bg) +
    clip(rect(x + 18, y + 18, w - 36, h - 36, '#000'), at(x + w / 2, y + h - 18, body)) +
    path(
      `M${x + 18} ${y + h - 40}L${x + w * 0.6} ${y + 18}h20L${x + 18} ${y + h - 20}Z`,
      '#FFFFFF',
      'opacity="0.14"',
    );
  out += frame(
    620,
    96,
    176,
    208,
    '#C9B58E',
    person(-30, -52, 1.15, '#D2A07E', '#ECE8E0', C.oliveDark, true) +
      person(34, -48, 1.1, '#CFA283', '#D9D6D0', '#8E4A5A', true),
    '#8A6418',
  );
  out += frame(
    830,
    72,
    214,
    160,
    '#A9C7DC',
    person(-52, -44, 1, '#C48A66', '#4A372B', C.indigo) +
      person(4, -46, 1, '#B97F5C', '#3A2A22', C.terra) +
      person(54, -30, 0.78, '#C68E6A', '#4A3226', C.geranium),
  );
  out += frame(
    1078,
    100,
    150,
    178,
    '#E3C27A',
    person(0, -56, 1.3, '#C68E6A', '#4A3226', C.geranium),
  );
  out += frame(
    850,
    258,
    150,
    128,
    '#B9C9A0',
    person(-24, -30, 0.92, '#C98F6B', '#2B211C', '#E3A72F') +
      person(28, -30, 0.92, '#B97F5C', '#3A2A22', C.white),
    '#5B4636',
  );
  out += frame(
    1026,
    306,
    112,
    96,
    '#8FB5CC',
    path('M-60 -20Q-20 -46 10 -30T60 -34V20H-60Z', C.olive) +
      at(6, -30, rect(-13, -18, 26, 22, C.white) + path('M-17 -18L0 -32L17 -18Z', C.terra)),
    '#8A6418',
  );
  // Window with the evening plaza, on the left; sideboard on the right.
  out +=
    rect(110, 110, 250, 340, C.stone, 'rx="10"') +
    rect(130, 130, 210, 300, '#A9D3EC') +
    clip(
      rect(130, 130, 210, 300, '#000'),
      at(
        130,
        130,
        cloud(r, 120, 70, 130, { top: '#FFFFFF', bottom: '#C9DCEB' }) +
          plain(r, 0, 210, 190, { haze: '#B9CBE0', depth: 80 }) +
          roof(r, -10, 230, 140, 50, { tile: 18, over: 6, slope: 8 }),
      ),
    ) +
    line('M235 130V430M130 270H340', '#F6EFE2', 11) +
    rect(130, 130, 210, 300, 'none', 'stroke="#F6EFE2" stroke-width="13"') +
    rect(92, 446, 286, 20, C.stone, 'rx="4"') +
    geranium(r, 170, 448, 46) +
    geranium(r, 296, 448, 46);
  for (const [x, s] of [
    [86, 1],
    [384, -1],
  ])
    out += g(
      [0, 1, 2, 3]
        .map((i) => {
          const [d, f] = lin(
            [
              [0, '#B5673C'],
              [0.5, '#E3A46E'],
              [1, '#C47A48'],
            ],
            [0, 0, 1, 0],
          );
          return (
            d +
            path(
              `M${i * 17} 0H${i * 17 + 20}Q${i * 13 + 20} 190 ${i * 10 + 14} 380H${i * 10 - 2}Q${i * 13} 190 ${i * 17} 0Z`,
              f,
            )
          );
        })
        .join(''),
      `transform="translate(${x} 88) scale(${s} 1)"`,
    );
  out += line('M56 88H414', '#8A6418', 8) + circle(52, 88, 9, C.gold) + circle(418, 88, 9, C.gold);
  out +=
    contact(1700, 706, 190, 14) +
    wood(r, 1530, 470, 340, 226, '#7E4F31', { rx: 8 }) +
    wood(r, 1516, 456, 368, 20, '#9A6A44', { rx: 6 }) +
    [0, 1]
      .map(
        (i) =>
          rect(1550 + i * 156, 494, 144, 176, dark('#7E4F31', 0.4), 'rx="6"') +
          wood(r, 1556 + i * 156, 500, 132, 164, '#91603C', { vertical: true, rx: 4 }) +
          circle(1674 + i * 26 - (i ? 0 : 0), 584, 6, C.gold),
      )
      .join('');
  out +=
    pot(1580, 456, 44, 40, C.door) +
    leaves(r, 1580, 396, 42, 34, 50, 11, C.olive) +
    at(
      1676,
      456,
      rect(-6, -60, 12, 56, '#A87B3A') +
        ell(0, -4, 30, 8, '#7A5524') +
        path('M-34 -58L-22 -112H22L34 -58Q0 -48 -34 -58Z', '#FFE1A6'),
    ) +
    pool(1676, 380, 210, 170, C.lamp, 0.5) +
    rect(1744, 424, 92, 11, '#B32A35', 'rx="2"') +
    rect(1750, 435, 84, 10, C.indigo, 'rx="2"') +
    rect(1746, 445, 90, 11, C.olive, 'rx="2"') +
    at(
      1790,
      424,
      path('M-15 0Q-18 -26 -9 -30H9Q18 -26 15 0Z', '#F6EFE2') +
        line('M-14 -14q14 6 28 0', C.indigo, 4),
    );
  // Floor, rug.
  out +=
    tiles(r, -320, 672, 2560, 1262, { base: '#B9653F', step: 128 }) +
    rect(-320, 668, 2560, 12, '#7A4E30') +
    groundShade(680, 60, 0.4);
  out +=
    contact(960, 806, 600, 74, 0.4) +
    ell(960, 800, 590, 78, '#40608F') +
    ell(960, 798, 560, 70, '#F0E2C2') +
    ell(960, 798, 534, 64, '#B5503F') +
    ell(960, 798, 380, 44, C.wheat) +
    ell(960, 798, 356, 40, '#40608F');
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2;
    out += ell(960 + Math.cos(a) * 456, 798 + Math.sin(a) * 54, 15, 6, i % 2 ? '#F0E2C2' : C.wheat);
  }
  // Sofa.
  const sofa = '#5F8152';
  const [ds, fs] = lin([
    [0, light(sofa, 0.28)],
    [0.5, sofa],
    [1, dark(sofa, 0.32)],
  ]);
  out +=
    ds +
    contact(930, 712, 380, 18, 0.5) +
    rect(610, 462, 640, 190, fs, 'rx="44"') +
    rect(566, 540, 104, 158, fs, 'rx="40"') +
    rect(1190, 540, 104, 158, fs, 'rx="40"');
  for (const x of [668, 846, 1024])
    out +=
      rect(x, 486, 172, 120, fs, 'rx="26"') +
      line(`M${x + 24} 496Q${x + 86} 488 ${x + 148} 496`, light(sofa, 0.45), 4, 'opacity="0.6"') +
      circle(x + 86, 546, 5, dark(sofa, 0.4));
  out +=
    rect(652, 594, 556, 66, fs, 'rx="22"') +
    line('M838 598V656M1022 598V656', dark(sofa, 0.45), 4, 'opacity="0.7"') +
    rect(640, 654, 580, 40, dark(sofa, 0.25), 'rx="10"') +
    rect(620, 690, 22, 20, C.wood) +
    rect(1218, 690, 22, 20, C.wood);
  // Cushions, a blanket and a sleeping cat.
  out +=
    g(
      rect(-44, -44, 88, 88, '#E3A72F', 'rx="16"') +
        line('M-30 -20H30M-30 0H30M-30 20H30', '#FFF1CC', 6),
      'transform="translate(724 560) rotate(-14)"',
    ) +
    g(
      rect(-42, -42, 84, 84, '#B5503F', 'rx="16"') +
        [
          [-18, -18],
          [18, -18],
          [0, 0],
          [-18, 18],
          [18, 18],
        ]
          .map(([x, y]) => circle(x, y, 7, '#F6DDB0'))
          .join(''),
      'transform="translate(1140 562) rotate(12)"',
    );
  out +=
    ell(930, 584, 64, 26, '#D98C4A') +
    ell(936, 578, 56, 21, '#EDA763') +
    circle(980, 576, 21, '#EDA763') +
    path('M966 562l-3 -17l15 9ZM986 556l9 -14l6 17Z', '#D98C4A') +
    line('M970 578q4 3 8 0M984 578q4 3 8 0', '#6B3E1E', 2.2) +
    path('M978 583l6 0l-3 4Z', '#8E3B34') +
    line('M876 590Q858 606 900 606H944', '#D98C4A', 12) +
    line('M904 562q6 10 2 20M922 558q6 10 2 22M940 558q5 10 1 20', '#C2743A', 5);
  out += blur(14, path('M130 700H380L640 960H260Z', '#FFEEC4', 'opacity="0.34"')) + vignette(0.34);
  return full(out);
};

// ---- The market --------------------------------------------------------------------------------
const fruit = {
  naranja: (x, y, s) =>
    circle(x, y, s, '#C9661F') +
    circle(x + s * 0.12, y - s * 0.12, s * 0.86, '#EE922F') +
    circle(x + s * 0.3, y - s * 0.36, s * 0.24, '#FFDC9A'),
  tomate: (x, y, s) =>
    ell(x, y, s * 1.05, s * 0.92, '#A8252C') +
    ell(x + s * 0.12, y - s * 0.1, s * 0.9, s * 0.76, '#D93A35') +
    circle(x + s * 0.34, y - s * 0.34, s * 0.2, '#FFC4B0') +
    path(
      `M${x} ${y - s * 0.9}l${s * 0.5} ${s * 0.14}l${-s * 0.32} ${s * 0.14}l${-s * 0.18} ${s * 0.3}l${-s * 0.2} ${-s * 0.3}l${-s * 0.34} ${-s * 0.12}Z`,
      '#5E7A3A',
    ),
  patata: (x, y, s) =>
    ell(x, y, s * 1.2, s * 0.86, '#94703F') +
    ell(x + s * 0.1, y - s * 0.1, s * 1.04, s * 0.68, '#C39A5E') +
    circle(x - s * 0.4, y - s * 0.1, s * 0.09, '#7A5A30') +
    circle(x + s * 0.3, y + s * 0.1, s * 0.09, '#7A5A30') +
    ell(x + s * 0.3, y - s * 0.36, s * 0.34, s * 0.13, '#E9CB94', 'opacity="0.8"'),
  cebolla: (x, y, s) =>
    path(
      `M${x} ${y - s * 1.35}Q${x + s * 0.12} ${y - s * 0.8} ${x + s} ${y - s * 0.24}Q${x + s * 1.1} ${y + s * 0.84} ${x} ${y + s * 0.9}Q${x - s * 1.1} ${y + s * 0.84} ${x - s} ${y - s * 0.24}Q${x - s * 0.12} ${y - s * 0.8} ${x} ${y - s * 1.35}Z`,
      '#C98A45',
    ) +
    line(
      `M${x} ${y - s * 0.8}Q${x - s * 0.7} ${y} ${x} ${y + s * 0.8}M${x} ${y - s * 0.8}Q${x + s * 0.7} ${y} ${x} ${y + s * 0.8}`,
      '#9A5F2C',
      s * 0.09,
    ) +
    ell(x + s * 0.44, y - s * 0.16, s * 0.18, s * 0.34, '#F6D9A6', 'opacity="0.8"'),
  manzana: (x, y, s) =>
    circle(x, y, s, '#8E2B2B') +
    circle(x + s * 0.1, y - s * 0.1, s * 0.86, '#C8453A') +
    ell(x - s * 0.2, y + s * 0.1, s * 0.4, s * 0.6, '#E3A24A', 'opacity="0.45"') +
    circle(x + s * 0.34, y - s * 0.36, s * 0.2, '#FFD0BC') +
    line(`M${x} ${y - s * 0.8}q${s * 0.1} ${-s * 0.4} ${s * 0.3} ${-s * 0.5}`, '#5A3A1E', s * 0.14),
  limon: (x, y, s) =>
    ell(x, y, s * 1.15, s * 0.84, '#C99A1E') +
    ell(x + s * 0.08, y - s * 0.08, s * 1, s * 0.7, '#F2CC44') +
    ell(x + s * 0.34, y - s * 0.32, s * 0.3, s * 0.14, '#FFF3BE'),
  lechuga: (x, y, s, r) => leaves(r, x, y, s * 1.2, s * 1.0, 34, s * 0.42, '#7FA045'),
};
export { fruit };

function crate(r, x, y, w, kind, size) {
  let out = contact(x + w / 2, y + 62, w * 0.54, 8);
  const cols = Math.floor(w / (size * 1.8));
  for (let row = 2; row >= 0; row -= 1)
    for (let i = 0; i < cols; i += 1)
      out += fruit[kind](
        x + size + (i + (row % 2) * 0.5) * ((w - size * 1.6) / cols) + r.range(-2, 2),
        y - 4 - row * size * 0.72 + r.range(-2, 2),
        size,
        r,
      );
  for (let i = 0; i < 3; i += 1)
    out += wood(r, x, y + 4 + i * 19, w, 16, r.pick(['#C79A64', '#B98A55', '#D3A874']), { rx: 2 });
  return (
    out +
    wood(r, x + 4, y, 12, 62, '#A5743F', { vertical: true }) +
    wood(r, x + w - 16, y, 12, 62, '#A5743F', { vertical: true })
  );
}

function stall(r, x, w, colour, goods) {
  const top = 214;
  let out = contact(x + w / 2, 706, w * 0.56, 20, 0.5);
  out += rect(x + 10, 350, w - 20, 210, mix(C.shadowDeep, '#7A5A50', 0.45), 'opacity="0.72"');
  for (const px of [x + 12, x + w - 26])
    out += wood(r, px, 300, 14, 400, '#8A5C3A', { vertical: true });
  // Things that hang.
  for (let i = 0; i < 5; i += 1) {
    const hx = x + w * (0.16 + i * 0.17);
    out += line(`M${hx} 330V372`, '#6B4A30', 2.5);
    out +=
      i % 2
        ? Array.from({ length: 6 }, (_, k) =>
            path(`M${hx - 7 + (k % 2) * 12} ${372 + k * 9}q8 8 3 26q-10 -8 -3 -26Z`, '#B32A35'),
          ).join('')
        : Array.from({ length: 7 }, (_, k) =>
            circle(hx - 6 + (k % 2) * 12, 376 + k * 9, 8, k % 3 ? '#F4ECDC' : '#E3D2D6'),
          ).join('');
  }
  out +=
    wood(r, x, 560, w, 142, '#9A6A44', { boards: 4 }) +
    rect(x, 560, w, 26, C.shadowDeep, 'opacity="0.4"');
  const cw = (w - 40) / goods.length;
  goods.forEach(([kind, size], i) => {
    out += g(crate(r, x + 14 + i * (cw + 4), 506, cw - 4, kind, size), '');
  });
  // Awning.
  const n = 12;
  const sw = (w + 44) / n;
  out += rect(x - 14, 340, w + 28, 46, C.shadowDeep, 'opacity="0.35"');
  for (let i = 0; i < n; i += 1) {
    const c = i % 2 ? '#FBF4E6' : colour;
    const x0 = x - 22 + i * sw;
    const t0 = x + 22 + (i * (w - 44)) / n;
    const [d, f] = lin([
      [0, light(c, 0.35)],
      [0.7, c],
      [1, dark(c, 0.14)],
    ]);
    out +=
      d +
      path(`M${t0} ${top}H${t0 + (w - 44) / n}L${x0 + sw} 326H${x0}Z`, f) +
      path(`M${x0} 326H${x0 + sw}V344Q${x0 + sw / 2} 366 ${x0} 344Z`, dark(c, 0.12));
  }
  return (
    out +
    line(`M${x - 22} 326H${x + w + 22}`, '#FFFFFF', 3, 'opacity="0.5"') +
    rect(x + 18, top - 6, w - 36, 10, '#8A5C3A', 'rx="4"')
  );
}

const marketBase = () => {
  const r = rng('mercado');
  let out = paving(r, -320, 692, 2560, 1262, { base: '#C9A57A', warm: '#F3DDB4' });
  out += church(r, 1130, 640, 0.86);
  out +=
    arcade(r, -340, 900, { top: 40, arches: 4 }) + arcade(r, 1330, 930, { top: 20, arches: 4 });
  out +=
    wall(r, 560, 420, 470, 284, { band: 50 }) +
    roof(r, 554, 350, 482, 72, { over: 14, slope: 16, tile: 28 }) +
    solarRoof(554, 350, 482, 72, { over: 14, slope: 16 }) +
    rect(-320, 300, 2560, 404, '#FFE9C8', 'opacity="0.16"');
  // Small flags on lines over the market.
  for (const [y0, dip] of [
    [70, 90],
    [20, 120],
  ]) {
    out += line(`M-320 ${y0}Q960 ${y0 + dip * 2} 2240 ${y0}`, '#8A7A6A', 3);
    for (let i = 0; i < 44; i += 1) {
      const t = (i + 0.5) / 44;
      const x = -320 + 2560 * t;
      const y = y0 + 4 * dip * t * (1 - t);
      out += path(
        `M${x - 18} ${y}h36l-18 34Z`,
        [C.geranium, C.wheat, C.indigo, '#FBF4E6', C.olive][i % 5],
      );
    }
  }
  out += stall(r, -70, 540, C.geranium, [
    ['limon', 15],
    ['manzana', 17],
    ['lechuga', 19],
  ]);
  out += stall(r, 640, 640, '#4C7A5E', [
    ['naranja', 18],
    ['tomate', 17],
    ['cebolla', 16],
    ['patata', 17],
  ]);
  out += stall(r, 1450, 560, '#D98F33', [
    ['patata', 17],
    ['manzana', 17],
    ['limon', 15],
  ]);
  out += groundShade(702, 60, 0.35);
  // Baskets and sacks in front.
  out +=
    contact(566, 776, 90, 12) +
    basket(r, 500, 712, 134, 62) +
    [0, 1, 2, 3, 4].map((i) => fruit.tomate(522 + i * 23, 706 - (i % 2) * 9, 15)).join('');
  out +=
    contact(1370, 780, 90, 12) +
    path('M1306 700Q1296 776 1318 780H1422Q1444 776 1434 700Q1370 716 1306 700Z', '#C9AE7E') +
    path('M1306 700Q1296 776 1318 780H1346Q1330 740 1336 706Z', '#A98E62') +
    ell(1370, 700, 66, 14, '#E3CC9C') +
    [0, 1, 2, 3, 4].map((i) => fruit.patata(1326 + i * 22, 694 - (i % 2) * 8, 14)).join('');
  out += drone(596, 330, 0.95);
  out += pool(960, 880, 1100, 220, '#FFF3D0', 0.3);
  return full(out);
};

// ---- The clock tower ------------------------------------------------------------------------------
const clockBase = () => {
  const r = rng('reloj');
  let out = paving(r, -320, 692, 2560, 1262, { base: '#C9A57A', warm: '#F3DDB4' });
  out +=
    arcade(r, -360, 880, { top: 190, arches: 4 }) + arcade(r, 1400, 880, { top: 170, arches: 4 });
  // Tower.
  const st = '#DCC292';
  const [d, f] = lin(
    [
      [0, dark(st, 0.34)],
      [0.4, st],
      [0.85, light(st, 0.4)],
      [1, light(st, 0.2)],
    ],
    [0, 0, 1, 0],
  );
  out +=
    d +
    rect(646, -180, 628, 884, f) +
    patches(
      r,
      646,
      -180,
      628,
      884,
      [C.stoneDark, light(st, 0.45), '#C9A36B', C.shade],
      150,
      [20, 70],
      [0.14, 0.36],
    );
  for (let row = 0; row < 24; row += 1) {
    const y = -176 + row * 37;
    out += line(`M646 ${y}H1274`, C.stoneDark, 2, 'opacity="0.42"');
    for (let k = 0; k < 7; k += 1)
      out += line(`M${690 + k * 92 + (row % 2) * 46} ${y}v37`, C.stoneDark, 2, 'opacity="0.35"');
  }
  for (const x of [646, 1226])
    for (let k = 0; k < 12; k += 1)
      out += rect(
        x + (k % 2 ? 0 : x < 900 ? 0 : -16),
        -178 + k * 74,
        k % 2 ? 48 : 64,
        70,
        light(st, x < 900 ? 0.04 : 0.36),
        `rx="4" stroke="${C.stoneDark}" stroke-width="2"`,
      );
  out +=
    rect(626, 420, 668, 22, light(st, 0.35), 'rx="4"') +
    rect(632, 442, 656, 20, C.shadow, 'opacity="0.42"');
  // Clock. The face has no hands: the clock is broken, and the tasks tell the time.
  out +=
    blur(12, circle(966, 188, 226, C.shadow, 'opacity="0.5"')) +
    circle(960, 176, 224, light(st, 0.25)) +
    circle(960, 176, 224, 'none', `stroke="${C.stoneDark}" stroke-width="4"`) +
    circle(960, 176, 200, '#2F3338');
  const [dc, fc] = rad(
    [
      [0, '#FFFDF4'],
      [0.75, '#F6EBD0'],
      [1, '#DCC79A'],
    ],
    [0.55, 0.42, 0.62],
  );
  out +=
    dc +
    circle(960, 176, 188, fc) +
    ring(960, 176, 206, 206, { w: 5 }) +
    circle(960, 176, 176, 'none', `stroke="${C.indigo}" stroke-width="3.4"`) +
    circle(960, 176, 122, 'none', `stroke="${C.indigo}" stroke-width="2.4"`);
  for (let i = 0; i < 60; i += 1)
    out += `<path d="M960 4V${i % 5 ? 12 : 18}" stroke="${C.iron}" stroke-width="${i % 5 ? 2 : 5}" transform="rotate(${i * 6} 960 176)"/>`;
  // Numbers as drawn Roman strokes (shapes, not text).
  const roman = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  roman.forEach((num, i) => {
    let x = 0;
    let body = '';
    for (const c of num) {
      if (c === 'I') {
        body += `M${x + 3} 0V34`;
        x += 9;
      }
      if (c === 'V') {
        body += `M${x} 0L${x + 9} 34L${x + 18} 0`;
        x += 22;
      }
      if (c === 'X') {
        body += `M${x} 0L${x + 18} 34M${x + 18} 0L${x} 34`;
        x += 22;
      }
    }
    out += `<g transform="rotate(${i * 30} 960 176) translate(${960 - x / 2 + 1} 26)"><path d="${body}" fill="none" stroke="#2B2A4A" stroke-width="5"/></g>`;
  });
  for (let i = 0; i < 16; i += 1)
    out += `<path d="M960 100Q974 138 960 160Q946 138 960 100Z" fill="${i % 2 ? C.gold : C.indigo}" opacity="0.8" transform="rotate(${i * 22.5} 960 176)"/>`;
  out +=
    circle(960, 176, 15, C.iron) +
    circle(960, 176, 8, '#0E1116') +
    line('M870 262q30 -20 46 10l20 -8M1050 90q14 20 -4 34', '#9A8463', 2.4, 'opacity="0.8"');
  // Door and lamps.
  out +=
    path('M846 704V560Q846 474 960 472Q1074 474 1074 560V704Z', light(st, 0.3)) +
    path('M866 704V562Q866 494 960 492Q1054 494 1054 562V704Z', '#4A3324') +
    clip(
      path('M872 704V564Q872 500 960 498Q1048 500 1048 564V704Z', '#000'),
      wood(r, 872, 490, 176, 214, '#7B5234', { vertical: true, boards: 6 }) +
        [560, 650]
          .map(
            (y) =>
              rect(872, y, 176, 12, C.iron) +
              Array.from({ length: 7 }, (_, i) => circle(884 + i * 25, y + 6, 4, '#7C889C')).join(
                '',
              ),
          )
          .join('') +
        rect(957, 498, 6, 206, '#2B1712'),
    ) +
    circle(944, 616, 8, 'none', `stroke="${C.iron}" stroke-width="4"`);
  for (const x of [776, 1144]) out += line(`M${x} 516v-24`, C.iron, 6) + lantern(x, 520, 50, false);
  // Ivy and pigeons.
  for (const [x, y, rx, ry, k] of [
    [668, 620, 40, 90, 120],
    [660, 500, 26, 60, 60],
    [1254, 650, 34, 60, 80],
  ])
    out += leaves(r, x, y, rx, ry, k, 13, C.olive);
  for (const [x, s] of [
    [700, 1],
    [742, -1],
    [1210, -1],
  ])
    out += g(
      ell(0, -10, 16, 9, '#8794AE') +
        path('M-10 -12Q-26 -10 -28 -4L-8 -6Z', '#5D6A8C') +
        circle(13, -20, 6, '#5D7A86') +
        path('M18 -20l7 2l-7 2Z', C.lamp) +
        circle(14.6, -21, 1.3, '#12151A'),
      `transform="translate(${x} 422) scale(${s} 1)"`,
    );
  out +=
    groundShade(702, 70, 0.4) +
    contact(960, 712, 360, 16, 0.4) +
    geranium(r, 818, 722, 60) +
    geranium(r, 1102, 722, 60) +
    geranium(r, 1330, 726, 70) +
    geranium(r, 590, 726, 64);
  out += pool(1080, 900, 1000, 220, '#FFF3D0', 0.28);
  return full(out);
};

// ---- La Fiesta del Pueblo ----------------------------------------------------------------------------
const nightSky = () => {
  const r = rng('night');
  let out =
    sky('#0D1734', '#1E2C5C', '#4A4A80', 0.44) +
    pool(420, -10, 380, 300, '#9FB4E8', 0.45) +
    circle(420, -10, 52, '#F4EFD8') +
    circle(406, -22, 12, '#DAD6C4') +
    circle(438, 6, 8, '#DAD6C4') +
    circle(430, -30, 5, '#DAD6C4');
  for (let i = 0; i < 150; i += 1)
    out += circle(
      r.range(-320, 2240),
      r.range(-180, 330),
      r.range(1.4, 3.6),
      r.pick(['#FFFFFF', '#FFE9B8', '#C9D6F6']),
      `opacity="${r.range(0.4, 1).toFixed(2)}"`,
    );
  return full(out);
};

const paperLantern = (x, y, s, c) => {
  const [d, f] = rad(
    [
      [0, '#FFF6D0'],
      [0.45, light(c, 0.35)],
      [1, c],
    ],
    [0.5, 0.55, 0.62],
  );
  return (
    line(`M${x} ${y - s - 12}V${y - s}`, '#2B2A33', 2.4) +
    d +
    ell(x, y, s * 0.92, s, f) +
    [-0.55, 0, 0.55]
      .map((k) =>
        line(
          `M${x - s * 0.9 * Math.sqrt(1 - k * k)} ${y + s * k}Q${x} ${y + s * (k + 0.12)} ${x + s * 0.9 * Math.sqrt(1 - k * k)} ${y + s * k}`,
          dark(c, 0.15),
          1.6,
          'opacity="0.5"',
        ),
      )
      .join('') +
    rect(x - s * 0.36, y - s * 1.06, s * 0.72, s * 0.16, '#4A2C17', 'rx="2"') +
    rect(x - s * 0.3, y + s * 0.92, s * 0.6, s * 0.14, '#4A2C17', 'rx="2"') +
    line(`M${x} ${y + s * 1.06}v${s * 0.4}`, c, 4)
  );
};
export { paperLantern };

const fiestaBase = () => {
  const r = rng('fiesta');
  let day = paving(r, -320, 692, 2560, 1262, { base: '#B48E70', warm: '#E3B98A' });
  day += church(r, 960, 702, 0.9);
  day +=
    arcade(r, -340, 900, { top: 120, arches: 4, lamps: 0.92 }) +
    arcade(r, 1330, 930, { top: 110, arches: 4, lamps: 0.92 });
  day +=
    wall(r, 560, 470, 270, 234, { band: 46 }) +
    roof(r, 554, 402, 282, 70, { over: 12, slope: 14, tile: 26 }) +
    solarRoof(554, 402, 282, 70, { over: 12, slope: 14 }) +
    windowBox(r, 640, 524, 70, 88, { glow: 0.95, pots: 1 });
  day +=
    wall(r, 1100, 470, 230, 234, { band: 46 }) +
    roof(r, 1094, 402, 242, 70, { over: 12, slope: 14, tile: 26 }) +
    solarRoof(1094, 402, 242, 70, { over: 12, slope: 14 }) +
    windowBox(r, 1180, 524, 70, 88, { glow: 0.95, pots: 1 });
  // Night falls on everything; the lights come after.
  let out = `<filter id="nightfall" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="0.5 0.06 0.02 0 0.01  0.05 0.52 0.04 0 0.02  0.06 0.12 0.62 0 0.07  0 0 0 1 0"/></filter>${g(day, 'filter="url(#nightfall)"')}`;
  out += pool(960, 640, 1300, 420, '#FFAE5C', 0.42) + pool(960, 860, 1200, 240, '#FFC27A', 0.4);
  for (const x of [600, 675, 1215]) out += pool(x, 568, 110, 100, C.sun, 0.5);
  for (const x of [-230, -10, 210, 430, 1446, 1678, 1910, 2142])
    out += pool(x, 240, 120, 120, C.sun, 0.34);
  // The light lines shine at night.
  out +=
    glow('M-358 131H578', 4.5) +
    glow('M1312 121H2278', 4.5) +
    glow('M-340 705H560M1330 705H2260', 4) +
    ring(960, 104, 101, 19, { part: 'near', w: 4 }) +
    ring(960, 112, 128, 25, { part: 'near', w: 2.2, colour: AMBER }) +
    drone(1190, 330, 1) +
    drone(700, 350, 0.75);
  // Stage with the radio of Rosa.
  out +=
    contact(1650, 716, 340, 18, 0.6) +
    wood(r, 1590, 600, 620, 110, '#7E4F31', { vertical: true, boards: 12 }) +
    wood(r, 1576, 584, 648, 22, '#A8764A', { rx: 4 }) +
    Array.from({ length: 9 }, (_, i) =>
      path(`M${1590 + i * 70} 606h70q-35 44 -70 0Z`, i % 2 ? C.wheat : C.geranium),
    ).join('') +
    pool(1880, 560, 330, 150, C.lamp, 0.5);
  out += at(
    1720,
    484,
    rect(0, 12, 136, 88, '#8A5230', 'rx="16"') +
      rect(9, 20, 118, 70, '#A86A3E', 'rx="11"') +
      rect(16, 27, 60, 46, '#E9D4A4', 'rx="7"') +
      circle(101, 48, 20, C.iron) +
      circle(101, 48, 17, '#FFE0A0') +
      line('M101 48L111 38', '#B32A35', 3),
  );
  out += at(
    1960,
    584,
    path('M-22 0Q-40 -26 -22 -50Q-30 -74 0 -78Q30 -74 22 -50Q40 -26 22 0Z', '#C98A45') +
      circle(0, -40, 12, '#3A2417') +
      rect(-5, -170, 10, 96, '#5A3420') +
      rect(-9, -186, 18, 24, '#4A2C17', 'rx="3"') +
      line('M-2 -170V-14M2 -170V-14', '#F6E3B8', 1),
    1.05,
  );
  // Long table with food.
  out +=
    contact(140, 716, 330, 16, 0.6) +
    rect(-170, 606, 600, 26, '#FBF4E6', 'rx="4"') +
    path(
      `M-170 626H430V668${Array.from({ length: 12 }, () => 'q-25 24 -50 0').join('')}Z`,
      '#EFE2CC',
    ) +
    rect(-150, 670, 14, 40, C.wood) +
    rect(396, 670, 14, 40, C.wood);
  out +=
    loaf(r, -90, 606, 42) +
    loaf(r, 24, 606, 70, 'barra') +
    [0, 1, 2, 3].map((i) => fruit.naranja(136 + i * 24, 594 - (i % 2) * 12, 14)).join('') +
    at(
      268,
      606,
      path('M-22 0Q-28 -40 -10 -48V-64H10V-48Q28 -40 22 0Z', '#C9D9E3') +
        path('M-20 -4Q-24 -30 -12 -36H12Q24 -30 20 -4Z', '#8E2B4A'),
    ) +
    at(340, 606, path('M-34 0L-26 -26H26L34 0Z', '#EFC255') + ell(0, -26, 27, 6, '#FBDD8C'));
  // Bulbs and paper lanterns on lines.
  const strings = [
    [-20, 150, 13, 34],
    [-120, 210, 15, 28],
  ];
  const colours = ['#E8973A', '#C93A3A', '#4E9A62', '#F0C23C', '#4B79C4', '#B2508E'];
  for (const [y0, dip, count, size] of strings) {
    out += line(`M-320 ${y0}Q960 ${y0 + dip * 2} 2240 ${y0}`, '#3A3448', 4);
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const x = -320 + 2560 * t;
      const y = y0 + 4 * dip * t * (1 - t) + size + 12;
      const c = colours[(i * 5 + (size > 30 ? 0 : 2)) % 6];
      out +=
        pool(x, y, size * 3.4, size * 3.4, mix(c, C.lamp, 0.6), 0.62) + paperLantern(x, y, size, c);
    }
  }
  out += Array.from({ length: 40 }, () =>
    g(
      rect(-5, -3, 10, 6, r.pick(colours), 'rx="1"'),
      `transform="translate(${r.range(-300, 2220)} ${r.range(720, 1000)}) rotate(${r.range(0, 180)})" opacity="0.75"`,
    ),
  ).join('');
  return full(out);
};

const Z = 'art/zone1/';
const FULLSIZE = { width: 2560, height: 1440 };
export const puebloArt = [
  { file: `${Z}plaza_sky_day.webp`, ...FULLSIZE, scale: 0.4, style: 'soft', draw: daySky },
  { file: `${Z}plaza_far_hills.webp`, ...FULLSIZE, scale: 0.6, style: 'scene', draw: dayHills },
  { file: `${Z}plaza_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: plazaBase },
  { file: `${Z}panaderia_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: bakeryBase },
  {
    file: `${Z}panaderia_mid_counter.webp`,
    width: 1200,
    height: 200,
    scale: 1.4,
    style: 'scene',
    draw: counter,
  },
  { file: `${Z}carmen_casa_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: carmenBase },
  { file: `${Z}mercado_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: marketBase },
  { file: `${Z}reloj_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: clockBase },
  { file: `${Z}fiesta_sky_night.webp`, ...FULLSIZE, scale: 0.5, style: 'clean', draw: nightSky },
  { file: `${Z}fiesta_mid_base.webp`, ...FULLSIZE, style: 'scene', draw: fiestaBase },
];
