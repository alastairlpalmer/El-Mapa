import { useCallback, useEffect, useState } from 'react';
import type { Rect } from '@/scenes/types';
import { TouchThings } from '@/visit/TouchThings';

/** The hall of La Casa. */
const HOME_SCENE = 'casa.hall';
/** The share of a thing that must be free of the panel. */
const FREE = 0.55;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function share(rect: Rect, box: Box): number {
  const width = Math.min(rect.x + rect.width, box.right) - Math.max(rect.x, box.left);
  const height = Math.min(rect.y + rect.height, box.bottom) - Math.max(rect.y, box.top);
  return (Math.max(0, width) * Math.max(0, height)) / (rect.width * rect.height);
}

/** The things of the hall that the home panel does not cover. The player can touch them. */
export function HomeThings() {
  const [panel, setPanel] = useState<Box | null>(null);
  useEffect(() => {
    const note = document.querySelector('.door-note');
    if (!note) return;
    const update = () => {
      const { left, top, right, bottom } = note.getBoundingClientRect();
      setPanel({ left, top, right, bottom });
    };
    // The panel comes in with a short move.
    note.addEventListener('animationend', update);
    window.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update);
    const observer = new ResizeObserver(update);
    observer.observe(note);
    return () => {
      note.removeEventListener('animationend', update);
      window.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, []);

  const inView = useCallback(
    (rect: Rect) => {
      const screen = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
      return share(rect, screen) > FREE && (!panel || share(rect, panel) < 1 - FREE);
    },
    [panel],
  );
  return <TouchThings sceneId={HOME_SCENE} inView={inView} />;
}
