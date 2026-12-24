import { getContent } from '@/content';
import { Avatar } from '@/player/Avatar';
import { PLAYER_COPY as C } from '@/player/playerCopy';
import { usePlayerLook } from '@/player/usePlayer';
import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';

/** On the summary of the last quest of a region, the first time: the keepsake of the region. */
export function KeepsakeRow() {
  const look = usePlayerLook();
  const questId = useGameStore((s) => s.questId);
  const row = useGameStore((s) => s.questProgress.find((q) => q.questId === s.questId));
  const zone = bookContent().zones.find((z) => z.unlock.bossQuest === questId)?.zone;
  const firstTime = row?.status === 'completed' && row.completedAt === row.updatedAt;
  const keepsake = getContent()
    .bundle.player?.data.parts.find((p) => p.id === 'keepsake')
    ?.options.find((o) => o.zone !== undefined && o.zone === zone);
  if (!keepsake || !firstTime) return null;
  return (
    <li className="summary__row" data-row="keepsake">
      <Avatar
        look={{ ...look, keepsake: keepsake.id }}
        view="chest"
        className="avatar--round avatar--row"
      />
      {C.newKeepsake(keepsake.en)}
    </li>
  );
}
