import * as Phaser from 'phaser';
import { pixelRatioFor } from '@/scenes/layout';
import { CANVAS_BACKGROUND } from '@/scenes/palette';
import { HOST_REGISTRY_KEY, VillageScene } from '@/scenes/phaser/VillageScene';
import { readMoment } from '@/scenes/world/clock';
import type { VillageSceneHost } from '@/scenes/phaser/VillageScene';

export interface GameOptions {
  parent: HTMLElement;
  /** `canvas` forces the fallback with no filters. For tests of the fallback only. */
  renderer?: 'auto' | 'canvas';
  onLayout: () => void;
}

export interface RunningGame {
  scene: VillageScene;
  renderer: 'webgl' | 'canvas';
  destroy: () => void;
}

/**
 * Starts Phaser with the one village scene. This module is loaded with a dynamic import,
 * so Phaser (a large file) is not in the first download.
 */
export function createGame(options: GameOptions): Promise<RunningGame> {
  const { parent } = options;
  let ratio = pixelRatioFor(window.devicePixelRatio);
  const cssSize = (): { width: number; height: number } => ({
    width: Math.max(parent.clientWidth, 1),
    height: Math.max(parent.clientHeight, 1),
  });

  return new Promise((resolve) => {
    let game: Phaser.Game | null = null;
    let observer: ResizeObserver | null = null;
    let onPointerMove: ((event: PointerEvent) => void) | null = null;

    const destroy = (): void => {
      observer?.disconnect();
      if (onPointerMove) window.removeEventListener('pointermove', onPointerMove);
      game?.destroy(true);
      game = null;
    };

    const host: VillageSceneHost = {
      pixelRatio: () => ratio,
      assetUrl: (path) => `${import.meta.env.BASE_URL}${path}`,
      onLayout: options.onLayout,
      moment: () => readMoment(new Date(), window.location.search),
      onReady: (scene) => {
        // The canvas is drawn at device pixels and shown at CSS pixels (sharp on phones).
        observer = new ResizeObserver(() => {
          if (!game) return;
          ratio = pixelRatioFor(window.devicePixelRatio);
          const size = cssSize();
          game.scale.setZoom(1 / ratio);
          game.scale.resize(Math.round(size.width * ratio), Math.round(size.height * ratio));
          // Phaser does not write the CSS size when the zoom is 1. Always write it.
          game.canvas.style.width = `${size.width}px`;
          game.canvas.style.height = `${size.height}px`;
        });
        observer.observe(parent);

        // Parallax follows the mouse. The overlay is on top of the canvas, so listen on the window.
        onPointerMove = (event: PointerEvent): void => {
          if (event.pointerType !== 'mouse') return;
          const box = parent.getBoundingClientRect();
          if (box.width <= 0 || box.height <= 0) return;
          scene.setPointer(
            ((event.clientX - box.left) / box.width) * 2 - 1,
            ((event.clientY - box.top) / box.height) * 2 - 1,
          );
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        resolve({
          scene,
          renderer: scene.renderer.type === Phaser.WEBGL ? 'webgl' : 'canvas',
          destroy,
        });
      },
    };

    const size = cssSize();
    game = new Phaser.Game({
      type: options.renderer === 'canvas' ? Phaser.CANVAS : Phaser.AUTO,
      parent,
      backgroundColor: CANVAS_BACKGROUND,
      scale: {
        mode: Phaser.Scale.NONE,
        width: Math.round(size.width * ratio),
        height: Math.round(size.height * ratio),
        zoom: 1 / ratio,
        autoRound: false,
      },
      banner: false,
      audio: { noAudio: true },
      // The scene takes no input: every control is a DOM element on top of the canvas.
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      callbacks: {
        preBoot: (booting) => {
          booting.registry.set(HOST_REGISTRY_KEY, host);
        },
      },
      scene: [VillageScene],
    });
  });
}
