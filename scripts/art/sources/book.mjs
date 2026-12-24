/**
 * The pictures of Rosa's book: El Mapa, the region of each zone, a small picture for
 * each stop, the postcards, and the scroll behind the title of the game.
 * Most are parts of the painted scenes, so a scene and its picture always agree.
 */
import {
  C,
  circle,
  clip,
  contact,
  dark,
  ell,
  g,
  leaves,
  lin,
  line,
  path,
  patches,
  rect,
  rng,
  svg,
  wood,
} from '../lib.mjs';
import { characterArt } from './characters.mjs';
import { casaArt, wallMap } from './casa.mjs';
import { puebloArt } from './pueblo.mjs';
import { wordArt } from './words.mjs';
import { zone2Art } from './zone2.mjs';
import { zone2Words } from './zone2-words.mjs';
import { zone3Art } from './zone3.mjs';
import { zone3Words } from './zone3-words.mjs';
import { zone4Art } from './zone4.mjs';
import { zone5Art } from './zone5.mjs';
import { zone5People } from './zone5-people.mjs';
import { zone6Art } from './zone6.mjs';
import { zone7Art } from './zone7.mjs';
import { zone7People } from './zone7-people.mjs';

const DRAWINGS = new Map(
  [
    ...casaArt,
    ...characterArt,
    ...puebloArt,
    ...wordArt,
    ...zone2Art,
    ...zone2Words,
    ...zone3Art,
    ...zone4Art,
    ...zone3Words,
    ...zone5Art,
    ...zone5People,
    ...zone6Art,
    ...zone7Art,
    ...zone7People,
  ].map((item) => [item.file, item.draw]),
);

/** A drawing again, but with another window on it. view = "x y width height". */
function part(file, view, w, h) {
  const draw = DRAWINGS.get(`art/${file}.webp`);
  if (!draw) throw new Error(`book.mjs: no drawing for ${file}`);
  return draw().replace(
    /^<svg [^>]*>/,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" preserveAspectRatio="xMidYMid slice">`,
  );
}
/** An object of a scene at its place in the scene: [file, x, y, width, height]. */
function placed([file, x, y, width, height], view, w, h) {
  const draw = DRAWINGS.get(`art/${file}.webp`);
  if (!draw) throw new Error(`book.mjs: no drawing for ${file}`);
  const inner = draw().replace(/^<svg [^>]*?viewBox="([^"]*)"[^>]*>/, (_, box) => {
    return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${box}">`;
  });
  return `<svg width="${w}" height="${h}" viewBox="${view}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
}
/** Some layers and objects of a scene, one on the other, through the same window. */
const layers = (files, view, w, h) =>
  svg(w, h, files.map((file) => (Array.isArray(file) ? placed : part)(file, view, w, h)).join(''));

const PLAZA = ['zone1/plaza_sky_day', 'zone1/plaza_far_hills', 'zone1/plaza_mid_base'];
const FIESTA = [
  'zone1/fiesta_sky_night',
  'zone1/fiesta_mid_base',
  ['zone1/ch_carmen_happy', 640, 265, 230, 490],
  ['zone1/ch_javi_happy', 850, 255, 230, 490],
  ['zone1/ch_lucia_happy', 1080, 395, 180, 360],
];
const HOUSE = [
  'zone1/casa_exterior_sky_dusk',
  'zone1/casa_exterior_far_hills',
  'zone1/casa_exterior_mid_base',
  ['zone1/casa_exterior_mid_casa', 540, 92, 842, 608],
  ['objects/puerta', 849, 252, 224, 448],
];
const BAKERY = [
  'zone1/panaderia_mid_base',
  ['zone1/ch_carmen_happy', 940, 110, 230, 490],
  ['zone1/panaderia_mid_counter', 540, 520, 1200, 200],
  ['objects/pan', 610, 423, 180, 120],
  ['objects/leche', 814, 358, 104, 185],
  ['objects/huevos', 1190, 441, 164, 102],
  ['objects/queso', 1384, 434, 160, 110],
];
const camino = (name) => ['zone2/camino_sky_morning', `zone2/${name}_mid_base`];
const toledo = (name, time = 'evening') => [`zone3/toledo_sky_${time}`, `zone3/${name}_mid_base`];
/** Outside places of Cádiz have the sky under them. */
const cadiz = (name) =>
  ['muelle', 'torre', 'plaza'].includes(name)
    ? ['zone7/cadiz_sky_day', `zone7/${name}_mid_base`]
    : [`zone7/${name}_mid_base`];

/** The place of each quest: the same ids as `place` in the quest files. */
const STOPS = {
  casa: [HOUSE, '520 60 880 660'],
  plaza: [PLAZA, '560 120 800 600'],
  panaderia: [BAKERY, '690 95 700 525'],
  'casa-carmen': [['zone1/carmen_casa_mid_base'], '560 100 800 600'],
  mercado: [['zone1/plaza_sky_day', 'zone1/mercado_mid_base'], '480 120 840 630'],
  'torre-reloj': [['zone1/plaza_sky_day', 'zone1/reloj_mid_base'], '520 40 880 660'],
  roncesvalles: [camino('albergue'), '360 60 880 660'],
  pamplona: [camino('pamplona'), '460 140 880 660'],
  meseta: [camino('meseta'), '520 140 880 660'],
  leon: [camino('leon'), '520 40 880 660'],
  astorga: [camino('astorga'), '520 60 880 660'],
  cebreiro: [['zone2/cebreiro_mid_base'], '520 160 760 570'],
  santiago: [camino('santiago'), '500 40 920 690'],
  toledo: [toledo('puerta'), '520 40 880 660'],
  zocodover: [toledo('zocodover'), '560 170 800 600'],
  escuela: [toledo('escuela'), '580 90 760 570'],
  juderia: [toledo('juderia'), '580 130 760 570'],
  molino: [toledo('molino', 'night'), '640 -20 1000 750'],
  tenochtitlan: [['zone4/lago_mid_base'], '520 60 880 660'],
  tlatelolco: [['zone4/mercado_mid_base'], '520 100 880 660'],
  calzada: [['zone4/calzada_mid_base'], '520 60 880 660'],
  andes: [['zone4/andes_mid_base'], '520 60 880 660'],
  colegio: [['zone4/colegio_mid_base'], '520 60 880 660'],
  biblioteca: [['zone5/biblioteca_mid_base'], '520 30 880 660'],
  mancha: [['zone5/mancha_mid_base'], '560 80 860 645'],
  tormes: [['zone5/tormes_mid_base'], '560 40 920 690'],
  sevilla: [['zone5/poesia_mid_base'], '560 -60 860 645'],
  palacio: [['zone5/palacio_mid_base'], '520 90 880 660'],
  emisora: [['zone6/emisora_mid_base'], '620 60 720 660'],
  estudio: [['zone6/estudio_mid_base'], '580 60 760 570'],
  archivo: [['zone6/archivo_mid_base'], '600 20 760 640'],
  muelle: [cadiz('muelle'), '560 160 860 645'],
  cafe: [cadiz('cafe'), '600 20 720 540'],
  imprenta: [cadiz('imprenta'), '580 0 760 570'],
  torre: [cadiz('torre'), '600 -40 720 540'],
  oficina: [cadiz('oficina'), '560 -60 800 600'],
  'san-felipe': [cadiz('san-felipe'), '560 -100 800 600'],
  // The Plaza de San Antonio. Not `plaza`: that is the plaza of Villaluz.
  'san-antonio': [cadiz('plaza'), '560 -100 800 600'],
};

const REGIONS = {
  1: [PLAZA, '80 -60 1760 770'],
  2: [camino('albergue'), '80 -60 1760 770'],
  3: [toledo('puerta'), '80 -60 1760 770'],
  4: [['zone4/lago_mid_base'], '80 -60 1760 770'],
  5: [['zone5/biblioteca_mid_base'], '80 -60 1760 770'],
  6: [['zone6/emisora_mid_base'], '80 -60 1760 770'],
  7: [cadiz('muelle'), '80 -60 1760 770'],
};

/** The books of Zone 5 are engraved, and Zone 6 is flat like a poster. The other places are painted. */
const lookOf = (files, painted, scale = painted.scale) => {
  const from = (zone) => files.some((file) => String(file).startsWith(`${zone}/`));
  if (from('zone5')) return { ...painted, scale, style: 'engraving-book' };
  if (from('zone6')) return { ...painted, scale, style: 'poster' };
  return painted;
};

// ---- Postcards ----------------------------------------------------------------------------
const tortilla = () => {
  const r = rng('tortilla');
  const [d, f] = lin([
    [0, '#F7D873'],
    [0.5, '#E9AE3C'],
    [1, '#B9762A'],
  ]);
  const cloth = '#C8413A';
  let check = '';
  for (let i = 0; i < 14; i += 1)
    check +=
      rect(i * 48, 0, 24, 400, cloth, 'opacity="0.5"') +
      rect(0, i * 48, 640, 24, cloth, 'opacity="0.5"');
  const side = 'M120 190V236Q320 346 520 236V190Z';
  const slice = 'M320 190L470 262Q400 298 312 296Z';
  return svg(
    640,
    400,
    rect(0, 0, 640, 400, '#FBF2DE') +
      check +
      contact(326, 292, 290, 50, 0.45) +
      ell(320, 262, 284, 106, '#AFC0D2') +
      ell(320, 254, 284, 106, '#FFFFFF') +
      ell(320, 254, 262, 94, 'none', 'stroke="#2C5A8E" stroke-width="7"') +
      ell(320, 252, 226, 78, '#E8EEF4') +
      d +
      path(side, f) +
      clip(
        path(side, '#000'),
        patches(r, 110, 186, 420, 130, ['#FFF0B8', '#C98A34', '#F7D873'], 60, [14, 40], [0.3, 0.7]),
      ) +
      ell(320, 190, 200, 68, '#A9652A') +
      ell(320, 186, 200, 68, '#E5A73A') +
      clip(
        ell(320, 186, 200, 68, '#000'),
        patches(r, 110, 110, 420, 150, ['#8A4A1E', '#C97F2C', '#F6CF68'], 90, [16, 60], [0.2, 0.5]),
      ) +
      // One piece is cut: inside there are potatoes and onion.
      path(slice, '#FFE9A4') +
      path('M320 190L312 296Q290 296 268 292L300 186Z', '#F4D27E') +
      Array.from({ length: 15 }, () => {
        const [x, y] = [r.range(326, 432), r.range(226, 282)];
        return ell(x, y, r.range(9, 17), r.range(4, 8), r.pick(['#FFF8DC', '#F2C65E', '#EFD58E']));
      }).join('') +
      line('M320 190L470 262', '#B9762A', 4) +
      line('M170 172Q240 134 340 132', '#FFF0C0', 8, 'opacity="0.6"') +
      // Parsley, and a fork.
      leaves(r, 214, 176, 24, 12, 16, 9, '#6F8F4A') +
      g(
        rect(-6, -10, 12, 150, '#B9C2CE', 'rx="5"') +
          rect(-6, -10, 4, 150, '#EEF2F6', 'rx="2"') +
          path('M-20 -84V-34Q-20 -8 0 -8Q20 -8 20 -34V-84H12V-38H5V-84H-5V-38H-12V-84Z', '#B9C2CE'),
        'transform="translate(590 230) rotate(12)"',
      ),
  );
};

const POSTCARDS = {
  fiesta: () => layers(FIESTA, '400 80 1120 700', 640, 400),
  pan: () => layers(BAKERY, '580 80 1000 625', 640, 400),
  plaza: () => layers(PLAZA, '440 90 1040 650', 640, 400),
  tortilla,
  meseta: () => layers(camino('meseta'), '360 90 1200 750', 640, 400),
  santiago: () => layers(camino('santiago'), '420 10 1080 675', 640, 400),
  toledo: () => layers(toledo('puerta'), '340 -40 1240 775', 640, 400),
  zocodover: () => layers(toledo('zocodover'), '500 180 960 600', 640, 400),
  becquer: () =>
    layers(
      ['zone5/poesia_mid_base', ['zone5/ch_poeta_happy', 1290, 228, 230, 490]],
      '380 -40 1180 738',
      640,
      400,
    ),
  quijote: () =>
    layers(
      [
        'zone5/mancha_mid_base',
        ['zone5/ch_quijote_happy', 460, 230, 230, 490],
        ['zone5/ch_sancho_happy', 1250, 230, 230, 490],
      ],
      '350 0 1210 756',
      640,
      400,
    ),
  asedio: () =>
    layers(
      [...cadiz('muelle'), ['zone7/ch_candela_happy', 400, 212, 230, 490]],
      '160 0 1440 900',
      640,
      400,
    ),
  torres: () => layers(cadiz('torre'), '480 -120 1280 800', 640, 400),
  tertulia: () =>
    layers(
      [
        ...cadiz('san-felipe'),
        ['zone7/ch_arguelles_happy', 400, 212, 230, 490],
        ['zone7/ch_anselmo_rest', 1300, 212, 230, 490],
      ],
      '240 -80 1440 900',
      640,
      400,
    ),
};

// ---- The title ------------------------------------------------------------------------------
/** An old map, a little open: the title of the game stands on it. No text inside. */
const scroll = () => {
  const r = rng('scroll');
  const paper = '#F3E2B8';
  const [d, f] = lin([
    [0, '#FFF6DC'],
    [0.6, paper],
    [1, '#DDBF86'],
  ]);
  const sheet = 'M52 34Q400 22 748 34V206Q400 218 52 206Z';
  const roll = (x, flip) =>
    g(
      (() => {
        const [dr, fr] = lin(
          [
            [0, '#B58A4E'],
            [0.4, '#F9EBC6'],
            [1, '#A97C42'],
          ],
          [0, 0, 1, 0],
        );
        return (
          contact(6, 224, 34, 7, 0.4) +
          dr +
          wood(r, -8, 2, 16, 236, '#7A4B2C', { vertical: true, rx: 7 }) +
          circle(0, 8, 11, C.gold) +
          circle(0, 232, 11, C.gold) +
          circle(3, 5, 3.6, '#FFF3C4') +
          circle(3, 229, 3.6, '#FFF3C4') +
          rect(-24, 20, 48, 200, fr, 'rx="9"') +
          line('M-10 24V216M6 22V218', '#8A6232', 1.6, 'opacity="0.4"')
        );
      })(),
      `transform="translate(${x} 0) scale(${flip} 1)"`,
    );
  let inside = patches(
    r,
    50,
    26,
    700,
    188,
    ['#D9B97E', '#FFFBEC', '#C9A264'],
    60,
    [16, 70],
    [0.12, 0.35],
  );
  // Coast, hills and a road, very pale, so that the title is easy to read.
  inside += g(
    line('M60 92Q120 60 176 88T300 62T420 44', '#4F7389', 3) +
      line('M480 206Q560 170 620 186T744 140', '#4F7389', 3) +
      line('M96 184Q230 214 330 188T560 60T720 74', '#8E1F2A', 3.4, 'stroke-dasharray="2 9"') +
      [
        [110, 150],
        [138, 158],
        [650, 112],
        [680, 104],
        [706, 116],
      ]
        .map(([x, y]) => line(`M${x - 15} ${y}L${x} ${y - 21}L${x + 15} ${y}`, '#6B4A2A', 3))
        .join(''),
    'opacity="0.34"',
  );
  return svg(
    800,
    240,
    path(sheet, C.shadowDeep, 'transform="translate(4 10)" opacity="0.3"') +
      d +
      path(sheet, f) +
      clip(path(sheet, '#000'), inside) +
      line('M84 46Q400 35 716 46M84 194Q400 205 716 194', C.gold, 4) +
      line('M84 54Q400 43 716 54M84 186Q400 197 716 186', dark(C.gold, 0.4), 1.6) +
      roll(46, 1) +
      roll(754, -1),
  );
};

const B = 'art/book/';
const still = { scale: 1, style: 'clean' };
export const bookArt = [
  {
    file: `${B}mapa.webp`,
    width: 354,
    height: 235,
    scale: 2.6,
    style: 'clean',
    draw: () =>
      wallMap().replace(
        /^<svg [^>]*>/,
        '<svg xmlns="http://www.w3.org/2000/svg" width="354" height="235" viewBox="13 13 354 235">',
      ),
  },
  { file: `${B}title.webp`, width: 800, height: 240, scale: 1.4, style: 'figure', draw: scroll },
  // The first look of the game while the engine loads. Very small on purpose.
  {
    file: `${B}dusk.webp`,
    width: 320,
    height: 180,
    scale: 1,
    style: 'clean',
    quality: 0.6,
    draw: () => {
      const view = '0 -40 1920 1080';
      const inner = layers(HOUSE, view, 320, 180);
      return inner
        .replace(
          /^(<svg [^>]*>)/,
          '$1<filter id="far"><feGaussianBlur stdDeviation="5"/></filter><g filter="url(#far)">',
        )
        .replace(/<\/svg>$/, '</g></svg>');
    },
  },
  ...Object.entries(REGIONS).map(([zone, [files, view]]) => ({
    file: `${B}region-${zone}.webp`,
    width: 1200,
    height: 525,
    ...lookOf(files, { scale: 1, style: 'scene' }),
    draw: () => layers(files, view, 1200, 525),
  })),
  ...Object.entries(STOPS).map(([place, [files, view]]) => ({
    file: `${B}stop-${place}.webp`,
    width: 192,
    height: 144,
    ...lookOf(files, still, 2),
    draw: () => layers(files, view, 192, 144),
  })),
  ...Object.entries(POSTCARDS).map(([name, draw]) => ({
    file: `${B}postcard-${name}.webp`,
    width: 640,
    height: 400,
    scale: 1.25,
    style: ['becquer', 'quijote'].includes(name) ? 'engraving-book' : 'scene',
    draw,
  })),
];

/** The street of La Casa at dusk, for the share picture (brand.mjs). */
export const street = (view, w, h) => layers(HOUSE, view, w, h);
export { scroll as titleScroll };
