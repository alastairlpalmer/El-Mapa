import { GOAL_COPY as C } from '@/goal/goalCopy';
import type { Share, WeekPlan } from '@/learner/weekPlan';
import { formatMinutes } from '@/ui/duration';
import '@/goal/goal.css';

const count = (n: number) => n.toLocaleString('en-GB');
const left = (minutes: number) => (minutes === 0 ? C.done : formatMinutes(Math.ceil(minutes)));

function status({ today, week, ahead }: Share, daysDone: number): string {
  if (week.left === 0) return C.status.week;
  if (ahead >= 1) return C.status.ahead(formatMinutes(Math.floor(ahead)));
  if (today.left === 0) return C.status.today;
  // Work of the days before today that is still open.
  return week.done - today.done < today.need * daysDone ? C.status.behind : C.status.open;
}

/** The first block of the stats page when the player has a finish date. */
export function GoalWeek({ plan }: { plan: WeekPlan }) {
  const { minutes, words, daysInWeek, dayNumber } = plan;
  return (
    <>
      <h3 className="book__subhead">{C.title}</h3>
      <div className="goal-week" data-testid="goal-week">
        {minutes.week.need > 0 && (
          <>
            <dl className="goal-week__left">
              <div>
                <dt>{C.todayLeft}</dt>
                <dd>{left(minutes.today.left)}</dd>
              </div>
              <div>
                <dt>{C.weekLeft}</dt>
                <dd>{left(minutes.week.left)}</dd>
              </div>
            </dl>
            <p role="status">{status(minutes, Math.min(dayNumber, daysInWeek) - 1)}</p>
            <Meter label={`${C.today}: ${C.time}`} {...minutes.today} text={formatMinutes} />
            <Meter label={`${C.week}: ${C.time}`} {...minutes.week} text={formatMinutes} />
          </>
        )}
        {words.week.need > 0 && (
          <>
            <Meter label={`${C.today}: ${C.words}`} {...words.today} text={count} />
            <Meter label={`${C.week}: ${C.words}`} {...words.week} text={count} />
          </>
        )}
      </div>
    </>
  );
}

function Meter({
  label,
  done,
  need,
  text,
}: {
  label: string;
  done: number;
  need: number;
  text: (n: number) => string;
}) {
  const value = C.of(text(done), text(need));
  return (
    <div className="fluency__meter">
      <div>
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <progress aria-label={label} value={Math.min(done, need)} max={need} aria-valuetext={value} />
    </div>
  );
}
