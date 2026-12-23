import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, SceneObjectDef, TextureDef } from '@/scenes/types';

/**
 * Zone 6 scenes: Radio Tiempo in present-day Madrid. PLACEHOLDER ART.
 * Final art comes later (plan: clean, modern graphic style; city lights, radio studio, screens). Characters stand above y = 702.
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
    scenery: [{ layer: 'mid', texture: part(`z6_${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
  };
}

export const emisora = scene('hoy.emisora', 'emisora', [person('marta', 'left')]);
export const estudio = scene(
  'hoy.estudio',
  'estudio',
  [person('marta', 'left'), person('leo', 'right')],
  PALETTE.night,
);
export const archivo = scene('hoy.archivo', 'archivo', [person('leo', 'left')], PALETTE.night);

export const ZONE6_SCENES: readonly SceneDef[] = [emisora, estudio, archivo];
