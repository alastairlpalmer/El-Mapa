/**
 * Regions on El Mapa, and travel between them (Phase 5).
 * Shown at the end of the map page in Rosa's book.
 */
import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { regionPicture } from '@/ui/bookArt';
import { bookContent } from '@/ui/contentLookup';
import { TimeTravel, type TravelStyle } from '@/ui/screens/TimeTravel';
import { ZONE_COPY as Z } from '@/ui/zoneCopy';

/** The painting on the page that turns. */
const PICTURES: Record<number, string> = {
  1: 'art/zone1/plaza_mid_base.webp',
  2: 'art/zone2/albergue_mid_base.webp',
  3: 'art/zone3/puerta_mid_base.webp',
  4: 'art/placeholder/z4_lago_mid_base.svg',
  5: 'art/zone5/biblioteca_mid_base.webp',
  6: 'art/zone6/emisora_mid_base.webp',
  7: 'art/book/region-7.webp',
};

/** How the new place arrives. The other zones use the page. */
const STYLES: Record<number, TravelStyle> = { 3: 'tiles', 4: 'water', 5: 'ink', 6: 'static' };

export function ZoneTravel({ onTravelled }: { onTravelled: () => void }) {
  const zone = useGameStore((s) => s.zone);
  const open = useGameStore((s) => s.openZones);
  const fresh = useGameStore((s) => s.newZone);
  const travelTo = useGameStore((s) => s.travelTo);
  const [target, setTarget] = useState<number | null>(null);
  const zones = bookContent()
    .zones.filter((z) => open.includes(z.zone))
    .sort((a, b) => Number(b.zone === fresh) - Number(a.zone === fresh));
  if (zones.length < 2) return null;
  const targetFile = zones.find((z) => z.zone === target);

  return (
    <>
      <ul className="map-stops map-stops--regions" aria-label={Z.regions} data-testid="regions">
        {zones.map((z) => (
          <li
            key={z.zone}
            className="map-stop"
            data-status={z.zone === zone ? 'done' : 'open'}
            data-zone={z.zone}
          >
            <span className="map-stop__picture" aria-hidden="true">
              <img src={assetUrl(regionPicture(z.zone))} alt="" width={96} height={72} />
              <span className="map-stop__mark" />
            </span>
            <span className="map-stop__title">
              <span lang="es">{z.name.es}</span>
              <span className="map-stop__en">{z.description}</span>
            </span>
            {z.zone === zone ? (
              <span className="map-stop__status">{Z.here}</span>
            ) : (
              <button
                type="button"
                className={`button button--small${z.zone === fresh ? '' : ' button--quiet'}`}
                onClick={() => setTarget(z.zone)}
              >
                {z.zone === fresh ? Z.travel(z.name.es) : Z.goTo(z.name.es)}
              </button>
            )}
          </li>
        ))}
      </ul>
      {targetFile && (
        <TimeTravel
          name={targetFile.name.es}
          era={targetFile.description}
          picture={PICTURES[targetFile.zone] ?? PICTURES[1]!}
          style={STYLES[targetFile.zone] ?? 'page'}
          onDone={() => {
            void travelTo(targetFile.zone).then(() => {
              setTarget(null);
              onTravelled();
            });
          }}
        />
      )}
    </>
  );
}
