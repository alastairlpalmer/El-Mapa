import { glow, person as figure, zone3Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef, SceneObjectDef } from '@/scenes/types';

/**
 * Zone 3 scenes: Toledo, about 1200. Gold and stone, star tiles, horseshoe arches,
 * lanterns and the river Tajo. Source of the art: scripts/art/sources/zone3.mjs.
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

/** Slow clouds and birds of the evening. */
const SKY: readonly AmbientDef[] = [
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: -60, width: 2560, height: 240 },
    count: 3,
    velocity: { x: 6, y: 0 },
    texture: { path: 'art/zone1/sky_cloud_day.webp' },
    size: { width: 420, height: 150 },
    alpha: 0.7,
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

const dust = (x: number, y: number, width: number, height: number, count: number): AmbientDef => ({
  kind: 'dust',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 5, y: -3 },
  alpha: 0.5,
});

const twinkle = (
  x: number,
  y: number,
  width: number,
  height: number,
  count: number,
  colour: number = PALETTE.whitewash,
): AmbientDef => ({
  kind: 'twinkle',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 0, y: 0 },
  colours: [colour],
  alpha: 0.9,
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

function scene(
  id: string,
  objects: readonly SceneObjectDef[],
  ambient: readonly AmbientDef[],
  time: 'evening' | 'night' = 'evening',
): SceneDef {
  const night = time === 'night';
  return {
    id,
    bleed: {
      top: night ? PALETTE.skyNightTop : PALETTE.skyEveningTop,
      bottom: night ? PALETTE.night : PALETTE.earth,
    },
    scenery: [
      { layer: 'sky', texture: part(`toledo_sky_${time}`), rect: OVERSCAN_RECT },
      {
        layer: 'mid',
        texture: part(`${id.replace('toledo.', '')}_mid_base`),
        rect: OVERSCAN_RECT,
      },
    ],
    objects,
    ambient: night ? ambient : [...SKY, ...ambient],
  };
}

export const puerta = scene(
  'toledo.puerta',
  [person('raquel', 'left')],
  [
    glow(746, 466, 190, 0.4),
    glow(1174, 466, 190, 0.4),
    glow(960, 560, 380, 0.25, PALETTE.sunPale),
    twinkle(-300, 580, 340, 110, 5),
    twinkle(1880, 580, 340, 110, 5),
    dust(700, 300, 520, 420, 14),
  ],
);

export const calle = scene(
  'toledo.calle',
  [person('raquel', 'left'), person('pedro', 'right')],
  [
    glow(664, 460, 200, 0.4),
    glow(1262, 460, 200, 0.4),
    glow(960, 470, 180, 0.4),
    glow(1700, 630, 340, 0.5),
    // Sparks of the forge.
    twinkle(1640, 500, 140, 170, 9, PALETTE.lamp),
    dust(780, 300, 380, 420, 12),
  ],
);

export const escuela = scene(
  'toledo.escuela',
  [person('raquel', 'left'), person('yusuf', 'right')],
  [
    glow(605, 150, 280, 0.35),
    glow(1308, 150, 280, 0.35),
    glow(708, 552, 170, 0.5),
    glow(1216, 552, 170, 0.5),
    dust(120, 200, 1680, 560, 26),
  ],
);

export const zocodover = scene(
  'toledo.zocodover',
  [person('raquel', 'left'), person('leonor', 'right')],
  [
    glow(1650, 450, 170, 0.35),
    glow(1796, 460, 210, 0.35),
    glow(1930, 460, 170, 0.35),
    petals(300, 120, 1320, 560, 7, [PALETTE.gold, PALETTE.geranium, PALETTE.whitewash]),
    dust(660, 260, 620, 440, 14),
  ],
);

export const juderia = scene(
  'toledo.juderia',
  [person('raquel', 'left'), person('sara', 'right')],
  [
    glow(662, 440, 200, 0.4),
    glow(1258, 440, 200, 0.4),
    petals(120, 340, 760, 420, 8, [PALETTE.geranium, PALETTE.whitewash]),
    petals(1120, 420, 420, 320, 4, [PALETTE.olive, PALETTE.wheat]),
    twinkle(880, 694, 160, 24, 3),
    dust(700, 260, 520, 420, 12),
  ],
);

export const molino = scene(
  'toledo.molino',
  [person('raquel', 'left'), person('gonzalo', 'right')],
  [
    twinkle(-300, -160, 2500, 420, 26),
    twinkle(840, 566, 240, 150, 12, PALETTE.sunPale),
    // Fireflies.
    twinkle(80, 560, 1340, 260, 14, PALETTE.goldGlow),
    glow(760, 640, 260, 0.5),
    glow(1690, 640, 340, 0.4),
    {
      kind: 'steam',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 1004, y: 640, width: 250, height: 80 },
      count: 6,
      velocity: { x: 3, y: -9 },
      alpha: 0.3,
    },
  ],
  'night',
);

export const ZONE3_SCENES: readonly SceneDef[] = [
  puerta,
  calle,
  escuela,
  zocodover,
  juderia,
  molino,
];
