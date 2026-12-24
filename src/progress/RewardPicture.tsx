import { Avatar } from '@/player/Avatar';
import { usePlayerLook } from '@/player/usePlayer';
import type { LevelReward } from '@/progress/rewards';
import { assetUrl } from '@/ui/asset';

/** A reward: the thing for the house, or the player with the new clothes. */
export function RewardPicture({ reward }: { reward: LevelReward }) {
  const look = usePlayerLook();
  if (reward.kind === 'home') {
    return (
      <span className="reward-thing" data-thing={reward.id} aria-hidden="true">
        <img src={assetUrl(`art/home/${reward.id}.webp`)} alt="" loading="lazy" />
      </span>
    );
  }
  const view = reward.part === 'hat' ? 'face' : 'clothes';
  return <Avatar look={{ ...look, [reward.part]: reward.id }} view={view} />;
}
