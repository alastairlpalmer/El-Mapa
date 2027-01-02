import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { HOME_AFTER, KITCHEN_QUEST, KITCHEN_ROOM } from '@/app/home';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { PLAYER_OBJECT } from '@/scenes/types';
import { canOpenNextZone, sideQuests } from '@/engine/unlocks';
import { REVIEW_MAX_WORDS } from '@/learner/review';
import { DayCard, type StartBlock } from '@/goal/DayCard';
import { CharacterScreen } from '@/player/CharacterScreen';
import { PLAYER_COPY } from '@/player/playerCopy';
import { useModeStore } from '@/modes/modeStore';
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
import { HomeBook, type BookTab } from '@/ui/screens/HomeBook';
import { ZONE_COPY } from '@/ui/zoneCopy';
import type { PlaceId } from '@/village/plan';
import { usePlaces } from '@/village/usePlaces';
import { Village } from '@/village/Village';
import { VILLAGE_COPY } from '@/village/villageCopy';
import { HomeThings as HallWords } from '@/visit/HomeThings';

/** The scene object of the front door. The door hotspot does the same as the button. */
const DOOR_OBJECT = 'outside.puerta';

// Down, so that the screen never says 80% while the region is still closed.
const percent = (share: number) => Math.floor(share * 100 + 1e-9);

const TITLE_STYLE = {
  '--title-scroll': `url("${assetUrl('art/book/title.webp')}")`,
} as CSSProperties;

/** The page of Rosa's book that a place on the village map opens. */
const BOOK_PLACES: Partial<Record<PlaceId, BookTab>> = {
  world: 'map',
  library: 'story',
  painting: 'gallery',
  museum: 'museum',
  school: 'journal',
  tower: 'stats',
};

/**
 * The front door: the start screen (screens.md S2a). After the Prologue it is the home page:
 * the village map, or the hall of La Casa (docs/village.md).
 */
export function DoorScreen() {
  const authStatus = useAuthStore((s) => s.status);
  const playLocal = useAuthStore((s) => s.playLocal);
  const canResume = useGameStore((s) => s.canResume);
  const nextQuestId = useGameStore((s) => s.nextQuestId);
  const questProgress = useGameStore((s) => s.questProgress);
  const resumeId = useGameStore((s) => s.profile?.settings.resume?.questId ?? null);
  const startQuest = useGameStore((s) => s.startQuest);
  const startReview = useGameStore((s) => s.startReview);
  const startEcho = useGameStore((s) => s.startEcho);
  const talks = useGameStore((s) => s.profile?.settings.talk?.talks ?? 0);
  const errands = useGameStore((s) => s.profile?.settings.messages?.runs ?? 0);
  const enter = useModeStore((s) => s.enter);
  const places = usePlaces();
  const collectibles = useGameStore((s) => s.collectibles);
  const newZone = useGameStore((s) => s.newZone);
  const zone = useGameStore((s) => s.zone);
  const progress = useGameStore((s) => s.progress);
  const newZoneName = bookContent().zones.find((z) => z.zone === newZone)?.name.es ?? null;
  // Recounted on every store change (a sync or a finished session).
  const due = useGameStore((s) => s.dueCount());
  const hasVoice = useGameStore((s) => s.hasVoice);
  const newWordsToday = useGameStore((s) => s.newWordsToday);
  const goal = useGameStore((s) => s.profile?.settings.newWordsPerDay ?? Infinity);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [character, setCharacter] = useState(false);
  const [hall, setHall] = useState(false);
  const [levelOpen, setLevelOpen] = useState(false);
  const closeLevel = useCallback(() => setLevelOpen(false), [setLevelOpen]);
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
    note = [COPY.home.reviewHelp];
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
  const goalDone = home && !offerReview && nextQuestId !== null && newWordsToday >= goal;

  const go = () => {
    if (toNewRegion) setBook('map');
    else {
      if (firstRun) useArrival.getState().play();
      void startQuest(questId ?? undefined);
    }
  };

  const inVillage = home && !needsLogin && !hall;
  const inHall = home && !needsLogin && hall;
  const nextPlace: PlaceId = offerReview ? 'garden' : toNewRegion ? 'world' : 'plaza';
  const openPlace = (place: PlaceId) => {
    const tab = BOOK_PLACES[place];
    if (tab) setBook(tab);
    else if (place === 'plaza') go();
    else if (place === 'garden') void startReview(due > 0 ? undefined : 'extra');
    else if (place === 'home') setHall(true);
    else if (place === 'post') enter('messages');
    else if (place === 'fountain') enter('talk');
    else if (place === 'workshop') enter('workshop');
    else if (place === 'lamp') enter('lantern');
    else if (place === 'well') void startEcho();
  };

  // One button starts the next block of the day. A closed game gives null.
  const isOpen = (place: PlaceId) => places[place].closed === null;
  const talkOrPost = (['fountain', 'post'] as const).filter(isOpen);
  const speakAt = talkOrPost.length === 2 && talks > errands ? 'post' : talkOrPost[0];
  const pack =
    zoneFile && sideQuests(zoneFile, questProgress, 'pack').find((q) => q.status === 'open');
  const startBlock: StartBlock = {
    review: isOpen('garden') ? () => openPlace('garden') : null,
    listen: isOpen('well') ? () => openPlace('well') : null,
    new: nextQuestId || toNewRegion ? go : pack ? () => void startQuest(pack.questId) : null,
    speak: speakAt ? () => openPlace(speakAt) : null,
  };
  const usual = (
    <>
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
    </>
  );

  return (
    <>
      {!needsLogin && !home && (
        <SceneHotspots hotspots={[{ id: DOOR_OBJECT, label: label }]} onSelect={go} />
      )}
      {inHall && !character && (
        <>
          <HallWords />
          <HomeThings />
          <SceneHotspots
            hotspots={[{ id: PLAYER_OBJECT, label: PLAYER_COPY.tapFigure }]}
            onSelect={() => setCharacter(true)}
          />
        </>
      )}
      <div
        className={`screen screen--door ${inVillage ? 'screen--village' : ''} ${inHall ? 'screen--hall' : ''}`}
      >
        {inVillage && (
          <Village
            colour={useGameStore.getState().villageColour()}
            places={places}
            next={nextPlace}
            testIds={{
              plaza: 'place-plaza',
              garden: due > 0 ? 'place-garden' : 'start-practice',
              home: 'open-hall',
              post: 'open-messages',
              fountain: 'open-talk',
              workshop: 'open-workshop',
              lamp: 'open-lantern',
              well: 'start-echo',
              world: 'book-map',
              library: 'book-story',
              painting: 'book-gallery',
              museum: 'book-museum',
              school: 'book-journal',
              tower: 'book-stats',
            }}
            onOpen={openPlace}
            onSelf={() => setCharacter(true)}
          />
        )}
        <h1 className={firstRun ? 'door__title' : 'visually-hidden'} style={TITLE_STYLE}>
          {COPY.gameTitle}
        </h1>
        <section className="door-note" aria-label={inHall ? VILLAGE_COPY.hall.label : 'Front door'}>
          {needsLogin ? (
            <DoorWelcome
              ready={questId !== null}
              onPlay={() => {
                playLocal();
                // A new player goes in at once. Others see their home first.
                if (firstRun) go();
              }}
            />
          ) : inHall ? (
            <>
              <LevelButton onOpen={() => setLevelOpen(true)} />
              <p>{VILLAGE_COPY.hall.help}</p>
              <button
                type="button"
                className="button door__go"
                data-testid="leave-hall"
                autoFocus
                onClick={() => setHall(false)}
              >
                {VILLAGE_COPY.hall.back}
              </button>
              <button
                type="button"
                className="button button--quiet"
                data-testid="hall-character"
                onClick={() => setCharacter(true)}
              >
                {VILLAGE_COPY.hall.character}
              </button>
            </>
          ) : (
            <>
              {home && <LevelButton onOpen={() => setLevelOpen(true)} />}
              {home ? (
                <DayCard start={startBlock} busy={canResume} onStats={() => setBook('stats')}>
                  {usual}
                </DayCard>
              ) : (
                usual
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
