import { getContent } from '@/content';
import { useGameStore } from '@/store/gameStore';
import { COPY } from '@/ui/copy';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';

/** The way into El Pozo de los Ecos (dictation), on the home screen. */
export function EchoButton() {
  const canEcho = useGameStore((s) => s.canEcho());
  const startEcho = useGameStore((s) => s.startEcho);
  const file = getContent().bundle.echo?.data;
  if (!file || !canEcho) return null;
  return (
    <button
      type="button"
      className="button button--quiet door__go echo-button"
      data-testid="start-echo"
      onClick={() => void startEcho()}
    >
      <Icon name="well" />
      <ModeButtonText help={COPY.home.echoHelp}>{file.title.en}</ModeButtonText>
    </button>
  );
}
