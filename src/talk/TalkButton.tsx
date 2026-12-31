import { useModeStore } from '@/modes/modeStore';
import { useGameStore } from '@/store/gameStore';
import { TALK_COPY as C } from '@/talk/talkCopy';
import { talkRegions } from '@/talk/talkData';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';
import '@/modes/modes.css';
import '@/talk/talk.css';

/** The way to the people of the village, on the home screen. */
export function TalkButton() {
  const questProgress = useGameStore((s) => s.questProgress);
  const enter = useModeStore((s) => s.enter);
  if (talkRegions(questProgress).length === 0) return null;
  return (
    <button
      type="button"
      className="button button--quiet door__go talk-button"
      data-testid="open-talk"
      onClick={() => enter('talk')}
    >
      <Icon name="person" />
      <ModeButtonText help={C.buttonHelp}>{C.button}</ModeButtonText>
    </button>
  );
}
