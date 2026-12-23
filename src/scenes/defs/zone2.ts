import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, SceneObjectDef, TextureDef } from '@/scenes/types';

/**
 * Zone 2 scenes: El Camino (Phase 5). PLACEHOLDER ART.
 * Final art comes later (art bible: painted landscapes; the 1211 scene has
 * a manuscript border). Characters stand above y = 702.
 */
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

type Spot = 'left' | 'midLeft' | 'midRight' | 'right';
const X: Record<Spot, number> = { left: 400, midLeft: 680, midRight: 1040, right: 1300 };

function person(id: string, spot: Spot): SceneObjectDef {
  return {
    id,
    kind: 'character',
    layer: 'char',
    texture: part(`ch_${id}_figure`, 2),
    rect: { x: X[spot], y: 212, width: 230, height: 490 },
  };
}

const txuri: SceneObjectDef = {
  id: 'txuri',
  kind: 'character',
  layer: 'char',
  texture: part('ch_txuri_figure', 2),
  rect: { x: 640, y: 532, width: 230, height: 170 },
};

function scene(
  id: string,
  art: string,
  top: number,
  bottom: number,
  objects: SceneObjectDef[],
): SceneDef {
  return {
    id,
    bleed: { top, bottom },
    scenery: [{ layer: 'mid', texture: part(`z2_${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
  };
}

export const albergue = scene('camino.albergue', 'albergue', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
  person('maite', 'right'),
]);
export const pamplona = scene('camino.pamplona', 'pamplona', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
]);
export const meseta = scene('camino.meseta', 'meseta', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
  person('andres', 'right'),
]);
export const leon = scene('camino.leon', 'leon', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
  person('elena', 'right'),
]);
export const astorga = scene('camino.astorga', 'astorga', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
]);
export const cebreiro = scene('camino.cebreiro', 'cebreiro', PALETTE.sepiaGrey, PALETTE.earth, [
  person('martin', 'right'),
]);
export const santiago = scene('camino.santiago', 'santiago', PALETTE.skyEveningTop, PALETTE.earth, [
  person('iker', 'left'),
  txuri,
  person('maite', 'right'),
]);

export const ZONE2_SCENES: readonly SceneDef[] = [
  albergue,
  pamplona,
  meseta,
  leon,
  astorga,
  cebreiro,
  santiago,
];
