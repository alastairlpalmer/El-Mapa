import { useEffect, useState } from 'react';
import type { LevelReward } from '@/progress/rewards';
import { homeObject, useHomeItems } from '@/progress/useProgress';
import { SceneHotspots, useObjectRects } from '@/scenes/SceneHotspots';
import { playSpanish } from '@/ui/audio';
import '@/progress/progress.css';

/** How long the sentence stays. */
const SAY_MS = 5000;

/** The things of the player in the hall. A touch gives a short Spanish sentence about the thing. */
export function HomeThings() {
  const items = useHomeItems().filter((item) => item.shown);
  const rects = useObjectRects();
  const [said, setSaid] = useState<LevelReward | null>(null);
  useEffect(() => {
    if (!said) return;
    const timer = window.setTimeout(() => setSaid(null), SAY_MS);
    return () => window.clearTimeout(timer);
  }, [said]);
  const rect = said ? rects[homeObject(said.id)] : undefined;
  return (
    <>
      <SceneHotspots
        hotspots={items.map((item) => ({
          id: homeObject(item.id),
          label: <span lang="es">{item.es}</span>,
        }))}
        onSelect={(objectId) => {
          const item = items.find((i) => homeObject(i.id) === objectId);
          if (!item) return;
          setSaid(item);
          void playSpanish({ speak: item.line.es });
        }}
      />
      <div role="status">
        {said && rect && (
          <p
            className="home-says"
            style={{
              left: `clamp(8rem, ${rect.x + rect.width / 2}px, calc(100% - 8rem))`,
              top: rect.y + rect.height,
            }}
          >
            <strong lang="es">{said.line.es}</strong>
            <small>{said.line.en}</small>
          </p>
        )}
      </div>
    </>
  );
}
