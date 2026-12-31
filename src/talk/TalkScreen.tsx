import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import type { TalkFile, TalkReply } from '@/content';
import { useGameStore } from '@/store/gameStore';
import { matchReply, talkReducer, zoneOfId, type Talk } from '@/talk/talk';
import { TALK_COPY as C } from '@/talk/talkCopy';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Dock } from '@/ui/components/Dock';
import { MicButton } from '@/ui/components/MicButton';
import { Portrait } from '@/ui/components/Portrait';
import { characterName } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';

/** Time for the walk to the person before they speak, in ms. */
const WALK_MS = 700;

interface Props {
  first: Talk;
  puzzled: TalkFile['puzzled'];
  onEnd: (talk: Talk, startedAt: string) => void;
  onLeave: () => void;
}

/** One conversation: the person, their line, and the replies. */
export function TalkScreen({ first, puzzled, onEnd, onLeave }: Props) {
  const [talk, dispatch] = useReducer(talkReducer, first);
  const [startedAt] = useState(() => new Date().toISOString());
  const hasVoice = useGameStore((s) => s.hasVoice);
  const { who } = talk.chat;
  const name = characterName(who);
  const said = talk.log.findLast((l) => l.by === 'player');
  // What the player said by tapping: they hear it before the answer of the person.
  const tapped = useRef<string | null>(null);

  const line = talk.turn.says.es;
  const turnId = talk.turn.id;
  const { ended } = talk;
  useEffect(() => {
    if (ended) return;
    let left = false;
    const mine = tapped.current;
    tapped.current = null;
    const timer = window.setTimeout(
      () => {
        void (async () => {
          if (mine) await playSpanish({ speak: mine });
          if (!left) await playSpanish({ speak: line, speaker: who });
        })();
      },
      mine === null && turnId === first.turn.id ? WALK_MS : 0,
    );
    return () => {
      left = true;
      window.clearTimeout(timer);
      stopSpanish();
    };
  }, [line, turnId, who, ended, first.turn.id]);

  const done = useRef(false);
  useEffect(() => {
    if (!ended || done.current) return;
    done.current = true;
    onEnd(talk, startedAt);
  }, [ended, talk, startedAt, onEnd]);

  function reply(chosen: TalkReply, byTap: boolean) {
    if (talk.tried.includes(chosen.es)) return;
    if (chosen.odd) {
      const answer = puzzled[talk.tried.length % puzzled.length]!;
      playSound('not_yet');
      void playSpanish({ speak: answer.es, speaker: who });
    } else {
      playSound('correct');
      if (byTap) tapped.current = chosen.es;
    }
    dispatch({ type: 'reply', reply: chosen });
  }

  const wasOdd = talk.tried.at(-1);
  const confused = wasOdd ? puzzled[(talk.tried.length - 1) % puzzled.length]! : null;
  return (
    <div
      className="talk"
      data-testid="talk"
      data-chat={talk.chat.id}
      data-turn={turnId}
      data-memory={talk.memory || undefined}
    >
      <header className="talk__bar">
        <button type="button" className="icon-button" aria-label={C.leave} onClick={onLeave}>
          <Icon name="close" />
        </button>
      </header>
      <Dock label={C.label}>
        <div className="talk__line" key={turnId}>
          <Portrait
            speaker={who}
            mood={confused ? 'puzzled' : said && talk.tried.length === 0 ? 'happy' : null}
          />
          <div className="talk__said">
            {said && (
              <p className="talk__mine">
                {C.you}: <span lang="es">{said.es}</span>
              </p>
            )}
            <Line name={name} who={who} says={talk.turn.says} hidden={talk.memory && hasVoice} />
          </div>
        </div>
        {confused && (
          <p className="talk__note" role="status">
            <strong lang="es">{confused.es}</strong> {C.odd}
          </p>
        )}
        <Replies key={`replies:${turnId}`} talk={talk} onReply={reply} dispatch={dispatch} />
      </Dock>
    </div>
  );
}

/** What the person says. The English comes only when the player asks for it. */
function Line({
  name,
  who,
  says,
  hidden,
}: {
  name: string;
  who: string;
  says: { es: string; en: string };
  hidden: boolean;
}) {
  const [words, setWords] = useState(!hidden);
  const [english, setEnglish] = useState(false);
  return (
    <div className="bubble" aria-live="polite">
      <span className="bubble__who">{name}</span>
      {words && (
        <p className="bubble__es talk__es" lang="es">
          {says.es}
        </p>
      )}
      {english && <p className="bubble__en">{says.en}</p>}
      <div className="talk__tools">
        <AudioButtons sound={{ speak: says.es, speaker: who }} />
        {!words && (
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={() => setWords(true)}
          >
            {C.words}
          </button>
        )}
        {words && !english && (
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={() => setEnglish(true)}
          >
            {C.english}
          </button>
        )}
      </div>
    </div>
  );
}

function Replies({
  talk,
  onReply,
  dispatch,
}: {
  talk: Talk;
  onReply: (reply: TalkReply, byTap: boolean) => void;
  dispatch: (action: { type: 'missed' | 'show' }) => void;
}) {
  const [typing, setTyping] = useState(talk.memory);
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const { memory, shown, replies, tried } = talk;

  useEffect(() => {
    (typing ? inputRef : firstRef).current?.focus({ preventScroll: true });
  }, [typing]);

  function answer(inputs: string[], mode: 'typed' | 'speech') {
    const match = matchReply(inputs, replies, mode, zoneOfId(talk.chat.after));
    if ('reply' in match) {
      setNote(null);
      onReply(match.reply, false);
      return;
    }
    // A word that the microphone did not catch is not a mistake.
    if (mode === 'speech') {
      setNote(C.notCaught);
      return;
    }
    playSound('not_yet');
    setNote(match.almost ? C.almost : C.missed);
    dispatch({ type: 'missed' });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() !== '') answer([text], 'typed');
  }

  return (
    <form className="talk__replies" onSubmit={submit}>
      <p className="talk__ask">{memory ? C.memory : C.choice}</p>
      {memory ? (
        <ul className="talk__meanings">
          {replies.map((r) => (
            <li key={r.es}>
              {r.en}
              {shown && <span lang="es">{r.es}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="options options--bubbles" role="group" aria-label={C.choice}>
          {replies.map((r, i) => {
            const out = tried.includes(r.es);
            return (
              <div key={r.es} className="option" data-state={out ? 'tried' : 'active'}>
                <button
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  className="option__button"
                  data-reply={i}
                  aria-disabled={out || undefined}
                  onClick={() => {
                    setNote(null);
                    onReply(r, true);
                  }}
                >
                  <span className="option__text" lang="es">
                    {r.es}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      {typing && (
        <div>
          <input
            ref={inputRef}
            className="text-answer__input talk__input"
            lang="es"
            aria-label={C.input}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            value={text}
            onChange={(event) => {
              setNote(null);
              setText(composeAccent(event.target.value) ?? event.target.value);
            }}
          />
          <AccentBar inputRef={inputRef} onInsert={setText} />
        </div>
      )}
      {note && (
        <p role="status" className="talk__note">
          {note}
        </p>
      )}
      <div className="talk__row">
        <MicButton
          onHeard={(heard) => answer(heard, 'speech')}
          onNotCaught={() => setNote(C.notCaught)}
        />
        {!typing && (
          <button
            type="button"
            className="button button--quiet"
            data-testid="talk-type"
            onClick={() => setTyping(true)}
          >
            {C.type}
          </button>
        )}
        {memory && !shown && (
          <button
            type="button"
            className="button button--quiet"
            onClick={() => {
              dispatch({ type: 'show' });
              inputRef.current?.focus({ preventScroll: true });
            }}
          >
            <Icon name="hint" /> {C.show}
          </button>
        )}
        {typing && (
          <button type="submit" className="button talk__send" disabled={text.trim() === ''}>
            {C.say} <Icon name="arrow" />
          </button>
        )}
      </div>
    </form>
  );
}
