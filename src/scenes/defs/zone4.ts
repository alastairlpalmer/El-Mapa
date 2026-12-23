import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, SceneObjectDef, TextureDef } from '@/scenes/types';

/**
 * Zone 4 scenes: Tenochtitlan and Tlatelolco (1519, 1560s), the Andes (about 1530). PLACEHOLDER ART.
 * Final art comes later (plan: turquoise, jade and gold; water, volcanoes, terraces,
 * feather work and painted codices). Characters stand above y = 702.
 */
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

type Spot = 'left' | 'right';
const X: Record<Spot, number> = { left: 400, right: 1300 };

function person(id: string, spot: Spot): SceneObjectDef {
  return {
    id,
    kind: 'character',
    layer: 'char',
    texture: part(`ch_${id}_figure`, 2),
    rect: { x: X[spot], y: 212, width: 230, height: 490 },
  };
}

function scene(
  id: string,
  art: string,
  objects: SceneObjectDef[],
  top: number = PALETTE.skyEveningTop,
): SceneDef {
  return {
    id,
    bleed: { top, bottom: PALETTE.earth },
    scenery: [{ layer: 'mid', texture: part(`z4_${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
  };
}

export const lago = scene(
  'americas.lago',
  'lago',
  [person('citlali', 'left')],
  PALETTE.skyAfternoonTop,
);
export const mercado = scene('americas.mercado', 'mercado', [
  person('citlali', 'left'),
  person('yaotl', 'right'),
]);
export const casa = scene('americas.casa', 'casa', [
  person('citlali', 'left'),
  person('yaotl', 'right'),
]);
export const calzada = scene('americas.calzada', 'calzada', [
  person('citlali', 'left'),
  person('yaotl', 'right'),
]);
export const andes = scene(
  'americas.andes',
  'andes',
  [person('sayri', 'left'), person('kusi', 'right')],
  PALETTE.skyAfternoonTop,
);
export const colegio = scene('americas.colegio', 'colegio', [
  person('citlali', 'left'),
  person('diego', 'right'),
]);

export const ZONE4_SCENES: readonly SceneDef[] = [lago, mercado, casa, calzada, andes, colegio];
