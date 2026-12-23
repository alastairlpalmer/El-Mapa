/**
 * The painted parts of the map page: El Mapa with a pin for each region, and the
 * painting of the region that the map pieces make. The list below them has the same
 * facts as text, so both are hidden from screen readers.
 */
import type { CSSProperties } from 'react';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { assetUrl } from '@/ui/asset';
import { MAP_PICTURE, MAP_PINS, regionPicture } from '@/ui/bookArt';

export interface MapPin {
  zone: number;
  name: string;
  open: boolean;
}

export function PaintedMap({ pins, current }: { pins: readonly MapPin[]; current: number }) {
  return (
    <div className="book-map" aria-hidden="true">
      <img src={assetUrl(MAP_PICTURE)} alt="" width={354} height={235} />
      {pins.map((pin) => {
        const at = MAP_PINS[pin.zone];
        if (!at) return null;
        return (
          <span
            key={pin.zone}
            className="book-map__pin"
            data-state={pin.zone === current ? 'here' : pin.open ? 'open' : 'locked'}
            style={{ left: `${at.x}%`, top: `${at.y}%` }}
          >
            {pin.zone === current && <PlayerFaceIcon />}
            {pin.open && (
              <span className="book-map__name" data-side={at.name} lang="es">
                {pin.name}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** One painting, cut in pieces. A piece gets its colours when its quest is complete. */
export function RegionPieces({
  zone,
  earned,
  total,
}: {
  zone: number;
  earned: number;
  total: number;
}) {
  const picture = `url("${assetUrl(regionPicture(zone))}")`;
  return (
    <div
      className="region-pieces"
      aria-hidden="true"
      style={{ '--pieces': total, '--picture': picture } as CSSProperties}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="region-pieces__piece"
          data-earned={i < earned}
          style={{ '--piece': i } as CSSProperties}
        />
      ))}
    </div>
  );
}
