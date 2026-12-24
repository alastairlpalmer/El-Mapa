import { DAY_AMBIENT, glow, zone4Part as part } from '@/scenes/defs/art';
import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneDef } from '@/scenes/types';

/**
 * Zone 4 scenes: the lake and Tlatelolco (1519, 1560s), the Andes (about 1530).
 * Only nature, food and plain things (owner decision, art bible 16.4). The people and the
 * cities of the story have no picture until advisers help. The panel shows who speaks.
 * Source of the art: scripts/art/sources/zone4.mjs.
 */
function scene(
  id: string,
  art: string,
  top: number,
  ambient: readonly AmbientDef[] = [],
): SceneDef {
  return {
    id,
    bleed: { top, bottom: PALETTE.earth },
    scenery: [{ layer: 'mid', texture: part(`${art}_mid_base`), rect: OVERSCAN_RECT }],
    objects: [],
    ambient,
  };
}

const DAY = PALETTE.skyAfternoonTop;
const EVENING = PALETTE.skyEveningTop;

/** Small lights on the water. */
const water = (y: number, height: number, colour: number): AmbientDef => ({
  kind: 'twinkle',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x: -200, y, width: 2320, height },
  count: 26,
  velocity: { x: 0, y: 0 },
  colours: [colour],
  alpha: 0.7,
});
const STARS: AmbientDef = { ...water(-140, 440, PALETTE.lamp), count: 40 };

export const lago = scene('americas.lago', 'lago', DAY, [
  ...DAY_AMBIENT,
  water(450, 260, PALETTE.lamp),
]);
export const mercado = scene('americas.mercado', 'mercado', DAY, DAY_AMBIENT);
export const casa = scene('americas.casa', 'casa', EVENING, [
  glow(960, 330, 560, 0.12),
  water(430, 70, PALETTE.lamp),
]);
export const calzada = scene('americas.calzada', 'calzada', PALETTE.night, [
  STARS,
  glow(980, 170, 520, 0.1),
  water(450, 260, PALETTE.lamp),
]);
export const andes = scene('americas.andes', 'andes', DAY, DAY_AMBIENT);
export const colegio = scene('americas.colegio', 'colegio', EVENING, [glow(960, 330, 700, 0.08)]);

export const ZONE4_SCENES: readonly SceneDef[] = [lago, mercado, casa, calzada, andes, colegio];
