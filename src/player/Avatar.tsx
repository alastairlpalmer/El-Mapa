import type { CSSProperties } from 'react';
import type { CharacterLook } from '@/engine/contracts';
import { lookLayers, PLAYER_FACES, type PlayerFace } from '@/player/look';
import { assetUrl } from '@/ui/asset';
import '@/player/player.css';

/** The frame of all layers (scripts/art/sources/player.mjs). */
const FRAME = { width: 230, height: 490 };
/** Square parts of the frame: [left, top, size]. */
const CROPS = {
  face: [48, 0, 134],
  clothes: [15, 100, 200],
  chest: [55, 95, 120],
} as const;

export interface AvatarProps {
  look: CharacterLook;
  /** `figure` shows the whole person. The others are square. */
  view?: 'figure' | keyof typeof CROPS;
  face?: PlayerFace;
  /** True = all faces are in the page, so a change never waits for a file. */
  lively?: boolean;
  className?: string;
}

/** The player's character: layers of images on top of each other. */
export function Avatar({
  look,
  view = 'face',
  face = 'rest',
  lively = false,
  className = '',
}: AvatarProps) {
  const layers = lookLayers(look);
  const crop = view === 'figure' ? null : CROPS[view];
  const style: CSSProperties | undefined = crop
    ? {
        width: `${(FRAME.width / crop[2]) * 100}%`,
        left: `${(-crop[0] / crop[2]) * 100}%`,
        top: `${(-crop[1] / crop[2]) * 100}%`,
      }
    : undefined;
  const image = (path: string, shown = true) => (
    <img
      key={path}
      src={assetUrl(path)}
      alt=""
      width={FRAME.width}
      height={FRAME.height}
      draggable={false}
      data-hidden={shown ? undefined : 'true'}
    />
  );
  return (
    <span className={`avatar avatar--${view} ${className}`} data-face={face} aria-hidden="true">
      <span className="avatar__layers" style={style}>
        {layers.behind.map((path) => image(path))}
        {PLAYER_FACES.filter((id) => lively || id === face).map((id) =>
          image(layers.face(id), id === face),
        )}
        {layers.front.map((path) => image(path))}
      </span>
    </span>
  );
}
