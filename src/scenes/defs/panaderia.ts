import { glow, object, part, person } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef } from '@/scenes/types';

/**
 * Carmen's bakery (Quest 2).
 * Object ids are "panaderia.<word>". The food on the counter shows the mastery of its word.
 */
export const panaderia: SceneDef = {
  id: 'panaderia.main',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  scenery: [{ layer: 'mid', texture: part('panaderia_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'carmen',
      ...person('carmen'),
      rect: { x: 940, y: 110, width: 230, height: 490 },
    },
    // Carmen stands behind the counter. The food is on it.
    {
      id: 'panaderia.mostrador',
      kind: 'prop',
      layer: 'char',
      tappable: false,
      texture: part('panaderia_mid_counter'),
      rect: { x: 540, y: 520, width: 1200, height: 200 },
    },
    {
      id: 'panaderia.pan',
      kind: 'nameable',
      layer: 'char',
      texture: object('pan'),
      rect: { x: 610, y: 423, width: 180, height: 120 },
    },
    {
      id: 'panaderia.leche',
      kind: 'nameable',
      layer: 'char',
      texture: object('leche'),
      rect: { x: 814, y: 358, width: 104, height: 185 },
    },
    {
      id: 'panaderia.huevos',
      kind: 'nameable',
      layer: 'char',
      texture: object('huevos'),
      rect: { x: 1190, y: 441, width: 164, height: 102 },
    },
    {
      id: 'panaderia.queso',
      kind: 'nameable',
      layer: 'char',
      texture: object('queso'),
      rect: { x: 1384, y: 434, width: 160, height: 110 },
    },
    {
      id: 'lucia',
      ...person('lucia'),
      rect: { x: 366, y: 342, width: 180, height: 360 },
    },
  ],
  ambient: [
    // The oven, the two lamps, and steam from fresh bread.
    glow(90, 380, 420, 0.42),
    glow(640, 150, 360, 0.26),
    glow(1290, 150, 360, 0.26),
    {
      kind: 'steam',
      layer: 'fx',
      parallaxAs: 'char',
      area: { x: 640, y: 300, width: 110, height: 150 },
      count: 5,
      velocity: { x: 1, y: -12 },
      colours: [PALETTE.whitewash],
      alpha: 0.4,
    },
    {
      kind: 'dust',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 1400, y: 160, width: 420, height: 520 },
      count: 14,
      velocity: { x: -5, y: 4 },
      alpha: 0.5,
    },
  ],
};
