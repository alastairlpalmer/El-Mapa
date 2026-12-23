import type { ProgressView } from '@/engine/questRunner';
import { COPY } from '@/ui/copy';

/** The ink path on the top edge of the dock (task-components 9). No numbers in view. */
export function InkPath({ progress }: { progress: ProgressView }) {
  const stop = Math.min(progress.stops, (progress.current ?? progress.done) + 1);
  const stops = Array.from({ length: progress.stops }, (_, i) => {
    if (i === progress.stops - 1) return 'reward';
    if (i < progress.done) return 'done';
    if (i === progress.current) return 'current';
    return 'todo';
  });
  return (
    <div
      className="ink-path"
      role="img"
      aria-label={COPY.dock.stopOf(stop, progress.stops)}
      data-done={progress.done}
      data-stops={progress.stops}
    >
      {stops.map((kind, i) => (
        <span key={i} className={`ink-path__stop ink-path__stop--${kind}`}>
          {i > 0 && (
            <span
              className={`ink-path__line${i <= progress.done ? ' ink-path__line--done' : ''}`}
            />
          )}
          <span className="ink-path__dot" />
        </span>
      ))}
    </div>
  );
}
