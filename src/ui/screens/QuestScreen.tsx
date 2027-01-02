import { useCallback, useEffect, useState } from 'react';
import type { QuestAction, QuestView } from '@/engine/questRunner';
import { CharacterScreen } from '@/player/CharacterScreen';
import { SpeedClock } from '@/score/SpeedClock';
import { SceneHotspots, type SceneHotspotItem } from '@/scenes/SceneHotspots';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish, type SpanishSound } from '@/ui/audio';
import { chapterOf } from '@/ui/chapter';
import { ChapterCard } from '@/ui/screens/ChapterCard';
import { useQuickPace } from '@/ui/quickPace';
import { Dock } from '@/ui/components/Dock';
import { ExitButton } from '@/ui/components/ExitButton';
import { LetterPaper } from '@/ui/components/LetterPaper';
import { COPY } from '@/ui/copy';
import {
  LetterStepPanel,
  LinePanel,
  NarrationPanel,
  NotePanel,
  TicketCard,
  UnsupportedPanel,
} from '@/ui/screens/StepPanels';
import { SummaryCard } from '@/ui/screens/SummaryCard';
import { TaskPanel } from '@/ui/screens/TaskPanel';

/** Time before a new line plays by itself, so the dock is ready (task-components 7.2). */
const AUTO_PLAY_DELAY_MS = 300;

/** The sound that plays by itself when a beat appears. */
function autoSound(view: QuestView): (SpanishSound & { slow: boolean }) | null {
  if (view.kind === 'line') return { ...view.line, slow: false };
  if (view.kind === 'letter') {
    const line = view.letter.lines[view.lineIndex];
    return line ? { speak: line.speak, speaker: view.letter.from, slow: false } : null;
  }
  if (view.kind === 'task' && view.prompt && view.phase === 'answer') {
    return { ...view.prompt, slow: view.slowFirstPlay };
  }
  if (
    view.kind === 'task' &&
    view.response.mode === 'text' &&
    view.response.model &&
    view.phase === 'answer'
  ) {
    return { ...view.response.model, slow: view.slowFirstPlay };
  }
  return null;
}

function beatKey(view: QuestView): string {
  if (view.kind === 'finished') return 'finished';
  const extra =
    view.kind === 'letter'
      ? `:${view.lineIndex}`
      : view.kind === 'task'
        ? `:${view.phase === 'meet' ? 'meet' : 'go'}`
        : '';
  return `${view.stepId}:${view.pass}${extra}`;
}

/** The first step of a quest, with nothing done yet. The first-run questions have no title. */
function isStart(view: QuestView): boolean {
  return view.kind !== 'finished' && view.kind !== 'setting' && view.stepIndex === 0;
}

function hotspotsFor(
  view: QuestView,
  openCard: string | null,
): {
  items: SceneHotspotItem[];
  select: (objectId: string) => QuestAction | { open: string } | null;
} {
  if (view.kind !== 'task' || view.taskType !== 'name_object')
    return { items: [], select: () => null };
  if (view.phase === 'meet') {
    const cards = view.newWords.filter((c) => c.objectId);
    return {
      items: cards.map((c) => ({
        id: c.objectId ?? '',
        label: c.met ? (
          <>
            <span lang="es">{c.es}</span>
          </>
        ) : (
          COPY.dock.objectNotNamed
        ),
        active: !c.met,
        disabled: openCard !== null,
      })),
      select: (objectId) => {
        const card = cards.find((c) => c.objectId === objectId);
        return card ? { open: card.wordId } : null;
      },
    };
  }
  const locked = view.phase === 'feedback' || view.phase === 'copy';
  return {
    items: view.objects
      .filter((o) => o.status !== 'named')
      .map((o) => ({
        id: o.objectId,
        label: COPY.dock.objectNotNamed,
        active: true,
        disabled: locked && o.status !== 'current',
      })),
    select: (objectId) => {
      const object = view.objects.find((o) => o.objectId === objectId);
      if (!object || object.status !== 'waiting' || locked) return null;
      return { type: 'select_object', objectId };
    },
  };
}

/** One quest on screen: the scene, the dock, and the panels on top (screens.md S4, S5, S8). */
export function QuestScreen() {
  const view = useGameStore((s) => s.view);
  const dispatch = useGameStore((s) => s.dispatch);
  const [openCard, setOpenCard] = useState<string | null>(null);

  // A new player makes their character after the questions on the ticket.
  const hasCharacter = useGameStore((s) => s.profile?.settings.character !== undefined);
  const [making, setMaking] = useState(false);
  const kind = view?.kind ?? null;
  const [lastKind, setLastKind] = useState(kind);
  if (kind !== lastKind) {
    setLastKind(kind);
    if (lastKind === 'setting' && !hasCharacter) setMaking(true);
  }

  // A new chapter opens with its title. A quest that continues does not.
  const [opening, setOpening] = useState(
    () => !!view && isStart(view) && chapterOf(view.questId) !== null,
  );

  const closeCard = useCallback(() => setOpening(false), []);

  const key = view ? beatKey(view) : '';
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setOpenCard(null);
  }

  // Each new line plays one time by itself.
  useEffect(() => {
    const current = useGameStore.getState().view;
    if (!current || making || opening) return;
    const sound = autoSound(current);
    if (!sound) return;
    const timer = setTimeout(
      () => void playSpanish(sound, sound.slow ? 'slow' : 'normal'),
      AUTO_PLAY_DELAY_MS,
    );
    return () => {
      clearTimeout(timer);
      stopSpanish();
    };
  }, [key, making, opening]);

  useQuickPace(view, dispatch);

  if (making) return <CharacterScreen first onClose={() => setMaking(false)} />;
  if (!view || view.kind === 'finished') return null;

  if (opening) {
    return (
      <ChapterCard
        questId={view.questId}
        sceneId={'sceneId' in view ? view.sceneId : null}
        onDone={closeCard}
      />
    );
  }

  const { items, select } = hotspotsFor(view, openCard);
  const onSelect = (objectId: string) => {
    const result = select(objectId);
    if (!result) return;
    if ('open' in result) {
      setOpenCard(result.open);
      const card =
        view.kind === 'task' ? view.newWords.find((c) => c.wordId === result.open) : undefined;
      if (card && !card.met) dispatch({ type: 'meet_word', wordId: result.open });
    } else {
      dispatch(result);
    }
  };

  if (view.kind === 'summary') {
    return (
      <div className="screen screen--centre">
        <SummaryCard view={view} dispatch={dispatch} />
      </div>
    );
  }

  if (view.kind === 'setting') {
    return (
      <>
        <div className="screen screen--centre screen--dim">
          <TicketCard key={view.stepId} view={view} dispatch={dispatch} />
        </div>
        <ExitButton />
      </>
    );
  }

  const letter =
    view.kind === 'letter' ? view.letter : view.kind === 'task' && view.letter ? view.letter : null;

  return (
    <>
      <SceneHotspots hotspots={items} onSelect={onSelect} />
      <div
        className={`screen${letter ? ' screen--letter' : ''}`}
        data-view={view.kind}
        data-step={view.stepId}
      >
        {letter && (
          <div className="letter-wrap">
            <LetterPaper
              letter={letter}
              currentLine={view.kind === 'letter' ? view.lineIndex : null}
              showEnglish={
                view.kind === 'letter' || view.kind === 'task' ? view.english.visible : false
              }
              onLookup={(wordId) => dispatch({ type: 'lookup', wordId })}
            />
          </div>
        )}
        <Dock progress={view.progress} label="Quest" strip={<SpeedClock />}>
          {view.kind === 'narration' && <NarrationPanel view={view} dispatch={dispatch} />}
          {view.kind === 'line' && <LinePanel view={view} dispatch={dispatch} />}
          {view.kind === 'note' && <NotePanel view={view} dispatch={dispatch} />}
          {view.kind === 'letter' && <LetterStepPanel view={view} dispatch={dispatch} />}
          {view.kind === 'unsupported' && <UnsupportedPanel view={view} dispatch={dispatch} />}
          {view.kind === 'task' && (
            <TaskPanel
              key={`${view.stepId}:${view.pass}`}
              view={view}
              dispatch={dispatch}
              openCard={openCard}
              setOpenCard={setOpenCard}
            />
          )}
        </Dock>
      </div>
      <ExitButton />
    </>
  );
}
