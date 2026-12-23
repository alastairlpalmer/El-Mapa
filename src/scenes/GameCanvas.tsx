import { useEffect, useRef } from 'react';
import type { SceneController, SceneControllerHost } from '@/scenes/controller';
import { DEFAULT_SCENE_ID } from '@/scenes/defs';
import { sceneController, useSceneStore } from '@/scenes/sceneStore';
import type { SceneId } from '@/scenes/types';

export interface GameCanvasProps {
  /**
   * The controller that this canvas serves. Default: the app controller from `sceneStore`.
   * Make your own with `createSceneController()` for a second canvas (the preview page).
   */
  controller?: SceneController & SceneControllerHost;
  /**
   * The first scene. Default: outside La Casa. Pass null to show nothing until
   * the app calls `controller.setScene(...)`.
   */
  initialScene?: SceneId | null;
  /** Called one time, when the engine runs and the first scene is in view. */
  onReady?: (controller: SceneController) => void;
  /** `canvas` forces the fallback renderer (no colour filters). For tests only. */
  renderer?: 'auto' | 'canvas';
}

/**
 * Mounts the Phaser game under the React interface.
 * Phaser is loaded with a dynamic import, so the interface shows first
 * and the engine (a large file) loads after it.
 */
export function GameCanvas({
  controller = sceneController,
  initialScene = DEFAULT_SCENE_ID,
  onReady,
  renderer = 'auto',
}: GameCanvasProps = {}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const isAppController = controller === sceneController;
    const report = (status: 'loading' | 'ready' | 'error', kind?: 'webgl' | 'canvas'): void => {
      host.dataset.engine = status;
      if (kind) host.dataset.renderer = kind;
      if (isAppController) useSceneStore.getState().setEngine(status, kind);
    };
    report('loading');
    // For end-to-end tests and for debugging: the scene on screen.
    const stopLayout = controller.onLayout((layout) => {
      if (layout.sceneId) host.dataset.scene = layout.sceneId;
      else delete host.dataset.scene;
    });

    void (async () => {
      try {
        const { createGame } = await import('@/scenes/phaser/createGame');
        if (cancelled) return;
        const game = await createGame({
          parent: host,
          renderer,
          onLayout: () => controller.emitLayout(),
        });
        if (cancelled) {
          game.destroy();
          return;
        }
        destroy = game.destroy;
        // The first scene goes in before the queue, so a queued `setScene` wins.
        const first = initialScene === null ? null : game.scene.setScene(initialScene);
        controller.attach(game.scene);
        await first;
        if (cancelled) return;
        report('ready', game.renderer);
        onReadyRef.current?.(controller);
      } catch (error) {
        if (cancelled) return;
        console.error('The scene engine did not start.', error);
        report('error');
      }
    })();

    return () => {
      cancelled = true;
      stopLayout();
      controller.detach();
      destroy?.();
    };
  }, [controller, initialScene, renderer]);

  // The canvas is decoration for assistive technology. All tasks are DOM.
  return <div ref={hostRef} className="game-canvas" aria-hidden="true" />;
}
