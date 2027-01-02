import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import type { CheckResult } from '@/engine/contracts';
import { checkAnswer } from '@/services/answerChecker';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Dock } from '@/ui/components/Dock';
import { MicButton } from '@/ui/components/MicButton';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import {
  acceptedAnswers,
  cleanShare,
  currentItem,
  roundReducer,
  splitEnding,
  type Item,
  type Round,
  type RoundAction,
} from '@/workshop/round';
import { WORKSHOP_COPY as C } from '@/workshop/workshopCopy';

interface Props {
  first: Round;
  onEnd: (round: Round) => void;
  onLeave: () => void;
}

type Dispatch = (action: RoundAction) => void;

/** One round: find the rule, change the words, build the sentences. */
export function WorkshopRound({ first, onEnd, onLeave }: Props) {
  const [round, dispatch] = useReducer(roundReducer, first);
  const [startedAt] = useState(() => new Date().toISOString());
  const recordPractice = useGameStore((s) => s.recordPractice);
  const item = currentItem(round);
  const ended = useRef(false);

  useEffect(() => () => stopSpanish(), []);
  useEffect(() => {
    if (round.phase !== 'end' || ended.current) return;
    ended.current = true;
    recordPractice({
      kind: 'new',
      startedAt,
      words: round.results.length,
      accuracy: cleanShare(round),
    });
    onEnd(round);
  }, [round, startedAt, recordPractice, onEnd]);

  if (round.phase === 'end') return null;
  const title = !item ? C.findTitle : item.kind === 'word' ? C.changeTitle : C.buildTitle;
  return (
    <div
      className="workshop"
      data-testid="workshop-round"
      data-phase={round.phase}
      data-item={item?.key}
      data-done={round.done || undefined}
    >
      <header className="workshop__bar">
        <button type="button" className="icon-button" aria-label={C.leave} onClick={onLeave}>
          <Icon name="close" />
        </button>
      </header>
      <Dock label={C.task}>
        <div className="workshop__task" key={`${round.phase}:${item?.key ?? ''}`}>
          <p className="workshop__title">
            {title}
            {item && <span className="muted">{C.of(round.at + 1, round.items.length)}</span>}
          </p>
          {item ? (
            <Work round={round} item={item} dispatch={dispatch} />
          ) : (
            <Find round={round} dispatch={dispatch} />
          )}
        </div>
      </Dock>
    </div>
  );
}

/** An English word and its Spanish word, with the endings marked. */
function Pair({
  from,
  es,
  ends,
}: {
  from: string;
  es: string;
  ends: { from: string; to: string };
}) {
  const [enStart, enEnd] = splitEnding(from, ends.from);
  const [esStart, esEnd] = splitEnding(es, ends.to);
  return (
    <span className="workshop__pair">
      <span>
        {enStart}
        <mark>{enEnd}</mark>
      </span>
      <Icon name="arrow" />
      <strong lang="es">
        {esStart}
        <mark>{esEnd}</mark>
      </strong>
    </span>
  );
}

function Find({ round, dispatch }: { round: Round; dispatch: Dispatch }) {
  const { rule } = round;
  return (
    <>
      <p>{C.find}</p>
      <ul className="workshop__pairs">
        {rule.examples.map((word) => (
          <li key={word.slug}>
            <Pair from={word.from} es={word.es} ends={round.done ? rule : NO_ENDS} />
            <AudioButtons sound={{ speak: word.es }} size="small" labelSuffix={word.es} />
          </li>
        ))}
      </ul>
      {round.done ? (
        <>
          <p className="workshop__good" role="status">
            {C.found}
          </p>
          <p className="workshop-rule">
            {rule.from} <Icon name="arrow" /> <span lang="es">{rule.to}</span>
          </p>
          <p>{rule.tip}</p>
          <Next label={C.start} dispatch={dispatch} />
        </>
      ) : (
        <>
          <p>{C.becomes(rule.from)}</p>
          <div className="workshop__endings">
            {round.endings.map((ending) => (
              <button
                key={ending}
                type="button"
                className="tile"
                lang="es"
                data-ending={ending}
                disabled={round.wrongEndings.includes(ending)}
                onClick={() => {
                  playSound(ending === rule.to ? 'correct' : 'not_yet');
                  dispatch({ type: 'ending', ending });
                }}
              >
                {ending}
              </button>
            ))}
          </div>
          <p role="status" className="workshop__note">
            {round.wrongEndings.length > 0 && C.notEnding}
          </p>
        </>
      )}
    </>
  );
}

const NO_ENDS = { from: '', to: '' };

function Next({ label, dispatch }: { label: string; dispatch: Dispatch }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button
      ref={ref}
      type="button"
      className="button dock__primary workshop__next"
      onClick={() => {
        stopSpanish();
        dispatch({ type: 'continue' });
      }}
    >
      {label} <Icon name="arrow" />
    </button>
  );
}

function Work({ round, item, dispatch }: { round: Round; item: Item; dispatch: Dispatch }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [right, setRight] = useState<CheckResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const accepted = acceptedAnswers(item);
  const es = right?.expected ?? accepted[0] ?? '';
  const isWord = item.kind === 'word';

  useEffect(() => inputRef.current?.focus({ preventScroll: true }), []);
  // The player hears the answer after they try, never before.
  useEffect(() => {
    if (round.done) void playSpanish({ speak: es });
  }, [round.done, es]);

  function answer(inputs: string[], mode: 'typed' | 'speech') {
    // Accents are forgiven, as in Zone 1: the rule is the task, and the note shows the accent.
    const results = inputs.map((input) => checkAnswer(input, accepted, { mode, zone: 1 }));
    const good = results.find((r) => r.verdict === 'correct' || r.verdict === 'correct_with_note');
    const almost = results.some((r) => r.verdict === 'almost');
    playSound(good ? 'correct' : 'not_yet');
    if (good) setRight(good);
    else setNote(almost ? C.almost : C.notYet);
    dispatch({ type: 'answer', verdict: good?.verdict ?? (almost ? 'almost' : 'wrong') });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() !== '') answer([text], 'typed');
  }

  const isLast = round.at === round.items.length - 1;
  if (round.done) {
    const result = round.results.at(-1)?.result ?? 'shown';
    return (
      <div className="workshop__done" data-result={result}>
        <p className={result === 'shown' ? undefined : 'workshop__good'} role="status">
          {right?.note === 'missing_accent'
            ? C.accent
            : right?.note === 'missing_article'
              ? C.article
              : C.results[result]}
        </p>
        <div className="workshop__answer">
          {isWord ? (
            <Pair from={item.word.from} es={es} ends={item.rule} />
          ) : (
            <p className="workshop__sentence">
              <strong lang="es">{es}</strong>
              <small>{item.sentence.en}</small>
            </p>
          )}
          <AudioButtons sound={{ speak: es }} />
        </div>
        <Next label={isLast ? C.last : C.goOn} dispatch={dispatch} />
      </div>
    );
  }

  const longer = !isWord && round.items[round.at - 1]?.kind === 'sentence';
  return (
    <form className="workshop__work" onSubmit={submit}>
      <p>{isWord ? C.change : longer ? C.longer : C.build}</p>
      <p className="workshop__prompt">{isWord ? item.word.from : item.sentence.en}</p>
      {isWord && item.word.en && <p>{C.changeTo(item.word.en)}</p>}
      {!isWord && (
        <ul className="workshop__help" aria-label={C.help}>
          {item.rule.help.map((word) => (
            <li key={word.es}>
              <strong lang="es">{word.es}</strong> {word.en}
            </li>
          ))}
        </ul>
      )}
      <div>
        <input
          ref={inputRef}
          className="text-answer__input workshop__input"
          lang="es"
          aria-label={C.input}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={text}
          onChange={(event) => {
            setNote(null);
            setText(composeAccent(event.target.value) ?? event.target.value);
          }}
        />
        <AccentBar inputRef={inputRef} onInsert={setText} />
      </div>
      <p role="status" className="workshop__note">
        {note}
      </p>
      {round.helped && (
        <p className="workshop__hint">
          <Icon name="hint" />{' '}
          {isWord ? (
            C.ruleHint(item.rule.from, item.rule.to)
          ) : (
            <>
              {C.startHint} <strong lang="es">{es.split(' ').slice(0, 2).join(' ')}…</strong>
            </>
          )}
        </p>
      )}
      <div className="workshop__row">
        {round.helped ? (
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => dispatch({ type: 'show' })}
          >
            {C.show}
          </button>
        ) : (
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => dispatch({ type: 'hint' })}
          >
            <Icon name="hint" /> {C.hint}
          </button>
        )}
        <MicButton
          onHeard={(heard) => answer(heard, 'speech')}
          onNotCaught={() => setNote(C.notCaught)}
        />
        <button type="submit" className="button dock__primary" disabled={text.trim() === ''}>
          <Icon name="check" /> {C.check}
        </button>
      </div>
    </form>
  );
}
