import { GOAL_COPY as C } from '@/goal/goalCopy';
import { useLearningLog, useWeekPlan } from '@/goal/useLearningLog';
import { formatMinutes } from '@/ui/duration';
import '@/goal/goal.css';

/** The time that is left today and this week, on the home screen. It opens the stats. */
export function GoalButton({ onOpen }: { onOpen: () => void }) {
  const plan = useWeekPlan(useLearningLog());
  if (!plan || plan.minutes.week.need === 0) return null;
  const { today, week, ahead } = plan.minutes;
  // Less than one minute ahead is not news. When the week is done, "Done" says it all.
  const isAhead = week.left > 0 && ahead >= 1;
  return (
    <button type="button" className="goal-button" data-testid="open-goal" onClick={onOpen}>
      <Part
        label={C.today}
        value={isAhead ? C.ahead(formatMinutes(Math.floor(ahead))) : timeLeft(today.left)}
        done={today.left === 0}
        share={today.left === 0 ? 1 : today.done / today.need}
      />
      <Part
        label={C.week}
        value={timeLeft(week.left)}
        done={week.left === 0}
        share={week.done / week.need}
      />
      <span className="visually-hidden">. {C.open}</span>
    </button>
  );
}

const timeLeft = (left: number) => (left === 0 ? C.done : C.left(formatMinutes(Math.ceil(left))));

function Part({
  label,
  value,
  done,
  share,
}: {
  label: string;
  value: string;
  done: boolean;
  share: number;
}) {
  return (
    <span className="goal-button__part" data-done={done}>
      <span className="goal-button__label">{label}</span>
      <strong>{value}</strong>
      <progress aria-hidden="true" value={Math.min(share, 1)} max={1} />
    </span>
  );
}
