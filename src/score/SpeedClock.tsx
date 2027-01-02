import { useEffect, useState, type CSSProperties } from 'react';
import { REVIEW_QUEST_ID } from '@/learner/review';
import { SPEED_POINTS, speedOf } from '@/learner/reviewScore';
import { useClockStore } from '@/score/clockStore';
import { SCORE_COPY as C } from '@/score/scoreCopy';
import { useGameStore, type AnswerClock } from '@/store/gameStore';
import '@/score/score.css';

const TICK_MS = 100;

function Running({ clock }: { clock: AnswerClock }) {
  const [now, setNow] = useState(() => Date.now());
  const ms = Math.max(0, now - clock.startedAt);
  const over = ms >= clock.slowMs;
  useEffect(() => {
    if (over) return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [over]);
  const left = Math.max(0, 1 - ms / clock.slowMs);
  return (
    <>
      <span className="speed-clock__bar" style={{ '--left': left } as CSSProperties} />
      <span className="speed-clock__bonus">+{Math.round(SPEED_POINTS * speedOf(ms, clock))}</span>
    </>
  );
}

/**
 * The speed bonus of the open answer in a daily review. It only takes extra points away:
 * the player can always answer. The row keeps its height, so the panel does not jump.
 */
export function SpeedClock() {
  const on = useClockStore((s) => s.on);
  const isReview = useGameStore((s) => s.questId === REVIEW_QUEST_ID);
  const clock = useGameStore((s) => s.answerClock);
  const points = useGameStore((s) => s.answerPoints);
  if (!on || !isReview) return null;
  return (
    <div className="speed-clock" data-testid="speed-clock" data-running={clock !== null}>
      {clock && (
        // Not for a screen reader: a number that changes all the time stops it from reading.
        <span className="speed-clock__run" aria-hidden="true">
          <span>{C.clock}</span>
          <Running key={`${clock.stepId}:${clock.startedAt}`} clock={clock} />
        </span>
      )}
      {points !== null && <span className="speed-clock__points">{C.points(points)}</span>}
    </div>
  );
}
