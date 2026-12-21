import { useEffect, useRef } from 'react';

/**
 * Mounts the Phaser game under the React interface.
 * Phaser is loaded with a dynamic import, so the interface shows first
 * and the engine (a large file) loads after it.
 */
export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;

    void (async () => {
      const [Phaser, { BootScene }] = await Promise.all([
        import('phaser'),
        import('@/scenes/phaser/BootScene'),
      ]);
      if (cancelled) return;
      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        backgroundColor: '#dccbad',
        scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
        banner: false,
        audio: { noAudio: true },
        scene: [BootScene],
      });
      host.dataset.engine = 'ready';
      destroy = () => game.destroy(true);
    })();

    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);

  // The canvas is decoration for assistive technology. All tasks are DOM.
  return <div ref={hostRef} className="game-canvas" aria-hidden="true" />;
}
