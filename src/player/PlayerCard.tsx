import { useState } from 'react';
import { CharacterScreen } from '@/player/CharacterScreen';
import { PLAYER_COPY as C } from '@/player/playerCopy';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { useGameStore } from '@/store/gameStore';

/** The player in the settings: the face, the name, and the way to the character screen. */
export function PlayerCard() {
  const name = useGameStore((s) => s.profile?.playerName ?? '');
  const [open, setOpen] = useState(false);
  return (
    <div className="player-setting">
      <PlayerFaceIcon />
      <div>
        {name && <strong>{name}</strong>}
        <p className="character__help">{C.settingsHelp}</p>
      </div>
      <button type="button" className="button button--quiet" onClick={() => setOpen(true)}>
        {C.open}
      </button>
      {open && <CharacterScreen onClose={() => setOpen(false)} />}
    </div>
  );
}
