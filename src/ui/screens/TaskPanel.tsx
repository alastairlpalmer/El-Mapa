import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { OptionView, QuestAction, TaskView } from '@/engine/questRunner';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { FeedbackBanner } from '@/ui/components/FeedbackBanner';
import { MicButton } from '@/ui/components/MicButton';
import { checkAnswer } from '@/services/answerChecker';
import { matchSpokenOption, matchTranscript } from '@/services/speech';
import { CoinsAnswer, PairsAnswer, TilesAnswer } from '@/ui/screens/Phase2Answers';
import { TeachCards } from '@/ui/screens/TeachCards';
import { PromptRow } from '@/ui/components/PromptRow';
import { WordCard } from '@/ui/components/WordCard';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { assetUrl } from '@/ui/asset';
import { COPY } from '@/ui/copy';
import { ZONE_COPY } from '@/ui/zoneCopy';
import { feedbackCue } from '@/app/feedbackCue';
import { Icon } from '@/ui/icons';

export interface TaskPanelProps {
  view: TaskView;
  dispatch: (action: QuestAction) => void;
  /** The word card that is open in the meet phase (a touch on a scene object opens it). */
  openCard: string | null;
  setOpenCard: (wordId: string | null) => void;
}

/** True when the key press comes from a text input (then letter keys are typing). */
function inInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

/** The task in the dock: prompt, instruction, response, feedback, support (task-components 1). */
export function TaskPanel({ view, dispatch, openCard, setOpenCard }: TaskPanelProps) {
  const continueRef = useRef<HTMLButtonElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const isVowelRound = view.response.mode === 'options' && view.response.options.length === 5;

  // Keys: R, S audio; H hint; T English; 1–9 options (task-components 5; layout 5.2).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey) return;
      const typing = inInput(event.target);
      if (typing && !event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 'r' || key === 's') {
        const button = document.querySelector<HTMLButtonElement>(
          `.dock .prompt [data-audio="${key === 'r' ? 'normal' : 'slow'}"]`,
        );
        button?.click();
        event.preventDefault();
      } else if (key === 'h' && view.hint.next) {
        dispatch({ type: view.hint.next === 'hint' ? 'request_hint' : 'show_answer' });
      } else if (key === 't' && view.phase !== 'meet') {
        dispatch({ type: 'toggle_english' });
      } else if (view.response.mode === 'options' && view.phase === 'answer') {
        const options = view.response.options;
        const index = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
        const byNumber = index >= 0 ? options[index] : undefined;
        const byLetter = isVowelRound ? options.find((o) => o.text?.value === key) : undefined;
        const chosen = byNumber ?? byLetter;
        if (chosen && chosen.state === 'active') dispatch({ type: 'choose', optionId: chosen.id });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, dispatch, isVowelRound]);

  // "Continue" has focus after the answer (task-components 1.6).
  useEffect(() => {
    if (view.canContinue) continueRef.current?.focus({ preventScroll: true });
  }, [view.canContinue]);

  // The foot can cover the right answer when the panel scrolls: move the answer above it.
  useEffect(() => {
    if (!view.canContinue) return;
    const foot = footRef.current;
    const dock = foot?.closest('.dock');
    const right = dock?.querySelector('.option[data-state="correct"]');
    if (!foot || !dock || !right) return;
    const covered = right.getBoundingClientRect().bottom - foot.getBoundingClientRect().top;
    const fade = parseFloat(getComputedStyle(foot, '::before').height) || 0;
    if (covered + fade > 0) dock.scrollBy({ top: covered + fade });
  }, [view.canContinue]);

  const meetCards = view.phase === 'meet' ? view.newWords : [];
  const card = meetCards.find((c) => c.wordId === openCard) ?? null;
  const allMet = meetCards.length > 0 && meetCards.every((c) => c.met);

  let instruction = view.instruction;
  const teach = view.phase === 'meet' && view.taskType !== 'name_object';
  if (teach) {
    instruction = COPY.dock.newWords(meetCards.length);
  } else if (view.taskType === 'name_object') {
    if (view.phase === 'meet') {
      instruction = view.objects.length > 1 ? COPY.dock.meetObjects : COPY.dock.meetObject;
    } else if (view.objects.length > 1) {
      instruction = COPY.dock.nameObjects;
    }
  }

  return (
    <div
      className="task"
      data-task-type={view.taskType}
      data-phase={view.phase}
      data-step={view.stepId}
    >
      {view.prompt && view.phase !== 'meet' && (
        <PromptRow
          prompt={view.prompt}
          boldWordIds={view.newWords.map((w) => w.wordId)}
          onLookup={(wordId) => dispatch({ type: 'lookup', wordId })}
          mood={feedbackCue(view)?.mood}
        />
      )}
      {instruction && (
        <InstructionLine
          key={view.stepId}
          text={instruction}
          english={instruction === view.instruction ? view.instructionEn : null}
          lang={instruction === view.instruction ? view.instructionLang : 'en'}
        />
      )}

      {teach && <TeachCards words={meetCards} onDone={() => dispatch({ type: 'continue' })} />}
      {view.phase === 'meet' && !teach && (
        <MeetPhase
          cards={meetCards}
          card={card}
          allMet={allMet}
          onOpen={(wordId) => {
            setOpenCard(wordId);
            if (!meetCards.find((c) => c.wordId === wordId)?.met)
              dispatch({ type: 'meet_word', wordId });
          }}
          onClose={() => {
            setOpenCard(null);
            const left = meetCards.filter((c) => !c.met && c.wordId !== openCard);
            if (left.length === 0) dispatch({ type: 'continue' });
          }}
        />
      )}

      {view.phase !== 'meet' && view.response.mode === 'options' && (
        <OptionList
          view={view}
          options={view.response.options}
          dispatch={dispatch}
          vowels={isVowelRound}
        />
      )}
      {view.phase !== 'meet' && view.response.mode === 'text' && (
        <TextAnswer view={view} dispatch={dispatch} />
      )}
      {!teach && view.response.mode === 'tiles' && <TilesAnswer view={view} dispatch={dispatch} />}
      {!teach && view.response.mode === 'coins' && <CoinsAnswer view={view} dispatch={dispatch} />}
      {!teach && view.response.mode === 'pairs' && <PairsAnswer view={view} dispatch={dispatch} />}

      {view.phase !== 'meet' && view.newWords.length > 0 && view.phase === 'feedback' && (
        <div className="task__cards">
          {view.newWords.map((word) => (
            <WordCard key={word.wordId} word={word} compact english="shown" />
          ))}
        </div>
      )}

      {/* The feedback and the buttons stay in view when the panel scrolls. */}
      <div ref={footRef} className="task__foot">
        {view.phase !== 'meet' && <FeedbackBanner view={view} />}
        <div className="task__support">
          {view.hint.next && (
            <button
              type="button"
              className="button button--ghost button--small"
              data-hint=""
              onClick={() =>
                dispatch({ type: view.hint.next === 'hint' ? 'request_hint' : 'show_answer' })
              }
            >
              <Icon name="hint" />
              {view.hint.next === 'hint' ? COPY.dock.hint : COPY.dock.showAnswer}
            </button>
          )}
          {view.prompt && !view.prompt.textHidden && view.phase !== 'meet' && (
            <button
              type="button"
              className="button button--ghost button--small"
              aria-pressed={view.english.visible}
              onClick={() => dispatch({ type: 'toggle_english' })}
            >
              <span className="lang-mark" aria-hidden="true">
                EN
              </span>
              {view.english.visible ? COPY.dock.hideEnglish : COPY.dock.english}
            </button>
          )}
          {view.canContinue && (
            <button
              ref={continueRef}
              type="button"
              className="button task__continue"
              onClick={() => dispatch({ type: 'continue' })}
            >
              {isVowelRound ? COPY.dock.nextSound : COPY.dock.continue}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MeetPhase({
  cards,
  card,
  allMet,
  onOpen,
  onClose,
}: {
  cards: TaskView['newWords'];
  card: TaskView['newWords'][number] | null;
  allMet: boolean;
  onOpen: (wordId: string) => void;
  onClose: () => void;
}) {
  if (card) {
    return <WordCard word={card} autoPlay onDone={onClose} />;
  }
  return (
    <div className="object-picker" role="group" aria-label={COPY.dock.meetObjects}>
      {cards.map((c) => (
        <button
          key={c.wordId}
          type="button"
          className="object-chip"
          data-met={c.met ? 'true' : undefined}
          data-word-id={c.wordId}
          onClick={() => onOpen(c.wordId)}
        >
          {c.image && <img src={assetUrl(c.image)} alt="" />}
          <span className="visually-hidden">
            {c.met ? COPY.dock.objectNamed(c.es) : COPY.dock.objectNotNamed}
          </span>
        </button>
      ))}
      {allMet && <span className="visually-hidden">{COPY.dock.nameObjects}</span>}
    </div>
  );
}

function OptionList({
  view,
  options,
  dispatch,
  vowels,
}: {
  view: TaskView;
  options: OptionView[];
  dispatch: (action: QuestAction) => void;
  vowels: boolean;
}) {
  const firstRef = useRef<HTMLButtonElement>(null);
  const onlyRef = useRef<HTMLButtonElement>(null);
  const question = view.response.mode === 'options' ? view.response.question : null;
  const onlyId = view.response.mode === 'options' ? view.response.onlyOptionId : null;
  useEffect(() => {
    if (onlyId) onlyRef.current?.focus();
  }, [onlyId]);
  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, [view.stepId, view.pass]);

  const pictures = options.some((o) => o.image);
  const kind = vowels
    ? 'vowels'
    : pictures
      ? 'pictures'
      : view.taskType === 'dialogue_choice'
        ? 'bubbles'
        : 'list';
  const locked = view.phase !== 'answer';
  return (
    <>
      {question && <p className="task__question">{question.en}</p>}
      <div
        className={`options options--${kind}`}
        role="group"
        aria-label={question?.en ?? view.instruction ?? ''}
      >
        {options.map((option, i) => {
          if (option.state === 'eliminated') return null;
          const ref = i === 0 ? firstRef : option.id === onlyId ? onlyRef : undefined;
          return (
            <div key={option.id} className="option" data-state={option.state}>
              <button
                ref={option.id === onlyId ? onlyRef : ref}
                type="button"
                className="option__button"
                data-option-id={option.id}
                aria-disabled={locked || option.state !== 'active' ? 'true' : undefined}
                onClick={() => {
                  if (locked || option.state !== 'active') return;
                  dispatch({ type: 'choose', optionId: option.id });
                }}
              >
                {!vowels && (
                  <span className="option__key" aria-hidden="true">
                    {i + 1}
                  </span>
                )}
                {option.image && (
                  <img
                    className="option__image"
                    src={assetUrl(option.image)}
                    alt={option.alt ?? ''}
                  />
                )}
                {option.text && (
                  <span
                    className="option__text"
                    lang={option.text.lang === 'es' ? 'es' : undefined}
                  >
                    {option.text.value}
                  </span>
                )}
                {option.gloss && <span className="option__gloss">{option.gloss}</span>}
                {option.state === 'tried' && (
                  <span className="option__mark" aria-label="tried">
                    <Icon name="again" />
                  </span>
                )}
                {option.state === 'correct' && (
                  <span className="option__mark" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                )}
              </button>
              {option.speak && !vowels && (
                <AudioButtons
                  sound={{ speak: option.speak }}
                  size="small"
                  labelSuffix={option.speak}
                />
              )}
            </div>
          );
        })}
      </div>
      {view.taskType === 'dialogue_choice' && view.phase === 'answer' && (
        <MicButton
          onHeard={(transcripts) => {
            const active = options.filter((o) => o.state === 'active');
            const id = matchSpokenOption(transcripts, active, checkAnswer);
            if (id) dispatch({ type: 'choose', optionId: id, mode: 'spoken' });
            else dispatch({ type: 'speech_not_caught' });
          }}
          onNotCaught={() => dispatch({ type: 'speech_not_caught' })}
        />
      )}
    </>
  );
}

function TextAnswer({
  view,
  dispatch,
}: {
  view: TaskView;
  dispatch: (action: QuestAction) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const response = view.response.mode === 'text' ? view.response : null;
  const done = view.phase === 'feedback';

  // A new object or the copy phase: clear the input and give it the focus.
  const objectId = response?.object?.objectId ?? null;
  const [lastKey, setLastKey] = useState(`${objectId}:${view.phase === 'copy'}`);
  const key = `${objectId}:${view.phase === 'copy'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setText('');
  }
  useEffect(() => {
    if (!done) inputRef.current?.focus({ preventScroll: true });
  }, [done, key]);
  // After a wrong try the text stays, selected (task-components 8).
  useEffect(() => {
    if (view.feedback && !done) inputRef.current?.select();
  }, [view.feedback, done]);

  if (!response) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() === '' || done) return;
    dispatch({ type: 'submit', text });
  }

  const model = response.model;
  // The gap is the whole answer: "write this in Spanish". The player can also say it.
  const recall = response.gap?.before === '' && response.gap.after === '';
  const hideModel = model?.hideOnInput && focused;
  const shown = done && view.feedback?.answer ? view.feedback.answer : text;

  return (
    <form className="text-answer" onSubmit={submit}>
      {response.object && (
        <div className="text-answer__object">
          {response.object.image && (
            <img src={assetUrl(response.object.image)} alt={response.object.alt ?? ''} />
          )}
          <span>{COPY.dock.whatIsIt}</span>
        </div>
      )}
      {model && (
        <div className="bubble bubble--you">
          <PlayerFaceIcon talks mood={done ? 'happy' : null} />
          <span className="bubble__who">{COPY.dock.you}:</span>
          {!hideModel && (
            <span className="bubble__es" lang="es">
              {model.es}
            </span>
          )}
          <AudioButtons sound={model} size="small" labelSuffix={model.es} />
          {model.en && !hideModel && <span className="bubble__en">{model.en}</span>}
        </div>
      )}
      {response.meaning && (
        <p className="text-answer__meaning" data-main={recall || undefined}>
          {recall ? (
            <strong>{response.meaning}</strong>
          ) : (
            `${COPY.dock.meaning} ${response.meaning}`
          )}
        </p>
      )}
      {view.phase === 'copy' && view.hint.answer && (
        <p className="text-answer__copy">
          {COPY.dock.copyIt} <strong lang="es">{view.hint.answer}</strong>
        </p>
      )}
      <div className="text-answer__row">
        {response.gap && (
          <span lang="es" className="text-answer__gap">
            {response.gap.before}
          </span>
        )}
        <input
          ref={inputRef}
          className="text-answer__input"
          type="text"
          lang="es"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={COPY.dock.answerLabel}
          readOnly={done}
          value={shown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            const value = event.target.value;
            setText(response.accentBar ? (composeAccent(value) ?? value) : value);
          }}
        />
        {response.gap && (
          <span lang="es" className="text-answer__gap">
            {response.gap.after}
          </span>
        )}
        <button type="submit" className="button" disabled={done || text.trim() === ''}>
          {COPY.dock.check}
        </button>
      </div>
      {!done &&
        !response.typedInputForced &&
        (view.taskType === 'say_repeat' || view.taskType === 'name_object' || recall) && (
          <MicButton
            onHeard={(transcripts) => {
              const target = model?.speak;
              const best =
                (target ? matchTranscript(transcripts, [target], checkAnswer) : null) ??
                transcripts[0] ??
                '';
              dispatch({ type: 'submit', text: best, mode: 'speech' });
            }}
            onNotCaught={() => dispatch({ type: 'speech_not_caught' })}
          />
        )}
      {response.accentBar && !done && <AccentBar inputRef={inputRef} onInsert={setText} />}
    </form>
  );
}

/** The task instruction. In a zone with Spanish instructions, a tap shows the English. */
function InstructionLine({
  text,
  english,
  lang,
}: {
  text: string;
  english: string | null;
  lang: 'en' | 'es';
}) {
  const [open, setOpen] = useState(false);
  if (english === null) {
    // Spanish only (zone 7 and challenges in later zones): no English to tap.
    return (
      <p className="task__instruction" lang={lang === 'es' ? 'es' : undefined}>
        {text}
      </p>
    );
  }
  return (
    <div className="task__instruction-row">
      <p className="task__instruction" lang="es">
        {text}
      </p>
      <button
        type="button"
        className="button button--quiet button--small"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? ZONE_COPY.hideEnglish : ZONE_COPY.showEnglish}
      </button>
      {open && <p className="task__instruction task__instruction--en">{english}</p>}
    </div>
  );
}
