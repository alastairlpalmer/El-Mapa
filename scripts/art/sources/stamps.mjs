/**
 * The stamp pictures of "Los recados": true stories about messages. Frame: 480 × 360. No text inside.
 * The Inca messenger (chasqui) has no picture until an adviser helps (art bible 16.4).
 */
import {
  C,
  at,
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
  path,
  patches,
  pool,
  rect,
  rng,
  svg,
  wood,
} from '../lib.mjs';
import { bust, quill } from './zone3-words.mjs';
import { ship } from './zone4-words.mjs';

const W = 480;
const H = 360;
const sky = (...stops) => {
  const [d, f] = lin(stops.map((c, i) => [i / (stops.length - 1), c]));
  return d + rect(0, 0, W, H, f);
};
const GOLD = '#D9A84A';
const RED = '#B5342E';

/** Lines of writing that nobody can read. */
const writing = (x, y, w, rows, gap, c = '#5A4632', s = 3) =>
  Array.from({ length: rows }, (_, i) =>
    line(`M${x} ${y + i * gap}h${w * (i === rows - 1 ? 0.55 : 1 - (i % 3) * 0.08)}`, c, s),
  ).join('');

const cheese = (x, y, s, c = '#EBC05C') =>
  at(
    x,
    y,
    ell(0, 24, 54, 15, '#3A261B', 'opacity="0.4"') +
      path('M-50 -8V14Q-46 30 0 30Q46 30 50 14V-8Z', dark(c, 0.22)) +
      path('M4 -8V30Q46 30 50 14V-8Z', c) +
      ell(0, -8, 50, 15, light(c, 0.45)) +
      line('M-48 6Q0 24 48 6', dark(c, 0.4), 2.4),
    s,
  );

const envelope = (x, y, s, turn, seal = RED) =>
  g(
    rect(-54, -32, 112, 74, '#2A2A40', 'opacity="0.35" rx="4"') +
      rect(-58, -38, 116, 76, '#FFF3D6', 'rx="4"') +
      path('M-58 38L-12 -2H12L58 38Z', '#F0DDB4') +
      path('M-57 -38L0 12L57 -38Z', '#E3C893') +
      line('M-56 -37L0 12L56 -37', '#B99860', 2.6) +
      circle(0, 10, 12, dark(seal, 0.3)) +
      circle(0, 9, 10, seal) +
      circle(-3, 6, 3, light(seal, 0.5)),
    `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"`,
  );

const shell = (x, y, s) =>
  at(
    x,
    y,
    path('M-9 34H9L12 26Q44 8 38 -14Q26 -42 0 -42Q-26 -42 -38 -14Q-44 8 -12 26Z', '#E8D6B4') +
      path('M0 -42Q26 -42 38 -14Q44 8 12 26L9 34H0Z', '#FFF7E4') +
      line('M0 28V-38M-5 27L-20 -32M5 27L20 -32M-9 26L-33 -14M9 26L33 -14', '#B4936A', 2.6),
    s,
  );

const stamps = {
  kesos: () => {
    const r = rng('st-kesos');
    return (
      sky('#8A5F42', '#C08C5C', '#6B4636') +
      patches(r, 0, 0, W, 250, ['#E0B27A', '#5E3E30'], 46, [16, 60], [0.12, 0.34]) +
      // A window with a round arch, and a shelf of cheeses.
      pool(82, 96, 130, 140, '#FFE2A0', 0.7) +
      path('M44 168V84Q44 40 82 40Q120 40 120 84V168Z', '#E9CFA0') +
      path('M54 168V86Q54 52 82 52Q110 52 110 86V168Z', '#BFE0EC') +
      path('M54 168V132Q82 116 110 134V168Z', '#8FAF6C') +
      line('M82 54V168M54 106H110', '#5A3A24', 5) +
      wood(r, 296, 82, 184, 14, '#6B4327') +
      wood(r, 296, 168, 184, 14, '#6B4327') +
      cheese(344, 60, 0.84) +
      cheese(432, 60, 0.84, '#D99A48') +
      cheese(344, 34, 0.72, '#F3D48A') +
      cheese(352, 146, 0.84, '#D99A48') +
      cheese(440, 146, 0.84) +
      at(
        70,
        44,
        bust('rest', {
          bald: true,
          beard: true,
          hair: '#6E6058',
          top: '#33291F',
          bg: '',
          eyes: { brow: '#5A4C44' },
          under:
            path('M-46 60Q-30 34 0 40Q30 34 46 60Q24 84 0 80Q-24 84 -46 60Z', '#241D18') +
            line('M-42 60Q-20 76 0 74Q20 76 42 60', '#5C4C3E', 3),
          over: line('M-32 -14Q-34 -30 -22 -36M32 -14Q34 -30 22 -36', '#6E6058', 9),
        }),
        1.15,
      ) +
      wood(r, -10, 274, 500, 96, '#8A5A36') +
      g(
        rect(-96, -40, 200, 86, '#2A1D18', 'opacity="0.35"') +
          path('M-100 -44Q0 -52 100 -44L112 44H-112Z', '#F3E2B8') +
          writing(-82, -28, 160, 5, 14),
        'transform="translate(232 318)"',
      ) +
      quill(322, 292, 0.86, 28) +
      cheese(414, 306, 1.02) +
      path('M414 298L462 292Q462 306 458 314L414 334Z', '#FFF1C4') +
      ell(72, 330, 26, 9, '#2A1D18') +
      path('M52 326V300H92V326Q72 338 52 326Z', '#3A4668') +
      ell(72, 300, 20, 6, '#161C34')
    );
  },
  credencial: () => {
    const r = rng('st-credencial');
    const ink = (x, y, s, c, turn, body) =>
      g(
        circle(0, 0, 30, 'none', `stroke="${c}" stroke-width="4"`) +
          circle(0, 0, 23, 'none', `stroke="${c}" stroke-width="2"`) +
          body(c),
        `transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" opacity="0.88"`,
      );
    const tower = (c) => path('M-10 14V-6L0 -18L10 -6V14Z', c);
    const cross = (c) => path('M-4 16V2H-14V-6H-4V-16H4V-6H14V2H4V16Z', c);
    const wheat = (c) => line('M0 16V-14M0 -4L-10 -12M0 -4L10 -12M0 6L-10 -2M0 6L10 -2', c, 4);
    const bridge = (c) => path('M-18 10V-2Q0 -16 18 -2V10H11Q8 0 0 0Q-8 0 -11 10Z', c);
    const wave = (c) => line('M-14 -4q7 -8 14 0t14 0M-14 7q7 -8 14 0t14 0', c, 4);
    return (
      sky('#B98A5A', '#A87446') +
      wood(r, -10, -6, 500, 126, '#A8744A') +
      wood(r, -10, 120, 500, 126, '#B07C50') +
      wood(r, -10, 246, 500, 126, '#A06C44') +
      g(
        rect(-176, -112, 366, 240, '#2A1D18', 'opacity="0.4" rx="6"') +
          rect(-184, -122, 184, 240, '#F6E8C6', 'rx="6"') +
          rect(0, -122, 184, 240, '#FFF6DE', 'rx="6"') +
          rect(-22, -122, 22, 240, '#D9BF8C', 'opacity="0.7"') +
          [0, 1, 2, 3, 4, 5]
            .map((i) =>
              rect(
                -172 + (i % 2) * 84 + 0,
                -110 + Math.floor(i / 2) * 76,
                74,
                68,
                'none',
                'stroke="#D9BF8C" stroke-width="2"',
              ),
            )
            .join('') +
          [0, 1, 2, 3, 4, 5]
            .map((i) =>
              rect(
                14 + (i % 2) * 82,
                -110 + Math.floor(i / 2) * 76,
                74,
                68,
                'none',
                'stroke="#D9BF8C" stroke-width="2"',
              ),
            )
            .join('') +
          ink(-134, -76, 1, '#8E1F2A', -10, tower) +
          ink(-50, -74, 0.96, '#1D5F66', 8, bridge) +
          ink(-136, 2, 0.98, '#2B4A8C', 6, wheat) +
          ink(-52, 0, 1, '#8E1F2A', -14, cross) +
          ink(-134, 78, 0.98, '#3E6E3A', 12, wave) +
          ink(-52, 78, 1, '#2B4A8C', -6, tower) +
          ink(52, -76, 1, '#3E6E3A', -8, cross) +
          ink(134, -74, 0.98, '#8E1F2A', 12, wheat) +
          ink(50, 2, 1, '#1D5F66', 10, tower),
        'transform="translate(226 176) rotate(-5)"',
      ) +
      // The next stamp comes down on the empty square.
      g(
        ell(6, 36, 36, 10, '#2A1D18', 'opacity="0.35"') +
          rect(-32, 14, 64, 16, '#3A2A22', 'rx="4"') +
          path('M-24 14Q-10 -6 -10 -24H10Q10 -6 24 14Z', '#8E1F2A') +
          path('M0 -24H10Q10 -6 24 14H4Z', light('#8E1F2A', 0.25)) +
          circle(0, -36, 20, '#8E1F2A') +
          circle(6, -42, 7, '#E58A78'),
        'transform="translate(372 168) rotate(14) scale(1.12)"',
      ) +
      shell(414, 300, 1.12) +
      line('M404 260Q420 226 452 214', RED, 5)
    );
  },
  colon: () => {
    const r = rng('st-colon');
    const wave = (y, c, k) => {
      let d = `M-20 ${y}`;
      for (let x = -20; x < 500; x += 80) d += `q20 ${-26 * k} 44 ${-8 * k}t36 ${8 * k}`;
      return path(`${d}V380H-20Z`, c);
    };
    return (
      sky('#3E4F7A', '#8A86A8', '#F0C49A', '#F0C49A') +
      pool(360, 170, 190, 110, '#FFE3A8', 0.8) +
      cloud(r, 92, 70, 190, { top: '#C9BCD0', bottom: '#5A5F88' }) +
      cloud(r, 392, 54, 170, { top: '#E3C9C4', bottom: '#6B6A92' }) +
      wave(226, '#4E7F98', 0.8) +
      g(ship(0, 0, 1.3), 'transform="translate(214 226) rotate(-6)"') +
      wave(262, '#2F6A88', 1) +
      line('M150 254q30 -14 60 0t60 0', '#EAF6F4', 5, 'opacity="0.8"') +
      wave(304, '#1D4F70', 1.1) +
      line(
        'M20 296q24 -16 48 -4M330 290q26 -16 52 -4M170 318q24 -14 48 -2',
        '#CFE8EC',
        4,
        'opacity="0.7"',
      ) +
      envelope(380, 300, 1.16, -9)
    );
  },
  sello: () => {
    const r = rng('st-sello');
    // One stamp of 1850: no holes at the edge, black ink, a queen from the side.
    return (
      sky('#E3C79A', '#D3AE78') +
      patches(r, 0, 0, W, H, ['#F6E3BC', '#B98A56'], 40, [20, 80], [0.12, 0.3]) +
      g(
        rect(-214, -132, 440, 286, '#5A3A24', 'opacity="0.35"') +
          rect(-222, -142, 440, 286, '#F9ECCD') +
          line('M-222 -142L-20 30L218 -142', '#D9BF8C', 4) +
          writing(-190, 70, 170, 3, 24, '#4A3A50', 5),
        'transform="translate(236 184) rotate(-4)"',
      ) +
      g(
        rect(-82, -104, 176, 220, '#2A1D18', 'opacity="0.35"') +
          rect(-90, -112, 176, 220, '#FBF3DF') +
          rect(-80, -102, 156, 200, '#26242E') +
          rect(-72, -94, 140, 184, 'none', 'stroke="#D9D2C2" stroke-width="3"') +
          Array.from(
            { length: 9 },
            (_, i) =>
              circle(-64 + i * 15.5, -83, 4, '#D9D2C2') + circle(-64 + i * 15.5, 79, 4, '#D9D2C2'),
          ).join('') +
          ell(-2, -2, 62, 72, '#4A4754') +
          ell(-2, -2, 62, 72, 'none', 'stroke="#D9D2C2" stroke-width="3"') +
          clip(
            ell(-2, -2, 60, 70, '#000'),
            // The head looks to the left: hair in a bun, a small crown.
            path(
              'M-14 -44Q-34 -36 -35 -18Q-37 -10 -44 0Q-46 5 -38 6Q-39 11 -36 13Q-39 17 -35 20Q-36 32 -20 31Q-13 31 -10 36L-14 58Q-40 62 -44 76H50Q46 58 18 52L16 28Q32 4 24 -22Q12 -48 -14 -44Z',
              '#F6F0E0',
            ) +
              path(
                'M-32 -26Q-24 -46 0 -46Q28 -44 30 -16Q34 4 20 20Q12 12 10 0Q-4 -4 -12 -18Q-22 -22 -32 -26Z',
                '#B9B2A6',
              ) +
              circle(34, -4, 15, '#B9B2A6') +
              line('M-24 -28Q0 -36 22 -12M-10 -20Q8 -18 16 8M26 -10Q36 -14 44 -4', '#6B6672', 2.6) +
              path(
                'M-28 -38L-30 -56L-16 -48L-6 -62L4 -48L18 -52L20 -34Q-4 -48 -28 -38Z',
                '#FFFBEF',
              ) +
              line('M-33 -13L-24 -14', '#4A4754', 4) +
              circle(-28, -7, 2.6, '#4A4754') +
              line('M-36 15H-28', '#6B6672', 2.6) +
              Array.from({ length: 6 }, (_, i) =>
                circle(-12 + i * 6, 46 + Math.sin(i / 1.7) * 5, 3, '#FFFFFF'),
              ).join(''),
          ),
        'transform="translate(334 150) rotate(3) scale(1.06)"',
      ) +
      // The hand mark that cancels the stamp.
      g(
        [30, 22, 14]
          .map((s) => circle(0, 0, s * 1.4, 'none', 'stroke="#B5342E" stroke-width="4"'))
          .join(''),
        'transform="translate(262 236)" opacity="0.75"',
      )
    );
  },
  reyes: () => {
    const r = rng('st-reyes');
    const boot = (x, y, s, c, flip = 1) =>
      g(
        ell(6, 4, 50, 8, '#2A1D18', 'opacity="0.4"') +
          path('M-34 -62H0V-28Q30 -26 42 -8V2H-34Z', c) +
          path('M-34 -62H-20V2H-34Z', dark(c, 0.3)) +
          rect(-37, -4, 82, 8, '#3A2A22', 'rx="3"') +
          rect(-38, -70, 42, 14, light(c, 0.55), 'rx="6"') +
          line('M-2 -40l12 6M2 -32l12 4', '#FFF6DE', 3.4),
        `transform="translate(${x} ${y}) scale(${s * flip} ${s})"`,
      );
    return (
      sky('#D99A5C', '#C27C48') +
      patches(r, 0, 0, W, 270, ['#F3BE7E', '#9A5A3C'], 40, [20, 70], [0.12, 0.3]) +
      // The window: night, the star, three far riders on the hills.
      rect(34, 34, 190, 158, '#6B4327', 'rx="5"') +
      clip(
        rect(46, 46, 166, 134, '#000'),
        rect(40, 40, 180, 150, '#1F2E60') +
          [
            [66, 66],
            [92, 92],
            [186, 70],
            [198, 112],
            [62, 116],
            [150, 104],
          ]
            .map(([x, y]) => circle(x, y, 2.6, '#FFF3C4'))
            .join('') +
          pool(130, 76, 50, 46, '#FFE79A', 0.8) +
          path('M130 50L136 70L156 76L136 82L130 104L124 82L104 76L124 70Z', '#FFF3B8') +
          path('M40 160Q90 150 140 156Q180 150 226 158V200H40Z', '#121B40') +
          [84, 122, 160]
            .map((x, i) =>
              at(
                x,
                158 - (i % 2) * 3,
                // A camel with a rider, from far away.
                path(
                  'M-14 0V-12Q-8 -22 -2 -14Q4 -22 10 -12L16 -24H21L18 -8V0H15V-6H-10V0Z',
                  '#0A1028',
                ) +
                  path('M-4 -16Q0 -34 5 -16Z', ['#C8362E', '#2C8A6A', '#E8B33A'][i]) +
                  circle(0.6, -30, 3.6, '#E8B33A'),
              ),
            )
            .join(''),
      ) +
      line('M129 46V180M46 112H212', '#6B4327', 7) +
      rect(26, 188, 206, 14, '#8A5A36', 'rx="4"') +
      // The door.
      rect(284, 6, 158, 270, '#5A3422', 'rx="4"') +
      wood(r, 296, 18, 134, 258, '#1F6E74', { vertical: true }) +
      rect(312, 40, 102, 84, 'none', 'stroke="#154A52" stroke-width="5"') +
      rect(312, 144, 102, 106, 'none', 'stroke="#154A52" stroke-width="5"') +
      circle(312, 150, 9, GOLD) +
      circle(309, 147, 3, '#FFF3C4') +
      rect(-6, 274, 492, 92, '#A9583A') +
      line(
        'M-6 304H486M-6 336H486M60 276L30 360M180 276L166 360M300 276L304 360M420 276L444 360',
        '#7E3D2A',
        3,
      ) +
      boot(156, 324, 1.02, '#B5342E') +
      boot(246, 328, 1.02, '#2B5FA0') +
      envelope(384, 300, 0.92, -8, '#2C7A5E') +
      // Water for the camels and an orange.
      circle(54, 312, 19, '#E98A2E') +
      circle(48, 305, 6, '#FFC27A') +
      leaves(r, 58, 293, 9, 4, 4, 7, C.olive)
    );
  },
  cibeles: () => {
    const r = rng('st-cibeles');
    const white = '#F6EFE2';
    const shade = '#CFC3BE';
    const windows = (x, y, cols, rows, dx, dy, w, h) =>
      Array.from({ length: cols * rows }, (_, i) =>
        path(
          `M${x + (i % cols) * dx} ${y + Math.floor(i / cols) * dy + h}v${-h + w / 2}q0 ${-w / 2} ${w / 2} ${-w / 2}t${w / 2} ${w / 2}v${h - w / 2}Z`,
          '#5E6A8A',
        ),
      ).join('');
    const pinnacle = (x, y, s) =>
      path(`M${x - 5 * s} ${y}L${x} ${y - 26 * s}L${x + 5 * s} ${y}Z`, white) +
      path(`M${x} ${y - 26 * s}L${x + 5 * s} ${y}H${x}Z`, shade);
    const tower = (x, y, w, h) =>
      rect(x - w / 2, y - h, w, h, white) +
      rect(x + w / 6, y - h, w / 3, h, shade, 'opacity="0.7"') +
      rect(x - w / 2 - 4, y - h, w + 8, 8, '#E0D5C6') +
      windows(x - w / 2 + 8, y - h + 20, 2, Math.floor(h / 46), w / 2 - 3, 42, w / 5, 26) +
      pinnacle(x - w / 2, y - h, 1) +
      pinnacle(x + w / 2, y - h, 1) +
      path(`M${x - w * 0.3} ${y - h}L${x} ${y - h - 38}L${x + w * 0.3} ${y - h}Z`, '#8D93A8') +
      line(`M${x} ${y - h - 36}v-16`, '#6A6E86', 3);
    return (
      sky('#3F86C8', '#9CCBE6', '#FBE7C2') +
      cloud(r, 82, 70, 130) +
      cloud(r, 410, 92, 130) +
      rect(20, 158, 440, 112, white) +
      rect(20, 158, 440, 9, '#E0D5C6') +
      rect(20, 210, 440, 6, '#E0D5C6') +
      windows(34, 176, 8, 2, 17, 48, 10, 28) +
      windows(318, 176, 8, 2, 17, 48, 10, 28) +
      Array.from({ length: 20 }, (_, i) => pinnacle(30 + i * 22, 158, 0.55)).join('') +
      tower(108, 180, 46, 78) +
      tower(372, 180, 46, 78) +
      tower(184, 270, 40, 158) +
      tower(296, 270, 40, 158) +
      rect(204, 112, 72, 158, white) +
      rect(250, 112, 26, 158, shade, 'opacity="0.5"') +
      windows(214, 132, 3, 2, 20, 40, 12, 28) +
      path('M212 270V236Q240 206 268 236V270Z', '#5E6A8A') +
      rect(212, 66, 56, 48, white) +
      rect(248, 66, 20, 48, shade, 'opacity="0.6"') +
      circle(240, 90, 15, '#FFFDF6', 'stroke="#8D93A8" stroke-width="4"') +
      line('M240 90V80M240 90L248 94', '#3A3F58', 3) +
      pinnacle(212, 66, 0.9) +
      pinnacle(268, 66, 0.9) +
      path('M220 66L240 34L260 66Z', '#8D93A8') +
      line('M240 36V14', '#6A6E86', 3) +
      path('M240 14h22v13h-22Z', '#C8362E') +
      rect(240, 18, 22, 5, '#F0BE46') +
      rect(-4, 268, 490, 100, '#C9B79C') +
      patches(r, 0, 270, W, 90, ['#E6D8BE', '#9A8A78'], 26, [20, 60], [0.15, 0.3]) +
      // The fountain: the goddess on her wagon with two lions.
      ell(240, 330, 176, 28, '#8E8478') +
      ell(240, 325, 170, 25, '#D9CFBE') +
      ell(240, 324, 158, 20, '#5FA6BE') +
      line('M110 322h40M330 326h46M170 336h36M270 338h40', '#DDF2F2', 3) +
      line('M150 322Q160 268 184 316M330 322Q320 268 296 316', '#EAF8FA', 5, 'opacity="0.85"') +
      path('M196 320Q204 296 240 296Q276 296 284 320Z', '#A89C8C') +
      circle(270, 300, 16, 'none', 'stroke="#E6DCCB" stroke-width="5"') +
      circle(214, 300, 13, 'none', 'stroke="#BFB3A2" stroke-width="5"') +
      path('M226 298Q224 268 240 264Q258 268 258 298Z', '#F3EBDD') +
      circle(241, 256, 9, '#F3EBDD') +
      path('M232 250L234 242L241 247L248 242L250 250Z', '#D9CFBE') +
      line('M254 276L268 262', '#F3EBDD', 6) +
      [172, 196]
        .map((x) =>
          at(
            x,
            304,
            path('M20 14V-4Q8 -12 -6 -8L-10 14H-4L-1 4H12L14 14Z', '#D9CFBE') +
              circle(-9, -10, 10, '#B9AC98') +
              circle(-11, -9, 6, '#E6DCCB'),
          ),
        )
        .join('') +
      flowers(r, 50, 344, 60, 10, 22, 7, C.geranium) +
      flowers(r, 432, 344, 60, 10, 22, 7, C.geranium)
    );
  },
  radio: () => {
    const r = rng('st-radio');
    return (
      sky('#5E3A2E', '#3E2A30') +
      // Heavy curtains stop the echo.
      Array.from(
        { length: 13 },
        (_, i) =>
          path(
            `M${i * 40 - 10} 0h22q-8 140 0 290h-22q10 -140 0 -290Z`,
            i % 2 ? '#8E2F38' : '#A53C42',
          ) + rect(i * 40 + 12, 0, 18, 290, '#5E1F2C'),
      ).join('') +
      pool(150, 90, 190, 170, '#FFD79A', 0.55) +
      at(
        -56,
        40,
        bust('talk-a', {
          hair: '#2B1D18',
          top: '#26355C',
          bg: '',
          eyes: { lash: true },
          over:
            path(
              'M-37 6Q-44 -44 0 -48Q44 -44 37 6Q42 16 30 12Q34 -12 24 -20Q0 -10 -26 -20Q-34 -8 -30 12Q-42 16 -37 6Z',
              '#2B1D18',
            ) +
            line('M-32 -28Q0 -40 32 -28', '#E8B33A', 6) +
            circle(-30, 20, 4, '#FFF6DE') +
            circle(30, 20, 4, '#FFF6DE'),
          under: Array.from({ length: 9 }, (_, i) =>
            circle(-24 + i * 6, 58 + Math.sin((i * Math.PI) / 8) * 16, 3.6, '#FFF6DE'),
          ).join(''),
        }),
        1.3,
      ) +
      wood(r, -10, 284, 500, 86, '#7A4B2C') +
      // The microphone of the twenties: a disc on springs in a ring.
      contact(330, 318, 60, 10) +
      path('M282 318Q290 300 330 300Q370 300 378 318Z', '#8A6420') +
      rect(324, 206, 12, 100, GOLD) +
      rect(324, 206, 4, 100, '#FFE9A8') +
      circle(330, 148, 62, 'none', 'stroke="#8A6420" stroke-width="14"') +
      circle(330, 146, 62, 'none', `stroke="${GOLD}" stroke-width="9"`) +
      [45, 135, 225, 315]
        .map((a) =>
          g(
            line('M34 0l5 -5l5 10l5 -10l5 10l5 -5', '#E3E8EE', 3),
            `transform="translate(330 146) rotate(${a})"`,
          ),
        )
        .join('') +
      circle(330, 148, 37, '#22242E') +
      circle(330, 146, 35, '#AEB7C4') +
      circle(330, 146, 26, '#59626F') +
      [0, 1, 2, 3, 4].map((i) => line(`M310 ${134 + i * 6}h40`, '#22242E', 2.6)).join('') +
      // The script of the programme, and a lamp that is on.
      g(
        rect(-60, -24, 124, 54, '#2A1D18', 'opacity="0.35"') +
          rect(-64, -30, 124, 54, '#FFF6DE') +
          writing(-52, -18, 96, 4, 11),
        'transform="translate(150 326) rotate(-4)"',
      ) +
      rect(420, 24, 44, 26, '#2A1D18', 'rx="6"') +
      pool(442, 36, 60, 50, '#FF6A4A', 0.6) +
      circle(442, 37, 9, '#FF7A5A') +
      circle(439, 34, 3, '#FFE3D2')
    );
  },
  silbo: () => {
    const r = rng('st-silbo');
    const terraces = (x, y, w, c) =>
      Array.from({ length: 6 }, (_, i) =>
        line(`M${x + i * 9} ${y + i * 17}q${w / 2} 13 ${w - i * 15} 0`, c, 3.4, 'opacity="0.55"'),
      ).join('');
    const palm = (x, y, s) =>
      at(
        x,
        y,
        line('M0 0Q4 -34 -2 -62', '#7A5A36', 7) +
          [-165, -135, -100, -70, -40, -10, 15, 195]
            .map((a) => {
              const t = (a * Math.PI) / 180;
              const ex = Math.cos(t) * 36;
              const ey = Math.sin(t) * 26 + 10;
              return path(
                `M-2 -62Q${ex * 0.5} ${-62 + ey - 18} ${ex} ${-62 + ey}Q${ex * 0.5} ${-62 + ey - 6} -2 -62Z`,
                a % 2 ? '#3E7A44' : '#5E9A4E',
              );
            })
            .join(''),
        s,
      );
    return (
      sky('#4A9AD4', '#BFE3EE', '#FFF0CC') +
      cloud(r, 392, 50, 150) +
      // Steep green mountains with a deep valley, and the sea far away.
      rect(170, 168, 180, 50, '#4C93B8') +
      path('M170 206Q250 196 340 210V360H170Z', '#A9BC78') +
      path('M480 60L420 82L360 150L300 214L270 260V360H480Z', '#6E9A5C') +
      path('M420 82L396 160L340 236L320 360H270V260L300 214L360 150Z', '#4E7A58') +
      terraces(380, 190, 110, '#CFE0A0') +
      path('M150 130L212 196L262 262L300 360H90Z', '#5C8A58') +
      path('M212 196L250 300L262 360H300L262 262Z', '#82AA60') +
      // Small white houses, and a neighbour who listens.
      [
        [396, 178, 1],
        [430, 196, 1.1],
      ]
        .map(([x, y, s]) =>
          at(
            x,
            y,
            rect(-12, -14, 24, 16, '#FFF9EC') +
              path('M-15 -13L-9 -22H9L15 -13Z', '#C1633E') +
              rect(-3, -8, 6, 10, '#2C6E8E'),
            s,
          ),
        )
        .join('') +
      at(
        360,
        196,
        rect(-5, -16, 10, 18, '#C8362E', 'rx="3"') +
          circle(0, -21, 5, '#C98A62') +
          line('M4 -13L11 -24', '#C98A62', 3) +
          rect(-5, 0, 4, 9, '#2A2A40') +
          rect(1, 0, 4, 9, '#2A2A40'),
        1.3,
      ) +
      // The whistle goes across the valley.
      [0, 1, 2, 3]
        .map((i) =>
          line(
            `M${222 + i * 30} ${116 - i * 9}q${16 + i * 4} ${26 + i * 5} 0 ${54 + i * 11}`,
            '#FFFDF6',
            7 - i,
            `opacity="${0.95 - i * 0.12}"`,
          ),
        )
        .join('') +
      at(
        -90,
        48,
        bust('talk-o', {
          hair: '#4A3A30',
          top: '#F3EBDD',
          bg: '',
          skin: '#C98A62',
          over:
            // A black felt hat, a hand at the mouth.
            ell(0, -24, 54, 12, '#23222C') +
            path('M-32 -26Q-34 -62 0 -62Q34 -62 32 -26Q0 -16 -32 -26Z', '#33323E') +
            path('M-32 -30Q0 -20 32 -30V-24Q0 -14 -32 -24Z', '#8E1F2A') +
            path('M58 116Q70 60 34 34L22 46Q40 70 26 112Z', '#E6DAC4') +
            path('M34 50Q22 50 14 40L4 27Q3 20 10 21L22 30L38 32Q44 42 34 50Z', '#C98A62') +
            line('M7 24L20 36M14 22L25 32', '#8F5A3C', 2.4),
          under: path('M-34 50L-46 180H-14L-10 56ZM34 50L46 180H14L10 56Z', '#5C4A3A'),
        }),
        1.24,
      ) +
      path('M-10 290Q120 262 250 326L280 370H-10Z', '#7FA050') +
      palm(292, 338, 1.15) +
      leaves(r, 420, 350, 80, 20, 60, 12, '#5E8A48') +
      leaves(r, 20, 350, 60, 18, 40, 11, '#5E8A48')
    );
  },
};

export const stampArt = Object.entries(stamps).map(([name, draw]) => ({
  file: `art/stamps/${name}.webp`,
  width: W,
  height: H,
  scale: 1.25,
  style: 'figure',
  draw: () => svg(W, H, draw()),
}));
