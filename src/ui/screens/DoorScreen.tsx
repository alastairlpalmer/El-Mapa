import { useEffect, useRef } from 'react';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { useAuthStore } from '@/store/authStore';
import { useGameStore } from '@/store/gameStore';
import { EmailLogin } from '@/ui/components/EmailLogin';
import { questTitle } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';

/** The scene object of the front door. The door hotspot does the same as the button. */
const DOOR_OBJECT = 'outside.puerta';

/** The front door: the start screen (screens.md S2a). */
export function DoorScreen() {
  const authStatus = useAuthStore((s) => s.status);
  const playLocal = useAuthStore((s) => s.playLocal);
  const canResume = useGameStore((s) => s.canResume);
  const nextQuestId = useGameStore((s) => s.nextQuestId);
  const questProgress = useGameStore((s) => s.questProgress);
  const resumeId = useGameStore((s) => s.profile?.settings.resume?.questId ?? null);
  const startQuest = useGameStore((s) => s.startQuest);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => buttonRef.current?.focus(), [authStatus]);
  // Email first, then a code (decision 2). Without Supabase the game is local only.
  const needsLogin = authStatus === 'signedOut';

  const firstRun = !canResume && questProgress.length === 0;
  const lastDone =
    [...questProgress].reverse().find((q) => q.status === 'completed')?.questId ?? null;
  const questId = canResume ? resumeId : (nextQuestId ?? lastDone);
  const title = questId ? questTitle(questId) : null;

  let note: readonly string[] = [];
  let label: string = COPY.door.start;
  if (canResume && title) {
    note = [`Continue: ${title.es}.`];
    label = COPY.door.continue;
  } else if (!firstRun && nextQuestId && title) {
    note = COPY.door.noteNext(title.es);
    label = COPY.door.start;
  } else if (!firstRun) {
    note = COPY.door.noteAllDone;
    label = COPY.door.keepPlaying;
  }

  const go = () => void startQuest(questId ?? undefined);

  return (
    <>
      {!needsLogin && (
        <SceneHotspots hotspots={[{ id: DOOR_OBJECT, label: label }]} onSelect={go} />
      )}
      <div className="screen screen--door">
        <h1 className={firstRun ? 'door__title' : 'visually-hidden'}>{COPY.gameTitle}</h1>
        <section className="door-note" aria-label="Front door">
          {needsLogin ? (
            <EmailLogin onPlayLocal={playLocal} autoFocus />
          ) : (
            <>
              {note.map((line, i) => (
                <p key={i} className={i === 0 ? 'door-note__head' : undefined}>
                  {line}
                </p>
              ))}
              <button
                ref={buttonRef}
                type="button"
                className="button door__go"
                onClick={go}
                disabled={!questId || authStatus === 'loading'}
              >
                {label}
              </button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
