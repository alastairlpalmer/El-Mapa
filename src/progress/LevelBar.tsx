import type { CSSProperties } from 'react';
import '@/progress/progress.css';

/** How far the player is in this level. The text beside it says the same in words. */
export function LevelBar({ from = 0, to }: { from?: number; to: number }) {
  const style = { '--from': `${from * 100}%`, '--to': `${to * 100}%` } as CSSProperties;
  return (
    <span className="level-bar" style={style} aria-hidden="true">
      <i />
    </span>
  );
}

/** The number of the level on a round badge. */
export function LevelBadge({ level }: { level: number }) {
  return (
    <span className="level-badge" aria-hidden="true">
      {level}
    </span>
  );
}
