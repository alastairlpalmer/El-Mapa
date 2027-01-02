import { HOME_AFTER } from '@/app/home';
import { useGameStore } from '@/store/gameStore';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';

/**
 * The way out of a quest, a review or the echo well, always in view at the top left.
 * It asks nothing: the run stays saved, so the player can continue later.
 */
export function ExitButton() {
  const leaveQuest = useGameStore((s) => s.leaveQuest);
  // Before the end of the Prologue there is no village yet.
  const village = useGameStore((s) =>
    s.questProgress.some((q) => q.questId === HOME_AFTER && q.status === 'completed'),
  );
  return (
    <button type="button" className="exit" data-testid="leave-quest" onClick={leaveQuest}>
      <Icon name="arrow" />
      {village ? COPY.exit.village : COPY.exit.door}
    </button>
  );
}
