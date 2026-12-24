import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SceneHotspots, useObjectRects } from '@/scenes/SceneHotspots';
import { sceneController } from '@/scenes/sceneStore';
import type { Rect, SceneObjectId } from '@/scenes/types';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { Icon } from '@/ui/icons';
import { linesOf, touchables, type SpokenLine, type Touchable } from '@/visit/visitData';
import { VISIT_COPY as C } from '@/visit/visitCopy';
import '@/visit/visit.css';

/** Room for a label above a thing, under the bar at the top. */
const LABEL_ROOM = 120;

interface Shown {
  thing: Touchable;
  line: SpokenLine | null;
  english: boolean;
}

export interface TouchThingsProps {
  sceneId: string;
  /** False = this part of the screen is under a panel or outside the screen. */
  inView: (rect: Rect) => boolean;
  /** At home the people of the scene are not here. */
  people?: boolean;
  onPerson?: (person: string) => void;
}

/**
 * Touch a thing: see and hear its Spanish name. Touch it again: the English, too.
 * Touch a person: they say a line that the player knows, each time another one.
 * It is free play. It never changes the words that the player has to review.
 */
export function TouchThings({ sceneId, inView, people = false, onPerson }: TouchThingsProps) {
  const progress = useGameStore((s) => s.progress);
  const questProgress = useGameStore((s) => s.questProgress);
  const profile = useGameStore((s) => s.profile);
  const rects = useObjectRects();
  const [shown, setShown] = useState<Shown | null>(null);
  /** Where the lines start: not the same each visit. */
  const [first] = useState(() => Math.floor(Math.random() * 1000));
  /** The next line of each person. */
  const turn = useRef(new Map<string, number>());

  const lines = (person: string) => linesOf(person, sceneId, questProgress, profile ?? {});
  const things = touchables(
    sceneId,
    (id) => progress[id] !== undefined,
    (person) => people && lines(person).length > 0,
  ).filter(({ id }) => rects[id] && inView(rects[id]));

  const open = shown !== null;
  useEffect(() => {
    if (!open) return;
    const close = () => setShown(null);
    const onDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.scene-hotspot, .world-label')) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close();
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [open]);
  useEffect(() => stopSpanish, []);

  function touch(id: SceneObjectId) {
    const thing = things.find((t) => t.id === id);
    if (!thing) return;
    if ('person' in thing) {
      const known = lines(thing.person);
      const now = turn.current.get(thing.person) ?? first;
      const line = known[now % known.length];
      if (!line) return;
      turn.current.set(thing.person, now + 1);
      onPerson?.(thing.person);
      sceneController.react(thing.id, 'happy');
      setShown({ thing, line, english: false });
      void playSpanish(line.sound);
      return;
    }
    const again = shown?.thing.id === id;
    setShown({ thing, line: null, english: again ? !shown.english : false });
    if (!again) void playSpanish({ speak: thing.word.es });
  }

  const rect = shown && things.some((t) => t.id === shown.thing.id) ? rects[shown.thing.id] : null;
  return (
    <div className="touch-things" data-testid="touch-things">
      <SceneHotspots
        hotspots={things.map((t) => ({
          id: t.id,
          label: <span lang="es">{'person' in t ? t.name : t.word.es}</span>,
        }))}
        onSelect={touch}
      />
      <div role="status">
        {shown && rect && (
          <Label
            shown={shown}
            rect={rect}
            onEnglish={() => setShown({ ...shown, english: !shown.english })}
            onAnother={() => touch(shown.thing.id)}
          />
        )}
      </div>
    </div>
  );
}

function Label({
  shown: { thing, line, english },
  rect,
  onEnglish,
  onAnother,
}: {
  shown: Shown;
  rect: Rect;
  onEnglish: () => void;
  onAnother: () => void;
}) {
  // A word stands above its thing. A line stands below the face of the person.
  const above = !line && rect.y > LABEL_ROOM;
  const style = {
    '--label-x': `${rect.x + rect.width / 2}px`,
    '--label-y': `${line ? rect.y + rect.height * 0.4 : above ? rect.y : Math.max(rect.y, 0)}px`,
  } as CSSProperties;

  if (line && 'person' in thing) {
    return (
      <div className="world-label world-label--line" style={style} data-testid="world-line">
        <p className="world-label__name">{thing.name}</p>
        <p className="world-label__es" lang="es">
          {line.es}
        </p>
        {english && <p className="world-label__en">{line.en}</p>}
        <div className="world-label__row">
          <button
            type="button"
            className="icon-button"
            aria-label={C.hear}
            onClick={() => void playSpanish(line.sound)}
          >
            <Icon name="play" />
          </button>
          <button
            type="button"
            className="button button--small button--quiet"
            aria-pressed={english}
            onClick={onEnglish}
          >
            {C.english}
          </button>
          <button type="button" className="button button--small button--quiet" onClick={onAnother}>
            {C.another}
          </button>
        </div>
      </div>
    );
  }
  if (!('word' in thing)) return null;
  return (
    <div
      className="world-label world-label--word"
      data-above={above}
      data-testid="world-word"
      style={style}
    >
      <span className="world-label__es" lang="es">
        {thing.word.es}
      </span>
      {english && <span className="world-label__en">{thing.word.en}</span>}
    </div>
  );
}
