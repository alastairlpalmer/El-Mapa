import { create } from 'zustand';
import { createSceneController } from '@/scenes/controller';
import type { ObjectRects, SceneController, SceneControllerHost } from '@/scenes/controller';
import type { SceneId } from '@/scenes/types';

/**
 * The scene controller of the app. `GameCanvas` connects the engine to it.
 * Any code can send commands at any time: they wait in a queue until the engine is ready.
 */
export const sceneController: SceneController & SceneControllerHost = createSceneController();

export type EngineStatus = 'loading' | 'ready' | 'error';

interface SceneStoreState {
  /** `loading` until Phaser runs and the first scene is on screen. */
  status: EngineStatus;
  /** `webgl` has the colour filters. `canvas` is the simple fallback. */
  renderer: 'webgl' | 'canvas' | null;
  sceneId: SceneId | null;
  /** Hotspot rects of the scene on screen, in CSS pixels relative to the canvas. */
  rects: ObjectRects;
  setEngine: (status: EngineStatus, renderer?: 'webgl' | 'canvas' | null) => void;
}

/** React state that follows the scene: engine status, scene id, hotspot rects. */
export const useSceneStore = create<SceneStoreState>()((set) => ({
  status: 'loading',
  renderer: null,
  sceneId: null,
  rects: {},
  setEngine: (status, renderer) =>
    set((state) => ({ status, renderer: renderer === undefined ? state.renderer : renderer })),
}));

sceneController.onLayout((layout) => {
  useSceneStore.setState({ sceneId: layout.sceneId, rects: layout.rects });
});
