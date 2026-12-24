import { useEffect, useRef, useState } from 'react';
import { useSceneStore } from '@/scenes/sceneStore';
import { assetUrl } from '@/ui/asset';
import { regionPicture } from '@/ui/bookArt';
import { chapterOf } from '@/ui/chapter';
import { questTitle } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';

/** Long enough to read the title. */
const SHOW_MS = 2600;
/** The card waits for the pictures of the place, but never longer than this. */
const WAIT_MS = 7000;

/** The title page of a quest. It goes on by itself, or with a touch. The place loads behind it. */
export function ChapterCard({
  questId,
  sceneId,
  onDone,
}: {
  questId: string;
  sceneId: string | null;
  onDone: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [read, setRead] = useState(false);
  const placeReady = useSceneStore((s) => sceneId === null || s.sceneId === sceneId);
  useEffect(() => {
    ref.current?.focus();
    const timer = window.setTimeout(() => setRead(true), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!read) return;
    const timer = window.setTimeout(onDone, placeReady ? 0 : WAIT_MS - SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [read, placeReady, onDone]);

  const chapter = chapterOf(questId);
  const title = questTitle(questId);
  if (!chapter || !title) return null;
  const label =
    chapter.kind === 'chapter'
      ? COPY.chapter.label(chapter.region, chapter.number, chapter.total)
      : chapter.kind === 'favour'
        ? COPY.chapter.favour(chapter.region)
        : COPY.chapter.culture;
  return (
    <button ref={ref} type="button" className="chapter" data-testid="chapter" onClick={onDone}>
      <span className="chapter__page">
        <img
          className="chapter__picture"
          src={assetUrl(regionPicture(chapter.zone))}
          alt=""
          width={1200}
          height={525}
        />
        <span className="chapter__label">{label}</span>
        <span className="chapter__title" lang="es">
          {title.es}
        </span>
        {title.en !== title.es && <span className="chapter__en">{title.en}</span>}
        <span className="visually-hidden">{COPY.chapter.go}</span>
      </span>
    </button>
  );
}
