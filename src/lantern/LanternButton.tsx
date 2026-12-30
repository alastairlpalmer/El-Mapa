import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';
import { LANTERN_COPY as C } from '@/lantern/lanternCopy';
import { lanternFile, NO_LIGHTS, openSecrets } from '@/lantern/lanternData';
import { useModeStore } from '@/modes/modeStore';
import { lanternWords, MIN_WORDS } from '@/lantern/round';
import '@/lantern/lantern.css';
import '@/modes/modes.css';

/** The way into the night game, on the home screen. */
export function LanternButton() {
  const progress = useGameStore((s) => s.progress);
  const save = useGameStore((s) => s.profile?.settings.lantern ?? NO_LIGHTS);
  const enter = useModeStore((s) => s.enter);
  const file = lanternFile();
  if (!file) return null;
  const known = lanternWords({
    progress: Object.values(progress),
    words: bookContent().words,
    leaveOut: file.leaveOut,
    now: new Date(),
  });
  if (known.length < MIN_WORDS) return null;
  const fresh = openSecrets(file, save.lights).length > save.pagesRead;
  return (
    <button
      type="button"
      className="button button--quiet door__go lantern-button"
      data-testid="open-lantern"
      onClick={() => enter('lantern')}
    >
      <Icon name="lantern" />
      <ModeButtonText help={C.buttonHelp}>{C.button}</ModeButtonText>
      {fresh && <span className="mode-button__new">{C.fresh}</span>}
    </button>
  );
}
