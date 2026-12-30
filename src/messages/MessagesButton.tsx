import { MESSAGES_COPY as C } from '@/messages/messagesCopy';
import { messagesFile, openRegions, openStories } from '@/messages/messagesData';
import { NO_STAMPS } from '@/messages/run';
import { useModeStore } from '@/modes/modeStore';
import { useGameStore } from '@/store/gameStore';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';
import '@/messages/messages.css';
import '@/modes/modes.css';

/** The way into Los recados, on the home screen. */
export function MessagesButton() {
  const questProgress = useGameStore((s) => s.questProgress);
  const save = useGameStore((s) => s.profile?.settings.messages ?? NO_STAMPS);
  const enter = useModeStore((s) => s.enter);
  const file = messagesFile();
  if (!file || openRegions(file, questProgress).length === 0) return null;
  const fresh = openStories(file, save.stamps).length > save.storiesRead;
  return (
    <button
      type="button"
      className="button button--quiet door__go messages-button"
      data-testid="open-messages"
      onClick={() => enter('messages')}
    >
      <Icon name="message" />
      <ModeButtonText help={C.buttonHelp}>{C.button}</ModeButtonText>
      {fresh && <span className="mode-button__new">{C.fresh}</span>}
    </button>
  );
}
