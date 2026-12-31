import { useMemo } from 'react';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { openExtras } from '@/engine/unlocks';
import { lanternFile, NO_LIGHTS, openSecrets } from '@/lantern/lanternData';
import { lanternWords, MIN_WORDS } from '@/lantern/round';
import { messagesFile, openRegions, openStories } from '@/messages/messagesData';
import { NO_STAMPS } from '@/messages/run';
import { useGameStore } from '@/store/gameStore';
import { talkRegions } from '@/talk/talkData';
import { bookContent, questTitle } from '@/ui/contentLookup';
import type { PlaceId } from '@/village/plan';
import { VILLAGE_COPY as C } from '@/village/villageCopy';
import { isWorkshopOpen, workshopFile } from '@/workshop/workshopData';

export interface PlaceState {
  /** What the place opens, in English. */
  opens: string;
  /** Why the place is closed, or null when it is open. */
  closed: string | null;
  /** Something new or to do here: a number or a short word, and the same as a full phrase. */
  mark?: { short: string; full: string };
}

/** The quest that a closed game waits for. */
const waitsFor = (questId: string | undefined): string => {
  const title = questId ? questTitle(questId) : null;
  return title ? C.opensAfter(title.es) : C.opensWithPractice;
};

const count = (n: number, full: (n: number) => string) =>
  n > 0 ? { mark: { short: String(n), full: full(n) } } : {};
const fresh = (isNew: boolean) => (isNew ? { mark: { short: C.fresh, full: C.fresh } } : {});

function games(questProgress: readonly QuestProgress[]) {
  const messages = messagesFile();
  const workshop = workshopFile();
  return {
    messages,
    post:
      messages && openRegions(messages, questProgress).length > 0
        ? null
        : waitsFor(messages?.messages[0]?.after),
    fountain:
      talkRegions(questProgress).length > 0
        ? null
        : waitsFor(getContent().bundle.talk?.data.chats[0]?.after),
    workshop:
      workshop && isWorkshopOpen(workshop, questProgress) ? null : waitsFor(workshop?.after),
  };
}

/** The state of each place on the village map. */
export function usePlaces(): Record<PlaceId, PlaceState> {
  const questProgress = useGameStore((s) => s.questProgress);
  const progress = useGameStore((s) => s.progress);
  const zone = useGameStore((s) => s.zone);
  const openZones = useGameStore((s) => s.openZones);
  const newZone = useGameStore((s) => s.newZone);
  const canResume = useGameStore((s) => s.canResume);
  const nextQuestId = useGameStore((s) => s.nextQuestId);
  const due = useGameStore((s) => s.dueCount());
  const canPractise = useGameStore((s) => s.canPractise());
  const canEcho = useGameStore((s) => s.canEcho());
  const stamps = useGameStore((s) => s.profile?.settings.messages ?? NO_STAMPS);
  const lights = useGameStore((s) => s.profile?.settings.lantern ?? NO_LIGHTS);

  return useMemo(() => {
    const book = bookContent();
    const game = games(questProgress);
    const lantern = lanternFile();
    const lanternOpen =
      lantern !== null &&
      lanternWords({
        progress: Object.values(progress),
        words: book.words,
        leaveOut: lantern.leaveOut,
        now: new Date(),
      }).length >= MIN_WORDS;
    const here = book.zones.filter((z) => z.zone === zone);
    const reached = book.zones.filter((z) => openZones.includes(z.zone));
    const open = (id: PlaceId): PlaceState => ({ opens: C.opens[id], closed: null });
    // A review or an echo round would take the place of the open quest.
    const busy = canResume ? C.finishFirst : null;
    return {
      plaza: {
        opens: canResume || nextQuestId ? C.opens.plaza : C.playAgain,
        closed: null,
      },
      garden: {
        opens: due > 0 ? C.opens.garden : C.practice,
        closed: busy ?? (due > 0 || canPractise ? null : C.opensWithPractice),
        ...(busy ? {} : count(due, C.due)),
      },
      fountain: { opens: C.opens.fountain, closed: game.fountain },
      home: open('home'),
      post: {
        opens: C.opens.post,
        closed: game.post,
        ...fresh(
          !game.post &&
            game.messages !== null &&
            openStories(game.messages, stamps.stamps).length > stamps.storiesRead,
        ),
      },
      workshop: { opens: C.opens.workshop, closed: game.workshop },
      well: {
        opens: C.opens.well,
        closed: busy ?? (getContent().bundle.echo && canEcho ? null : C.opensWithPractice),
      },
      lamp: {
        opens: C.opens.lamp,
        closed: lanternOpen ? null : C.opensWithWords(MIN_WORDS),
        ...fresh(lanternOpen && openSecrets(lantern, lights.lights).length > lights.pagesRead),
      },
      painting: {
        ...open('painting'),
        ...count(openExtras('culture', reached, questProgress), C.toPlay),
      },
      museum: open('museum'),
      library: open('library'),
      school: open('school'),
      tower: open('tower'),
      world: {
        ...open('world'),
        ...(newZone !== null
          ? fresh(true)
          : count(openExtras('side', here, questProgress), C.toPlay)),
      },
    };
  }, [
    questProgress,
    progress,
    zone,
    openZones,
    newZone,
    canResume,
    nextQuestId,
    due,
    canPractise,
    canEcho,
    stamps,
    lights,
  ]);
}
