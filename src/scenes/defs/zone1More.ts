import { DAY_AMBIENT, DAY_SCENERY, glow, part, person } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef } from '@/scenes/types';

/**
 * Scenes for Quests 4–6 and La Fiesta del Pueblo.
 * Characters stand above y = 702 (the dock can cover the rest).
 */

const lucia = {
  id: 'lucia',
  ...person('lucia'),
} as const;

/** Carmen's house above the bakery (Quest 4). */
export const carmenCasa: SceneDef = {
  id: 'carmen.casa',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  scenery: [{ layer: 'mid', texture: part('carmen_casa_mid_base'), rect: OVERSCAN_RECT }],
  ambient: [
    glow(1676, 380, 420, 0.3),
    {
      kind: 'dust',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 130, y: 180, width: 420, height: 560 },
      count: 20,
      velocity: { x: 6, y: 5 },
      alpha: 0.6,
    },
  ],
  objects: [
    { ...lucia, rect: { x: 400, y: 342, width: 180, height: 360 } },
    {
      id: 'carmen',
      ...person('carmen'),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
  ],
};

/** The Saturday market (Quest 5). */
export const mercado: SceneDef = {
  id: 'mercado.main',
  bleed: { top: PALETTE.skyAfternoonTop, bottom: PALETTE.earth },
  scenery: [
    ...DAY_SCENERY,
    { layer: 'mid', texture: part('mercado_mid_base'), rect: OVERSCAN_RECT },
  ],
  ambient: DAY_AMBIENT,
  objects: [
    {
      id: 'paco',
      ...person('paco'),
      rect: { x: 840, y: 212, width: 230, height: 490 },
    },
    { ...lucia, rect: { x: 400, y: 342, width: 180, height: 360 } },
  ],
};

/** The plaza clock tower (Quest 6). */
export const reloj: SceneDef = {
  id: 'reloj.torre',
  bleed: { top: PALETTE.skyAfternoonTop, bottom: PALETTE.earth },
  scenery: [...DAY_SCENERY, { layer: 'mid', texture: part('reloj_mid_base'), rect: OVERSCAN_RECT }],
  ambient: DAY_AMBIENT,
  objects: [
    {
      id: 'pilar',
      ...person('pilar'),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
    {
      id: 'tomas',
      ...person('tomas'),
      rect: { x: 400, y: 212, width: 230, height: 490 },
    },
  ],
};

/** The plaza at night: La Fiesta del Pueblo (Zone 1 boss). */
export const fiesta: SceneDef = {
  id: 'fiesta.plaza',
  bleed: { top: PALETTE.skyNightTop, bottom: PALETTE.earth },
  scenery: [
    { layer: 'sky', texture: part('fiesta_sky_night'), rect: OVERSCAN_RECT },
    { layer: 'mid', texture: part('fiesta_mid_base'), rect: OVERSCAN_RECT },
  ],
  ambient: [
    {
      kind: 'twinkle',
      layer: 'sky',
      area: { x: -300, y: -160, width: 2500, height: 380 },
      count: 26,
      velocity: { x: 0, y: 0 },
      colours: [PALETTE.sunPale, PALETTE.whitewash],
      alpha: 0.8,
    },
    {
      kind: 'bloom',
      layer: 'sky',
      area: { x: 440, y: -40, width: 1040, height: 380 },
      count: 3,
      velocity: { x: 0, y: 0 },
      colours: [PALETTE.gold, PALETTE.geranium, PALETTE.sunPale],
      alpha: 0.9,
    },
    glow(300, 250, 420, 0.24),
    glow(960, 310, 460, 0.26),
    glow(1620, 250, 420, 0.24),
    glow(1880, 540, 420, 0.3),
  ],
  objects: [
    {
      id: 'pilar',
      ...person('pilar'),
      rect: { x: 1310, y: 212, width: 230, height: 490 },
    },
    {
      id: 'tomas',
      ...person('tomas'),
      rect: { x: 380, y: 212, width: 230, height: 490 },
    },
    {
      id: 'carmen',
      ...person('carmen'),
      rect: { x: 1040, y: 212, width: 230, height: 490 },
    },
    { ...lucia, rect: { x: 680, y: 342, width: 180, height: 360 } },
  ],
};
