import { glow, person as figure, zone7Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef, SceneObjectDef } from '@/scenes/types';

/**
 * Zone 7 scenes: Cádiz during the French siege, 1810–1812 (La Otra Cara). Painted in the
 * light of Cádiz: white houses, the sea, warm day. Source of the art:
 * scripts/art/sources/zone7.mjs. Characters stand above y = 702 (the dock can cover the rest).
 */
type Spot = 'left' | 'right';
const X: Record<Spot, number> = { left: 400, right: 1300 };

function person(id: string, spot: Spot): SceneObjectDef {
  return {
    id,
    ...figure(id, part),
    rect: { x: X[spot], y: 212, width: 230, height: 490 },
  };
}

/** Clouds over the bay, and gulls. */
const SKY: readonly AmbientDef[] = [
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: -60, width: 2560, height: 240 },
    count: 3,
    velocity: { x: 8, y: 0 },
    texture: { path: 'art/zone1/sky_cloud_day.webp' },
    size: { width: 420, height: 150 },
    alpha: 0.9,
  },
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: 20, width: 2560, height: 160 },
    count: 2,
    velocity: { x: 24, y: 0 },
    texture: { path: 'art/zone1/sky_birds.webp' },
    size: { width: 150, height: 70 },
    alpha: 0.8,
  },
];

/** Small lights on the water. */
const sea = (y: number, height: number): AmbientDef => ({
  kind: 'twinkle',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x: -300, y, width: 2520, height },
  count: 24,
  velocity: { x: 0, y: 0 },
  colours: [PALETTE.sunPale],
  alpha: 0.7,
});

const dust = (x: number, y: number, width: number, height: number, count = 14): AmbientDef => ({
  kind: 'dust',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 4, y: -3 },
  alpha: 0.45,
});

/** Outside: the sky is a layer of its own, so the clouds pass behind the roofs. */
function outside(
  id: string,
  objects: readonly SceneObjectDef[],
  ambient: readonly AmbientDef[],
): SceneDef {
  return {
    id,
    bleed: { top: PALETTE.skyAfternoonTop, bottom: PALETTE.earth },
    scenery: [
      { layer: 'sky', texture: part('cadiz_sky_day'), rect: OVERSCAN_RECT },
      { layer: 'mid', texture: part(`${id.replace('cadiz.', '')}_mid_base`), rect: OVERSCAN_RECT },
    ],
    objects,
    ambient: [...SKY, ...ambient],
  };
}

/** Inside: one painted room. */
function inside(
  id: string,
  objects: readonly SceneObjectDef[],
  ambient: readonly AmbientDef[],
): SceneDef {
  return {
    id,
    bleed: { top: PALETTE.wood, bottom: PALETTE.wood },
    scenery: [
      { layer: 'mid', texture: part(`${id.replace('cadiz.', '')}_mid_base`), rect: OVERSCAN_RECT },
    ],
    objects,
    ambient,
  };
}

export const muelle = outside(
  'cadiz.muelle',
  [person('candela', 'left'), person('rosa', 'right')],
  [sea(430, 210), glow(960, 790, 260, 0.35, PALETTE.sunPale)],
);
export const cafe = inside(
  'cadiz.cafe',
  [person('candela', 'left'), person('pepa', 'right')],
  [
    glow(960, 520, 480, 0.3, PALETTE.sunPale),
    glow(300, 130, 160, 0.35),
    glow(1620, 130, 160, 0.35),
    dust(760, 160, 400, 520),
  ],
);
export const imprenta = inside(
  'cadiz.imprenta',
  [person('fermin', 'left'), person('pepa', 'right')],
  [glow(1800, 240, 420, 0.35, PALETTE.sunPale), dust(1500, 100, 600, 600, 22)],
);
export const torre = outside(
  'cadiz.torre',
  [person('rosa', 'left'), person('hale', 'right')],
  [sea(300, 170)],
);
export const oficina = inside(
  'cadiz.oficina',
  [person('hale', 'left')],
  [glow(970, 250, 420, 0.3, PALETTE.sunPale), dust(760, 120, 420, 560)],
);
export const sanFelipe = inside(
  'cadiz.san-felipe',
  [person('arguelles', 'left'), person('anselmo', 'right')],
  [glow(960, 160, 520, 0.3, PALETTE.sunPale), dust(640, -100, 640, 760, 24)],
);
export const plaza = outside(
  'cadiz.plaza',
  [person('candela', 'left'), person('rosa', 'right')],
  [
    {
      kind: 'petals',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: -200, y: -60, width: 2320, height: 700 },
      count: 14,
      velocity: { x: 10, y: 22 },
      colours: [PALETTE.geranium, PALETTE.gold, PALETTE.whitewash],
      alpha: 0.9,
    },
  ],
);

export const ZONE7_SCENES: readonly SceneDef[] = [
  muelle,
  cafe,
  imprenta,
  torre,
  oficina,
  sanFelipe,
  plaza,
];
