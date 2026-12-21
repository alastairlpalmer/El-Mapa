import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ObjectRects, SceneController } from '@/scenes/controller';
import { sceneController } from '@/scenes/sceneStore';
import type { SceneObjectId } from '@/scenes/types';
import '@/scenes/scenes.css';

export interface SceneHotspotItem {
  /** The object id from the content, e.g. "hall.mesa". */
  id: SceneObjectId;
  /**
   * The accessible name. It comes from the content or from the interface text, never from here.
   * It can hold elements, e.g. `<span lang="es">la mesa</span>, known`.
   */
  label: ReactNode;
  /** True = the task is about this object: it shows a soft outline. */
  active?: boolean;
  /** True = the button is there but cannot be used (for example during feedback). */
  disabled?: boolean;
}

export interface SceneHotspotsProps {
  /** The hotspots, in the reading order that the screen wants. Objects not in the scene are left out. */
  hotspots: readonly SceneHotspotItem[];
  onSelect: (objectId: SceneObjectId) => void;
  /** Default: the app controller from `sceneStore`. */
  controller?: SceneController;
}

/** The rects of the scene objects. It follows resize, scene change and safe-area change. */
export function useObjectRects(controller: SceneController = sceneController): ObjectRects {
  const [rects, setRects] = useState<ObjectRects>(() => controller.getObjectRects());
  useEffect(() => {
    const stop = controller.onLayout((layout) => setRects(layout.rects));
    // The layout can change between the first render and this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with the engine one time
    setRects(controller.getObjectRects());
    return stop;
  }, [controller]);
  return rects;
}

/**
 * One keyboard-focusable button on each usable scene object.
 * The canvas is hidden from assistive technology, so these buttons are the objects.
 * Put this component in the same positioned box as `GameCanvas`, right after it.
 */
export function SceneHotspots({ hotspots, onSelect, controller }: SceneHotspotsProps) {
  const rects = useObjectRects(controller);
  return (
    <div className="scene-hotspots">
      {hotspots.map((hotspot) => {
        const rect = rects[hotspot.id];
        if (!rect) return null;
        return (
          <button
            key={hotspot.id}
            type="button"
            className="scene-hotspot"
            data-object-id={hotspot.id}
            data-active={hotspot.active ? 'true' : undefined}
            disabled={hotspot.disabled}
            style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
            onClick={() => onSelect(hotspot.id)}
          >
            <span className="scene-hotspot__label">{hotspot.label}</span>
          </button>
        );
      })}
    </div>
  );
}
