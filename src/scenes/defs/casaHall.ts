import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, TextureDef } from '@/scenes/types';

/** Word pictures from the content. The same files are the scene objects (placeholder art). */
const object = (name: string): TextureDef => ({ path: `art/objects/${name}.svg`, rasterScale: 2 });
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

/**
 * The hall of La Casa (screen S2b). PLACEHOLDER ART.
 * Object ids are the ids in content/zones/zone1/quests/p-llegada.json.
 * Objects stand above y = 702: the dock can cover the lower 35% of the frame.
 */
export const casaHall: SceneDef = {
  id: 'casa.hall',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  scenery: [
    {
      layer: 'sky',
      texture: part('casa_hall_sky_dusk'),
      rect: { x: 120, y: 140, width: 240, height: 370 },
    },
    { layer: 'mid', texture: part('casa_hall_mid_base'), rect: OVERSCAN_RECT },
    {
      layer: 'fx',
      parallaxAs: 'mid',
      texture: part('casa_hall_fx_beam', 0.5),
      rect: { x: 150, y: 170, width: 320, height: 620 },
    },
    {
      layer: 'fg',
      texture: part('casa_hall_fg_curtain', 0.5),
      rect: { x: -110, y: -110, width: 300, height: 1300 },
    },
    {
      layer: 'fg',
      texture: part('casa_hall_fg_plant'),
      rect: { x: 1640, y: 640, width: 330, height: 422 },
    },
  ],
  objects: [
    {
      id: 'hall.puerta',
      kind: 'nameable',
      layer: 'mid',
      texture: object('puerta'),
      rect: { x: 400, y: 150, width: 270, height: 540 },
    },
    {
      id: 'hall.mapa',
      kind: 'nameable',
      layer: 'mid',
      texture: object('mapa'),
      rect: { x: 740, y: 110, width: 380, height: 261 },
    },
    {
      id: 'hall.mesa',
      kind: 'nameable',
      layer: 'mid',
      texture: object('mesa'),
      rect: { x: 780, y: 477, width: 360, height: 225 },
    },
    {
      id: 'hall.radio',
      kind: 'prop',
      layer: 'mid',
      texture: part('casa_hall_obj_radio', 2),
      rect: { x: 800, y: 377, width: 136, height: 102 },
    },
    {
      id: 'hall.carta',
      kind: 'prop',
      layer: 'mid',
      texture: object('carta'),
      rect: { x: 990, y: 420, width: 90, height: 60 },
    },
    {
      id: 'hall.llave',
      kind: 'nameable',
      layer: 'mid',
      texture: object('llave'),
      rect: { x: 1178, y: 176, width: 96, height: 160 },
    },
    {
      id: 'hall.silla',
      kind: 'nameable',
      layer: 'mid',
      texture: object('silla'),
      rect: { x: 1190, y: 402, width: 170, height: 300 },
    },
    {
      id: 'hall.lampara',
      kind: 'nameable',
      layer: 'mid',
      texture: object('lampara'),
      rect: { x: 1375, y: 272, width: 150, height: 430 },
    },
  ],
  ambient: [
    {
      kind: 'dust',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 160, y: 190, width: 290, height: 540 },
      count: 24,
      velocity: { x: 7, y: 5 },
      alpha: 0.6,
    },
  ],
};
