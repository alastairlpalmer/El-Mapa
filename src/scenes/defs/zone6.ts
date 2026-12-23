import { glow, person as figure, zone6Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef, SceneObjectDef } from '@/scenes/types';

/**
 * Zone 6 scenes: Radio Tiempo in present-day Madrid. Flat shapes and few tones, like a
 * modern poster. Source of the art: scripts/art/sources/zone6.mjs.
 * Characters stand above y = 702 (the dock can cover the rest).
 */
type Spot = 'left' | 'right';
const X: Record<Spot, number> = { left: 400, right: 1300 };

function person(id: string, spot: Spot): SceneObjectDef {
  return {
    id,
    ...figure(id, part),
    rect: { x: X[spot], y: 212, width: 230, height: 490 },
  };
}

/** Each scene is at night. The lights breathe slowly. */
function scene(
  id: string,
  art: string,
  objects: SceneObjectDef[],
  ambient: readonly AmbientDef[],
): SceneDef {
  return {
    id,
    bleed: { top: PALETTE.night, bottom: PALETTE.night },
    scenery: [{ layer: 'mid', texture: part(`${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
    ambient,
  };
}

export const emisora = scene(
  'hoy.emisora',
  'emisora',
  [person('marta', 'left')],
  [glow(980, 252, 420, 0.3), glow(980, 356, 130, 0.45, PALETTE.geranium), glow(100, 330, 300, 0.3)],
);
export const estudio = scene(
  'hoy.estudio',
  'estudio',
  [person('marta', 'left'), person('leo', 'right')],
  [glow(1400, 0, 320, 0.4, PALETTE.geranium), glow(960, 20, 520, 0.22)],
);
export const archivo = scene(
  'hoy.archivo',
  'archivo',
  [person('leo', 'left')],
  [
    glow(960, 200, 420, 0.25),
    {
      kind: 'dust',
      layer: 'fx',
      parallaxAs: 'mid',
      area: { x: 720, y: 140, width: 480, height: 460 },
      count: 22,
      velocity: { x: 4, y: 3 },
      alpha: 0.5,
    },
  ],
);

export const ZONE6_SCENES: readonly SceneDef[] = [emisora, estudio, archivo];
