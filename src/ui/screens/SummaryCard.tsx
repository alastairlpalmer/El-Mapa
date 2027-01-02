import { useEffect, useRef, type CSSProperties } from 'react';
import type { QuestAction, SummaryView, WordCardView } from '@/engine/questRunner';
import { KeepsakeRow } from '@/player/KeepsakeRow';
import { XpGained } from '@/progress/XpGained';
import { RoundScore } from '@/score/RoundScore';
import { assetUrl } from '@/ui/asset';
import { playSpanish } from '@/ui/audio';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import { useGameStore } from '@/store/gameStore';
import { chapterOf } from '@/ui/chapter';
import { bookContent, placeOfQuest, questTitle } from '@/ui/contentLookup';
import { zoneMapView } from '@/engine/zoneMap';
import { RegionPieces } from '@/ui/screens/BookMap';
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

const MOTES = 14;

/** Gold dust that rises behind the card. Decoration only. */
function Motes() {
  return (
    <span className="summary__motes" aria-hidden="true">
      {Array.from({ length: MOTES }, (_, i) => (
        <span key={i} style={{ '--mote': i } as CSSProperties} />
      ))}
    </span>
  );
}

/** The painting of the region, with the pieces that the player has now. */
function NewPiece({ questId }: { questId: string }) {
  const questProgress = useGameStore((s) => s.questProgress);
  const zone = bookContent().zones.find((z) => z.quests.some((q) => q.id === questId));
  if (!zone) return null;
  const { earned, total } = zoneMapView(zone, questProgress).pieces;
  return <RegionPieces zone={zone.zone} earned={earned} total={total} />;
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

  const questId = view.questId;
  const nextQuestId = useGameStore((s) => s.nextQuestId);
  const startQuest = useGameStore((s) => s.startQuest);
  const story = chapterOf(questId);
  const next =
    story?.kind === 'chapter' && nextQuestId && nextQuestId !== questId
      ? questTitle(nextQuestId)
      : null;
  const seal = view.noMistakes && story !== null;

  return (
    <>
      <Motes />
      <section className="summary" data-seal={seal || undefined} aria-labelledby="summary-title">
        <h1 id="summary-title" ref={titleRef} tabIndex={-1} className="summary__title">
          {COPY.summary.title(place)}
        </h1>
        {seal && (
          <p className="summary__seal" data-testid="gold-seal">
            <span className="gold-seal" aria-hidden="true">
              <Icon name="star" />
            </span>
            {COPY.summary.seal}
          </p>
        )}
        <ul className="summary__rows">
          <RoundScore questId={questId} />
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
              <NewPiece questId={questId} />
            </li>
          )}
        </ul>
        <p className="summary__closing">{view.en}</p>
        {local && <p className="muted">{COPY.summary.saveLocal}</p>}
        <div className="summary__actions">
          <button
            type="button"
            className="button summary__done"
            onClick={() => dispatch({ type: 'continue' })}
          >
            {COPY.summary.done}
          </button>
          {next && nextQuestId && (
            <button
              type="button"
              className="button button--quiet summary__next"
              onClick={() => {
                dispatch({ type: 'continue' });
                void startQuest(nextQuestId);
              }}
            >
              <span>
                {COPY.summary.next('')}
                <span lang="es">{next.es}</span>
              </span>
              <Icon name="arrow" />
            </button>
          )}
        </div>
      </section>
    </>
  );
}
