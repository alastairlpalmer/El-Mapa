import { useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  LetterStepView,
  LineStepView,
  NarrationView,
  NoteView,
  QuestAction,
  SettingView,
  UnsupportedView,
} from '@/engine/questRunner';
import { PLAYER_NAME_MAX } from '@/engine/questRunner';
import { assetUrl } from '@/ui/asset';
import { regionPicture } from '@/ui/bookArt';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { PromptRow } from '@/ui/components/PromptRow';
import { WordCard } from '@/ui/components/WordCard';
import { COPY } from '@/ui/copy';

type Dispatch = (action: QuestAction) => void;

function ContinueButton({
  dispatch,
  label = COPY.dock.continue,
}: {
  dispatch: Dispatch;
  label?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button
      ref={ref}
      type="button"
      className="button dock__primary"
      onClick={() => dispatch({ type: 'continue' })}
    >
      {label}
    </button>
  );
}

/** The ticket card: the first-run questions (screens.md S2a-2). */
export function TicketCard({ view, dispatch }: { view: SettingView; dispatch: Dispatch }) {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (view.setting === 'playerName') inputRef.current?.focus();
    else firstRef.current?.focus();
  }, [view.setting]);
  const max = Math.min(view.maxLength, PLAYER_NAME_MAX);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim() === '') return;
    dispatch({ type: 'answer_setting', setting: 'playerName', value: name.trim() });
  }

  return (
    <section className="ticket" aria-labelledby="ticket-question">
      <p className="ticket__label">{COPY.ticket.label}</p>
      <h2 id="ticket-question" className="ticket__question">
        {view.question}
      </h2>
      {view.setting === 'playerName' ? (
        <form onSubmit={submit}>
          <input
            ref={inputRef}
            className="ticket__input"
            type="text"
            autoComplete="given-name"
            aria-labelledby="ticket-question"
            maxLength={max}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <p className="muted">
            {name.trim() === '' ? COPY.ticket.nameEmpty : COPY.ticket.nameHelp}
          </p>
          <button type="submit" className="button ticket__go" disabled={name.trim() === ''}>
            {COPY.ticket.nameButton}
          </button>
        </form>
      ) : (
        <>
          <div className="ticket__choices" role="radiogroup" aria-labelledby="ticket-question">
            {view.options.map((option, i) => (
              <div key={option.value} className="ticket__choice">
                <button
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  role="radio"
                  aria-checked="false"
                  className="ticket__choice-button"
                  data-value={option.value}
                  onClick={() =>
                    dispatch({
                      type: 'answer_setting',
                      setting: 'addressForm',
                      value: option.value,
                    })
                  }
                >
                  <span className="option__key" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="ticket__choice-text">
                    {option.en && <span className="ticket__choice-en">{option.en}</span>}
                    <span lang="es">{option.examples.join(' · ')}</span>
                  </span>
                </button>
                <AudioButtons sound={{ speak: option.examples.join(', ') }} size="small" />
              </div>
            ))}
          </div>
          <p className="muted">{COPY.ticket.formHelp}</p>
        </>
      )}
      {/* The place that the player travels to, in its full colours. */}
      <img
        className="ticket__picture"
        src={assetUrl(regionPicture(1))}
        alt=""
        width={1200}
        height={525}
      />
    </section>
  );
}

export function NarrationPanel({ view, dispatch }: { view: NarrationView; dispatch: Dispatch }) {
  return (
    <div className="step step--narration">
      <p className="narration">{view.en}</p>
      {view.es && (
        <p className="narration__es" lang="es">
          {view.es}
        </p>
      )}
      {view.newWords.length > 0 && (
        <div className="task__cards">
          {view.newWords.map((word) => (
            <WordCard key={word.wordId} word={word} compact />
          ))}
        </div>
      )}
      <ContinueButton dispatch={dispatch} />
    </div>
  );
}

export function LinePanel({ view, dispatch }: { view: LineStepView; dispatch: Dispatch }) {
  return (
    <div className="step step--line">
      <PromptRow
        prompt={view.line}
        boldWordIds={view.newWords.map((w) => w.wordId)}
        onLookup={(wordId) => dispatch({ type: 'lookup', wordId })}
      />
      <div className="task__support">
        {!view.line.textHidden && (
          <button
            type="button"
            className="button button--quiet button--small"
            aria-pressed={view.english.visible}
            onClick={() => dispatch({ type: 'toggle_english' })}
          >
            {view.english.visible ? COPY.dock.hideEnglish : COPY.dock.english}
          </button>
        )}
        <ContinueButton dispatch={dispatch} />
      </div>
    </div>
  );
}

export function NotePanel({ view, dispatch }: { view: NoteView; dispatch: Dispatch }) {
  return (
    <div className="step step--note">
      <p>{view.en}</p>
      <ContinueButton dispatch={dispatch} />
    </div>
  );
}

export function LetterStepPanel({ view, dispatch }: { view: LetterStepView; dispatch: Dispatch }) {
  return (
    <div className="step step--letter">
      <p className="task__instruction">{COPY.dock.touchWord}</p>
      <div className="task__support">
        <button
          type="button"
          className="button button--quiet button--small"
          aria-pressed={view.english.visible}
          onClick={() => dispatch({ type: 'toggle_english' })}
        >
          {view.english.visible ? COPY.dock.hideEnglish : COPY.dock.english}
        </button>
        <ContinueButton
          key={view.lineIndex}
          dispatch={dispatch}
          label={view.isLastLine ? COPY.dock.continue : COPY.dock.nextLine}
        />
      </div>
    </div>
  );
}

export function UnsupportedPanel({
  view,
  dispatch,
}: {
  view: UnsupportedView;
  dispatch: Dispatch;
}) {
  return (
    <div className="step step--unsupported">
      <p>{view.reason === 'missing_content' ? COPY.dock.missing : COPY.dock.later}</p>
      <ContinueButton dispatch={dispatch} />
    </div>
  );
}
