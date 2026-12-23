import { glow, object, part, person } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef } from '@/scenes/types';

/**
 * Outside La Casa at dusk (screens S1 and S2a).
 * The edge of the plaza, the front of Rosa's house, the door, Javi, the bench with the old radio.
 */
export const casaOutside: SceneDef = {
  id: 'casa.outside',
  bleed: { top: PALETTE.skyEveningTop, bottom: PALETTE.earth },
  scenery: [
    { layer: 'sky', texture: part('casa_exterior_sky_dusk'), rect: OVERSCAN_RECT },
    { layer: 'far', texture: part('casa_exterior_far_hills'), rect: OVERSCAN_RECT },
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
      texture: part('casa_exterior_mid_casa'),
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
      texture: part('casa_exterior_mid_banco'),
      rect: { x: 1185, y: 560, width: 340, height: 170 },
    },
    {
      id: 'outside.radio',
      kind: 'prop',
      layer: 'mid',
      texture: part('casa_hall_obj_radio'),
      rect: { x: 1290, y: 548, width: 136, height: 102 },
    },
    {
      id: 'javi',
      ...person('javi'),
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
      texture: part('sky_cloud_dusk'),
      size: { width: 420, height: 150 },
      alpha: 0.9,
    },
    {
      kind: 'drift',
      layer: 'far',
      area: { x: -320, y: 120, width: 2560, height: 130 },
      count: 1,
      velocity: { x: 26, y: 0 },
      texture: part('sky_birds'),
      size: { width: 150, height: 70 },
      alpha: 0.8,
    },
    // The street lamp, the lamp at the door, the windows.
    glow(205, 150, 340, 0.4),
    glow(786, 356, 260, 0.34),
    glow(695, 430, 230, 0.2),
    glow(1232, 416, 230, 0.2),
    {
      kind: 'steam',
      layer: 'far',
      area: { x: 40, y: -40, width: 60, height: 240 },
      count: 5,
      velocity: { x: 3, y: -13 },
      colours: [PALETTE.whitewashShade],
      alpha: 0.4,
    },
    {
      kind: 'petals',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 980, y: 200, width: 620, height: 520 },
      count: 7,
      velocity: { x: -9, y: 24 },
      colours: [PALETTE.geranium, PALETTE.whitewash, PALETTE.olive],
      alpha: 0.85,
    },
  ],
};
