import { person as figure, zone5Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef, SceneObjectDef } from '@/scenes/types';

/**
 * Zone 5 scenes: the library and the books inside it. Ink lines with a light wash, like the
 * book engravings of the 1800s. Source of the art: scripts/art/sources/zone5.mjs.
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

/** Colours above and below the picture, and what moves in it. */
interface Look {
  top?: number;
  bottom?: number;
  ambient?: readonly AmbientDef[];
}

/** Dust in the light. */
const dust = (x: number, y: number, width: number, height: number, count: number): AmbientDef => ({
  kind: 'dust',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x, y, width, height },
  count,
  velocity: { x: 5, y: -3 },
  alpha: 0.5,
});

function scene(
  id: string,
  art: string,
  objects: SceneObjectDef[],
  { top = PALETTE.whitewashShade, bottom = PALETTE.sepia200, ambient }: Look = {},
): SceneDef {
  return {
    id,
    bleed: { top, bottom },
    scenery: [{ layer: 'mid', texture: part(`${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects,
    ...(ambient ? { ambient } : {}),
  };
}

export const biblioteca = scene(
  'libro.biblioteca',
  'biblioteca',
  [person('aurora', 'left'), person('sancho', 'right')],
  { top: PALETTE.wood, bottom: PALETTE.earth, ambient: [dust(500, 120, 920, 520, 26)] },
);
export const mancha = scene('libro.mancha', 'mancha', [
  person('quijote', 'left'),
  person('sancho', 'right'),
]);
export const tormes = scene('libro.tormes', 'tormes', [
  person('lazaro', 'left'),
  person('ciego', 'right'),
]);
export const poesia = scene('libro.poesia', 'poesia', [
  person('aurora', 'left'),
  person('poeta', 'right'),
]);
export const palacio = scene(
  'libro.palacio',
  'palacio',
  [person('aurora', 'left'), person('princesa', 'right')],
  { ambient: [dust(640, 160, 640, 460, 18)] },
);

export const ZONE5_SCENES: readonly SceneDef[] = [biblioteca, mancha, tormes, poesia, palacio];
