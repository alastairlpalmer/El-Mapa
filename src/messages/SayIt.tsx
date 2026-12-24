import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Message, MessagesFile } from '@/content';
import { joinTiles } from '@/engine/tasks';
import { MESSAGES_COPY as C } from '@/messages/messagesCopy';
import { rightStart, tilesFor, zoneOfMessage, type Run, type RunAction } from '@/messages/run';
import { checkAnswer } from '@/services/answerChecker';
import { playSpanish } from '@/ui/audio';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { MicButton } from '@/ui/components/MicButton';
import { characterName } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';

interface Props {
  run: Run;
  message: Message;
  file: MessagesFile;
  hasVoice: boolean;
  dispatch: (action: RunAction) => void;
}

/** The player says the message: with word tiles, or from memory. The microphone works for both. */
export function SayIt({ run, message, file, hasVoice, dispatch }: Props) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const [tiles] = useState(() => tilesFor(run, message, file.names));
  const accepted = [message.es, ...(message.also ?? [])];
  const sentence = joinTiles(placed.map((id) => tiles.find((t) => t.id === id)?.text ?? ''));
  const { memory } = run;

  useEffect(() => {
    (memory ? inputRef : firstRef).current?.focus({ preventScroll: true });
  }, [memory]);

  function answer(inputs: string[], mode: 'typed' | 'speech') {
    const results = inputs.map((t) =>
      checkAnswer(t, accepted, { mode, zone: zoneOfMessage(message) }),
    );
    const good = results.find((r) => r.verdict === 'correct' || r.verdict === 'correct_with_note');
    const almost = results.some((r) => r.verdict === 'almost');
    if (!good) {
      playSound('not_yet');
      const start = Math.max(...inputs.map((t) => rightStart(t, accepted)));
      setNote(almost ? C.almost : start > 0 ? C.right(start) : C.notYet);
    }
    dispatch({ type: 'say', verdict: good?.verdict ?? (almost ? 'almost' : 'wrong') });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const said = memory ? text : sentence;
    if (said.trim() !== '') answer([said], 'typed');
  }

  const to = characterName(message.to);
  return (
    <form className="errand__task" onSubmit={submit}>
      <p className="errand__line">{memory ? C.sayMemory(to) : C.say(to)}</p>
      <p className="errand__meaning">{message.en}</p>
      {memory ? (
        <div>
          <input
            ref={inputRef}
            className="text-answer__input errand__input"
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
      ) : (
        <div className="tiles">
          <p className="tiles__sentence" lang="es" aria-live="polite" aria-label={C.input}>
            {sentence || <span className="tiles__empty">{C.empty}</span>}
          </p>
          <div className="tiles__bank" role="group" aria-label={C.empty}>
            {tiles.map((tile, i) => {
              const used = placed.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  className="tile"
                  lang="es"
                  data-used={used || undefined}
                  aria-disabled={used || undefined}
                  onClick={() => {
                    if (used) return;
                    setNote(null);
                    setPlaced([...placed, tile.id]);
                  }}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <p role="status" className="errand__note">
        {note}
      </p>
      <div className="errand__row">
        {!memory && (
          <>
            <button
              type="button"
              className="button button--quiet button--small"
              disabled={placed.length === 0}
              onClick={() => setPlaced(placed.slice(0, -1))}
            >
              {C.undo}
            </button>
            <button
              type="button"
              className="button button--quiet button--small"
              disabled={placed.length === 0}
              onClick={() => setPlaced([])}
            >
              {C.clear}
            </button>
          </>
        )}
        {memory && (
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => dispatch({ type: 'tiles' })}
          >
            {C.tiles}
          </button>
        )}
        {hasVoice && (
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => {
              dispatch({ type: 'listen' });
              void playSpanish({ speak: message.es, speaker: message.from });
            }}
          >
            <Icon name="play" /> {C.again}
          </button>
        )}
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => dispatch({ type: 'show' })}
        >
          <Icon name="hint" /> {C.show}
        </button>
      </div>
      <div className="errand__row errand__row--end">
        <MicButton
          onHeard={(heard) => answer(heard, 'speech')}
          onNotCaught={() => setNote(C.notCaught)}
        />
        <button
          type="submit"
          className="button dock__primary"
          disabled={(memory ? text : sentence).trim() === ''}
        >
          <Icon name="check" /> {C.tell}
        </button>
      </div>
    </form>
  );
}
