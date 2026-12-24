import { LevelBadge, LevelBar } from '@/progress/LevelBar';
import { PROGRESS_COPY as C } from '@/progress/progressCopy';
import { rewardsBetween } from '@/progress/rewards';
import { allRewards, useLevel, useLevelsSave, useTitle } from '@/progress/useProgress';

/** The level of the player on the home screen. It opens the page with the rewards. */
export function LevelButton({ onOpen }: { onOpen: () => void }) {
  const { level, into, needed } = useLevel();
  const { seen } = useLevelsSave();
  const title = useTitle(level);
  const fresh = rewardsBetween(allRewards(), seen, level).length > 0;
  return (
    <button
      type="button"
      className="level-button"
      data-testid="open-level"
      data-level={level}
      onClick={onOpen}
    >
      <LevelBadge level={level} />
      <span className="level-button__main">
        <span className="level-button__text">
          <span>
            <span className="visually-hidden">{C.level(level)}, </span>
            <strong lang="es">{title.es}</strong>
            {fresh && <span className="level-button__new">{C.fresh}</span>}
          </span>
          <span className="level-button__xp">{C.xp(into, needed)}</span>
        </span>
        <LevelBar from={into / needed} to={into / needed} />
      </span>
      <span className="visually-hidden">. {C.open}</span>
    </button>
  );
}
