import { Avatar } from '@/player/Avatar';
import type { PlayerFace } from '@/player/look';
import { usePlayerLook } from '@/player/usePlayer';
import { useVoice } from '@/ui/audio';
import { useMouth } from '@/ui/useMouth';

/** The player's face in a circle, beside the player's own words. It talks with the voice. */
export function PlayerFaceIcon({
  mood,
  talks = false,
}: {
  mood?: PlayerFace | null;
  talks?: boolean;
}) {
  const look = usePlayerLook();
  const playing = useVoice((s) => s.playing);
  const mouth = useMouth(playing && talks);
  return (
    <Avatar look={look} face={mouth ?? mood ?? 'rest'} lively={talks} className="avatar--round" />
  );
}
