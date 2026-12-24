import { glow, object, part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { Rect, SceneDef, SceneObjectDef } from '@/scenes/types';

/** A thing that the player gets with a level (content/progress/progress.json). */
const home = (id: string, rect: Rect): SceneObjectDef => ({
  id: `home.${id}`,
  kind: 'prop',
  layer: 'mid',
  texture: { path: `art/home/${id}.webp` },
  rect,
});

/**
 * The hall of La Casa (screen S2b).
 * Object ids are the ids in content/zones/zone1/quests/p-llegada.json.
 * Objects stand above y = 702: the dock can cover the lower 35% of the frame.
 */
export const casaHall: SceneDef = {
  id: 'casa.hall',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  player: { x: 594, y: 246, width: 235, height: 500 },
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
      texture: part('casa_hall_fx_beam'),
      rect: { x: 150, y: 170, width: 320, height: 620 },
    },
    {
      layer: 'fg',
      texture: part('casa_hall_fg_curtain'),
      rect: { x: -110, y: -110, width: 300, height: 1400 },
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
      texture: part('casa_hall_obj_radio'),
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
  extras: [
    // Above the home card, and inside the part that a phone shows (not the tree and the telescope).
    // The cat lies on the radio.
    home('lights', { x: 560, y: 44, width: 800, height: 100 }),
    home('cat', { x: 806, y: 312, width: 130, height: 84 }),
    home('guitar', { x: 1278, y: 146, width: 100, height: 252 }),
    home('globe', { x: 1062, y: 365, width: 86, height: 115 }),
    home('lemon', { x: 1560, y: 372, width: 220, height: 340 }),
    home('telescope', { x: 200, y: 400, width: 230, height: 326 }),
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
    glow(1450, 340, 480, 0.16),
    glow(865, 420, 120, 0.2),
  ],
};
