import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { SceneDef, TextureDef } from '@/scenes/types';

/** Word pictures from the content. The same files are the scene objects (placeholder art). */
const object = (name: string): TextureDef => ({ path: `art/objects/${name}.svg`, rasterScale: 2 });
const part = (name: string, rasterScale = 1): TextureDef => ({
  path: `art/placeholder/${name}.svg`,
  rasterScale,
});

/**
 * Carmen's bakery (Quest 2). PLACEHOLDER ART.
 * Object ids are "panaderia.<word>". The food on the counter shows the mastery of its word.
 */
export const panaderia: SceneDef = {
  id: 'panaderia.main',
  bleed: { top: PALETTE.wood, bottom: PALETTE.terracotta },
  scenery: [{ layer: 'mid', texture: part('panaderia_mid_base'), rect: OVERSCAN_RECT }],
  objects: [
    {
      id: 'carmen',
      kind: 'character',
      layer: 'char',
      texture: part('ch_carmen_figure', 2),
      rect: { x: 920, y: 130, width: 230, height: 490 },
    },
    {
      id: 'lucia',
      kind: 'character',
      layer: 'char',
      texture: part('ch_lucia_figure', 2),
      rect: { x: 380, y: 342, width: 180, height: 360 },
    },
    {
      id: 'panaderia.pan',
      kind: 'nameable',
      layer: 'mid',
      texture: object('pan'),
      rect: { x: 580, y: 420, width: 180, height: 120 },
    },
    {
      id: 'panaderia.leche',
      kind: 'nameable',
      layer: 'mid',
      texture: object('leche'),
      rect: { x: 790, y: 360, width: 100, height: 178 },
    },
    {
      id: 'panaderia.huevos',
      kind: 'nameable',
      layer: 'mid',
      texture: object('huevos'),
      rect: { x: 1180, y: 430, width: 160, height: 100 },
    },
    {
      id: 'panaderia.queso',
      kind: 'nameable',
      layer: 'mid',
      texture: object('queso'),
      rect: { x: 1370, y: 420, width: 160, height: 110 },
    },
  ],
};
