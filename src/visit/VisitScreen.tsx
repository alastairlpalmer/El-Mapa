import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useModeStore } from '@/modes/modeStore';
import { getSceneDef } from '@/scenes/defs';
import { DEFAULT_SUBJECT, panTransform } from '@/scenes/layout';
import { sceneController, useSceneStore } from '@/scenes/sceneStore';
import type { Rect } from '@/scenes/types';
import { Icon } from '@/ui/icons';
import { TouchThings } from '@/visit/TouchThings';
import { VISIT_COPY as C } from '@/visit/visitCopy';
import { placeName, visitScenes } from '@/visit/visitData';
import '@/visit/visit.css';

/** A move of the finger that is longer than this is a look around, not a touch. */
const DRAG = 8;
const STEP = 0.34;

const screenSize = () => ({ width: window.innerWidth, height: window.innerHeight });

/** How far the view can move, in CSS pixels. 0 = all of the scene is in view. */
function roomToPan(): number {
  const screen = screenSize();
  const view = panTransform(screen, 0);
  return view ? DEFAULT_SUBJECT.width * view.scale - screen.width : 0;
}

/** A narrow screen starts with a person in the middle. */
function firstPan(sceneId: string | null): number {
  const person = getSceneDef(sceneId ?? '')?.objects.find((o) => o.kind === 'character');
  const room = roomToPan();
  const view = panTransform(screenSize(), 0);
  if (!person || !view || room <= 0) return 0.5;
  const x = (person.rect.x + person.rect.width / 2) * view.scale + view.offsetX;
  return Math.min(1, Math.max(0, (x - screenSize().width / 2) / room));
}

/** A place that the player brought back to life: only the scene, a name and "Back". */
export function VisitScreen() {
  const questId = useModeStore((s) => s.questId);
  const sceneId = useModeStore((s) => s.sceneId);
  const goTo = useModeStore((s) => s.goTo);
  const leave = useModeStore((s) => s.leave);
  const onScreen = useSceneStore((s) => s.sceneId === sceneId);
  const [room, setRoom] = useState(roomToPan);
  const [pan, setPan] = useState(() => firstPan(sceneId));
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const scenes = questId ? visitScenes(questId) : [];

  useEffect(() => backRef.current?.focus(), []);
  useEffect(() => {
    const onResize = () => setRoom(roomToPan());
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && leave();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [leave]);
  useEffect(() => {
    sceneController.setPan(room > 0 ? pan : null);
  }, [pan, room]);
  useEffect(() => () => sceneController.setPan(null), []);

  const inView = useCallback(({ x, y, width, height }: Rect) => {
    const screen = screenSize();
    const middle = x + width / 2;
    return middle > 0 && middle < screen.width && y < screen.height && y + height > 0;
  }, []);

  if (!sceneId) return null;
  const next = scenes[(scenes.indexOf(sceneId) + 1) % scenes.length];
  const move = (to: number) => setPan(Math.min(1, Math.max(0, to)));

  function onPointerMove(event: PointerEvent) {
    const start = drag.current;
    if (!start || room <= 0) return;
    const by = event.clientX - start.x;
    if (Math.abs(by) > DRAG) start.moved = true;
    if (start.moved) move(start.pan - by / room);
  }

  return (
    <div
      className="visit"
      data-testid="visit-screen"
      data-scene={sceneId}
      onPointerDown={(event) => {
        drag.current = { x: event.clientX, pan, moved: false };
      }}
      onPointerMove={onPointerMove}
      onPointerCancel={() => (drag.current = null)}
      onClickCapture={(event) => {
        // The end of a drag is not a touch.
        if (drag.current?.moved) event.stopPropagation();
        drag.current = null;
      }}
      onPointerLeave={() => (drag.current = null)}
    >
      {onScreen && (
        <TouchThings
          key={sceneId}
          sceneId={sceneId}
          people
          inView={inView}
          onPerson={(person) => goTo(sceneId, person)}
        />
      )}
      <section className="visit__bar" aria-label={C.label}>
        <button
          ref={backRef}
          type="button"
          className="button button--small"
          data-testid="visit-back"
          onClick={leave}
        >
          {C.back}
        </button>
        <div className="visit__name">
          <h1 lang="es">{placeName(sceneId, questId)}</h1>
          <p>{C.help}</p>
        </div>
        {scenes.length > 1 && next && (
          <button
            type="button"
            className="button button--small button--quiet"
            data-testid="visit-next"
            onClick={() => {
              setPan(firstPan(next));
              goTo(next);
            }}
          >
            {C.next}
          </button>
        )}
      </section>
      {room > 0 && (
        <div className="visit__look">
          <button
            type="button"
            className="icon-button visit__left"
            aria-label={C.left}
            disabled={pan <= 0}
            onClick={() => move(pan - STEP)}
          >
            <Icon name="arrow" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={C.right}
            disabled={pan >= 1}
            onClick={() => move(pan + STEP)}
          >
            <Icon name="arrow" />
          </button>
        </div>
      )}
    </div>
  );
}
