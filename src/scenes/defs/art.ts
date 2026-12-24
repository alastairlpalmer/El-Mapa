import { OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, SceneObjectDef, SceneryDef, TextureDef } from '@/scenes/types';

/** The picture of a word. The same file is on the word card and in the scene. */
export const object = (name: string): TextureDef => ({ path: `art/objects/${name}.webp` });

/** A painted part of a Zone 1 scene. Source: scripts/art/sources. */
export const part = (name: string): TextureDef => ({ path: `art/zone1/${name}.webp` });

/** A painted part of a Zone 2 scene. Source: scripts/art/sources/zone2.mjs. */
export const zone2Part = (name: string): TextureDef => ({ path: `art/zone2/${name}.webp` });

/** A painted part of a Zone 3 scene. Source: scripts/art/sources/zone3.mjs. */
export const zone3Part = (name: string): TextureDef => ({ path: `art/zone3/${name}.webp` });

/** A painted background of Zone 4: nature and food only. Source: scripts/art/sources/zone4.mjs. */
export const zone4Part = (name: string): TextureDef => ({ path: `art/zone4/${name}.webp` });

/** An engraved part of a Zone 5 scene. Source: scripts/art/sources/zone5.mjs. */
export const zone5Part = (name: string): TextureDef => ({ path: `art/zone5/${name}.webp` });

/** A part of a Zone 6 scene. Source: scripts/art/sources/zone6.mjs. */
export const zone6Part = (name: string): TextureDef => ({ path: `art/zone6/${name}.webp` });

/** A painted part of a Zone 7 scene (Cádiz, 1812). Source: scripts/art/sources/zone7.mjs. */
export const zone7Part = (name: string): TextureDef => ({ path: `art/zone7/${name}.webp` });

/** A person with a face that blinks, talks and reacts (art bible 9.3 and 12.2). */
export function person(
  name: string,
  from: (name: string) => TextureDef = part,
): Pick<SceneObjectDef, 'kind' | 'layer' | 'texture' | 'faces'> {
  const face = (id: string): TextureDef => from(`ch_${name}_${id}`);
  return {
    kind: 'character',
    layer: 'char',
    texture: face('rest'),
    faces: {
      blink: face('blink'),
      talkA: face('talk-a'),
      talkO: face('talk-o'),
      happy: face('happy'),
      puzzled: face('puzzled'),
    },
  };
}

/** A warm pool of light that breathes. (x, y) is its centre. */
export function glow(
  x: number,
  y: number,
  size: number,
  alpha: number,
  colour: number = PALETTE.lamp,
): AmbientDef {
  return {
    kind: 'glow',
    layer: 'fx',
    parallaxAs: 'mid',
    area: { x: x - size / 2, y: y - size / 2, width: size, height: size },
    count: 1,
    velocity: { x: 0, y: 0 },
    colours: [colour],
    alpha,
  };
}

/** The sky, the clouds, the birds and the far land of a village scene by day. */
export const DAY_SCENERY: readonly SceneryDef[] = [
  { layer: 'sky', texture: part('plaza_sky_day'), rect: OVERSCAN_RECT },
  { layer: 'far', texture: part('plaza_far_hills'), rect: OVERSCAN_RECT },
];

export const DAY_AMBIENT: readonly AmbientDef[] = [
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: -60, width: 2560, height: 260 },
    count: 3,
    velocity: { x: 7, y: 0 },
    texture: part('sky_cloud_day'),
    size: { width: 420, height: 150 },
    alpha: 0.95,
  },
  {
    kind: 'drift',
    layer: 'sky',
    area: { x: -320, y: 40, width: 2560, height: 120 },
    count: 1,
    velocity: { x: 30, y: 0 },
    texture: part('sky_birds'),
    size: { width: 150, height: 70 },
    alpha: 0.75,
  },
];
