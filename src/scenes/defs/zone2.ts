import { glow, person as figure, zone2Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef, SceneObjectDef } from '@/scenes/types';

/**
 * Zone 2 scenes: El Camino (Phase 5). Painted landscapes (art bible 4.7).
 * Source of the art: scripts/art/sources/zone2.mjs. The 1211 scene has a manuscript border.
 * Characters stand above y = 702 (the dock can cover the rest).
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

const txuri: SceneObjectDef = {
  id: 'txuri',
  ...figure('txuri', part),
  rect: { x: 640, y: 532, width: 230, height: 170 },
};

/** Clouds of the morning that cross the sky, and birds. */
const SKY: readonly AmbientDef[] = [
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: -60, width: 2560, height: 240 },
    count: 3,
    velocity: { x: 6, y: 0 },
    texture: { path: 'art/zone1/sky_cloud_day.webp' },
    size: { width: 420, height: 150 },
    alpha: 0.85,
  },
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: 40, width: 2560, height: 120 },
    count: 1,
    velocity: { x: 30, y: 0 },
    texture: { path: 'art/zone1/sky_birds.webp' },
    size: { width: 150, height: 70 },
    alpha: 0.75,
  },
];

/** Slow banks of mist: in front of the houses, behind the people. */
const mist = (y: number, height: number, alpha: number, count = 3): AmbientDef => ({
  kind: 'drift',
  layer: 'mid',
  area: { x: -320, y, width: 2560, height },
  count,
  velocity: { x: 11, y: 0 },
  texture: { path: 'art/zone1/sky_cloud_day.webp' },
  size: { width: 760, height: 130 },
  alpha,
});

const petals = (
  x: number,
  y: number,
  width: number,
  height: number,
  count: number,
  colours: readonly number[],
): AmbientDef => ({
  kind: 'petals',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 10, y: 20 },
  colours,
  alpha: 0.85,
});

const dust = (x: number, y: number, width: number, height: number, count = 10): AmbientDef => ({
  kind: 'dust',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 5, y: -3 },
  alpha: 0.45,
});

const twinkle = (
  x: number,
  y: number,
  width: number,
  height: number,
  count: number,
): AmbientDef => ({
  kind: 'twinkle',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 0, y: 0 },
  colours: [PALETTE.whitewash],
  alpha: 0.9,
});

function scene(
  id: string,
  bottom: number,
  objects: readonly SceneObjectDef[],
  ambient: readonly AmbientDef[],
): SceneDef {
  const name = id.replace('camino.', '');
  return {
    id,
    bleed: { top: PALETTE.skyAfternoonTop, bottom },
    scenery: [
      { layer: 'sky', texture: part('camino_sky_morning'), rect: OVERSCAN_RECT },
      { layer: 'mid', texture: part(`${name}_mid_base`), rect: OVERSCAN_RECT },
    ],
    objects,
    ambient: [...SKY, ...ambient],
  };
}

export const albergue = scene(
  'camino.albergue',
  PALETTE.olive,
  [person('iker', 'left'), txuri, person('maite', 'right')],
  [
    mist(500, 90, 0.22),
    glow(690, 520, 230, 0.35),
    petals(1700, 320, 520, 440, 6, [PALETTE.olive, PALETTE.wheat]),
  ],
);

export const pamplona = scene(
  'camino.pamplona',
  PALETTE.earth,
  [person('iker', 'left'), txuri],
  [twinkle(470, 626, 880, 50, 12), glow(334, 440, 200, 0.3)],
);

export const meseta = scene(
  'camino.meseta',
  PALETTE.wheat,
  [person('iker', 'left'), txuri, person('andres', 'right')],
  [petals(-320, 420, 2560, 620, 12, [PALETTE.wheat, PALETTE.gold]), dust(300, 380, 1400, 420, 16)],
);

export const leon = scene(
  'camino.leon',
  PALETTE.earth,
  [person('iker', 'left'), txuri, person('elena', 'right')],
  [
    glow(1224, 366, 260, 0.3, PALETTE.olive),
    petals(120, 300, 560, 480, 7, [PALETTE.olive, PALETTE.wheat]),
    dust(760, 260, 420, 420),
  ],
);

export const astorga = scene(
  'camino.astorga',
  PALETTE.earth,
  [person('iker', 'left'), txuri],
  [
    glow(1700, 460, 200, 0.28),
    petals(1560, 320, 640, 460, 7, [PALETTE.olive, PALETTE.wheat]),
    dust(700, 260, 560, 420),
  ],
);

/** The year 1211. The mist, the fire and the page border show that this is the past. */
export const cebreiro: SceneDef = {
  id: 'camino.cebreiro',
  bleed: { top: PALETTE.whitewash, bottom: PALETTE.olive },
  scenery: [
    { layer: 'mid', texture: part('cebreiro_mid_base'), rect: OVERSCAN_RECT },
    { layer: 'fx', parallaxAs: 'mid', texture: part('cebreiro_fx_border'), rect: OVERSCAN_RECT },
  ],
  objects: [person('martin', 'right')],
  ambient: [
    mist(420, 200, 0.4, 5),
    mist(640, 60, 0.35, 3),
    glow(868, 680, 300, 0.22),
    glow(238, 670, 170, 0.25),
    {
      kind: 'steam',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 840, y: 500, width: 56, height: 150 },
      count: 5,
      velocity: { x: 4, y: -22 },
      alpha: 0.4,
    },
  ],
};

export const santiago = scene(
  'camino.santiago',
  PALETTE.earth,
  [person('iker', 'left'), txuri, person('maite', 'right')],
  [
    twinkle(200, 730, 1500, 300, 16),
    dust(660, 200, 620, 460, 14),
    petals(300, 60, 1320, 620, 10, [PALETTE.gold, PALETTE.geranium, PALETTE.whitewash]),
  ],
);

export const ZONE2_SCENES: readonly SceneDef[] = [
  albergue,
  pamplona,
  meseta,
  leon,
  astorga,
  cebreiro,
  santiago,
];
