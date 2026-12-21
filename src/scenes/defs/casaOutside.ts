import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, TextureDef } from '@/scenes/types';

const object = (name: string): TextureDef => ({ path: `art/objects/${name}.svg`, rasterScale: 2 });
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

/**
 * Outside La Casa at dusk (screens S1 and S2a). PLACEHOLDER ART.
 * The edge of the plaza, the front of Rosa's house, the door, Javi, the bench with the old radio.
 */
export const casaOutside: SceneDef = {
  id: 'casa.outside',
  bleed: { top: PALETTE.skyEveningTop, bottom: PALETTE.earth },
  scenery: [
    { layer: 'sky', texture: part('casa_exterior_sky_dusk', 0.25), rect: OVERSCAN_RECT },
    { layer: 'far', texture: part('casa_exterior_far_hills', 0.5), rect: OVERSCAN_RECT },
    { layer: 'mid', texture: part('casa_exterior_mid_base'), rect: OVERSCAN_RECT },
    {
      layer: 'fg',
      texture: part('casa_exterior_fg_lamp-post'),
      rect: { x: 110, y: 40, width: 190, height: 950 },
    },
    {
      layer: 'fg',
      texture: part('casa_exterior_fg_pots'),
      rect: { x: 1500, y: 760, width: 520, height: 420 },
    },
  ],
  objects: [
    {
      id: 'outside.casa',
      kind: 'nameable',
      layer: 'mid',
      texture: part('casa_exterior_mid_casa', 1.5),
      rect: { x: 540, y: 92, width: 842, height: 608 },
    },
    {
      id: 'outside.puerta',
      kind: 'nameable',
      layer: 'mid',
      texture: object('puerta'),
      rect: { x: 849, y: 252, width: 224, height: 448 },
    },
    {
      id: 'outside.banco',
      kind: 'prop',
      layer: 'mid',
      tappable: false,
      texture: part('casa_exterior_mid_banco', 2),
      rect: { x: 1185, y: 560, width: 340, height: 170 },
    },
    {
      id: 'outside.radio',
      kind: 'prop',
      layer: 'mid',
      texture: part('casa_hall_obj_radio', 2),
      rect: { x: 1290, y: 548, width: 136, height: 102 },
    },
    {
      id: 'javi',
      kind: 'character',
      layer: 'char',
      texture: part('ch_javi_figure', 2),
      rect: { x: 416, y: 210, width: 230, height: 490 },
    },
  ],
  ambient: [
    {
      kind: 'drift',
      layer: 'sky',
      area: { x: -320, y: 40, width: 2560, height: 220 },
      count: 2,
      velocity: { x: 6, y: 0 },
      texture: part('casa_exterior_sky_cloud'),
      size: { width: 360, height: 110 },
      alpha: 0.9,
    },
  ],
};
