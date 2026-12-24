import type { MasteryState } from '@/engine/contracts';
import type {
  CharacterMood,
  ObjectVisualState,
  PlayerSprite,
  Rect,
  SceneId,
  SceneObjectId,
} from '@/scenes/types';

export type WorldMode = 'clock' | 'story' | 'painted';

export type ObjectRects = Record<SceneObjectId, Rect>;

export interface LayoutInfo {
  /** The scene that is on screen. Null before the first scene is ready. */
  sceneId: SceneId | null;
  /** Hotspot rects in CSS pixels, relative to the canvas. 44 × 44 or larger. */
  rects: ObjectRects;
}

export type LayoutListener = (layout: LayoutInfo) => void;

export interface ObjectStateOptions {
  /** Fading progress, 0 to 1 (art bible 5.5). Used by the `fading` state only. */
  fade?: number;
}

/** The commands that React can send to the scene. */
export interface SceneCommands {
  /** Shows a scene. Resolves when the new scene is in view. Unknown ids reject. */
  setScene(sceneId: SceneId): Promise<void>;
  /** Sets the look of one object. `unmet` = the word is not met yet. */
  setObjectState(
    objectId: SceneObjectId,
    state: ObjectVisualState,
    options?: ObjectStateOptions,
  ): void;
  /** Sets many objects at one time. Ids that are not in the scene are kept for later scenes. */
  setObjectStates(states: Readonly<Record<SceneObjectId, ObjectVisualState>>): void;
  /**
   * Plays the restoration effect on one object and leaves it in `toState` (default `learning`).
   * Resolves when the effect ends. The player does not have to wait for it.
   */
  restoreObject(objectId: SceneObjectId, toState?: MasteryState): Promise<void>;
  /** The village colour level, 0 to 1. Change it between tasks only. */
  setVillageColour(level: number): void;
  /** Focus mode: dims the scene a little, slows ambient life, stops parallax. */
  setFocusMode(on: boolean): void;
  /** Reduced motion: no parallax, no particles, short fades. */
  setReducedMotion(on: boolean): void;
  /** The part of the canvas that the dock does not cover, in CSS pixels. Null = all of it. */
  setSafeRect(rect: Rect | null): void;
  /**
   * Portrait screens: shows the scene tall, and lets the player look from side to side.
   * 0 = the left end, 1 = the right end. Null = the usual fit.
   */
  setPan(position: number | null): void;
  /**
   * What changes the scene: the player's clock and calendar (`clock`), the calendar only
   * (`story`), or nothing (`painted`). The next `setScene` uses it.
   */
  setWorldMode(mode: WorldMode): void;
  /** Marks the task object or the speaker. Null = no object. */
  highlightObject(objectId: SceneObjectId | null): void;
  /** Moves the mouth of a character while a voice plays. Null = nobody speaks. */
  setSpeaking(objectId: SceneObjectId | null): void;
  /** Shows the player's own character in the scenes that have a place for it. Null = nobody. */
  setPlayer(sprite: PlayerSprite | null): void;
  /** Shows these extra things in the scenes that have a place for them (`SceneDef.extras`). */
  setExtras(ids: readonly SceneObjectId[]): void;
  /** A short reaction of a character. */
  react(objectId: SceneObjectId, mood: CharacterMood): void;
}

/** What the Phaser side gives to the controller. */
export interface SceneEngine extends SceneCommands {
  getObjectRects(): ObjectRects;
  getSceneId(): SceneId | null;
}

/** The typed API that React uses. Commands sent before the engine is ready wait in a queue. */
export interface SceneController extends SceneCommands {
  /** True when the engine runs and the queue is empty. */
  readonly ready: boolean;
  /** Hotspot rects in CSS pixels, relative to the canvas. Empty before the engine is ready. */
  getObjectRects(): ObjectRects;
  /** The scene on screen. Null before the first scene is ready. */
  getSceneId(): SceneId | null;
  /** Calls `listener` after a resize, a scene change or a safe-area change. Returns "unsubscribe". */
  onLayout(listener: LayoutListener): () => void;
}

/** The engine side of the controller. Only `GameCanvas` uses it. */
export interface SceneControllerHost {
  /** Connects the engine and sends the queued commands in the order they came. */
  attach(engine: SceneEngine): void;
  /** Disconnects the engine. Later commands wait in the queue for the next engine. */
  detach(): void;
  /** The engine calls this when rects change. */
  emitLayout(): void;
}

type Queued = (engine: SceneEngine) => void;

const EMPTY_RECTS: ObjectRects = Object.freeze({});

export function createSceneController(): SceneController & SceneControllerHost {
  let engine: SceneEngine | null = null;
  let queue: Queued[] = [];
  const listeners = new Set<LayoutListener>();

  const send = (command: Queued): void => {
    if (engine) command(engine);
    else queue.push(command);
  };

  const sendAsync = (command: (engine: SceneEngine) => Promise<void>): Promise<void> => {
    if (engine) return command(engine);
    return new Promise<void>((resolve, reject) => {
      queue.push((e) => {
        command(e).then(resolve, reject);
      });
    });
  };

  const emitLayout = (): void => {
    const layout: LayoutInfo = {
      sceneId: engine ? engine.getSceneId() : null,
      rects: engine ? engine.getObjectRects() : EMPTY_RECTS,
    };
    for (const listener of [...listeners]) listener(layout);
  };

  return {
    get ready() {
      return engine !== null;
    },
    setScene: (sceneId) => sendAsync((e) => e.setScene(sceneId)),
    setObjectState: (objectId, state, options) =>
      send((e) => e.setObjectState(objectId, state, options)),
    setObjectStates: (states) => {
      const copy = { ...states };
      send((e) => e.setObjectStates(copy));
    },
    restoreObject: (objectId, toState) => sendAsync((e) => e.restoreObject(objectId, toState)),
    setVillageColour: (level) => send((e) => e.setVillageColour(level)),
    setFocusMode: (on) => send((e) => e.setFocusMode(on)),
    setReducedMotion: (on) => send((e) => e.setReducedMotion(on)),
    setSafeRect: (rect) => {
      const copy = rect ? { ...rect } : null;
      send((e) => e.setSafeRect(copy));
    },
    setPan: (position) => send((e) => e.setPan(position)),
    setWorldMode: (mode) => send((e) => e.setWorldMode(mode)),
    highlightObject: (objectId) => send((e) => e.highlightObject(objectId)),
    setPlayer: (sprite) => send((e) => e.setPlayer(sprite)),
    setExtras: (ids) => {
      const copy = [...ids];
      send((e) => e.setExtras(copy));
    },
    // Only for now: a mouth that moves late is worse than a mouth that does not move.
    setSpeaking: (objectId) => engine?.setSpeaking(objectId),
    react: (objectId, mood) => engine?.react(objectId, mood),
    getObjectRects: () => (engine ? engine.getObjectRects() : EMPTY_RECTS),
    getSceneId: () => (engine ? engine.getSceneId() : null),
    onLayout: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    attach: (next) => {
      engine = next;
      const waiting = queue;
      queue = [];
      for (const command of waiting) command(next);
      emitLayout();
    },
    detach: () => {
      engine = null;
      emitLayout();
    },
    emitLayout,
  };
}
