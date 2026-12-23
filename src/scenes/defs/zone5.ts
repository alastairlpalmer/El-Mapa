import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, SceneObjectDef, TextureDef } from '@/scenes/types';

/**
 * Zone 5 scenes: the library and the books inside it. PLACEHOLDER ART.
 * Final art comes later (plan: black ink and engraving style, like 19th-century book illustration; text lines become hills and roads). Characters stand above y = 702.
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
    scenery: [{ layer: 'mid', texture: part(`z5_${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
  };
}

export const biblioteca = scene('libro.biblioteca', 'biblioteca', [
  person('aurora', 'left'),
  person('sancho', 'right'),
]);
export const mancha = scene(
  'libro.mancha',
  'mancha',
  [person('quijote', 'left'), person('sancho', 'right')],
  PALETTE.skyAfternoonTop,
);
export const tormes = scene('libro.tormes', 'tormes', [
  person('lazaro', 'left'),
  person('ciego', 'right'),
]);
export const poesia = scene('libro.poesia', 'poesia', [
  person('aurora', 'left'),
  person('poeta', 'right'),
]);
export const palacio = scene('libro.palacio', 'palacio', [
  person('aurora', 'left'),
  person('princesa', 'right'),
]);

export const ZONE5_SCENES: readonly SceneDef[] = [biblioteca, mancha, tormes, poesia, palacio];
