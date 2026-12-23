import { DAY_AMBIENT, DAY_SCENERY, part, person } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef } from '@/scenes/types';

/**
 * The plaza of Villaluz by day (Quest 1).
 * Don Tomás sits by the fountain. Objects stand above y = 702 (the dock can cover the rest).
 */
export const plaza: SceneDef = {
  id: 'plaza.main',
  bleed: { top: PALETTE.skyAfternoonTop, bottom: PALETTE.earth },
  scenery: [...DAY_SCENERY, { layer: 'mid', texture: part('plaza_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'tomas',
      ...person('tomas'),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
  ],
  ambient: [
    ...DAY_AMBIENT,
    // Light on the water, and leaves from the big tree.
    {
      kind: 'twinkle',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 770, y: 560, width: 380, height: 150 },
      count: 12,
      velocity: { x: 0, y: 0 },
      colours: [PALETTE.whitewash],
      alpha: 0.9,
    },
    {
      kind: 'petals',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 60, y: 260, width: 620, height: 520 },
      count: 8,
      velocity: { x: 8, y: 22 },
      colours: [PALETTE.olive, PALETTE.wheat],
      alpha: 0.9,
    },
    {
      kind: 'dust',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 700, y: 300, width: 600, height: 400 },
      count: 10,
      velocity: { x: 4, y: -3 },
      alpha: 0.4,
    },
  ],
};
