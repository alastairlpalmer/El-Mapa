import { part } from '@/scenes/defs/art';
import type { Rect, SceneId, TextureDef } from '@/scenes/types';
import type { TimeOfDay } from '@/scenes/world/clock';

/** What the clock changes in one place. A place that is not here stays as it is painted. */
export interface PlaceLight {
  /** Lamps that are on in the evening and at night: the centre of each. */
  lamps?: readonly { x: number; y: number }[];
  /** Windows with a light inside. A few, not all (art bible 6.2, night rules). */
  windows?: readonly Rect[];
  /** Where the moon is, if a roof hides its usual place. */
  moon?: { x: number; y: number };
}

const box = (x: number, y: number, width: number, height: number): Rect => ({
  x,
  y,
  width,
  height,
});

/**
 * Places that are painted by day and are outdoors. Not here: dusk and night paintings (La Casa
 * from outside, the fiesta, Toledo, Madrid), the rainbow of Santiago, the past (O Cebreiro),
 * the engraved pages of the library, and the placeholder art of Zone 4.
 */
export const LIT_PLACES: Readonly<Record<SceneId, PlaceLight>> = {
  'plaza.main': {
    moon: { x: 1110, y: 130 },
    windows: [
      box(588, 540, 48, 70),
      box(1318, 134, 82, 100),
      box(1830, 134, 84, 100),
      box(1558, 512, 116, 108),
      box(372, 512, 116, 108),
      box(774, 570, 52, 92),
    ],
  },
  'mercado.main': {
    moon: { x: 800, y: 60 },
    windows: [box(1404, 86, 82, 90), box(1636, 86, 86, 90), box(200, 80, 90, 80)],
  },
  'reloj.torre': {
    moon: { x: 580, y: 60 },
    lamps: [
      { x: 775, y: 530 },
      { x: 1143, y: 530 },
    ],
    windows: [box(1692, 236, 78, 80), box(150, 256, 78, 60), box(352, 512, 114, 108)],
  },
  'camino.albergue': {
    moon: { x: 700, y: 50 },
    lamps: [{ x: 690, y: 515 }],
    windows: [
      box(378, 400, 72, 84),
      box(914, 578, 56, 64),
      box(216, 578, 72, 64),
      box(820, 248, 48, 48),
      box(1126, 470, 60, 120),
    ],
  },
  'camino.pamplona': {
    moon: { x: 560, y: 130 },
    lamps: [{ x: 334, y: 440 }],
    windows: [box(1690, 290, 44, 84), box(118, 292, 60, 88), box(208, 466, 44, 80)],
  },
  'camino.meseta': {
    moon: { x: 740, y: 110 },
    windows: [box(1156, 478, 20, 30), box(1110, 520, 16, 16)],
  },
  'camino.leon': {
    moon: { x: 470, y: 90 },
    windows: [
      box(1330, 510, 116, 110),
      box(1500, 510, 70, 130),
      box(1604, 510, 116, 110),
      box(1384, 260, 80, 100),
      box(864, 330, 144, 140),
    ],
  },
  'camino.astorga': {
    moon: { x: 500, y: 110 },
    lamps: [{ x: 1700, y: 440 }],
    windows: [
      box(20, 556, 180, 90),
      box(244, 556, 74, 90),
      box(60, 140, 76, 90),
      box(1462, 366, 56, 60),
    ],
  },
};

/** The painted skies that already exist. The afternoon keeps the sky of the scene. */
export const SKIES: Readonly<Partial<Record<TimeOfDay, TextureDef>>> = {
  evening: part('casa_exterior_sky_dusk'),
  night: part('fiesta_sky_night'),
};

/** The place of the painted moon in the night sky, as a share of the picture. */
export const MOON = { x: 0.288, y: 0.118 } as const;

/** A string of lights between two hooks. `sag` = how far its middle hangs down. */
export interface Garland {
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  sag: number;
}

/** Hooks in a row under an eave or a beam. */
function row(xs: readonly number[], y: number, sag: number): Garland[] {
  return xs.slice(1).map((x, i) => ({ from: [xs[i] ?? x, y], to: [x, y], sag }));
}

/** December in Villaluz: the lights follow the eaves, the tree, the beam and the window. */
export const GARLANDS: Readonly<Record<SceneId, readonly Garland[]>> = {
  'plaza.main': [
    // Under the eave of the arcade, from hook to hook between the balconies.
    ...row([1236, 1480, 1740, 2000, 2240], 82, 26),
    // Over the plaza, from the tower to the arcade.
    { from: [872, 250], to: [1236, 92], sag: 46 },
    // Around the big tree.
    { from: [70, 190], to: [570, 150], sag: 74 },
    { from: [10, 300], to: [660, 290], sag: 84 },
    { from: [40, 420], to: [600, 400], sag: 50 },
  ],
  'casa.outside': [
    ...row([582, 712, 842], 218, 20),
    ...row([1092, 1216, 1340], 218, 20),
    ...row([-320, -90, 140, 294, 448], 340, 22),
    ...row([1478, 1680, 1900, 2120], 300, 22),
  ],
  'casa.hall': [
    // The curtain is in front of the first part of the beam.
    ...row([196, 400, 610, 830, 1060, 1290, 1520, 1750, 1980, 2240], 62, 24),
  ],
};

/** Outdoor places of Zone 1. */
export const SNOW_PLACES: ReadonlySet<SceneId> = new Set([
  'plaza.main',
  'mercado.main',
  'reloj.torre',
  'casa.outside',
  'fiesta.plaza',
]);
