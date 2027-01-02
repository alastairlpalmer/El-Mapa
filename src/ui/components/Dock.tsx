import { useEffect, useRef, type ReactNode } from 'react';
import type { ProgressView } from '@/engine/questRunner';
import { InkPath } from '@/ui/components/InkPath';
import { sceneController } from '@/scenes/sceneStore';

export interface DockProps {
  progress?: ProgressView | null;
  /** A thin row between the ink path and the task. */
  strip?: ReactNode;
  children: ReactNode;
  label: string;
  className?: string;
}

/**
 * The panel at the bottom of the screen (layout-and-interaction 2).
 * It tells the scene how much room is left above it, so the scene
 * keeps its subject in view.
 */
export function Dock({ progress, strip, children, label, className }: DockProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const dock = ref.current;
    if (!dock) return;
    const update = () => {
      const top = dock.getBoundingClientRect().top;
      sceneController.setSafeRect({
        x: 0,
        y: 0,
        width: window.innerWidth,
        height: Math.max(0, top),
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(dock);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      sceneController.setSafeRect(null);
    };
  }, []);

  return (
    <section ref={ref} className={`dock ${className ?? ''}`} aria-label={label}>
      {progress && <InkPath progress={progress} />}
      {strip}
      <div className="dock__body">{children}</div>
    </section>
  );
}
