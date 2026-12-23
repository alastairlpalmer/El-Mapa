import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, TextureDef } from '@/scenes/types';

/**
 * Scenes for Quests 4–6 and La Fiesta del Pueblo. PLACEHOLDER ART.
 * Characters stand above y = 702 (the dock can cover the rest).
 */
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

const lucia = {
  id: 'lucia',
  kind: 'character',
  layer: 'char',
  texture: part('ch_lucia_figure', 2),
} as const;

/** Carmen's house above the bakery (Quest 4). */
export const carmenCasa: SceneDef = {
  id: 'carmen.casa',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  scenery: [{ layer: 'mid', texture: part('carmen_casa_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    { ...lucia, rect: { x: 400, y: 342, width: 180, height: 360 } },
    {
      id: 'carmen',
      kind: 'character',
      layer: 'char',
      texture: part('ch_carmen_figure', 2),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
  ],
};

/** The Saturday market (Quest 5). */
export const mercado: SceneDef = {
  id: 'mercado.main',
  bleed: { top: PALETTE.skyEveningTop, bottom: PALETTE.earth },
  scenery: [{ layer: 'mid', texture: part('mercado_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'paco',
      kind: 'character',
      layer: 'char',
      texture: part('ch_paco_figure', 2),
      rect: { x: 840, y: 212, width: 230, height: 490 },
    },
    { ...lucia, rect: { x: 400, y: 342, width: 180, height: 360 } },
  ],
};

/** The plaza clock tower (Quest 6). */
export const reloj: SceneDef = {
  id: 'reloj.torre',
  bleed: { top: PALETTE.skyEveningTop, bottom: PALETTE.earth },
  scenery: [{ layer: 'mid', texture: part('reloj_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'pilar',
      kind: 'character',
      layer: 'char',
      texture: part('ch_pilar_figure', 2),
      rect: { x: 1300, y: 212, width: 230, height: 490 },
    },
    {
      id: 'tomas',
      kind: 'character',
      layer: 'char',
      texture: part('ch_tomas_figure', 2),
      rect: { x: 400, y: 212, width: 230, height: 490 },
    },
  ],
};

/** The plaza at night: La Fiesta del Pueblo (Zone 1 boss). */
export const fiesta: SceneDef = {
  id: 'fiesta.plaza',
  bleed: { top: PALETTE.night, bottom: PALETTE.earth },
  scenery: [{ layer: 'mid', texture: part('fiesta_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'pilar',
      kind: 'character',
      layer: 'char',
      texture: part('ch_pilar_figure', 2),
      rect: { x: 1310, y: 212, width: 230, height: 490 },
    },
    {
      id: 'tomas',
      kind: 'character',
      layer: 'char',
      texture: part('ch_tomas_figure', 2),
      rect: { x: 380, y: 212, width: 230, height: 490 },
    },
    {
      id: 'carmen',
      kind: 'character',
      layer: 'char',
      texture: part('ch_carmen_figure', 2),
      rect: { x: 1040, y: 212, width: 230, height: 490 },
    },
    { ...lucia, rect: { x: 680, y: 342, width: 180, height: 360 } },
  ],
};
