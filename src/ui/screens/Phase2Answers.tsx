/**
 * The answer areas of the Phase 2 task types: word tiles (build_sentence),
 * coins (pay_coins) and pairs (match_pairs). They read only the view; every
 * answer goes to the quest runner through `dispatch`.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { QuestAction, TaskView } from '@/engine/questRunner';
import { joinTiles } from '@/engine/tasks';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { assetUrl } from '@/ui/asset';
import { COPY, coinImage, coinLabel, formatEuro } from '@/ui/copy';

interface AnswerProps {
  view: TaskView;
  dispatch: (action: QuestAction) => void;
}

// ---------------------------------------------------------------------------
// build_sentence
// ---------------------------------------------------------------------------

export function TilesAnswer({ view, dispatch }: AnswerProps) {
  const response = view.response.mode === 'tiles' ? view.response : null;
  const [placed, setPlaced] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const firstTileRef = useRef<HTMLButtonElement>(null);
  const done = view.phase === 'feedback';
  const resetKey = `${view.stepId}:${view.pass}:${view.phase === 'copy'}`;
  const [lastKey, setLastKey] = useState(resetKey);
  if (resetKey !== lastKey) {
    setLastKey(resetKey);
    setPlaced([]);
    setText('');
  }
  useEffect(() => {
    if (!done && !typing) firstTileRef.current?.focus({ preventScroll: true });
  }, [resetKey, done, typing]);
  useEffect(() => {
    if (typing) inputRef.current?.focus({ preventScroll: true });
  }, [typing]);

  if (!response) return null;
  const byId = new Map(response.tiles.map((tile) => [tile.id, tile]));
  const sentence = joinTiles(placed.map((tileId) => byId.get(tileId)?.text ?? ''));
  const model = response.modelTileIds;

  function check(event?: FormEvent) {
    event?.preventDefault();
    const answer = typing ? text : sentence;
    if (answer.trim() === '' || done) return;
    dispatch({ type: 'submit', text: answer });
  }

  return (
    <form className="tiles" onSubmit={check}>
      {response.en && (
        <p className="tiles__meaning">
          {COPY.dock.meaning} {response.en}
        </p>
      )}
      {model && !done && (
        <p className="tiles__model">
          {COPY.dock.copyTiles}{' '}
          <strong lang="es">{joinTiles(model.map((id) => byId.get(id)?.text ?? ''))}</strong>
        </p>
      )}
      {typing ? (
        <div className="text-answer__row">
          <input
            ref={inputRef}
            className="text-answer__input"
            type="text"
            lang="es"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={COPY.dock.answerLabel}
            readOnly={done}
            value={done && view.feedback?.answer ? view.feedback.answer : text}
            onChange={(event) => setText(composeAccent(event.target.value) ?? event.target.value)}
          />
        </div>
      ) : (
        <>
          <p
            className="tiles__sentence"
            lang="es"
            aria-live="polite"
            aria-label={COPY.dock.yourSentence}
          >
            {done && view.feedback?.answer
              ? view.feedback.answer
              : sentence || <span className="tiles__empty">{COPY.dock.emptySentence}</span>}
          </p>
          <div className="tiles__bank" role="group" aria-label={COPY.dock.tiles}>
            {response.tiles.map((tile, index) => {
              const used = placed.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  ref={index === 0 ? firstTileRef : undefined}
                  type="button"
                  className="tile"
                  lang="es"
                  data-tile-id={tile.id}
                  data-used={used ? 'true' : undefined}
                  aria-disabled={used || done ? 'true' : undefined}
                  onClick={() => {
                    if (used || done) return;
                    setPlaced([...placed, tile.id]);
                  }}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </>
      )}
      {!done && (
        <div className="tiles__actions">
          {!typing && (
            <>
              <button
                type="button"
                className="button button--quiet button--small"
                disabled={placed.length === 0}
                onClick={() => setPlaced(placed.slice(0, -1))}
              >
                {COPY.dock.undo}
              </button>
              <button
                type="button"
                className="button button--quiet button--small"
                disabled={placed.length === 0}
                onClick={() => setPlaced([])}
              >
                {COPY.dock.clear}
              </button>
            </>
          )}
          <button
            type="button"
            className="button button--quiet button--small"
            aria-pressed={typing}
            onClick={() => setTyping(!typing)}
          >
            {COPY.dock.typeInstead}
          </button>
          <button
            type="submit"
            className="button"
            disabled={(typing ? text : sentence).trim() === ''}
          >
            {COPY.dock.check}
          </button>
        </div>
      )}
      {typing && !done && <AccentBar inputRef={inputRef} onInsert={setText} />}
    </form>
  );
}

// ---------------------------------------------------------------------------
// pay_coins
// ---------------------------------------------------------------------------

/** One button per coin value, with the wallet indexes not on the counter yet. */
function walletGroups(wallet: number[], onCounter: number[]): { cents: number; free: number[] }[] {
  const groups = new Map<number, number[]>();
  wallet.forEach((cents, index) => {
    const free = groups.get(cents) ?? [];
    if (!onCounter.includes(index)) free.push(index);
    groups.set(cents, free);
  });
  return [...groups].map(([cents, free]) => ({ cents, free }));
}

export function CoinsAnswer({ view, dispatch }: AnswerProps) {
  const response = view.response.mode === 'coins' ? view.response : null;
  // Indexes into the wallet: the same coin value can be there twice.
  const [onCounter, setOnCounter] = useState<number[]>([]);
  const done = view.phase === 'feedback';
  const resetKey = `${view.stepId}:${view.pass}:${view.feedback?.kind ?? ''}:${view.hint.level}`;
  const [lastKey, setLastKey] = useState(resetKey);
  if (resetKey !== lastKey) {
    setLastKey(resetKey);
    if (!done) setOnCounter([]);
  }
  if (!response) return null;
  const total = onCounter.reduce((sum, index) => sum + (response.wallet[index] ?? 0), 0);

  return (
    <div className="coins">
      {response.priceVisible && (
        <p className="coins__price">{COPY.dock.price(formatEuro(response.priceCents))}</p>
      )}
      {response.suggested && !done && (
        <p className="coins__suggested">
          {COPY.dock.coinsShown} {response.suggested.map(coinLabel).join(' + ')}
        </p>
      )}
      <div className="coins__counter" aria-live="polite">
        <span className="coins__label">{COPY.dock.counter}:</span>{' '}
        <strong>{formatEuro(total)}</strong>
        <div className="coins__row">
          {onCounter.map((index) => {
            const cents = response.wallet[index] ?? 0;
            return (
              <button
                key={index}
                type="button"
                className="coin coin--counter"
                aria-label={`${COPY.dock.takeBack}: ${coinLabel(cents)}`}
                disabled={done}
                onClick={() => setOnCounter(onCounter.filter((i) => i !== index))}
              >
                <img src={assetUrl(coinImage(cents))} alt="" />
                <span className="coin__label">{coinLabel(cents)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="coins__wallet" role="group" aria-label={COPY.dock.wallet}>
        {walletGroups(response.wallet, onCounter).map(({ cents, free }) => (
          <button
            key={cents}
            type="button"
            className="coin"
            data-cents={cents}
            disabled={done || free.length === 0}
            onClick={() => {
              const index = free[0];
              if (index !== undefined) setOnCounter([...onCounter, index]);
            }}
          >
            <img src={assetUrl(coinImage(cents))} alt="" />
            <span className="coin__label">{coinLabel(cents)}</span>
            {free.length > 1 && (
              <span className="coin__count" aria-label={COPY.dock.coinCount(free.length)}>
                ×{free.length}
              </span>
            )}
          </button>
        ))}
      </div>
      {!done && (
        <div className="tiles__actions">
          <button
            type="button"
            className="button"
            disabled={onCounter.length === 0}
            onClick={() =>
              dispatch({
                type: 'pay',
                coins: onCounter.map((index) => response.wallet[index] ?? 0),
              })
            }
          >
            {COPY.dock.pay}
          </button>
        </div>
      )}
      {response.lastPaid !== null && view.feedback?.kind === 'not_yet' && (
        <p className="coins__paid">{COPY.dock.paid(formatEuro(response.lastPaid))}</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// match_pairs
// ---------------------------------------------------------------------------

export function PairsAnswer({ view, dispatch }: AnswerProps) {
  const response = view.response.mode === 'pairs' ? view.response : null;
  const [chosen, setChosen] = useState<string | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, [view.stepId, view.pass]);
  if (!response) return null;
  const done = view.phase === 'feedback';
  const wrong = response.lastWrong;
  const chosenWord = response.left.find((left) => left.wordId === chosen);

  return (
    <div className="pairs" data-match-with={response.matchWith}>
      <div className="pairs__column" role="group" aria-label={COPY.dock.pairsSpanish}>
        {response.left.map((left, index) => (
          <button
            key={left.wordId}
            ref={index === 0 ? firstRef : undefined}
            type="button"
            className="pair"
            lang="es"
            data-word-id={left.wordId}
            data-side="es"
            data-matched={left.matched ? 'true' : undefined}
            data-wrong={wrong?.wordId === left.wordId ? 'true' : undefined}
            aria-pressed={chosen === left.wordId}
            aria-disabled={left.matched || done ? 'true' : undefined}
            onClick={() => {
              if (left.matched || done) return;
              setChosen(chosen === left.wordId ? null : left.wordId);
            }}
          >
            {left.es}
            {left.matched && <span className="visually-hidden">, {COPY.dock.pairsMatched}</span>}
          </button>
        ))}
      </div>
      <div className="pairs__column" role="group" aria-label={COPY.dock.pairsPartner}>
        {response.right.map((right) => (
          <span key={right.wordId} className="pairs__partner">
            <button
              type="button"
              className="pair"
              data-word-id={right.wordId}
              data-side="partner"
              data-matched={right.matched ? 'true' : undefined}
              data-wrong={wrong?.withWordId === right.wordId ? 'true' : undefined}
              aria-disabled={right.matched || done || chosen === null ? 'true' : undefined}
              onClick={() => {
                if (right.matched || done || chosen === null) return;
                dispatch({ type: 'match', wordId: chosen, withWordId: right.wordId });
                setChosen(null);
              }}
            >
              {response.matchWith === 'image' && right.image ? (
                <img src={assetUrl(right.image)} alt={right.en} />
              ) : response.matchWith === 'audio' ? (
                <span aria-hidden="true">♪</span>
              ) : (
                right.en
              )}
              {right.matched && <span className="visually-hidden">, {COPY.dock.pairsMatched}</span>}
            </button>
            {response.matchWith === 'audio' && (
              <AudioButtons sound={{ speak: right.speak }} size="small" labelSuffix="" />
            )}
          </span>
        ))}
      </div>
      {chosenWord && (
        <p className="visually-hidden" role="status">
          {COPY.dock.pairsChoose(chosenWord.es)}
        </p>
      )}
    </div>
  );
}
