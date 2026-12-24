import { casaHall } from '@/scenes/defs/casaHall';
import { casaOutside } from '@/scenes/defs/casaOutside';
import { panaderia } from '@/scenes/defs/panaderia';
import { plaza } from '@/scenes/defs/plaza';
import { carmenCasa, fiesta, mercado, reloj } from '@/scenes/defs/zone1More';
import { ZONE2_SCENES } from '@/scenes/defs/zone2';
import { ZONE3_SCENES } from '@/scenes/defs/zone3';
import { ZONE4_SCENES } from '@/scenes/defs/zone4';
import { ZONE5_SCENES } from '@/scenes/defs/zone5';
import { ZONE6_SCENES } from '@/scenes/defs/zone6';
import { ZONE7_SCENES } from '@/scenes/defs/zone7';
import type { SceneDef, SceneId, TextureDef } from '@/scenes/types';

/** All scenes, by the scene id that the content uses. Add a new scene here. */
export const SCENE_DEFS: Readonly<Record<SceneId, SceneDef>> = {
  [casaOutside.id]: casaOutside,
  [casaHall.id]: casaHall,
  [plaza.id]: plaza,
  [panaderia.id]: panaderia,
  [carmenCasa.id]: carmenCasa,
  [mercado.id]: mercado,
  [reloj.id]: reloj,
  [fiesta.id]: fiesta,
  ...Object.fromEntries(ZONE2_SCENES.map((def) => [def.id, def])),
  ...Object.fromEntries(ZONE3_SCENES.map((def) => [def.id, def])),
  ...Object.fromEntries(ZONE4_SCENES.map((def) => [def.id, def])),
  ...Object.fromEntries(ZONE5_SCENES.map((def) => [def.id, def])),
  ...Object.fromEntries(ZONE6_SCENES.map((def) => [def.id, def])),
  ...Object.fromEntries(ZONE7_SCENES.map((def) => [def.id, def])),
};

/** The scene that shows before the app asks for one (the front door). */
export const DEFAULT_SCENE_ID: SceneId = casaOutside.id;

export function getSceneDef(sceneId: SceneId): SceneDef | undefined {
  return Object.hasOwn(SCENE_DEFS, sceneId) ? SCENE_DEFS[sceneId] : undefined;
}

export function listSceneIds(): SceneId[] {
  return Object.keys(SCENE_DEFS);
}

/** The texture key of an image at its raster scale. The same file at two scales = two textures. */
export function textureKey(texture: TextureDef): string {
  return `${texture.path}@${texture.rasterScale ?? 1}`;
}

/** Every image a scene needs, one entry per texture key. */
export function sceneTextures(def: SceneDef): TextureDef[] {
  const byKey = new Map<string, TextureDef>();
  for (const sprite of def.scenery) byKey.set(textureKey(sprite.texture), sprite.texture);
  for (const object of def.objects) {
    byKey.set(textureKey(object.texture), object.texture);
    for (const face of Object.values(object.faces ?? {})) byKey.set(textureKey(face), face);
  }
  for (const ambient of def.ambient ?? []) {
    if (ambient.texture) byKey.set(textureKey(ambient.texture), ambient.texture);
  }
  return [...byKey.values()];
}
