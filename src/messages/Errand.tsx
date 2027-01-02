import { useEffect, useReducer, useRef, useState } from 'react';
import type { Message, MessagesFile } from '@/content';
import { MESSAGES_COPY as C } from '@/messages/messagesCopy';
import { homeOf } from '@/messages/messagesData';
import {
  choices,
  currentMessage,
  inBag,
  runReducer,
  STAMPS,
  stampsOf,
  type Run,
  type RunAction,
} from '@/messages/run';
import { SayIt } from '@/messages/SayIt';
import { useModeStore } from '@/modes/modeStore';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Dock } from '@/ui/components/Dock';
import { Portrait } from '@/ui/components/Portrait';
import { characterName } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { portraitFaces } from '@/ui/portraits';
import { playSound } from '@/ui/sfx';

/** Time for the walk to the next place before a voice starts, in ms. */
const WALK_MS = 700;

interface Props {
  first: Run;
  file: MessagesFile;
  onEnd: (run: Run) => void;
  onLeave: () => void;
}

/** One round: collect the messages, walk to each person, and say them. */
export function Errand({ first, file, onEnd, onLeave }: Props) {
  const [run, dispatch] = useReducer(runReducer, first);
  const [startedAt] = useState(() => new Date().toISOString());
  const hasVoice = useGameStore((s) => s.hasVoice);
  const recordPractice = useGameStore((s) => s.recordPractice);
  const goTo = useModeStore((s) => s.goTo);
  const message = currentMessage(run);
  const person = message ? (run.phase === 'collect' ? message.from : message.to) : null;

  useEffect(() => {
    if (person) goTo(homeOf(file, person), person);
  }, [person, file, goTo]);
  useEffect(() => () => stopSpanish(), []);

  // The person says the message when the player arrives.
  const given = run.phase === 'collect' ? message : null;
  useEffect(() => {
    if (!given) return;
    const timer = window.setTimeout(
      () => void playSpanish({ speak: given.es, speaker: given.from }),
      WALK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [given]);

  // The person who gets the message says thank you.
  const thanked = run.part === 'done' && run.phase === 'deliver' ? person : null;
  useEffect(() => {
    if (!thanked) return;
    playSound('correct');
    const timer = window.setTimeout(
      () => void playSpanish({ speak: file.thanks.es, speaker: thanked }),
      WALK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [thanked, file]);

  const ended = useRef(false);
  useEffect(() => {
    if (run.phase !== 'end' || ended.current) return;
    ended.current = true;
    const said = run.results.filter((r) => r.result !== 'shown').length;
    recordPractice({
      kind: 'speak',
      startedAt,
      words: run.results.length,
      accuracy: said / run.results.length,
    });
    onEnd(run);
  }, [run, startedAt, recordPractice, onEnd]);

  if (!message || !person) return null;
  return (
    <div
      className="errand"
      data-testid="errand"
      data-phase={run.phase}
      data-part={run.part}
      data-message={message.id}
    >
      <header className="errand__bar">
        <button type="button" className="icon-button" aria-label={C.leave} onClick={onLeave}>
          <Icon name="close" />
        </button>
        <ul className="errand__bag" aria-label={C.bag}>
          {run.bag.map((m) => {
            const mine = inBag(run).some((x) => x.id === m.id);
            const gone = run.results.some((r) => r.id === m.id);
            return (
              <li key={m.id} data-state={gone ? 'given' : mine ? 'carried' : 'empty'}>
                {(mine || gone) && <Face who={m.from} />}
                {gone && <Icon name="check" />}
                {(mine || gone) && <span className="visually-hidden">{characterName(m.from)}</span>}
              </li>
            );
          })}
        </ul>
        <p className="errand__stamps" data-testid="errand-stamps">
          <Icon name="message" /> {stampsOf(run)}
          <span className="errand__unit">{C.unit(stampsOf(run))}</span>
        </p>
      </header>
      <Dock label={C.task} className="errand__dock">
        <div className="errand__who">
          <Portrait speaker={person} mood={run.part === 'done' ? 'happy' : null} />
          <div className="errand__body" key={`${run.phase}:${message.id}:${run.part}`}>
            <p className="errand__name">
              {characterName(person)}
              <span className="muted">{C.of(run.at + 1, run.bag.length)}</span>
            </p>
            {run.phase === 'collect' && (
              <Collect
                message={message}
                hasVoice={hasVoice}
                last={run.at === run.bag.length - 1}
                dispatch={dispatch}
              />
            )}
            {run.phase === 'deliver' && run.part === 'pick' && (
              <Pick run={run} message={message} hasVoice={hasVoice} dispatch={dispatch} />
            )}
            {run.phase === 'deliver' && run.part === 'say' && (
              <SayIt
                run={run}
                message={message}
                file={file}
                hasVoice={hasVoice}
                dispatch={dispatch}
              />
            )}
            {run.phase === 'deliver' && run.part === 'done' && (
              <Done run={run} message={message} file={file} dispatch={dispatch} />
            )}
          </div>
        </div>
      </Dock>
    </div>
  );
}

/** A small face. A person with no picture has their first letter. */
function Face({ who }: { who: string }) {
  return portraitFaces(who) ? (
    <Portrait speaker={who} />
  ) : (
    <span className="errand__letter" aria-hidden="true">
      {characterName(who).charAt(0)}
    </span>
  );
}

type Dispatch = (action: RunAction) => void;

function Collect({
  message,
  hasVoice,
  last,
  dispatch,
}: {
  message: Message;
  hasVoice: boolean;
  last: boolean;
  dispatch: Dispatch;
}) {
  const [shown, setShown] = useState(!hasVoice);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => nextRef.current?.focus({ preventScroll: true }), []);
  return (
    <div className="errand__task">
      <p className="errand__line">
        {C.gives(characterName(message.from), characterName(message.to))}
      </p>
      <div className="errand__row">
        <AudioButtons sound={{ speak: message.es, speaker: message.from }} />
        {!shown && (
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => setShown(true)}
          >
            {C.words}
          </button>
        )}
      </div>
      {shown && <Sentence es={message.es} en={message.en} />}
      <button
        ref={nextRef}
        type="button"
        className="button dock__primary"
        onClick={() => {
          stopSpanish();
          playSound('paper');
          dispatch({ type: 'continue' });
        }}
      >
        {last ? C.walk : C.take} <Icon name="arrow" />
      </button>
    </div>
  );
}

function Pick({
  run,
  message,
  hasVoice,
  dispatch,
}: {
  run: Run;
  message: Message;
  hasVoice: boolean;
  dispatch: Dispatch;
}) {
  const wrong = run.bag.find((m) => m.id === run.wrongPicks.at(-1));
  return (
    <div className="errand__task">
      <p className="errand__line">{C.waits(characterName(message.to))}</p>
      <p className="errand__meaning">{message.en}</p>
      <ul className="errand__cards" aria-label={C.whose}>
        {choices(run).map((m) => {
          const from = characterName(m.from);
          const out = run.wrongPicks.includes(m.id);
          return (
            <li key={m.id} className="errand__card" data-out={out || undefined}>
              <button
                type="button"
                className="errand__pick"
                data-pick={m.id}
                disabled={out}
                onClick={() => {
                  if (m.id === message.id) playSound('paper');
                  else {
                    playSound('not_yet');
                    void playSpanish({ speak: m.es, speaker: m.from });
                  }
                  dispatch({ type: 'pick', id: m.id });
                }}
              >
                <Face who={m.from} />
                <span>
                  {C.give(from)}
                  {!hasVoice && <small lang="es">{m.es}</small>}
                </span>
              </button>
              {hasVoice && (
                <AudioButtons
                  sound={{ speak: m.es, speaker: m.from }}
                  size="small"
                  labelSuffix={from}
                />
              )}
            </li>
          );
        })}
      </ul>
      <p role="status" className="errand__note">
        {wrong && (
          <>
            {C.notThis(characterName(wrong.from))} “{wrong.en}”
          </>
        )}
      </p>
    </div>
  );
}

function Done({
  run,
  message,
  file,
  dispatch,
}: {
  run: Run;
  message: Message;
  file: MessagesFile;
  dispatch: Dispatch;
}) {
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => nextRef.current?.focus({ preventScroll: true }), []);
  const result = run.results.at(-1)?.result ?? 'shown';
  return (
    <div className="errand__task" data-result={result}>
      <p className="errand__result" role="status">
        <span className="errand__plus">{C.plus(STAMPS[result])}</span> {C.results[result]}
      </p>
      <div className="errand__row">
        <AudioButtons sound={{ speak: message.es, speaker: message.from }} />
        <Sentence es={message.es} en={message.en} />
      </div>
      <p className="errand__thanks">
        <span lang="es">{file.thanks.es}</span> <small>{file.thanks.en}</small>
      </p>
      <button
        ref={nextRef}
        type="button"
        className="button dock__primary"
        onClick={() => dispatch({ type: 'continue' })}
      >
        {run.at === run.route.length - 1 ? C.last : C.goOn} <Icon name="arrow" />
      </button>
    </div>
  );
}

function Sentence({ es, en }: { es: string; en: string }) {
  return (
    <p className="errand__sentence">
      <span lang="es">{es}</span>
      <small>{en}</small>
    </p>
  );
}
