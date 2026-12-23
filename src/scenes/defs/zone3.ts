import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, SceneObjectDef, TextureDef } from '@/scenes/types';

/**
 * Zone 3 scenes: Toledo, about 1200. PLACEHOLDER ART.
 * Final art comes later (plan: rich gold and stone, geometric patterns and tiles,
 * horseshoe arches, lanterns, the river Tajo). Characters stand above y = 702.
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
    scenery: [{ layer: 'mid', texture: part(`z3_${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
  };
}

export const puerta = scene('toledo.puerta', 'puerta', [person('raquel', 'left')]);
export const calle = scene('toledo.calle', 'calle', [
  person('raquel', 'left'),
  person('pedro', 'right'),
]);
export const escuela = scene('toledo.escuela', 'escuela', [
  person('raquel', 'left'),
  person('yusuf', 'right'),
]);
export const zocodover = scene('toledo.zocodover', 'zocodover', [
  person('raquel', 'left'),
  person('leonor', 'right'),
]);
export const juderia = scene('toledo.juderia', 'juderia', [
  person('raquel', 'left'),
  person('sara', 'right'),
]);
export const molino = scene(
  'toledo.molino',
  'molino',
  [person('raquel', 'left'), person('gonzalo', 'right')],
  PALETTE.night,
);

export const ZONE3_SCENES: readonly SceneDef[] = [
  puerta,
  calle,
  escuela,
  zocodover,
  juderia,
  molino,
];
