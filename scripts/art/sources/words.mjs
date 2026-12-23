/** The pictures of the words: things on cards, in tasks and in the scenes. No text inside. */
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
  leaves,
  light,
  lin,
  line,
  mix,
  path,
  patches,
  pool,
  rad,
  rect,
  rng,
  svg,
  tiles,
  windowBox,
  wood,
} from '../lib.mjs';
import { chair, door, floorLamp, houseFront, key, letter, table, wallMap } from './casa.mjs';
import { head, person, strands, torso } from './characters.mjs';
import { fountain, fruit, loaf } from './pueblo.mjs';

const W = 320;
const H = 220;
/** A soft round spot of colour behind a thing. */
const spot = (colour, a = 0.5) => ell(160, 116, 150, 100, colour, `opacity="${a}"`);
const inner = (text) => text.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

// ---- Family: small portraits in an oval frame ------------------------------------------------
const portrait = (bg, body) => {
  const [d, f] = rad(
    [
      [0, light(bg, 0.55)],
      [1, bg],
    ],
    [0.6, 0.35, 0.75],
  );
  const [dg, fg] = lin(
    [
      [0, '#FFE9A8'],
      [0.5, C.gold],
      [1, '#8A6418'],
    ],
    [0, 0, 1, 1],
  );
  return (
    d +
    dg +
    ell(163, 114, 104, 104, C.shadow, 'opacity="0.3"') +
    ell(160, 110, 104, 106, fg) +
    ell(160, 110, 94, 96, f) +
    clip(ell(160, 110, 94, 96, '#000'), body)
  );
};
const relative = ({ skin, top, hair, eyes = {}, scale = 1.36, y = 0, collar = '', ...rest }) =>
  portrait(
    rest.bg,
    at(
      160,
      92 + y,
      torso(0, 52, 210, top, { shoulder: 54, waist: 50 }) +
        collar +
        head({
          cx: 0,
          cy: 0,
          skin,
          face: rest.face ?? 'rest',
          neckTo: 62,
          eyes: { gap: 12.6, ...eyes },
          ...rest,
          ...hair,
        }),
      scale,
    ),
  );

const family = {
  abuela: () =>
    relative({
      bg: '#C9A3B0',
      skin: '#D8AB8C',
      top: '#8E5A7A',
      y: -2,
      eyes: { brow: '#C9C3B8', glasses: '#7A4E30', old: true },
      collar:
        line('M-26 60Q0 84 26 60', '#FFF8EC', 5) +
        [-20, -10, 0, 10, 20]
          .map((x) => circle(x, 70 - Math.abs(x) * 0.3 + 4, 3, '#FFF8EC'))
          .join(''),
      hair: {
        hairBack:
          circle(2, -46, 19, '#CFCAC0') +
          circle(3, -48, 16, '#ECE8E0') +
          ell(0, -8, 38, 36, '#CFCAC0'),
        hairFront: strands(
          'M-37 0Q-42 -42 0 -42Q42 -42 37 0Q34 -18 16 -24Q-6 -20 -22 -22Q-34 -14 -37 0Z',
          '#E6E1D8',
          [
            'M-34 -8Q-24 -32 0 -38',
            'M-28 -16Q-8 -34 20 -36',
            'M-10 -22Q14 -36 32 -22',
            'M8 -26Q28 -28 36 -6',
          ],
          2.6,
        ),
      },
    }),
  abuelo: () =>
    relative({
      bg: '#A9B98A',
      skin: '#D2A07E',
      top: '#7A6A52',
      y: -2,
      rx: 34,
      neck: 14,
      cheeks: '#D9695A',
      eyes: { brow: '#DAD5CB', old: true },
      collar:
        path('M-20 52L0 84L20 52L26 62L4 96L0 90L-4 96L-26 62Z', '#F6EFE2') +
        line('M0 90V160', '#5C4E3C', 3),
      hair: {
        hairBack: ell(-34, 0, 9, 16, '#ECE8E0') + ell(34, 0, 9, 16, '#FAF7F0'),
        hairFront:
          path('M-18 24Q-9 15 0 21Q9 15 18 24Q9 26 0 24Q-9 26 -18 24Z', '#ECE8E0') +
          path(
            'M-35 -4Q-40 -26 -24 -32Q-28 -18 -35 -4ZM35 -4Q40 -26 24 -32Q28 -18 35 -4Z',
            '#ECE8E0',
          ) +
          line('M-16 -20q16 -5 32 0M-12 -26q12 -3 24 0', '#A97E60', 1.4, 'opacity="0.5"'),
      },
    }),
  padre: () =>
    relative({
      bg: '#8FB0C9',
      skin: '#C48A66',
      top: '#3F5E9A',
      rx: 33,
      neck: 14,
      eyes: { brow: '#3A2A22' },
      collar: path('M-20 52L0 78L20 52L28 64L6 90L0 82L-6 90L-28 64Z', '#6F8CC4'),
      beard: path(
        'M-36 4Q-28 22 -16 18Q0 10 16 18Q28 22 36 4V52H-36Z',
        '#4A372B',
        'opacity="0.85"',
      ),
      hair: {
        hairBack: '',
        hairFront: strands(
          'M-35 -4Q-40 -42 2 -42Q38 -42 35 -4Q32 -18 16 -20Q-10 -12 -24 -20Q-32 -14 -35 -4Z',
          '#3A2A22',
          ['M-32 -10Q-20 -32 4 -36', 'M-24 -18Q-4 -34 22 -34', 'M0 -20Q20 -32 33 -14'],
          2.6,
        ),
      },
    }),
  madre: () =>
    relative({
      bg: '#E3B08A',
      skin: '#C08A68',
      top: '#B5503F',
      eyes: { brow: '#4A2C1C', lash: true },
      mouth: 11,
      collar:
        path('M-22 50Q0 92 22 50L12 48Q0 64 -12 48Z', '#C08A68') +
        line('M-14 58Q0 80 14 58', C.gold, 1.8) +
        circle(0, 72, 3.4, C.door),
      hair: {
        hairBack: path(
          'M-38 -4Q-44 -44 0 -44Q44 -44 40 0Q46 40 40 66Q20 74 0 66Q-24 74 -42 64Q-46 30 -38 -4Z',
          '#5A3524',
        ),
        hairFront: strands(
          'M-36 40Q-46 0 -34 -24Q-20 -46 6 -44Q40 -40 38 10Q42 36 34 56Q30 30 31 6Q30 -14 8 -26Q-10 -8 -30 -6Q-32 18 -36 40Z',
          '#6B402A',
          [
            'M-36 20Q-38 -14 -10 -34',
            'M-30 -8Q-10 -16 6 -34',
            'M8 -28Q34 -20 34 20',
            'M12 -36Q40 -20 36 40',
          ],
          3,
        ),
      },
    }),
  hermano: () =>
    relative({
      bg: '#9FC2A8',
      skin: '#C99270',
      top: '#4E9A62',
      child: true,
      ry: 35,
      neck: 11,
      y: 2,
      eyes: { brow: '#5A3A24' },
      collar: line('M-18 56Q0 74 18 56', '#FFF8EC', 5),
      face: 'happy',
      hair: {
        hairBack: '',
        hairFront: strands(
          'M-34 0Q-44 -34 -14 -40L-18 -50L2 -42L10 -52L16 -40Q42 -34 34 0Q30 -14 22 -18L12 -12L6 -20L-6 -11L-12 -20L-24 -10Q-31 -8 -34 0Z',
          '#6B452C',
          ['M-30 -8Q-24 -30 0 -36', 'M-14 -14Q0 -32 18 -36', 'M8 -16Q24 -28 32 -10'],
          2.8,
        ),
      },
    }),
  hermana: () =>
    relative({
      bg: '#E8A9A0',
      skin: '#CB9472',
      top: '#D98F33',
      child: true,
      ry: 35,
      neck: 10,
      y: 2,
      eyes: { brow: '#3A261C', lash: true },
      face: 'happy',
      collar: path('M-24 52Q0 70 24 52L26 62Q12 78 0 66Q-12 78 -26 62Z', '#FFF8EC'),
      hair: {
        hairBack:
          ell(0, -6, 38, 36, '#2F2019') +
          [-1, 1]
            .map(
              (s) =>
                [0, 1, 2, 3]
                  .map((i) =>
                    ell(s * (40 + i * 1.5), 12 + i * 15, 10 - i, 10, i % 2 ? '#3E2B20' : '#54392A'),
                  )
                  .join('') +
                circle(s * 45, 70, 5, C.geranium) +
                ell(s * 46, 82, 7, 10, '#3E2B20'),
            )
            .join(''),
        hairFront: strands(
          'M-35 4Q-42 -42 0 -42Q42 -42 35 4Q32 -14 2 -30Q-32 -14 -35 4Z',
          '#3E2B20',
          [
            'M-32 -4Q-22 -28 0 -36',
            'M-26 -14Q-14 -28 0 -34',
            'M32 -4Q22 -28 0 -36',
            'M26 -14Q14 -28 0 -34',
          ],
          2.6,
        ),
      },
    }),
  nina: () => portrait('#F2C98C', at(36, 26, person('lucia', 'happy'), 1.3)),
};

// ---- Places and big things ------------------------------------------------------------------------
const card = (body) => {
  const s = '<rect x="6" y="6" width="308" height="208" rx="22"/>';
  return clip(s, body);
};

function bed(r, x, y, s) {
  const b = '#8A5C3A';
  const quilt = C.indigo;
  const [d, f] = lin([
    [0, light(quilt, 0.25)],
    [1, dark(quilt, 0.2)],
  ]);
  let out =
    d +
    contact(140, 158, 150, 10, 0.4) +
    wood(r, 0, 20, 16, 138, b, { vertical: true, rx: 6 }) +
    wood(r, 8, 34, 24, 84, light(b, 0.1), { vertical: true, rx: 6 }) +
    wood(r, 268, 70, 16, 88, b, { vertical: true, rx: 6 });
  out +=
    rect(18, 108, 254, 30, dark(b, 0.2), 'rx="4"') +
    path('M22 84Q22 74 34 74H262Q272 74 272 84V122H22Z', '#FFFDF5') +
    path('M96 72Q180 62 264 72Q276 74 276 86V132Q180 140 92 132Z', f);
  for (let i = 0; i < 9; i += 1)
    for (let k = 0; k < 3; k += 1)
      out += path(
        `M${110 + i * 18 + (k % 2) * 9} ${82 + k * 17}l7 7l-7 7l-7 -7Z`,
        k % 2 ? C.wheat : '#F6EFE2',
        'opacity="0.85"',
      );
  out +=
    path('M92 72Q100 100 92 132H112Q118 100 112 71Z', '#F6EFE2') +
    ell(62, 72, 34, 17, '#DDE3EE') +
    ell(63, 69, 32, 14, '#FFFFFF');
  return at(x, y, out, s);
}
function box(r, x, y, s, open = false) {
  const c = '#C79A64';
  let out = contact(60, 82, 66, 8, 0.45);
  if (open)
    out +=
      path('M6 22L-14 -4L46 -12L62 14Z', dark(c, 0.15)) +
      path('M62 14L118 22L134 0L78 -12Z', light(c, 0.2)) +
      path('M4 20H116V34H4Z', '#5A3F26');
  out += wood(r, 0, open ? 24 : 12, 120, open ? 58 : 70, c, { boards: 3, rx: 3 });
  if (!open)
    out +=
      path('M0 14L14 0H106L120 14Z', light(c, 0.35)) +
      rect(50, 4, 20, 30, '#E6D3AE', 'opacity="0.9"');
  out +=
    rect(0, 24, 10, 58, dark(c, 0.15)) +
    rect(110, 24, 10, 58, dark(c, 0.05)) +
    [32, 52, 72]
      .map((yy) => circle(5, yy, 1.8, '#4A2C17') + circle(115, yy, 1.8, '#4A2C17'))
      .join('');
  return at(x, y, out, s);
}
const smallKey = (x, y, s, a = 90) => {
  const k = at(-48, -80, inner(key()));
  return g(
    blur(
      5,
      `<g transform="translate(3 6)" opacity="0.35">${rect(-20, -76, 40, 150, C.shadowDeep, 'rx="18"')}</g>`,
    ) + k,
    `transform="translate(${x} ${y}) rotate(${a}) scale(${s})"`,
  );
};
const halo = (x, y, r) => pool(x, y, r, r * 0.8, '#FFE08A', 0.85);
const smallTable = (r, y = 96) =>
  contact(160, 206, 120, 8, 0.4) +
  wood(r, 62, y + 14, 14, 106 - (y - 90), dark(C.wood, 0.1), { vertical: true }) +
  wood(r, 244, y + 14, 14, 106 - (y - 90), dark(C.wood, 0.1), { vertical: true }) +
  wood(r, 56, y + 12, 208, 18, dark(C.wood, 0.15)) +
  wood(r, 40, y, 240, 16, '#A8764A', { rx: 6 }) +
  rect(44, y + 1, 232, 4, '#F3D3A2', 'rx="2" opacity="0.6"');
const book = (r, x, y, s, c = '#B5503F') =>
  at(
    x,
    y,
    rect(4, 6, 100, 22, C.shadow, 'opacity="0.35" rx="4"') +
      rect(0, 0, 100, 24, dark(c, 0.2), 'rx="5"') +
      rect(8, 5, 94, 14, '#FBF0D6') +
      line('M10 9H100M10 13H100M10 16H100', '#D6C49C', 1) +
      rect(0, 0, 100, 6, c, 'rx="3"') +
      rect(0, 18, 100, 6, dark(c, 0.1), 'rx="3"') +
      rect(0, 0, 10, 24, c, 'rx="4"'),
    s,
  );
const colourPot = (colour) => {
  const [d, f] = lin(
    [
      [0, '#8D97A8'],
      [0.6, '#DDE3EA'],
      [0.85, '#FFFFFF'],
      [1, '#B9C3D0'],
    ],
    [0, 0, 1, 0],
  );
  const c2 = colour === '#F6F1E6' ? '#D7D3CE' : dark(colour, 0.3);
  return (
    spot(colour === '#F6F1E6' ? '#8FA6C8' : mix(colour, '#FFFFFF', 0.6), 0.55) +
    d +
    contact(150, 192, 92, 10, 0.4) +
    rect(78, 78, 144, 112, f, 'rx="8"') +
    rect(78, 112, 144, 48, colour) +
    rect(78, 112, 40, 48, c2, 'opacity="0.35"') +
    ell(150, 78, 72, 17, '#A9B3C2') +
    ell(150, 77, 64, 13, colour) +
    ell(166, 74, 30, 4.5, light(colour, 0.55), 'opacity="0.8"') +
    path(
      'M84 80Q80 110 88 132Q94 146 98 130Q100 112 104 118Q110 150 118 138Q122 118 120 90Z',
      colour,
    ) +
    path(
      'M88 92Q86 112 92 128',
      'none',
      `stroke="${light(colour, 0.6)}" stroke-width="4" stroke-linecap="round" opacity="0.7"`,
    ) +
    line('M80 84Q150 30 220 84', '#8D97A8', 4) +
    g(
      wood(rng('b'), -7, -74, 14, 66, '#A8764A', { vertical: true, rx: 6 }) +
        rect(-12, -12, 24, 18, '#C9CFD8', 'rx="2"') +
        path('M-12 6H12Q16 34 2 50Q-14 34 -12 6Z', colour) +
        line('M-4 12Q-4 30 0 40M5 12Q6 28 3 38', c2, 2.4, 'opacity="0.7"'),
      'transform="translate(250 118) rotate(24)"',
    )
  );
};
const doorCard = (colour) => {
  const r = rng(colour);
  return card(
    rect(0, 0, W, H, '#F3E8D4') +
      patches(r, 0, 0, W, H, ['#FFFFFF', C.shade, '#EADCC4'], 30, [20, 60], [0.15, 0.4]) +
      rect(0, 188, W, 40, C.stone) +
      rect(102, 14, 116, 178, light(C.stone, 0.1), 'rx="46"') +
      at(112, 24, door(colour, `door${colour}`), 0.312),
  );
};
const sea = (r, y, h) => {
  const [d, f] = lin([
    [0, '#5FA3C9'],
    [1, '#2F6E9E'],
  ]);
  return (
    d +
    rect(0, y, W, h, f) +
    Array.from({ length: 34 }, () => {
      const yy = y + r() * h;
      const w = 10 + ((yy - y) / h) * 30;
      return line(
        `M${r() * W} ${yy}q${w / 4} -4 ${w / 2} 0t${w / 2} 0`,
        r() < 0.5 ? '#E6F5FA' : '#8CC2DC',
        2.2,
        'opacity="0.75"',
      );
    }).join('')
  );
};
const boat = (x, y, s) =>
  at(
    x,
    y,
    path('M-34 0H34L22 18H-24Z', '#B5503F') +
      rect(-34, -2, 68, 5, '#FFF8EC') +
      line('M0 0V-66', C.wood, 3.4) +
      path('M4 -64Q40 -34 34 -8H4Z', '#FFFDF5') +
      path('M-3 -54Q-26 -30 -24 -8H-3Z', '#EADFC8'),
    s,
  );
const skyCard = (r) => {
  const [d, f] = lin([
    [0, '#6FB2E2'],
    [1, '#D9EEF6'],
  ]);
  return d + rect(0, 0, W, H, f) + cloud(r, 80, 60, 110, { top: '#FFFFFF', bottom: '#C9DFEE' });
};
const jar = (x, y, s) =>
  at(
    x,
    y,
    path('M-26 0Q-34 -44 -14 -58V-76H14V-58Q34 -44 26 0Z', '#C9D9E3') +
      path('M-24 -4Q-30 -36 -16 -46H16Q30 -36 24 -4Z', '#8DC0DC'),
    s,
  );

const things = {
  // Food and drink.
  agua: [
    160,
    320,
    () => {
      const [d, f] = lin(
        [
          [0, '#7FB9D8'],
          [0.35, '#CFE9F4'],
          [0.6, '#A5D3E8'],
          [1, '#5E9CC0'],
        ],
        [0, 0, 1, 0],
      );
      return (
        d +
        contact(80, 308, 60, 8, 0.4) +
        path(
          'M58 34H102V62Q132 84 132 122V292Q132 310 114 310H46Q28 310 28 292V122Q28 84 58 62Z',
          f,
          'opacity="0.92"',
        ) +
        rect(54, 10, 52, 26, C.indigo, 'rx="6"') +
        rect(54, 10, 52, 8, '#6F8CC4', 'rx="4"') +
        [62, 70, 78, 86, 94].map((x) => line(`M${x} 20V34`, dark(C.indigo, 0.3), 2)).join('') +
        rect(28, 158, 104, 72, '#FFFDF5') +
        path('M80 168Q104 200 80 220Q56 200 80 168Z', '#5E9CC0') +
        line('M72 200q2 10 10 12', '#FFFFFF', 3) +
        line('M42 120V280', '#FFFFFF', 8, 'opacity="0.6"') +
        line('M34 252H126M34 270H126', '#5E9CC0', 2.4, 'opacity="0.5"') +
        [
          [100, 110],
          [60, 130],
          [92, 138],
          [70, 92],
        ]
          .map(([x, y]) => circle(x, y, 4, '#FFFFFF', 'opacity="0.7"'))
          .join('')
      );
    },
  ],
  leche: [
    180,
    320,
    () => {
      const [d, f] = lin(
        [
          [0, '#B9C3D6'],
          [0.4, '#F6F4EE'],
          [0.75, '#FFFFFF'],
          [1, '#D5DAE4'],
        ],
        [0, 0, 1, 0],
      );
      return (
        d +
        contact(90, 308, 70, 9, 0.4) +
        path(
          'M64 38H116V78Q150 104 150 146V290Q150 310 130 310H50Q30 310 30 290V146Q30 104 64 78Z',
          '#DDE8EF',
        ) +
        path(
          'M66 60H114V84Q142 108 142 148V288Q142 302 128 302H52Q38 302 38 288V148Q38 108 66 84Z',
          f,
        ) +
        rect(58, 8, 64, 34, C.indigo, 'rx="8"') +
        rect(58, 8, 64, 10, '#6F8CC4', 'rx="5"') +
        rect(38, 172, 104, 74, '#7FA9CF') +
        at(
          90,
          212,
          ell(0, 6, 24, 17, '#FFFFFF') +
            ell(-26, -6, 9, 5, '#FFFFFF', 'transform="rotate(20 -26 -6)"') +
            ell(26, -6, 9, 5, '#FFFFFF', 'transform="rotate(-20 26 -6)"') +
            path('M-14 -10Q0 -30 14 -10Q20 4 10 14H-10Q-20 4 -14 -10Z', '#FFFFFF') +
            path('M4 -20Q16 -16 14 -2Q4 -4 4 -20Z', '#4A4A55') +
            ell(0, 12, 12, 8, '#EBB5A5') +
            circle(-6, -4, 2.2, '#2B211C') +
            circle(7, -4, 2.2, '#2B211C') +
            circle(-4, 12, 1.6, '#8E5A4A') +
            circle(4, 12, 1.6, '#8E5A4A'),
        ) +
        line('M50 152V290', '#FFFFFF', 7, 'opacity="0.8"')
      );
    },
  ],
  pan: [
    300,
    200,
    () => contact(150, 184, 134, 10, 0.4) + at(150, 178, loaf(rng('pan1'), 0, 0, 132)),
  ],
  barra: [
    420,
    140,
    () => contact(210, 122, 190, 9, 0.4) + loaf(rng('barra2'), 210, 118, 200, 'barra'),
  ],
  huevos: [
    320,
    200,
    () => {
      const egg = (x, y, s, c, a) => {
        const [d, f] = rad(
          [
            [0, light(c, 0.6)],
            [0.6, c],
            [1, dark(c, 0.26)],
          ],
          [0.62, 0.32, 0.75],
        );
        return (
          d +
          `<path d="M0 -${s * 1.3}Q${s} -${s} ${s} ${s * 0.1}Q${s} ${s} 0 ${s}Q-${s} ${s} -${s} ${s * 0.1}Q-${s} -${s} 0 -${s * 1.3}Z" fill="${f}" transform="translate(${x} ${y}) rotate(${a})"/>`
        );
      };
      const r = rng('huevos');
      let straw = '';
      for (let i = 0; i < 70; i += 1)
        straw += line(
          `M${r.range(40, 260)} ${r.range(134, 170)}q${r.range(-30, 30)} ${r.range(-14, 14)} ${r.range(-44, 44)} ${r.range(-12, 16)}`,
          r.pick([C.wheat, '#C99A4C', '#F2DCA0', '#A87F3C']),
          3.4,
        );
      return (
        contact(160, 184, 130, 10, 0.4) +
        ell(160, 156, 128, 30, '#8A6430') +
        egg(96, 118, 40, '#E3B58E', -14) +
        egg(226, 118, 40, '#F3E3CB', 12) +
        egg(161, 104, 44, '#EBC7A2', 2) +
        straw
      );
    },
  ],
  queso: [
    320,
    220,
    () => {
      const c = '#F0C24B';
      return (
        contact(160, 196, 140, 10, 0.4) +
        path('M20 128L214 36Q292 58 302 118V186L20 196Z', dark(c, 0.24)) +
        path('M20 128L214 36Q292 58 302 118Z', light(c, 0.35)) +
        path('M20 128L302 118V186L20 196Z', c) +
        path('M214 36Q292 58 302 118V186L290 186V122Q280 66 206 40Z', '#8E5A2A') +
        [
          [80, 158, 16],
          [140, 144, 11],
          [192, 166, 18],
          [246, 144, 12],
          [118, 178, 8],
          [270, 172, 8],
        ]
          .map(
            ([x, y, s]) =>
              ell(x, y, s, s * 0.86, dark(c, 0.36)) +
              ell(x + 2, y + 3, s * 0.8, s * 0.66, dark(c, 0.14)),
          )
          .join('') +
        [
          [160, 88, 12, 5],
          [218, 68, 9, 4],
          [110, 106, 9, 3.4],
          [236, 98, 13, 5],
        ]
          .map(([x, y, a, b]) => ell(x, y, a, b, dark(c, 0.2)))
          .join('') +
        line('M26 131L300 121', '#FFF6D0', 3, 'opacity="0.8"')
      );
    },
  ],
  fruta: [
    320,
    220,
    () => {
      const r = rng('fruta');
      let weave = '';
      for (let k = 0; k < 7; k += 1)
        for (let i = 0; i < 14; i += 1)
          weave += ell(
            50 + i * 17 + (k % 2 ? 8 : 0),
            134 + k * 10,
            9,
            4.4,
            mix('#C39455', r.pick(['#E3BE80', '#A5753B']), r()),
          );
      return (
        contact(160, 206, 130, 10, 0.4) +
        line('M44 128Q160 -44 276 128', '#8A5F34', 11) +
        line('M46 126Q160 -40 274 126', '#D6A866', 5) +
        at(214, 96, bananas(0.62)) +
        fruit.manzana(98, 102, 32) +
        fruit.naranja(152, 88, 32) +
        fruit.limon(206, 116, 26) +
        fruit.manzana(246, 116, 22) +
        fruit.naranja(76, 122, 22) +
        grapes(128, 116, 0.8) +
        clip(path('M36 128H284L258 206H62Z', '#000'), rect(30, 120, 260, 90, '#8A5F34') + weave) +
        rect(30, 122, 260, 14, '#D6A866', 'rx="7"') +
        line('M36 126H284', '#F2D5A2', 3)
      );
    },
  ],
  manzana: [240, 240, () => contact(120, 218, 80, 9, 0.4) + bigApple()],
  naranja: [320, 220, () => contact(160, 204, 80, 8, 0.4) + bigOrange(160, 118, 84)],
  naranjas: [
    320,
    220,
    () =>
      contact(160, 204, 130, 9, 0.4) +
      bigOrange(98, 140, 58) +
      bigOrange(222, 140, 58) +
      bigOrange(160, 92, 58, true),
  ],
  tomate: [320, 220, () => contact(160, 204, 84, 8, 0.4) + bigTomato(160, 122, 80)],
  tomates: [
    320,
    220,
    () =>
      contact(160, 204, 130, 9, 0.4) +
      bigTomato(96, 142, 56) +
      bigTomato(226, 142, 56) +
      bigTomato(160, 96, 56),
  ],
  patata: [320, 220, () => contact(160, 194, 110, 9, 0.4) + bigPotato(160, 120, 88, -8)],
  patatas: [
    320,
    220,
    () =>
      contact(160, 204, 136, 9, 0.4) +
      bigPotato(92, 152, 56, 12) +
      bigPotato(226, 152, 58, -14) +
      bigPotato(158, 96, 58, 6),
  ],
  cebolla: [320, 220, () => contact(160, 206, 80, 8, 0.4) + bigOnion(160, 124, 78)],
  cebollas: [
    320,
    220,
    () =>
      contact(160, 206, 130, 9, 0.4) +
      bigOnion(92, 148, 52) +
      bigOnion(228, 148, 52) +
      bigOnion(160, 104, 54),
  ],
  platano: [320, 220, () => contact(160, 190, 116, 9, 0.35) + at(160, 100, bananas(1.35))],
  // People.
  ...Object.fromEntries(Object.entries(family).map(([name, draw]) => [name, [W, H, draw]])),
  cartero: [
    320,
    320,
    () =>
      ell(160, 172, 148, 142, '#F2D9A2') +
      ell(160, 172, 134, 128, '#F9EBC8') +
      clip(
        path('M0 -60H320V172A148 142 0 0 1 12 172Z', '#000'),
        at(32, 8, person('javi', 'happy'), 1.06),
      ),
  ],
  panadera: [
    320,
    320,
    () =>
      ell(160, 172, 148, 142, '#EBC2A4') +
      ell(160, 172, 134, 128, '#F7E0CC') +
      clip(
        path('M0 -60H320V172A148 142 0 0 1 12 172Z', '#000'),
        at(34, 10, person('carmen', 'happy'), 1.06),
      ),
  ],
  pintor: [
    320,
    220,
    () => {
      const r = rng('pintor');
      const canvas =
        wood(r, 214, 26, 10, 186, '#8A5C3A', { vertical: true }) +
        line('M190 206L218 40M250 206L222 40', '#8A5C3A', 7) +
        rect(172, 44, 100, 78, '#FFFDF5') +
        clip(
          rect(177, 49, 90, 68, '#000'),
          rect(177, 49, 90, 40, '#8CC2EA') +
            rect(177, 84, 90, 40, C.wheat) +
            path('M177 92Q200 76 226 88T267 82V117H177Z', C.olive) +
            circle(246, 62, 8, C.sun),
        ) +
        rect(166, 122, 112, 9, '#A8764A', 'rx="3"');
      const man = at(
        96,
        92,
        torso(0, 52, 210, '#6B7FA6', { shoulder: 54, waist: 50 }) +
          head({
            cx: 0,
            cy: 0,
            skin: '#CF9E7C',
            face: 'rest',
            neckTo: 62,
            eyes: { gap: 12.6, brow: '#4A372B' },
            beard: path('M-16 30Q0 22 16 30Q14 50 0 52Q-14 50 -16 30Z', '#4A372B'),
            hairBack: ell(0, -4, 36, 34, '#4A372B'),
            hairFront:
              path('M-46 -22Q-44 -56 4 -54Q52 -50 40 -20Q8 -30 -46 -22Z', '#7E2F3A') +
              path('M-46 -22Q-6 -34 40 -20L38 -14Q-4 -26 -42 -16Z', '#5E222C') +
              line('M4 -54l4 -9', '#7E2F3A', 4),
          }),
        1.12,
      );
      return (
        spot('#E3D2B4', 0.7) +
        canvas +
        man +
        line('M118 182Q150 186 176 128', '#6B7FA6', 24) +
        circle(178, 122, 12, '#CF9E7C') +
        line('M170 132L196 92', '#A8764A', 5) +
        line('M194 95l6 -9', C.geranium, 8) +
        at(
          56,
          188,
          path('M-42 6Q-40 -24 0 -24Q40 -22 38 2Q34 22 6 18Q0 8 -8 18Q-40 24 -42 6Z', '#C99A64') +
            [
              [-26, -4, C.geranium],
              [-10, -14, C.gold],
              [10, -14, C.indigo],
              [26, -4, C.olive],
            ]
              .map(([x, y, c]) => circle(x, y, 6.5, c))
              .join(''),
        )
      );
    },
  ],
  perro: [
    320,
    220,
    () => {
      const c = '#C98F55';
      const [d, f] = lin([
        [0, light(c, 0.3)],
        [0.6, c],
        [1, dark(c, 0.22)],
      ]);
      return (
        d +
        spot('#D9E3C4', 0.6) +
        contact(166, 202, 116, 9, 0.45) +
        line('M252 118Q288 104 284 70', dark(c, 0.15), 17) +
        line('M253 116Q286 102 283 72', c, 12) +
        [
          [104, 0.2],
          [136, 0],
          [224, 0.2],
          [248, 0],
        ]
          .map(
            ([x, t]) =>
              line(`M${x} 148V190`, dark(c, 0.12 + t), 21) +
              ell(x - 4, 196, 15, 8, dark('#F6E8D2', t)),
          )
          .join('') +
        path('M84 116Q92 84 150 88H224Q266 90 264 128Q264 164 226 164H128Q84 164 84 116Z', f) +
        path('M118 160Q170 176 222 162Q190 150 118 160Z', '#F6E8D2') +
        path(
          'M160 90Q196 84 220 92Q216 120 186 118Q160 112 160 90Z',
          dark(c, 0.3),
          'opacity="0.75"',
        ) +
        ell(92, 84, 44, 40, dark(c, 0.12)) +
        ell(93, 82, 42, 38, c) +
        path('M54 88Q36 92 34 106Q38 120 64 118Q88 114 88 98Z', '#F6E8D2') +
        ell(38, 100, 9, 7, '#2B211C') +
        circle(36, 97, 2.2, '#FFFFFF') +
        line('M44 116Q58 124 72 114', '#6B3E1E', 3) +
        path('M52 119Q58 134 66 118Z', '#D9695A') +
        circle(76, 78, 6, '#2B211C') +
        circle(74, 75.6, 2.2, '#FFFFFF') +
        line('M68 64q8 -6 16 -1', dark(c, 0.4), 3) +
        path('M104 54Q136 52 136 92Q132 118 114 112Q102 90 104 54Z', dark(c, 0.36)) +
        line('M92 124Q112 132 130 112', C.geranium, 9) +
        circle(110, 134, 7, C.gold)
      );
    },
  ],
  // Rooms and furniture.
  cocina: [
    W,
    H,
    () => {
      let t = '';
      for (let y = 0; y < 5; y += 1)
        for (let x = 0; x < 11; x += 1)
          t += rect(x * 30 + 1, y * 30 + 1, 28, 28, (x + y) % 2 ? '#F8F3E6' : '#A9C0DC', 'rx="2"');
      return card(
        t +
          rect(0, 150, W, 70, C.terra) +
          path('M108 6H212L238 54H82Z', '#E9E2D2') +
          rect(80, 52, 160, 10, C.wood) +
          rect(96, 118, 128, 100, '#F3EEE2', 'rx="5"') +
          rect(96, 112, 128, 12, '#59626F', 'rx="3"') +
          rect(110, 148, 100, 58, '#3A4252', 'rx="6"') +
          rect(118, 156, 84, 42, '#F2A44E', 'rx="4" opacity="0.65"') +
          line('M112 141H208', '#B9C3D0', 5) +
          [112, 134, 186, 208].map((x) => circle(x, 131, 4.5, C.iron)).join('') +
          rect(0, 124, 92, 96, '#7C9A6A') +
          rect(228, 124, 92, 96, '#7C9A6A') +
          rect(-4, 116, 98, 10, '#A8764A') +
          rect(226, 116, 98, 10, '#A8764A') +
          [40, 276].map((x) => circle(x, 160, 4, C.gold)).join('') +
          at(
            136,
            112,
            rect(-30, -34, 60, 34, '#B5503F', 'rx="7"') +
              ell(0, -34, 32, 7, '#D98A6B') +
              circle(0, -42, 5, C.iron) +
              line('M-36 -20H-30M30 -20H36', C.iron, 7),
          ) +
          at(194, 112, rect(-22, -10, 44, 10, C.iron, 'rx="4"') + line('M22 -6H50', C.iron, 6)) +
          blur(
            4,
            line(
              'M126 62q-10 -10 0 -20t0 -20M146 60q-10 -10 0 -20t0 -18',
              '#FFFFFF',
              7,
              'opacity="0.75"',
            ),
          ) +
          at(36, 116, jar(0, 0, 0.62)) +
          at(282, 116, fruit.limon(-14, -10, 11) + fruit.naranja(8, -11, 12)) +
          [18, 44, 70]
            .map(
              (x, i) =>
                line(`M${x} 24V46`, C.iron, 3) + ell(x, 58, 11, i === 1 ? 13 : 11, '#C97F45'),
            )
            .join('') +
          line('M6 24H82', C.iron, 4),
      );
    },
  ],
  dormitorio: [
    W,
    H,
    () => {
      const r = rng('dorm');
      return card(
        rect(0, 0, W, H, '#F1DDC4') +
          patches(r, 0, 0, W, 160, ['#FFF4DE', '#E3C49E'], 26, [16, 50], [0.2, 0.4]) +
          tiles(r, 0, 166, W, 220, { step: 34, rows: 3 }) +
          windowBox(r, 128, 18, 68, 62, {}) +
          path(
            'M110 8H126Q124 60 106 92H98Q112 50 110 8ZM214 8H198Q200 60 218 92H226Q212 50 214 8Z',
            '#E3A46E',
          ) +
          line('M100 8H224', '#8A6418', 5) +
          ell(160, 206, 150, 12, '#B5503F') +
          bed(r, 26, 58, 0.92) +
          wood(r, 268, 138, 40, 60, '#8A5C3A', { rx: 3 }) +
          circle(288, 160, 3, C.gold) +
          at(
            288,
            138,
            rect(-3, -26, 6, 26, '#A87B3A') + path('M-18 -24L-11 -52H11L18 -24Z', '#FFD98C'),
          ) +
          pool(288, 100, 60, 50, C.lamp, 0.5),
      );
    },
  ],
  estudio: [
    W,
    H,
    () => {
      const r = rng('est');
      const cs = ['#B5503F', C.indigo, C.olive, '#D98F33', C.door, '#8E5A7A', C.wheat];
      let shelf = '';
      for (const y of [58, 112]) {
        let x = 22;
        while (x < 142) {
          const w = r.range(9, 17);
          const h = r.range(32, 44);
          shelf +=
            rect(x, y - h, w, h, r.pick(cs), 'rx="1.5"') +
            rect(x + 1.5, y - h + 7, w - 3, 3, C.wheat, 'opacity="0.8"');
          x += w + 1;
        }
        shelf += rect(14, y, 140, 7, '#A8764A');
      }
      return card(
        rect(0, 0, W, H, '#DCC9A6') +
          patches(r, 0, 0, W, 170, ['#F3E4C8', '#C9B084'], 26, [16, 50], [0.2, 0.4]) +
          rect(0, 176, W, 50, '#8E5636') +
          rect(12, 8, 146, 112, dark('#8A5C3A', 0.45)) +
          shelf +
          windowBox(r, 206, 22, 74, 66, { glow: 0.5 }) +
          rect(40, 148, 16, 62, '#7B5234') +
          rect(264, 148, 16, 62, '#7B5234') +
          wood(r, 26, 136, 268, 16, '#A8764A', { rx: 4 }) +
          rect(196, 152, 78, 34, '#8A5C3A') +
          circle(235, 169, 4, C.gold) +
          at(
            86,
            136,
            ell(0, -2, 20, 5, C.iron) +
              line('M0 -4L-16 -40L16 -62', C.iron, 4.5) +
              path('M4 -72L34 -52L16 -36Z', C.door),
          ) +
          pool(116, 112, 66, 50, C.lamp, 0.7) +
          path(
            'M118 136Q138 122 160 134Q182 122 202 136L196 118Q178 108 160 120Q142 108 124 118Z',
            '#FFFDF5',
          ) +
          line('M160 120V134M130 122q12 -4 24 2M166 124q12 -6 24 -2', '#B9A98E', 1.6) +
          at(
            238,
            136,
            circle(0, -26, 20, '#7FB2CE') +
              path('M-14 -36Q-2 -44 6 -34Q2 -22 -8 -22ZM2 -18Q14 -22 14 -12L4 -8Z', C.olive) +
              line('M-14 -44Q26 -34 12 -4', C.gold, 3) +
              rect(-10, -4, 20, 5, C.wood),
          ),
      );
    },
  ],
  cama: [W, H, () => bed(rng('cama'), 14, 28, 1.03)],
  armario: [
    W,
    H,
    () => {
      const r = rng('arm');
      const c = '#9A6A44';
      return (
        contact(160, 210, 96, 8, 0.45) +
        rect(84, 196, 18, 14, dark(c, 0.4)) +
        rect(218, 196, 18, 14, dark(c, 0.4)) +
        wood(r, 76, 22, 168, 178, dark(c, 0.15), { vertical: true, rx: 5 }) +
        path('M68 24Q160 -8 252 24V32H68Z', light(c, 0.12)) +
        line('M72 25Q160 -4 248 25', light(c, 0.55), 3) +
        [84, 163]
          .map(
            (x) =>
              rect(x, 40, 73, 150, dark(c, 0.5), 'rx="4"') +
              wood(r, x + 2, 42, 69, 146, c, { vertical: true, rx: 3 }) +
              [50, 122]
                .map(
                  (y) =>
                    rect(x + 10, y, 53, y === 50 ? 62 : 56, dark(c, 0.3), 'rx="6"') +
                    wood(r, x + 13, y + 3, 47, y === 50 ? 56 : 50, light(c, 0.1), {
                      vertical: true,
                      rx: 5,
                    }),
                )
                .join(''),
          )
          .join('') +
        circle(153, 116, 5, C.gold) +
        circle(167, 116, 5, C.gold)
      );
    },
  ],
  espejo: [
    W,
    H,
    () => {
      const [d, f] = lin(
        [
          [0, '#EAF6FB'],
          [0.5, '#B4D6E6'],
          [1, '#86AFCB'],
        ],
        [0, 0, 1, 1],
      );
      const [dg, fg] = lin(
        [
          [0, '#FFE9A8'],
          [0.5, C.gold],
          [1, '#8A6418'],
        ],
        [0, 0, 1, 1],
      );
      let orn = '';
      for (let i = 0; i < 26; i += 1) {
        const a = (i / 26) * Math.PI * 2;
        orn += circle(
          160 + Math.cos(a) * 77,
          110 + Math.sin(a) * 100,
          7,
          i % 2 ? C.gold : '#D9A02E',
        );
      }
      return (
        d +
        dg +
        ell(165, 116, 80, 102, C.shadow, 'opacity="0.35"') +
        orn +
        ell(160, 110, 76, 99, fg) +
        ell(160, 110, 61, 84, '#6B4700') +
        ell(160, 110, 58, 81, f) +
        clip(
          ell(160, 110, 58, 81, '#000'),
          path(
            'M84 150L190 20H216L96 190ZM120 190L230 52H240L140 196Z',
            '#FFFFFF',
            'opacity="0.55"',
          ),
        ) +
        path('M140 12Q160 -10 180 12Q160 22 140 12Z', C.gold)
      );
    },
  ],
  ventana: [
    W,
    H,
    () => {
      const r = rng('ven');
      return card(
        rect(0, 0, W, H, '#F6EFE2') +
          patches(r, 0, 0, W, H, ['#FFFFFF', C.shade, '#EADCC4'], 40, [16, 50], [0.2, 0.4]) +
          windowBox(r, 112, 30, 96, 128, { shutters: C.olive, pots: 2 }),
      );
    },
  ],
  mesa: [360, 225, () => inner(table())],
  silla: [170, 300, () => inner(chair())],
  lampara: [150, 430, () => inner(floorLamp())],
  llave: [96, 160, () => inner(key())],
  mapa: [380, 261, () => inner(wallMap())],
  carta: [90, 60, () => inner(letter())],
  puerta: [270, 540, () => door()],
  'puerta-azul': [W, H, () => doorCard('#3A66B0')],
  'puerta-roja': [W, H, () => doorCard('#BE2F36')],
  'puerta-verde': [W, H, () => doorCard('#4E8A4A')],
  // Where is it? Pictures for place words.
  'mesa-vacia': [W, H, () => smallTable(rng('mv'))],
  'mesa-libro': [W, H, () => smallTable(rng('ml')) + book(rng('b2'), 104, 70, 1.1)],
  'mesa-caja': [W, H, () => smallTable(rng('mc')) + box(rng('b3'), 104, 24, 0.9)],
  caja: [W, H, () => spot('#EBD9B8', 0.6) + box(rng('caja'), 58, 40, 1.72)],
  libro: [
    W,
    H,
    () =>
      spot('#EBD9B8', 0.6) +
      contact(160, 186, 120, 10, 0.4) +
      path('M34 62Q100 34 160 66Q220 34 286 62V178Q220 152 160 184Q100 152 34 178Z', '#8E3B34') +
      path('M42 56Q102 30 160 62V174Q102 146 42 168Z', '#FFF8E8') +
      path('M278 56Q218 30 160 62V174Q218 146 278 168Z', '#F6E9CC') +
      path('M160 62V174Q146 160 130 158V54Q148 56 160 62Z', '#D9C49C', 'opacity="0.55"') +
      [0, 1, 2, 3, 4, 5]
        .map((i) =>
          line(
            `M58 ${76 + i * 14}Q100 ${60 + i * 14} 142 ${76 + i * 14}`,
            '#A8977A',
            2.6,
            'opacity="0.7"',
          ),
        )
        .join('') +
      at(
        218,
        100,
        path('M-34 28Q-20 0 0 12T34 6V34Q0 24 -34 38Z', C.olive) +
          circle(14, -14, 10, C.sun) +
          rect(-14, -6, 18, 16, '#FFFFFF') +
          path('M-18 -6L-5 -18L8 -6Z', C.terra),
      ) +
      path('M168 62V120L176 110L184 118V54Z', C.geranium),
  ],
  'llave-en-caja': [
    W,
    H,
    () =>
      spot('#EBD9B8', 0.6) +
      halo(162, 76, 96) +
      (() => {
        const b = box(rng('kc'), 64, 62, 1.6, true);
        return b.slice(0, 0) + smallKey(160, 74, 0.72, 24) + b;
      })(),
  ],
  'llave-encima-caja': [
    W,
    H,
    () =>
      spot('#EBD9B8', 0.6) +
      box(rng('ke'), 76, 82, 1.4) +
      halo(160, 62, 90) +
      smallKey(160, 72, 0.72, 90),
  ],
  'llave-debajo-caja': [
    W,
    H,
    () =>
      spot('#EBD9B8', 0.6) +
      g(box(rng('kd'), 0, 0, 1.34), 'transform="translate(84 28) rotate(-7)"') +
      halo(158, 186, 100) +
      smallKey(160, 184, 0.72, 90),
  ],
  'llave-encima-cama': [
    W,
    H,
    () => bed(rng('kb'), 14, 36, 1.03) + halo(190, 88, 90) + smallKey(192, 94, 0.62, 90),
  ],
  'llave-debajo-cama': [
    W,
    H,
    () => bed(rng('kb'), 14, 6, 1.03) + halo(160, 178, 96) + smallKey(160, 180, 0.6, 90),
  ],
  'llave-ventana': [
    W,
    H,
    () => {
      const r = rng('kv');
      return card(
        rect(0, 0, W, H, '#F3E4C8') +
          patches(r, 0, 0, W, H, ['#FFF7E6', '#EAD3AC'], 34, [16, 50], [0.2, 0.4]) +
          rect(82, 14, 156, 142, C.stone, 'rx="8"') +
          clip(
            rect(94, 26, 132, 124, '#000'),
            at(0, 20, skyCard(r)) + rect(94, 120, 132, 40, C.olive),
          ) +
          line('M160 26V150M94 84H226', '#6B4A30', 7) +
          rect(94, 26, 132, 124, 'none', 'stroke="#6B4A30" stroke-width="8"') +
          rect(62, 154, 196, 20, light(C.stone, 0.2), 'rx="5"') +
          rect(70, 174, 180, 10, C.shadow, 'opacity="0.35"') +
          halo(160, 140, 84) +
          smallKey(160, 144, 0.62, 90),
      );
    },
  ],
  // Art, music and nature.
  cuadro: [
    W,
    H,
    () => {
      const r = rng('cua');
      const [dg, fg] = lin(
        [
          [0, '#FFE9A8'],
          [0.5, C.gold],
          [1, '#8A6418'],
        ],
        [0, 0, 1, 1],
      );
      return (
        dg +
        rect(34, 24, 260, 186, C.shadow, 'opacity="0.35" rx="6"') +
        rect(26, 14, 268, 190, fg, 'rx="6"') +
        rect(38, 26, 244, 166, '#6B4700') +
        Array.from(
          { length: 17 },
          (_, i) =>
            circle(38 + i * 15.2, 20, 3.4, '#FFF0B8') + circle(38 + i * 15.2, 198, 3.4, '#A87A20'),
        ).join('') +
        clip(
          rect(44, 32, 232, 154, '#000'),
          at(0, 0, skyCard(r)) +
            sea(r, 104, 40) +
            path('M0 140Q80 120 170 138T320 132V220H0Z', '#EBCF9A') +
            boat(206, 112, 0.6) +
            at(
              116,
              158,
              path('M-16 20Q-14 -18 0 -20Q14 -18 16 20Z', '#FFFDF5') +
                circle(0, -28, 8, '#C98F6B') +
                ell(0, -34, 14, 4, C.wheat) +
                path('M10 -14L40 -34L36 -40Q18 -44 4 -30Z', '#FFFDF5'),
            ) +
            at(
              150,
              164,
              path('M-10 14Q-8 -12 0 -13Q8 -12 10 14Z', '#D98A8A') + circle(0, -19, 6, '#C98F6B'),
            ),
        )
      );
    },
  ],
  guitarra: [
    W,
    H,
    () => {
      const [d, f] = lin([
        [0, '#EDB870'],
        [0.6, '#C9823C'],
        [1, '#8E5220'],
      ]);
      const r = rng('gui');
      const body =
        'M-96 0Q-98 -52 -52 -54Q-26 -54 -12 -36Q6 -46 28 -40Q50 -30 50 0Q50 30 28 40Q6 46 -12 36Q-26 54 -52 54Q-98 52 -96 0Z';
      return (
        d +
        spot('#EBD9B8', 0.6) +
        g(
          g(path(body, C.shadow, 'opacity="0.35"'), 'transform="translate(5 9)"') +
            path(body, '#6B3A18') +
            `<g transform="translate(-1 0) scale(0.95 0.93)">${path(body, f)}</g>` +
            clip(
              path(body, '#000'),
              Array.from({ length: 16 }, () =>
                line(
                  `M-96 ${r.range(-50, 50)}q70 ${r.range(-6, 6)} 146 0`,
                  r() < 0.5 ? '#F6D09A' : '#A8692E',
                  1.6,
                  'opacity="0.4"',
                ),
              ).join(''),
            ) +
            circle(0, 0, 19, '#6B3A18') +
            circle(0, 0, 16, '#2B1712') +
            circle(
              0,
              0,
              21.5,
              'none',
              `stroke="${C.gold}" stroke-width="2" stroke-dasharray="3 2.4"`,
            ) +
            rect(-62, -15, 9, 30, '#4A2712', 'rx="2"') +
            rect(18, -9, 116, 18, '#3A2114') +
            Array.from({ length: 9 }, (_, i) => line(`M${36 + i * 11} -9V9`, '#D9C49C', 1.4)).join(
              '',
            ) +
            path('M132 -11H170L174 0L170 11H132Z', '#5A3018') +
            [140, 151, 162]
              .map((x) => circle(x, -15, 3.6, '#F6EFE2') + circle(x, 15, 3.6, '#F6EFE2'))
              .join('') +
            [-6.5, -4, -1.4, 1.4, 4, 6.5]
              .map((y) => line(`M-58 ${y}H136`, '#FBF0D6', 0.9))
              .join(''),
          'transform="translate(142 122) rotate(-28)"',
        )
      );
    },
  ],
  castanuelas: [
    W,
    H,
    () => {
      const c = '#8E4A2A';
      const shell = (x, y, a) => {
        const [d, f] = rad(
          [
            [0, light(c, 0.5)],
            [0.5, c],
            [1, dark(c, 0.45)],
          ],
          [0.62, 0.34, 0.75],
        );
        return g(
          d +
            path(
              'M-48 -14Q-46 58 0 60Q46 58 48 -14Q46 -46 22 -44Q14 -34 0 -34Q-14 -34 -22 -44Q-46 -46 -48 -14Z',
              f,
            ) +
            ell(12, 10, 15, 22, light(c, 0.5), 'opacity="0.35"') +
            circle(-13, -36, 4, '#2B1712') +
            circle(13, -36, 4, '#2B1712'),
          `transform="translate(${x} ${y}) rotate(${a})"`,
        );
      };
      return (
        spot('#EBD0C0', 0.6) +
        contact(160, 200, 116, 9, 0.35) +
        shell(118, 128, 16) +
        shell(208, 124, -14) +
        line('M112 92Q130 40 160 36Q196 34 206 88', C.geranium, 7) +
        line('M130 92Q150 66 190 88', C.geranium, 7) +
        line(
          'M160 36q-24 -26 -38 -10t36 12q24 -28 40 -10t-38 10M158 38l-14 34M164 38l12 32',
          C.geranium,
          6,
        )
      );
    },
  ],
  cancion: [
    W,
    H,
    () =>
      spot('#D9D3EC', 0.7) +
      [-20, -10, 0, 10, 20]
        .map((o) =>
          line(
            `M22 ${116 + o * 1.5}Q90 ${76 + o * 1.5} 160 ${112 + o * 1.5}T298 ${102 + o * 1.5}`,
            '#7A6E9A',
            2.6,
            'opacity="0.75"',
          ),
        )
        .join('') +
      [
        [74, 116, C.indigo],
        [214, 124, C.door],
      ]
        .map(
          ([x, y, c]) =>
            line(`M${x + 11} ${y}V${y - 64}`, c, 5.5) +
            ell(x, y, 14, 10, c, `transform="rotate(-20 ${x} ${y})"`),
        )
        .join('') +
      line('M225 60q24 8 20 36', C.door, 6) +
      line('M139 126V64M189 118V54', C.geranium, 5.5) +
      path('M136 64L192 53V69L136 80Z', C.geranium) +
      ell(128, 127, 14, 10, C.geranium, 'transform="rotate(-20 128 127)"') +
      ell(178, 119, 14, 10, C.geranium, 'transform="rotate(-20 178 119)"') +
      [
        [50, 60],
        [270, 170],
        [110, 180],
        [262, 48],
      ]
        .map(([x, y]) => path(`M${x} ${y - 9}l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3Z`, C.gold))
        .join(''),
  ],
  sol: [
    W,
    H,
    () => {
      const [d, f] = rad(
        [
          [0, '#FFF3B8'],
          [0.7, '#FFD257'],
          [1, '#F2A93A'],
        ],
        [0.6, 0.35, 0.72],
      );
      return (
        d +
        spot('#BFE1F5', 0.75) +
        pool(160, 112, 130, 108, '#FFE9A8', 0.9) +
        Array.from(
          { length: 16 },
          (_, i) =>
            `<path d="M160 ${i % 2 ? 26 : 12}L${153} 52H167Z" fill="${i % 2 ? '#F2A93A' : '#FFC94A'}" transform="rotate(${i * 22.5} 160 112)"/>`,
        ).join('') +
        circle(160, 112, 56, f) +
        ell(140, 104, 4.6, 6, '#6B4700') +
        ell(180, 104, 4.6, 6, '#6B4700') +
        line('M140 124Q160 144 180 124', '#6B4700', 5) +
        ell(126, 120, 9, 6, '#F28A4A', 'opacity="0.5"') +
        ell(194, 120, 9, 6, '#F28A4A', 'opacity="0.5"')
      );
    },
  ],
  mar: [
    W,
    H,
    () => {
      const r = rng('mar');
      return card(
        skyCard(r) +
          circle(250, 42, 20, '#FFE9A8') +
          sea(r, 92, 128) +
          boat(188, 124, 1) +
          [0, 1]
            .map((i) =>
              line(
                `M${-30 + i * 22} ${166 + i * 28}${'q21 -20 42 0'.repeat(9)}`,
                '#FFFFFF',
                7,
                'opacity="0.85"',
              ),
            )
            .join(''),
      );
    },
  ],
  playa: [
    W,
    H,
    () => {
      const r = rng('playa');
      return card(
        skyCard(r) +
          sea(r, 84, 60) +
          path('M-10 136Q80 118 170 134T330 126V230H-10Z', '#FFFDF5') +
          path('M-10 144Q80 126 170 142T330 134V230H-10Z', '#EFD29C') +
          patches(r, 0, 146, W, 74, ['#FBE6BC', '#D9B47C'], 26, [10, 34], [0.2, 0.45]) +
          ell(116, 196, 86, 9, C.shadow, 'opacity="0.35"') +
          line('M112 68L122 196', '#FFFDF5', 6) +
          [0, 1, 2, 3, 4, 5]
            .map((i) =>
              path(
                `M112 52L${34 + i * 26} ${106 - Math.sin(((i + 0.0) / 6) * Math.PI) * 6}Q${47 + i * 26} ${94 - Math.sin(((i + 0.5) / 6) * Math.PI) * 6} ${60 + i * 26} ${106 - Math.sin(((i + 1) / 6) * Math.PI) * 6}Z`,
                i % 2 ? '#FFFDF5' : C.geranium,
              ),
            )
            .join('') +
          circle(112, 51, 5, C.gold) +
          path('M150 188L240 176L262 194L170 208Z', C.indigo) +
          path(
            'M168 186L186 206M190 183L208 203M212 180L230 200',
            'none',
            'stroke="#FFFDF5" stroke-width="5"',
          ) +
          circle(266, 168, 15, '#FFFDF5') +
          path('M266 153Q276 168 266 183Q256 168 266 153Z', C.geranium) +
          at(
            56,
            184,
            path('M-14 -18H14L10 10H-10Z', C.door) + line('M-13 -18Q0 -36 13 -18', C.door, 3),
          ),
      );
    },
  ],
  casa: [
    320,
    320,
    () =>
      ell(160, 170, 152, 140, '#CDE4F0') +
      contact(160, 292, 148, 14, 0.4) +
      ell(160, 292, 148, 20, '#B7A06C') +
      at(16, 84, houseFront('casa', 0) + at(309, 160, door(), 0.83), 0.342) +
      at(270, 292, leaves(rng('bush'), 0, -20, 34, 26, 60, 9, C.olive)),
  ],
  plaza: [
    400,
    260,
    () => {
      const r = rng('pz');
      const [d, f] = lin([
        [0, '#7DB8E4'],
        [1, '#E3F1F6'],
      ]);
      return clip(
        '<rect x="6" y="6" width="388" height="248" rx="22"/>',
        d +
          rect(0, 0, 400, 260, f) +
          cloud(r, 210, 60, 110, { top: '#FFFFFF', bottom: '#C9DFEE' }) +
          rect(0, 176, 400, 90, '#D3B083') +
          [0, 268]
            .map(
              (x) =>
                rect(x, 62, 132, 120, '#F6EFE2') +
                rect(x - 4, 50, 140, 18, C.terra) +
                [0, 1, 2]
                  .map(
                    (i) =>
                      path(
                        `M${x + 7 + i * 42} 182V134Q${x + 7 + i * 42} 114 ${x + 24 + i * 42} 114Q${x + 41 + i * 42} 114 ${x + 41 + i * 42} 134V182Z`,
                        '#6E6C93',
                      ) + rect(x + 16 + i * 42, 76, 16, 24, '#4B5E90'),
                  )
                  .join(''),
            )
            .join('') +
          rect(180, 74, 44, 108, C.stone) +
          path('M174 76L202 28L230 76Z', '#6D7BA0') +
          path('M190 116V100Q190 88 202 88Q214 88 214 100V116Z', '#49557F') +
          at(202, 214, fountain(r), 0.5) +
          leaves(r, 60, 150, 44, 40, 110, 10, C.olive) +
          rect(55, 184, 10, 34, C.wood) +
          flowers(r, 330, 214, 26, 8, 6, 8),
      );
    },
  ],
  rojo: [W, H, () => colourPot('#CF2F36')],
  azul: [W, H, () => colourPot('#2F62B8')],
  verde: [W, H, () => colourPot('#4A9148')],
  amarillo: [W, H, () => colourPot('#F2C230')],
  blanco: [W, H, () => colourPot('#F6F1E6')],
};

function bigOrange(x, y, s, leaf = true) {
  const [d, f] = rad(
    [
      [0, '#FFD08A'],
      [0.45, '#F39A33'],
      [1, '#BF5D1A'],
    ],
    [0.64, 0.32, 0.78],
  );
  const r = rng(`o${x}`);
  let out = d + circle(x, y, s, f);
  for (let i = 0; i < 60; i += 1) {
    const a = r() * 6.28;
    const q = Math.sqrt(r()) * s * 0.9;
    out += circle(x + Math.cos(a) * q, y + Math.sin(a) * q, s * 0.018, '#B8611C', 'opacity="0.5"');
  }
  out +=
    ell(x + s * 0.36, y - s * 0.44, s * 0.2, s * 0.12, '#FFF3D6', 'opacity="0.8"') +
    circle(x, y - s * 0.86, s * 0.08, '#5E7A3A');
  if (leaf)
    out +=
      path(
        `M${x} ${y - s * 0.88}Q${x + s * 0.3} ${y - s * 1.34} ${x + s * 0.86} ${y - s * 1.06}Q${x + s * 0.5} ${y - s * 0.7} ${x} ${y - s * 0.88}Z`,
        '#5E8A3E',
      ) +
      line(
        `M${x + s * 0.05} ${y - s * 0.9}Q${x + s * 0.4} ${y - s * 1.06} ${x + s * 0.76} ${y - s * 1.04}`,
        '#A9C97A',
        s * 0.035,
      );
  return out;
}
function bigTomato(x, y, s) {
  const [d, f] = rad(
    [
      [0, '#FF9A7A'],
      [0.4, '#DD3B35'],
      [1, '#8E1A24'],
    ],
    [0.64, 0.3, 0.8],
  );
  return (
    d +
    ell(x, y, s * 1.12, s * 0.94, f) +
    path(
      `M${x} ${y - s * 0.8}Q${x - s * 0.5} ${y} ${x - s * 0.24} ${y + s * 0.9}`,
      'none',
      `stroke="#8E1A24" stroke-width="${s * 0.05}" opacity="0.35"`,
    ) +
    ell(x + s * 0.44, y - s * 0.42, s * 0.2, s * 0.12, '#FFE3D6', 'opacity="0.8"') +
    [0, 72, 144, 216, 288]
      .map(
        (a) =>
          `<path d="M${x} ${y - s * 0.76}Q${x + s * 0.12} ${y - s * 1.0} ${x + s * 0.1} ${y - s * 1.26}Q${x - s * 0.1} ${y - s * 1.02} ${x} ${y - s * 0.76}Z" fill="${a % 144 ? '#6E9440' : '#4E7030'}" transform="translate(0 ${s * 0.0}) rotate(${a + 16} ${x} ${y - s * 0.76})"/>`,
      )
      .join('') +
    line(
      `M${x} ${y - s * 0.76}q${s * 0.04} ${-s * 0.2} ${s * 0.2} ${-s * 0.3}`,
      '#4E7030',
      s * 0.09,
    )
  );
}
function bigPotato(x, y, s, a) {
  const [d, f] = rad(
    [
      [0, '#EBCF9A'],
      [0.5, '#C99F62'],
      [1, '#8A6434'],
    ],
    [0.62, 0.3, 0.8],
  );
  const r = rng(`p${x}`);
  let b =
    d +
    path(
      `M${-s * 1.16} ${s * 0.1}Q${-s * 1.2} ${-s * 0.7} ${-s * 0.3} ${-s * 0.72}Q${s * 0.5} ${-s * 0.86} ${s * 1.02} ${-s * 0.34}Q${s * 1.34} ${s * 0.3} ${s * 0.7} ${s * 0.64}Q${-s * 0.2} ${s * 0.92} ${-s * 0.8} ${s * 0.66}Q${-s * 1.12} ${s * 0.5} ${-s * 1.16} ${s * 0.1}Z`,
      f,
    );
  for (let i = 0; i < 9; i += 1)
    b += line(
      `M${r.range(-s * 0.8, s * 0.8)} ${r.range(-s * 0.4, s * 0.5)}q${s * 0.05} ${s * 0.05} ${s * 0.12} 0`,
      '#7A5628',
      s * 0.045,
    );
  return g(b, `transform="translate(${x} ${y}) rotate(${a})"`);
}
function bigOnion(x, y, s) {
  const [d, f] = rad(
    [
      [0, '#F6D9A0'],
      [0.45, '#D9964A'],
      [1, '#8E5220'],
    ],
    [0.64, 0.34, 0.8],
  );
  const shape = `M${x} ${y - s * 1.36}Q${x + s * 0.08} ${y - s * 0.86} ${x + s * 0.72} ${y - s * 0.56}Q${x + s * 1.3} ${y - s * 0.1} ${x + s * 0.9} ${y + s * 0.52}Q${x + s * 0.5} ${y + s * 0.96} ${x} ${y + s * 0.94}Q${x - s * 0.5} ${y + s * 0.96} ${x - s * 0.9} ${y + s * 0.52}Q${x - s * 1.3} ${y - s * 0.1} ${x - s * 0.72} ${y - s * 0.56}Q${x - s * 0.08} ${y - s * 0.86} ${x} ${y - s * 1.36}Z`;
  return (
    d +
    path(shape, f) +
    clip(
      path(shape, '#000'),
      [-0.9, -0.5, 0, 0.5, 0.9]
        .map((k) =>
          line(
            `M${x} ${y - s * 1.0}Q${x + k * s * 1.3} ${y - s * 0.1} ${x} ${y + s * 0.94}`,
            '#8E5220',
            s * 0.035,
            'opacity="0.6"',
          ),
        )
        .join('') +
        ell(x + s * 0.46, y - s * 0.16, s * 0.12, s * 0.34, '#FFF1D0', 'opacity="0.75" '),
    ) +
    [-0.12, -0.04, 0.05, 0.13]
      .map((k) =>
        line(
          `M${x + k * s} ${y + s * 0.92}q${k * s * 0.8} ${s * 0.08} ${k * s} ${s * 0.12}`,
          '#C9A876',
          s * 0.03,
        ),
      )
      .join('') +
    line(`M${x} ${y - s * 1.3}l${s * 0.05} ${-s * 0.14}`, '#A8763A', s * 0.08)
  );
}
function bigApple() {
  const [d, f] = rad(
    [
      [0, '#FF9A80'],
      [0.45, '#D23A34'],
      [1, '#841A22'],
    ],
    [0.66, 0.3, 0.8],
  );
  const shape =
    'M120 66Q154 40 188 66Q216 98 200 150Q182 210 148 212Q132 212 120 206Q108 212 92 212Q58 210 40 150Q24 98 52 66Q86 40 120 66Z';
  return (
    d +
    path(shape, f) +
    clip(
      path(shape, '#000'),
      blur(8, ell(80, 130, 34, 56, '#EFAA4A', 'opacity="0.4"')) +
        ell(120, 66, 34, 13, '#6A141C', 'opacity="0.55"'),
    ) +
    ell(172, 92, 14, 20, '#FFE6DA', 'opacity="0.7" transform="rotate(-24 172 92)"') +
    line('M120 70Q118 40 132 20', '#5A3A1E', 8) +
    path('M128 42Q150 8 192 20Q176 54 128 42Z', '#6E9440') +
    line('M132 40Q156 24 184 22', '#B4D08A', 2.6)
  );
}
function bananas(s) {
  const one = (a, c) =>
    g(
      path(
        'M-92 -36Q-60 48 42 34Q76 26 92 -2L86 -12Q58 6 20 0Q-46 -10 -74 -48L-78 -62L-90 -58Z',
        dark(c, 0.22),
      ) +
        path(
          'M-88 -38Q-58 36 40 24Q72 18 88 -4L86 -12Q58 6 20 0Q-46 -10 -74 -48L-78 -60L-88 -56Z',
          c,
        ) +
        line('M-78 -34Q-46 20 40 14', light(c, 0.6), 5, 'opacity="0.7"') +
        path('M-92 -56L-88 -72H-78L-76 -58Z', '#8A6A24') +
        path('M84 -14L95 -8L91 2Z', '#5A4320'),
      `transform="rotate(${a} -82 -56)"`,
    );
  return g(
    one(24, '#E3B02E') + one(8, '#F2C83E') + one(-10, '#FBD854'),
    `transform="scale(${s}) translate(6 6)"`,
  );
}
function grapes(x, y, s) {
  return [
    [-16, 0],
    [0, 0],
    [16, 0],
    [-8, 13],
    [8, 13],
    [0, 26],
    [-24, -12],
    [-8, -12],
    [8, -12],
    [24, -12],
  ]
    .map(
      ([dx, dy]) =>
        circle(x + dx * s, y + dy * s, 9.5 * s, '#5E3A6E') +
        circle(x + dx * s + 2 * s, y + dy * s - 2 * s, 6.5 * s, '#8A5E9C') +
        circle(x + dx * s + 3.6 * s, y + dy * s - 4 * s, 2 * s, '#E3D0EC'),
    )
    .join('');
}

// ---- Money -----------------------------------------------------------------------------------------
const COIN = {
  copper: ['#F0A97E', '#B5673C', '#6E3517'],
  gold: ['#FFE9A0', '#D9A520', '#8A6410'],
  silver: ['#FFFFFF', '#C9CCD1', '#7E8694'],
};
function coin(outer, inside, marks) {
  const face = (k, r) => {
    const [d, f] = lin(
      [
        [0, COIN[k][0]],
        [0.5, COIN[k][1]],
        [1, COIN[k][2]],
      ],
      [1, 0, 0, 1],
    );
    return d + circle(50, 50, r, f);
  };
  let out =
    circle(51, 53, 46, C.shadowDeep, 'opacity="0.3"') +
    face(outer, 46) +
    circle(50, 50, 43, 'none', `stroke="${COIN[outer][2]}" stroke-width="1.6" opacity="0.7"`);
  if (inside) out += circle(50, 50, 32.5, COIN[outer][2], 'opacity="0.7"') + face(inside, 31);
  const c = COIN[inside ?? outer];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    out += circle(50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38, 1.9, COIN[outer][0]);
  }
  // An invented relief: the sun of Villaluz. Real coin designs are not copied.
  out +=
    Array.from(
      { length: marks },
      (_, i) =>
        `<path d="M50 34V27" stroke="${c[2]}" stroke-width="3" stroke-linecap="round" transform="rotate(${(i * 360) / marks} 50 50)"/>`,
    ).join('') +
    circle(50, 50, 11, 'none', `stroke="${c[2]}" stroke-width="3"`) +
    circle(51, 49, 8, c[0], 'opacity="0.7"');
  return (
    out +
    path(
      'M22 38A31 31 0 0 1 44 20',
      'none',
      'stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.65"',
    )
  );
}
function note(c) {
  const r = rng(c);
  return (
    rect(4, 7, 194, 104, C.shadowDeep, 'opacity="0.28" rx="4"') +
    rect(2, 2, 194, 104, light(c, 0.35), 'rx="4"') +
    clip(
      rect(2, 2, 194, 104, '#000', 'rx="4"'),
      Array.from({ length: 20 }, (_, i) =>
        line(`M-10 ${i * 8}Q50 ${i * 8 - 26} 100 ${i * 8}T210 ${i * 8}`, c, 1.3, 'opacity="0.5"'),
      ).join('') +
        path('M22 96V52Q22 24 50 24Q78 24 78 52V96H66V54Q66 36 50 36Q34 36 34 54V96Z', c) +
        rect(130, 2, 16, 104, '#FFFFFF', 'opacity="0.4"') +
        circle(116, 54, 24, c, 'opacity="0.35"') +
        Array.from(
          { length: 12 },
          (_, i) =>
            `<path d="M116 24V34" stroke="${dark(c, 0.3)}" stroke-width="3" transform="rotate(${i * 30} 116 54)"/>`,
        ).join('') +
        circle(116, 54, 11, dark(c, 0.15)),
    ) +
    rect(8, 8, 182, 92, 'none', `stroke="${dark(c, 0.3)}" stroke-width="1.6" rx="2"`) +
    line(`M164 ${20 + r() * 2}h18M164 88h18`, dark(c, 0.3), 5)
  );
}
const money = {
  '1c': [100, 100, () => coin('copper', null, 6)],
  '2c': [100, 100, () => coin('copper', null, 8)],
  '5c': [100, 100, () => coin('copper', null, 10)],
  '10c': [100, 100, () => coin('gold', null, 6)],
  '20c': [100, 100, () => coin('gold', null, 8)],
  '50c': [100, 100, () => coin('gold', null, 12)],
  '1e': [100, 100, () => coin('gold', 'silver', 8)],
  '2e': [100, 100, () => coin('silver', 'gold', 8)],
  '5e': [200, 112, () => note('#8E9C94')],
  '10e': [200, 112, () => note('#CB6F62')],
};

const job =
  (folder, scale) =>
  ([name, [width, height, draw]]) => ({
    file: `art/${folder}/${name}.webp`,
    width,
    height,
    scale: scale(width),
    style: 'figure',
    draw: () => svg(width, height, draw()),
  });
export const wordArt = [
  ...Object.entries(things).map(job('objects', (w) => (w < 100 ? 3 : w > 340 ? 1.7 : 1.8))),
  ...Object.entries(money).map(job('coins', () => 1.6)),
];
