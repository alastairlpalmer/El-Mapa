import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { LANTERN_COPY as C } from '@/lantern/lanternCopy';
import { lanternFile, NO_LIGHTS, openSecrets } from '@/lantern/lanternData';
import { useLanternStore } from '@/lantern/lanternStore';
import { lanternWords, MIN_WORDS } from '@/lantern/round';
import '@/lantern/lantern.css';

/** The way into the night game, on the home screen. */
export function LanternButton() {
  const progress = useGameStore((s) => s.progress);
  const save = useGameStore((s) => s.profile?.settings.lantern ?? NO_LIGHTS);
  const enter = useLanternStore((s) => s.enter);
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
      className="button door__go lantern-button"
      data-testid="open-lantern"
      onClick={enter}
    >
      <Icon name="lantern" /> {C.button}
      {fresh && <span className="lantern-button__new">{C.newPage}</span>}
    </button>
  );
}
