import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { HOME_AFTER, KITCHEN_ROOM } from '@/app/home';
import { EchoButton } from '@/ui/components/EchoButton';
import { LanternButton } from '@/lantern/LanternButton';
import { MessagesButton } from '@/messages/MessagesButton';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { PLAYER_OBJECT } from '@/scenes/types';
import { REVIEW_MAX_WORDS } from '@/learner/review';
import { CharacterScreen } from '@/player/CharacterScreen';
import { PLAYER_COPY } from '@/player/playerCopy';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { useAuthStore } from '@/store/authStore';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { EmailLogin } from '@/ui/components/EmailLogin';
import { NextRegionLine } from '@/ui/components/NextRegionLine';
import { bookContent, questTitle } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import { BOOK_ICONS, HomeBook, type BookTab } from '@/ui/screens/HomeBook';
import { ZONE_COPY } from '@/ui/zoneCopy';

/** The scene object of the front door. The door hotspot does the same as the button. */
const DOOR_OBJECT = 'outside.puerta';

const TITLE_STYLE = {
  '--title-scroll': `url("${assetUrl('art/book/title.webp')}")`,
} as CSSProperties;

/** The front door: the start screen (screens.md S2a). */
export function DoorScreen() {
  const authStatus = useAuthStore((s) => s.status);
  const playLocal = useAuthStore((s) => s.playLocal);
  const canResume = useGameStore((s) => s.canResume);
  const nextQuestId = useGameStore((s) => s.nextQuestId);
  const questProgress = useGameStore((s) => s.questProgress);
  const resumeId = useGameStore((s) => s.profile?.settings.resume?.questId ?? null);
  const startQuest = useGameStore((s) => s.startQuest);
  const startReview = useGameStore((s) => s.startReview);
  const collectibles = useGameStore((s) => s.collectibles);
  const newZone = useGameStore((s) => s.newZone);
  const newZoneName = bookContent().zones.find((z) => z.zone === newZone)?.name.es ?? null;
  // Recounted on every store change (a sync or a finished session).
  const due = useGameStore((s) => s.dueCount());
  const canPractise = useGameStore((s) => s.canPractise());
  const hasVoice = useGameStore((s) => s.hasVoice);
  const newWordsToday = useGameStore((s) => s.newWordsToday);
  const goal = useGameStore((s) => s.profile?.settings.newWordsPerDay ?? Infinity);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [character, setCharacter] = useState(false);
  const [book, setBook] = useState<BookTab | null>(null);
  useEffect(() => buttonRef.current?.focus(), [authStatus]);
  // Email first, then a code (decision 2). Without Supabase the game is local only.
  const needsLogin = authStatus === 'signedOut';

  const firstRun = !canResume && questProgress.length === 0;
  // After the Prologue the front door becomes the home: La Casa (Phase 2).
  const home = questProgress.some((q) => q.questId === HOME_AFTER && q.status === 'completed');
  const kitchenOpen = collectibles.some((c) => c.kind === 'room' && c.itemId === KITCHEN_ROOM);
  const lastDone =
    [...questProgress].reverse().find((q) => q.status === 'completed')?.questId ?? null;
  const questId = canResume ? resumeId : (nextQuestId ?? lastDone);
  const title = questId ? questTitle(questId) : null;

  let note: readonly string[] = firstRun ? [COPY.door.pitch, COPY.door.pitchMore] : [];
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

  // The region is finished and the next one is open: travel is the next step.
  const mapNext = home && !canResume && !nextQuestId && newZoneName !== null;
  const go = () => {
    if (mapNext) setBook('map');
    else void startQuest(questId ?? undefined);
  };
  const offerReview = home && !canResume && due > 0;
  if (offerReview) {
    note = [COPY.home.welcome, COPY.home.reviewHelp];
    if (nextQuestId) label = COPY.home.startQuest;
  } else if (home && nextQuestId && title && !canResume) {
    note = [COPY.home.nextQuest(title.es)];
  }
  if (mapNext) {
    label = ZONE_COPY.openMap;
    if (!offerReview) note = ZONE_COPY.regionDone;
  }

  const goalDone = home && !offerReview && nextQuestId !== null && newWordsToday >= goal;

  return (
    <>
      {!needsLogin && !home && (
        <SceneHotspots hotspots={[{ id: DOOR_OBJECT, label: label }]} onSelect={go} />
      )}
      {!needsLogin && home && !character && !book && (
        <SceneHotspots
          hotspots={[{ id: PLAYER_OBJECT, label: PLAYER_COPY.tapFigure }]}
          onSelect={() => setCharacter(true)}
        />
      )}
      <div className="screen screen--door">
        <h1 className={firstRun ? 'door__title' : 'visually-hidden'} style={TITLE_STYLE}>
          {COPY.gameTitle}
        </h1>
        <section className="door-note" aria-label="Front door">
          {needsLogin ? (
            <>
              <p className="door-note__head">{COPY.door.welcome}</p>
              <EmailLogin onPlayLocal={playLocal} autoFocus />
            </>
          ) : (
            <>
              {note.map((line, i) => (
                <p key={i} className={i === 0 ? 'door-note__head' : undefined}>
                  {line}
                </p>
              ))}
              {kitchenOpen && <p className="home__line">{COPY.home.kitchenOpen}</p>}
              {goalDone && (
                <p className="home__line" data-testid="goal-done">
                  {COPY.home.goalDone(newWordsToday)}
                </p>
              )}
              {!hasVoice && (
                <p className="home__line" data-testid="no-voice">
                  {COPY.home.noVoice}
                </p>
              )}
              {home && newZoneName && (
                <p className="home__line" data-testid="new-region">
                  {ZONE_COPY.newRegion(newZoneName)}
                </p>
              )}
              {home && !canResume && !nextQuestId && <NextRegionLine />}
              {offerReview && (
                <button
                  ref={buttonRef}
                  type="button"
                  className="button door__go"
                  data-testid="start-review"
                  onClick={() => void startReview()}
                >
                  {due > REVIEW_MAX_WORDS
                    ? COPY.home.reviewRound(REVIEW_MAX_WORDS, due)
                    : COPY.home.review(due)}
                </button>
              )}
              <button
                ref={offerReview ? undefined : buttonRef}
                type="button"
                className={offerReview ? 'button button--quiet door__go' : 'button door__go'}
                onClick={go}
                disabled={!questId || authStatus === 'loading'}
              >
                {label}
              </button>
              {home && !offerReview && !canResume && canPractise && (
                <button
                  type="button"
                  className="button button--quiet door__go"
                  data-testid="start-practice"
                  onClick={() => void startReview('extra')}
                >
                  {COPY.home.practise}
                </button>
              )}
              {home && (
                <div className="door__modes">
                  <MessagesButton />
                  <LanternButton />
                  {!canResume && <EchoButton />}
                </div>
              )}
              {home && (
                <nav className="home__book" aria-label={COPY.book.open}>
                  <button
                    type="button"
                    className="home__tab"
                    data-testid="open-character"
                    onClick={() => setCharacter(true)}
                  >
                    <PlayerFaceIcon />
                    {PLAYER_COPY.nav}
                  </button>
                  {(['map', 'gallery', 'museum', 'journal', 'stats'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className="home__tab"
                      data-testid={`book-${tab}`}
                      onClick={() => setBook(tab)}
                    >
                      <Icon name={BOOK_ICONS[tab]} />
                      {COPY.book.tabs[tab]}
                    </button>
                  ))}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
      {character && <CharacterScreen onClose={() => setCharacter(false)} />}
      {book && <HomeBook tab={book} onClose={() => setBook(null)} />}
    </>
  );
}
