import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { SCORE_COPY as C } from '@/score/scoreCopy';
import '@/score/score.css';

export interface Series {
  name: string;
  /** Which colour of score.css. */
  tone: 'score' | 'accuracy' | 'speed';
  values: readonly number[];
}

const TICKS = [1, 0.5, 0];

/**
 * A line for each series, one point for each round, oldest first. All series share one
 * scale, from 0 to `max`. The pointer or the arrow keys show the numbers of one round.
 */
export function LineChart({
  title,
  series,
  max,
  format,
  labels,
}: {
  title: string;
  series: readonly Series[];
  max: number;
  format: (value: number) => string;
  /** The name of each round: its date. */
  labels: readonly string[];
}) {
  const [at, setAt] = useState<number | null>(null);
  const count = labels.length;
  const last = count - 1;
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100);
  const y = (value: number) => 100 - (value / max) * 100;
  const shown = at === null ? null : Math.min(at, last);

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = box.width === 0 ? 0 : (event.clientX - box.left) / box.width;
    setAt(Math.min(last, Math.max(0, Math.round(share * last))));
  };
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (step === 0) return;
    event.preventDefault();
    setAt(Math.min(last, Math.max(0, (shown ?? last) + step)));
  };
  const read = (i: number) =>
    `${labels[i]}: ${series.map((s) => `${s.name} ${format(s.values[i] ?? 0)}`).join(', ')}`;
  const spot = (i: number, value: number) =>
    ({ '--x': `${x(i)}%`, '--y': `${y(value)}%` }) as CSSProperties;

  return (
    <figure className="line-chart">
      <figcaption>
        <span>{title}</span>
        {series.length > 1 && (
          <span className="line-chart__legend">
            {series.map((s) => (
              <span key={s.name} data-tone={s.tone}>
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="line-chart__body">
        <div className="line-chart__ticks" aria-hidden="true">
          {TICKS.map((t) => (
            <span key={t}>{format(t * max)}</span>
          ))}
        </div>
        <div
          className="line-chart__plot"
          role="group"
          tabIndex={0}
          aria-label={`${title}. ${read(last)}. ${C.chartHelp}`}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setAt(null)}
          onKeyDown={onKey}
          onBlur={() => setAt(null)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {series.map((s) => (
              <polyline
                key={s.name}
                data-tone={s.tone}
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
              />
            ))}
          </svg>
          {shown !== null && <span className="line-chart__cross" style={spot(shown, 0)} />}
          {series.map((s) => (
            <span
              key={s.name}
              className="line-chart__dot"
              data-tone={s.tone}
              style={spot(shown ?? last, s.values[shown ?? last] ?? 0)}
            />
          ))}
          {shown !== null && (
            <div
              className="line-chart__tip"
              role="status"
              data-side={x(shown) > 50 ? 'left' : 'right'}
              style={spot(shown, 0)}
            >
              <span>{labels[shown]}</span>
              {series.map((s) => (
                <span key={s.name} data-tone={s.tone}>
                  <strong>{format(s.values[shown] ?? 0)}</strong> {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="line-chart__ends" aria-hidden="true">
          <span>{last > 0 ? labels[0] : ''}</span>
          <span>{labels[last]}</span>
        </div>
      </div>
    </figure>
  );
}
