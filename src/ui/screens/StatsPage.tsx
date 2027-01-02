import { useEffect, useState, type CSSProperties } from 'react';
import type { FluencySave, ReviewLogEntry, SessionRecord } from '@/engine/contracts';
import {
  DAILY_MINUTES,
  DEFAULT_DAILY_MINUTES,
  DEFAULT_GOAL,
  GOALS,
  LEVELS,
  goalNeeds,
  levelByWords,
  projectFluency,
} from '@/learner/fluency';
import { daysPlayed, overallAccuracy, wordsByState, type WordCounts } from '@/learner/stats';
import {
  dailyPace,
  lastDays,
  minutesByDay,
  totalMinutes,
  wordEffort,
  type DayMinutes,
} from '@/learner/studyTime';
import { ScoreHistory } from '@/score/ScoreHistory';
import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { formatDays, formatMinutes, formatMonth, formatWeekday } from '@/ui/duration';

const C = COPY.book;
const STATE_ORDER: (keyof WordCounts)[] = [
  'mastered',
  'known',
  'learning',
  'fading',
  'new',
  'unseen',
];
const number = (n: number) => n.toLocaleString('en-GB');
const oneDecimal = (n: number) => (n < 10 ? n.toFixed(1) : String(Math.round(n)));

interface Log {
  sessions: SessionRecord[];
  reviews: ReviewLogEntry[];
}

/** The stats page of Rosa's book. The rules for the numbers are in docs/stats.md. */
export function StatsPage() {
  const progress = useGameStore((s) => s.progress);
  const loadSessions = useGameStore((s) => s.loadSessions);
  const loadReviews = useGameStore((s) => s.loadReviews);
  const openZones = useGameStore((s) => s.openZones);
  const [log, setLog] = useState<Log | null>(null);
  const [now] = useState(() => new Date());
  useEffect(() => {
    void Promise.all([loadSessions(), loadReviews()]).then(([sessions, reviews]) =>
      setLog({ sessions, reviews }),
    );
  }, [loadSessions, loadReviews]);

  const wordIds = [...bookContent().words.values()]
    .filter((w) => openZones.includes(w.zone))
    .map((w) => w.id);
  const counts = wordsByState(wordIds, progress, now);
  if (!log) return null;

  const offset = now.getTimezoneOffset();
  const days = minutesByDay(log.sessions, log.reviews, offset);
  const minutes = totalMinutes(days);
  const effort = wordEffort(progress, log.reviews, minutes);
  const accuracy = overallAccuracy(log.sessions);

  return (
    <>
      <Fluency minutes={minutes} known={effort.learnt} pace={dailyPace(days, now)} now={now} />

      <ScoreHistory />

      <h3 className="book__subhead">{C.time.title}</h3>
      <TimeSpent week={lastDays(days, 7, now)} total={minutes} />
      <p className="book__strong" data-testid="days-played">
        {C.days(daysPlayed(log.sessions, offset))}
      </p>
      <p className="book__help">{C.time.help}</p>

      <h3 className="book__subhead">{C.effort.title}</h3>
      {effort.minutesPerWord === null || effort.attemptsPerWord === null ? (
        <p data-testid="word-effort">{C.effort.none}</p>
      ) : (
        <>
          <dl className="stats" data-testid="word-effort">
            <Tile label={C.effort.minutes} value={oneDecimal(effort.minutesPerWord)} />
            <Tile label={C.effort.attempts} value={oneDecimal(effort.attemptsPerWord)} />
            <Tile label={C.effort.learnt} value={number(effort.learnt)} />
          </dl>
          <p className="book__help">{C.effort.help}</p>
        </>
      )}

      <h3 className="book__subhead">{C.words}</h3>
      <div className="stats-bar" aria-hidden="true">
        {STATE_ORDER.filter((state) => counts[state] > 0).map((state) => (
          <span key={state} data-state={state} style={{ flexGrow: counts[state] }} />
        ))}
      </div>
      <dl className="stats">
        {STATE_ORDER.map((state) => (
          <Tile key={state} state={state} label={C.states[state]} value={number(counts[state])} />
        ))}
      </dl>
      <p>{C.accuracy(accuracy === null ? null : Math.round(accuracy * 100))}</p>
      <p className="book__help">{C.noStreak}</p>
    </>
  );
}

function Tile({ label, value, state }: { label: string; value: string; state?: string }) {
  return (
    <div className="stats__row" data-state={state}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function TimeSpent({ week, total }: { week: DayMinutes[]; total: number }) {
  const most = Math.max(...week.map((d) => d.minutes), 1);
  return (
    <>
      <dl className="stats stats--time" data-testid="time-spent">
        <Tile label={C.time.total} value={formatMinutes(total)} />
        <Tile
          label={C.time.week}
          value={formatMinutes(week.reduce((sum, d) => sum + d.minutes, 0))}
        />
        <Tile label={C.time.today} value={formatMinutes(week.at(-1)?.minutes ?? 0)} />
      </dl>
      <ol className="day-bars" aria-label={C.time.chart}>
        {week.map((d) => (
          <li key={d.day}>
            <span className="day-bars__plot">
              <span>{Math.round(d.minutes)}</span>
              <span
                className="day-bars__bar"
                style={{ '--share': d.minutes / most } as CSSProperties}
              />
            </span>
            <span>{formatWeekday(d.day)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function Fluency({
  minutes,
  known,
  pace,
  now,
}: {
  minutes: number;
  known: number;
  pace: number;
  now: Date;
}) {
  const F = C.fluency;
  const saved = useGameStore((s) => s.profile?.settings.fluency);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const plan: FluencySave = saved ?? { goal: DEFAULT_GOAL, minutesADay: DEFAULT_DAILY_MINUTES };
  const save = (patch: Partial<FluencySave>) =>
    void saveSettings({ fluency: { ...plan, ...patch } });

  const needs = goalNeeds(plan.goal);
  const at = (minutesADay: number) =>
    projectFluency({ goal: plan.goal, minutesDone: minutes, knownWords: known, minutesADay, now });
  const planned = at(plan.minutesADay);
  const real = at(pace);
  const here = levelByWords(known);
  const goalName = F.goals[plan.goal];

  return (
    <>
      <h3 className="book__subhead">{F.title}</h3>
      <div className="fluency" data-testid="fluency">
        <div role="status">
          {planned === null || planned.days === 0 ? (
            <p className="fluency__headline">{F.reached(goalName)}</p>
          ) : (
            <>
              <p className="fluency__headline">{F.headline(formatDays(planned.days))}</p>
              <p>{F.when(plan.goal, plan.minutesADay, formatMonth(planned.date))}</p>
              <p className="book__small">
                {real === null
                  ? F.noPace
                  : F.realPace(formatMinutes(Math.max(1, pace)), formatMonth(real.date))}
              </p>
              <p className="book__small">{planned.slowest === 'words' ? F.byWords : F.byHours}</p>
            </>
          )}
        </div>
        <Choice
          legend={F.minutes}
          name="fluency-minutes"
          options={DAILY_MINUTES.map((m) => ({ value: m, label: String(m) }))}
          value={plan.minutesADay}
          onChange={(minutesADay) => save({ minutesADay })}
        />
        <Choice
          legend={F.goal}
          name="fluency-goal"
          options={GOALS.map((g) => ({ value: g, label: F.goals[g] }))}
          value={plan.goal}
          onChange={(goal) => save({ goal })}
        />
        <Meter
          label={F.wordsMeter}
          value={known}
          max={needs.words}
          text={F.of(number(known), number(needs.words))}
        />
        <Meter
          label={F.hoursMeter}
          value={minutes}
          max={needs.minutes}
          text={F.of(formatMinutes(minutes), formatMinutes(needs.minutes))}
        />
      </div>

      <h3 className="book__subhead">{F.levels}</h3>
      <table className="level-table" data-testid="levels">
        <thead>
          <tr>
            <th scope="col">{F.level}</th>
            <th scope="col">{F.words}</th>
            <th scope="col">{F.hours}</th>
          </tr>
        </thead>
        <tbody>
          {LEVELS.map((level, i) => (
            <tr key={level.id} aria-current={level.id === here ? 'true' : undefined}>
              <th scope="row">
                {level.id}
                {level.id === here && <span className="level-table__here">{F.here}</span>}
              </th>
              <td>
                {level.words === 0
                  ? F.upTo(number(LEVELS[i + 1]?.words ?? 0))
                  : F.from(number(level.words))}
              </td>
              <td>
                {number(level.hours[0])}–{number(level.hours[1])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="book__help">{F.note}</p>
    </>
  );
}

function Choice<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="fluency__choice" data-name={name}>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input
            type="radio"
            name={name}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

function Meter({
  label,
  value,
  max,
  text,
}: {
  label: string;
  value: number;
  max: number;
  text: string;
}) {
  return (
    <div className="fluency__meter">
      <div>
        <span>{label}</span>
        <span>{text}</span>
      </div>
      <progress aria-label={label} value={Math.min(value, max)} max={max} aria-valuetext={text} />
    </div>
  );
}
