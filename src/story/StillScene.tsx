import type { CSSProperties } from 'react';
import { SCENE_DEFS } from '@/scenes/defs';
import { OVERSCAN_RECT } from '@/scenes/layout';
import type { Rect } from '@/scenes/types';
import { assetUrl } from '@/ui/asset';

const share = (part: number, all: number) => `${(part / all) * 100}%`;

/** Where a sprite of the scene stands on the stage. */
const place = (rect: Rect): CSSProperties => ({
  left: share(rect.x - OVERSCAN_RECT.x, OVERSCAN_RECT.width),
  top: share(rect.y - OVERSCAN_RECT.y, OVERSCAN_RECT.height),
  width: share(rect.width, OVERSCAN_RECT.width),
  height: share(rect.height, OVERSCAN_RECT.height),
});

/**
 * A place of the game as a still picture with no people, from the same parts as the painted
 * scene. All of it is faded, but one object can keep its colour.
 */
export function StillScene({
  scene,
  look,
  colour,
}: {
  scene: string;
  /** The part of the scene to look at, in the 1920 × 1080 frame. It is always in view. */
  look: Rect;
  /** The object that keeps its colour. */
  colour?: string;
}) {
  const def = SCENE_DEFS[scene];
  if (!def) return null;
  const objects = def.objects.filter((o) => o.kind !== 'character');
  const back = def.scenery.filter((s) => s.layer !== 'fg');
  const front = def.scenery.filter((s) => s.layer === 'fg');
  const bright = objects.find((o) => o.id === colour);
  const style = {
    '--look-x': look.x + look.width / 2 - OVERSCAN_RECT.x,
    '--look-y': look.y + look.height / 2 - OVERSCAN_RECT.y,
    '--look-w': look.width,
    '--look-h': look.height,
    '--stage-w': OVERSCAN_RECT.width,
    '--stage-h': OVERSCAN_RECT.height,
  } as CSSProperties;
  return (
    <div className="still" style={style}>
      <div className="still__faded">
        {[...back, ...objects, ...front].map((sprite, i) => (
          <img key={i} src={assetUrl(sprite.texture.path)} alt="" style={place(sprite.rect)} />
        ))}
      </div>
      {bright && (
        <img
          className="still__colour"
          src={assetUrl(bright.texture.path)}
          alt=""
          style={place(bright.rect)}
        />
      )}
    </div>
  );
}
