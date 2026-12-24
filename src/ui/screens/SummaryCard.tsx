import { useEffect, useRef } from 'react';
import type { QuestAction, SummaryView, WordCardView } from '@/engine/questRunner';
import { KeepsakeRow } from '@/player/KeepsakeRow';
import { XpGained } from '@/progress/XpGained';
import { assetUrl } from '@/ui/asset';
import { playSpanish } from '@/ui/audio';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import { useGameStore } from '@/store/gameStore';
import { placeOfQuest } from '@/ui/contentLookup';
import { useAuthStore } from '@/store/authStore';

const CHIPS_IN_VIEW = 6;

/** The picture of the word and the word. The picture helps the memory. */
function ChipBody({ word }: { word: WordCardView }) {
  return (
    <>
      {word.image && <img className="chip__picture" src={assetUrl(word.image)} alt="" />}
      {word.es}
    </>
  );
}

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
  const place = placeOfQuest(useGameStore((s) => s.questId) ?? '');
  const onMap = view.rewards.some((r) => r.kind === 'map_piece');

  return (
    <section className="summary" aria-labelledby="summary-title">
      <h1 id="summary-title" ref={titleRef} tabIndex={-1} className="summary__title">
        {COPY.summary.title(place)}
      </h1>
      <ul className="summary__rows">
        <li className="summary__row" data-row="new">
          <Icon name="star" />
          {COPY.summary.newWords(view.newWords.length)}
          <details className="summary__words">
            <summary>
              <span className="summary__chips">
                {view.newWords.slice(0, CHIPS_IN_VIEW).map((w) => (
                  <span key={w.wordId} className="chip" lang="es">
                    <ChipBody word={w} />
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
                  <ChipBody word={w} />
                </button>
              ))}
            </span>
          </details>
        </li>
        {view.reviewedWordIds.length > 0 && (
          <li className="summary__row" data-row="reviewed">
            <Icon name="again" />
            {COPY.summary.reviewed(view.reviewedWordIds.length)}
          </li>
        )}
        <li className="summary__row" data-row="xp">
          <XpGained />
        </li>
        <KeepsakeRow />
        {onMap && (
          <li className="summary__row" data-row="map">
            <Icon name="map" />
            {COPY.summary.onMap(place)}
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
