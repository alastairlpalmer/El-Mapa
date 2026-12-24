import { useEffect } from 'react';
import { LevelBadge, LevelBar } from '@/progress/LevelBar';
import { PROGRESS_COPY as C } from '@/progress/progressCopy';
import { RewardPicture } from '@/progress/RewardPicture';
import { rewardsBetween } from '@/progress/rewards';
import { allRewards, useTitle } from '@/progress/useProgress';
import { levelView, type XpSource } from '@/progress/xp';
import { useGameStore } from '@/store/gameStore';
import { playSound } from '@/ui/sfx';

/** After the sound of the finished quest. */
const LEVEL_SOUND_MS = 1500;

/** On the end screen of a quest, a review or a game: the XP, and the new level when there is one. */
export function XpGained() {
  const gain = useGameStore((s) => s.xpGain);
  const before = levelView(gain?.before ?? 0);
  const after = levelView(gain?.after ?? 0);
  const title = useTitle(after.level);
  const isNew = after.level > before.level;
  useEffect(() => {
    if (!isNew) return;
    const timer = window.setTimeout(() => playSound('level'), LEVEL_SOUND_MS);
    return () => window.clearTimeout(timer);
  }, [isNew]);
  if (!gain || gain.after <= gain.before) return null;

  const parts = (Object.keys(C.sources) as XpSource[]).filter((id) => (gain.parts[id] ?? 0) > 0);
  const rewards = rewardsBetween(allRewards(), before.level, after.level);
  return (
    <div className="xp-gained" data-testid="xp-gained" data-level={after.level}>
      <LevelBadge level={after.level} />
      <div className="xp-gained__main">
        <p className="xp-gained__sum">
          <strong>{C.gain(gain.after - gain.before)}</strong>{' '}
          <span className="xp-gained__level">
            {C.level(after.level)} · {C.xp(after.into, after.needed)}
          </span>
        </p>
        <LevelBar from={isNew ? 0 : before.into / before.needed} to={after.into / after.needed} />
        <p className="xp-gained__parts">
          {parts.map((id) => `${C.sources[id]} ${gain.parts[id]}`).join(' · ')}
        </p>
      </div>
      {isNew && (
        <div className="xp-gained__new" data-testid="level-up">
          <p>
            <strong>{C.reached(after.level)}</strong> <span lang="es">{title.es}</span>
          </p>
          {rewards.length > 0 && (
            <>
              <p className="xp-gained__parts">{C.got}</p>
              <ul className="xp-gained__rewards">
                {rewards.map((reward) => (
                  <li key={reward.key} data-reward={reward.key}>
                    <RewardPicture reward={reward} />
                    <span>
                      <span lang="es">{reward.es}</span>
                      <small>{reward.en}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
