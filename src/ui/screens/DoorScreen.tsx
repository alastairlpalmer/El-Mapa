import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { HOME_AFTER, KITCHEN_QUEST, KITCHEN_ROOM } from '@/app/home';
import { EchoButton } from '@/ui/components/EchoButton';
import { LanternButton } from '@/lantern/LanternButton';
import { MessagesButton } from '@/messages/MessagesButton';
import { TalkButton } from '@/talk/TalkButton';
import { WorkshopButton } from '@/workshop/WorkshopButton';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { PLAYER_OBJECT } from '@/scenes/types';
import { canOpenNextZone, openExtras } from '@/engine/unlocks';
import { REVIEW_MAX_WORDS } from '@/learner/review';
import { CharacterScreen } from '@/player/CharacterScreen';
import { PLAYER_COPY } from '@/player/playerCopy';
import { useModeStore } from '@/modes/modeStore';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { HomeThings } from '@/progress/HomeThings';
import { LevelButton } from '@/progress/LevelButton';
import { LevelScreen } from '@/progress/LevelScreen';
import { useAuthStore } from '@/store/authStore';
import { useGameStore } from '@/store/gameStore';
import { useArrival } from '@/story/arrivalStore';
import { assetUrl } from '@/ui/asset';
import { DoorWelcome } from '@/ui/components/DoorWelcome';
import { bookContent, questMinutes, questTitle } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';
import { BOOK_ICONS, HomeBook, type BookTab } from '@/ui/screens/HomeBook';
import { ZONE_COPY } from '@/ui/zoneCopy';
import { HomeThings as HallWords } from '@/visit/HomeThings';

/** The scene object of the front door. The door hotspot does the same as the button. */
const DOOR_OBJECT = 'outside.puerta';

// Down, so that the screen never says 80% while the region is still closed.
const percent = (share: number) => Math.floor(share * 100 + 1e-9);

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
  const zone = useGameStore((s) => s.zone);
  const openZones = useGameStore((s) => s.openZones);
  const progress = useGameStore((s) => s.progress);
  const newZoneName = bookContent().zones.find((z) => z.zone === newZone)?.name.es ?? null;
  // Recounted on every store change (a sync or a finished session).
  const due = useGameStore((s) => s.dueCount());
  const canPractise = useGameStore((s) => s.canPractise());
  const hasVoice = useGameStore((s) => s.hasVoice);
  const newWordsToday = useGameStore((s) => s.newWordsToday);
  const goal = useGameStore((s) => s.profile?.settings.newWordsPerDay ?? Infinity);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [character, setCharacter] = useState(false);
  const [levelOpen, setLevelOpen] = useState(false);
  const closeLevel = useCallback(() => setLevelOpen(false), []);
  const [book, setBook] = useState<BookTab | null>(() =>
    useModeStore.getState().backToMap ? 'map' : null,
  );
  useEffect(() => useModeStore.getState().mapOpened(), []);
  useEffect(() => buttonRef.current?.focus(), [authStatus]);
  // Play now or log in. Without Supabase the game is local only.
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

  const offerReview = home && !canResume && due > 0;
  if (offerReview) {
    note = [COPY.home.welcome, COPY.home.reviewHelp];
    if (nextQuestId) label = COPY.home.startQuest;
  } else if (home && nextQuestId && title && !canResume) {
    note = [
      COPY.home.nextQuest(title.es),
      COPY.home.questLine(title.en, questMinutes(nextQuestId)),
    ];
  }

  // The story of this region is finished: say what opens the next one, or go there.
  const zoneFile = bookContent().zones.find((z) => z.zone === zone);
  const allDone = home && !canResume && !nextQuestId;
  const toNewRegion = allDone && newZone !== null && newZone > zone;
  if (allDone && !offerReview && zoneFile) {
    const { conditions } = canOpenNextZone(
      zoneFile,
      questProgress,
      Object.values(progress),
      bookContent().coreWordIds.get(zone) ?? [],
      new Date(),
    );
    const { value, needed, ok } = conditions.knownShare;
    const lastZone = !bookContent().zones.some((z) => z.zone > zone);
    if (toNewRegion) note = [COPY.home.welcome];
    else if (!ok && !lastZone) {
      note = [note[0]!, COPY.home.nextRegion(percent(value), percent(needed))];
    }
  }
  if (toNewRegion) label = COPY.home.openMap;
  const extras = {
    map: home && zoneFile ? openExtras('side', [zoneFile], questProgress) : 0,
    gallery: home
      ? openExtras(
          'culture',
          bookContent().zones.filter((z) => openZones.includes(z.zone)),
          questProgress,
        )
      : 0,
  };
  const practise = home && !offerReview && !canResume && canPractise;

  const goalDone = home && !offerReview && nextQuestId !== null && newWordsToday >= goal;

  const go = () => {
    if (toNewRegion) setBook('map');
    else {
      if (firstRun) useArrival.getState().play();
      void startQuest(questId ?? undefined);
    }
  };

  return (
    <>
      {!needsLogin && !home && (
        <SceneHotspots hotspots={[{ id: DOOR_OBJECT, label: label }]} onSelect={go} />
      )}
      {!needsLogin && home && !character && !book && <HallWords />}
      {!needsLogin && home && !character && !book && (
        <>
          <HomeThings />
          <SceneHotspots
            hotspots={[{ id: PLAYER_OBJECT, label: PLAYER_COPY.tapFigure }]}
            onSelect={() => setCharacter(true)}
          />
        </>
      )}
      <div className="screen screen--door">
        <h1 className={firstRun ? 'door__title' : 'visually-hidden'} style={TITLE_STYLE}>
          {COPY.gameTitle}
        </h1>
        <section className="door-note" aria-label="Front door">
          {needsLogin ? (
            <DoorWelcome
              ready={questId !== null}
              onPlay={() => {
                playLocal();
                // A new player goes in at once. Others see their home first.
                if (firstRun) go();
              }}
            />
          ) : (
            <>
              {home && <LevelButton onOpen={() => setLevelOpen(true)} />}
              {note.map((line, i) => (
                <p key={i} className={i === 0 ? 'door-note__head' : undefined}>
                  {line}
                </p>
              ))}
              {kitchenOpen && lastDone === KITCHEN_QUEST && (
                <p className="home__line">{COPY.home.kitchenOpen}</p>
              )}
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
              {home && (
                <>
                  <p className="home__line">{COPY.home.modes}</p>
                  <div className="door__modes" role="group" aria-label={COPY.home.modes}>
                    {practise && (
                      <button
                        type="button"
                        className="button button--quiet door__go practice-button"
                        data-testid="start-practice"
                        onClick={() => void startReview('extra')}
                      >
                        <Icon name="again" />
                        <ModeButtonText help={COPY.home.practiseHelp}>
                          {COPY.home.practise}
                        </ModeButtonText>
                      </button>
                    )}
                    <TalkButton />
                    <MessagesButton />
                    <WorkshopButton />
                    <LanternButton />
                    {!canResume && <EchoButton />}
                  </div>
                </>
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
                  {(['map', 'story', 'gallery', 'museum', 'journal', 'stats'] as const).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        className="home__tab"
                        data-testid={`book-${tab}`}
                        onClick={() => setBook(tab)}
                      >
                        <Icon name={BOOK_ICONS[tab]} />
                        {COPY.book.tabs[tab]}
                        {(tab === 'map' || tab === 'gallery') && extras[tab] > 0 && (
                          <span className="home__new">
                            {extras[tab]}
                            <span className="visually-hidden"> {COPY.home.extras}</span>
                          </span>
                        )}
                      </button>
                    ),
                  )}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
      {character && <CharacterScreen onClose={() => setCharacter(false)} />}
      {levelOpen && <LevelScreen onClose={closeLevel} />}
      {book && <HomeBook tab={book} onClose={() => setBook(null)} />}
    </>
  );
}
