import { useEffect, useRef } from 'react';
import type { QuestAction, SummaryView } from '@/engine/questRunner';
import { playSpanish } from '@/ui/audio';
import { COPY } from '@/ui/copy';
import { useAuthStore } from '@/store/authStore';

const CHIPS_IN_VIEW = 6;

/** The session summary: kind proof of progress, then a clean stop (screens.md S8). */
export function SummaryCard({
  view,
  dispatch,
}: {
  view: SummaryView;
  dispatch: (a: QuestAction) => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const local = useAuthStore((s) => s.status !== 'signedIn');
  useEffect(() => titleRef.current?.focus(), []);
  const onMap = view.rewards.some((r) => r.kind === 'map_piece');

  return (
    <section className="summary" aria-labelledby="summary-title">
      <h1 id="summary-title" ref={titleRef} tabIndex={-1} className="summary__title">
        {COPY.summary.title}
      </h1>
      <ul className="summary__rows">
        <li className="summary__row" data-row="new">
          <span aria-hidden="true">✦ </span>
          {COPY.summary.newWords(view.newWords.length)}
          <details className="summary__words">
            <summary>
              <span className="summary__chips">
                {view.newWords.slice(0, CHIPS_IN_VIEW).map((w) => (
                  <span key={w.wordId} className="chip" lang="es">
                    {w.es}
                  </span>
                ))}
                {view.newWords.length > CHIPS_IN_VIEW && (
                  <span className="chip chip--more">+{view.newWords.length - CHIPS_IN_VIEW}</span>
                )}
              </span>
            </summary>
            <span className="summary__chips">
              {view.newWords.map((w) => (
                <button
                  key={w.wordId}
                  type="button"
                  className="chip"
                  lang="es"
                  onClick={() => void playSpanish(w)}
                >
                  {w.es}
                </button>
              ))}
            </span>
          </details>
        </li>
        <li className="summary__row" data-row="reviewed">
          <span aria-hidden="true">↻ </span>
          {COPY.summary.reviewed(view.reviewedWordIds.length)}
        </li>
        {onMap && (
          <li className="summary__row" data-row="map">
            <span aria-hidden="true">▣ </span>
            {COPY.summary.onMap}
          </li>
        )}
      </ul>
      <p className="summary__closing">{view.en}</p>
      <button
        type="button"
        className="button summary__done"
        onClick={() => dispatch({ type: 'continue' })}
      >
        {COPY.summary.done}
      </button>
      {local && <p className="muted">{COPY.summary.saveLocal}</p>}
    </section>
  );
}
