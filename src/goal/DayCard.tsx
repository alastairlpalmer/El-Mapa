import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StudyKind } from '@/engine/contracts';
import { GOAL_COPY as C } from '@/goal/goalCopy';
import { GoalButton } from '@/goal/GoalButton';
import { OutsideDialog } from '@/goal/OutsideDialog';
import { useLearningLog, useToday, useWeekPlan, type Today } from '@/goal/useLearningLog';
import type { Block, NewWordStop } from '@/learner/dayPlan';
import { useGameStore } from '@/store/gameStore';
import '@/goal/goal.css';

/** Starts a block. null = the game has nothing to play for it now. */
export type StartBlock = Record<StudyKind, (() => void) | null>;

function stopText(stop: NewWordStop): string {
  if (stop.reason === 'waiting') return C.stop.waiting(stop.waiting);
  if (stop.reason === 'limit') return C.stop.limit(stop.met, stop.limit);
  return C.stop.recall(stop.met, stop.limit, Math.floor(stop.recall * 100));
}

/**
 * The plan of today on the home screen: the time that is left, the four blocks, and one
 * button for the next block. With no finish date, or when today is done, the usual
 * buttons (`children`) show.
 */
export function DayCard({
  start,
  busy,
  onStats,
  children,
}: {
  start: StartBlock;
  /** A quest is open: it must end first. */
  busy: boolean;
  onStats: () => void;
  children: ReactNode;
}) {
  const hasDate = useGameStore((s) => s.profile?.settings.fluency?.finishBy !== undefined);
  const log = useLearningLog();
  const week = useWeekPlan(log);
  const today = useToday(log, week);
  const [dialog, setDialog] = useState<'listen' | 'speak' | 'any' | null>(null);
  const close = useCallback(() => setDialog(null), []);
  if (hasDate && !log) return null;
  if (!week || !today) return children;

  const { next } = today;
  const outside = () => setDialog('any');
  const open = (kind: StudyKind) => {
    if (kind === 'listen') setDialog('listen');
    else if (start[kind]) start[kind]();
    else setDialog(kind === 'speak' ? 'speak' : 'any');
  };
  return (
    <>
      <GoalButton plan={week} onOpen={onStats} />
      <Blocks today={today} />
      {today.stop && (
        <p className="day-card__line" data-testid="stop-new">
          {stopText(today.stop)}
        </p>
      )}
      {next && !busy ? (
        <Next today={today} kind={next} onStart={() => open(next)} onOutside={outside} />
      ) : (
        <>
          {children}
          <button
            type="button"
            className="button button--quiet day-card__outside"
            data-testid="open-outside"
            onClick={outside}
          >
            {C.outside.open}
          </button>
        </>
      )}
      {/* Outside the card: the card scrolls, and the dialog needs the whole screen. */}
      {dialog &&
        createPortal(
          <OutsideDialog about={dialog} onWell={start.listen} onClose={close} />,
          document.getElementById('root') ?? document.body,
        )}
    </>
  );
}

function Blocks({ today }: { today: Today }) {
  const T = C.blocks;
  // New words that must wait are not "done".
  const state = (b: Block) => {
    if (b.left > 0) return 'open';
    if (b.kind === 'new' && today.stop && b.done < b.need) {
      return today.stop.reason === 'waiting' ? 'later' : 'stop';
    }
    return 'done';
  };
  const TEXT = { done: T.done, later: T.later, stop: T.stop };
  return (
    <ol className="day-blocks" aria-label={T.label} data-testid="day-blocks">
      {today.blocks.map((b) => {
        const now = state(b);
        const isNext = b.kind === today.next;
        return (
          <li key={b.kind} data-kind={b.kind} data-state={now} data-next={isNext}>
            <span>{T.names[b.kind]}</span>
            <strong aria-hidden="true">{now === 'open' ? T.left(b.left) : TEXT[now]}</strong>
            <span className="visually-hidden">
              : {now === 'open' ? T.leftFull(b.left) : TEXT[now]}
              {isNext && `, ${T.now}`}
            </span>
            <progress
              aria-hidden="true"
              value={now === 'done' ? 1 : Math.min(1, b.done / Math.max(1, b.need))}
              max={1}
            />
          </li>
        );
      })}
    </ol>
  );
}

function Next({
  today,
  kind,
  onStart,
  onOutside,
}: {
  today: Today;
  kind: StudyKind;
  onStart: () => void;
  onOutside: () => void;
}) {
  const T = C.blocks;
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), [kind]);
  const help = kind === 'review' ? T.help.review(today.waiting) : T.help[kind];
  const left = today.blocks.find((b) => b.kind === kind)?.left ?? 0;
  // The line about new words says the same as the help of the review.
  const showHelp = today.extra || !(kind === 'review' && today.stop?.reason === 'waiting');
  return (
    <>
      {showHelp && <p className="day-card__line">{today.extra ? T.extra : help}</p>}
      <div className="day-card__go">
        <button
          ref={ref}
          type="button"
          className="button door__go"
          data-testid="start-block"
          data-kind={kind}
          onClick={onStart}
        >
          {T.button(T.start[kind], left)}
        </button>
        <button
          type="button"
          className="button button--quiet"
          data-testid="open-outside"
          aria-label={C.outside.open}
          onClick={onOutside}
        >
          {C.outside.short}
        </button>
      </div>
    </>
  );
}
