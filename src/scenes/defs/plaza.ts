import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, TextureDef } from '@/scenes/types';

const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

/**
 * The plaza of Villaluz by day (Quest 1). PLACEHOLDER ART.
 * Don Tomás sits by the fountain. Objects stand above y = 702 (the dock can cover the rest).
 */
export const plaza: SceneDef = {
  id: 'plaza.main',
  bleed: { top: PALETTE.skyEveningTop, bottom: PALETTE.earth },
  scenery: [
    { layer: 'sky', texture: part('plaza_day_sky', 0.25), rect: OVERSCAN_RECT },
    { layer: 'mid', texture: part('plaza_mid_base'), rect: OVERSCAN_RECT },
  ],
  objects: [
    {
      id: 'tomas',
      kind: 'character',
      layer: 'char',
      texture: part('ch_tomas_figure', 2),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
  ],
  ambient: [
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
