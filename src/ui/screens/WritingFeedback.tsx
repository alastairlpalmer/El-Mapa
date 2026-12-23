/**
 * Writing feedback in the journal, and letters to characters (Phase 4).
 *
 * Hidden unless VITE_AI_FEEDBACK is "on" or "stand-in" (see
 * src/services/writingFeedback.ts). All Spanish comes from content files,
 * the player or the model.
 */
import { useState } from 'react';
import type { LetterPrompt } from '@/content/schema';
import type { SavedFeedback } from '@/engine/contracts';
import { knownSpanishForms } from '@/learner/knownWords';
import {
  defaultFeedbackDeps,
  requestFeedback,
  type FeedbackFailure,
  type WritingRequest,
} from '@/services/writingFeedback';
import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';
import { WRITING_COPY as W } from '@/ui/writingCopy';
import './writing-feedback.css';

/** True when the feature is on in this build. */
export const writingFeedbackOn = defaultFeedbackDeps.mode !== 'off';

type AskState = { kind: 'idle' } | { kind: 'asking' } | { kind: 'failed'; reason: FeedbackFailure };

function useWritingContext() {
  const progress = useGameStore((s) => s.progress);
  const profile = useGameStore((s) => s.profile);
  return (base: Pick<WritingRequest, 'kind' | 'text' | 'task' | 'replyFrom'>): WritingRequest => ({
    ...base,
    knownWords: knownSpanishForms(progress, bookContent().words),
    ...(profile?.playerName ? { playerName: profile.playerName } : {}),
    ...(profile?.addressForm ? { playerGender: profile.addressForm } : {}),
  });
}

/** Shows one feedback result. */
export function FeedbackBlock({
  saved,
  currentText,
}: {
  saved: SavedFeedback;
  currentText: string;
}) {
  const { result } = saved;
  const old = saved.forText !== currentText.trim();
  return (
    <section
      className={`writing-feedback${old ? ' writing-feedback--old' : ''}`}
      aria-label={W.feedbackTitle}
      data-testid="writing-feedback"
    >
      <h4 className="writing-feedback__title">{W.feedbackTitle}</h4>
      {old && <p className="book__small">{W.oldFeedback}</p>}
      {result.praise && <p className="book__small">{result.praise}</p>}
      {result.corrections.length === 0 ? (
        <p className="book__small">{W.noMistakes}</p>
      ) : (
        <>
          <p className="book__small">{W.corrected}</p>
          <p className="writing-feedback__corrected" lang="es" data-testid="feedback-corrected">
            {result.corrected}
          </p>
          <ul className="writing-feedback__list">
            {result.corrections.map((c, i) => (
              <li key={i}>
                <span className="writing-feedback__from" lang="es">
                  {c.from}
                </span>{' '}
                →{' '}
                <span className="writing-feedback__to" lang="es">
                  {c.to}
                </span>
                {c.why && <span className="book__small"> · {c.why}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="writing-feedback__tip">
        <strong>{W.tip}</strong> {result.tip}
      </p>
    </section>
  );
}

/** The "Get feedback" button and result under one journal page. */
export function JournalFeedback({
  pageId,
  task,
  text,
}: {
  pageId: string;
  task: string;
  text: string;
}) {
  const entry = useGameStore((s) => s.profile?.settings.journal?.[pageId]);
  const saveJournalFeedback = useGameStore((s) => s.saveJournalFeedback);
  const build = useWritingContext();
  const [state, setState] = useState<AskState>({ kind: 'idle' });
  if (!writingFeedbackOn) return null;

  const savedText = entry?.text ?? '';
  const ask = async () => {
    setState({ kind: 'asking' });
    const outcome = await requestFeedback(build({ kind: 'journal', text: savedText, task }));
    if (!outcome.ok) {
      setState({ kind: 'failed', reason: outcome.reason });
      return;
    }
    await saveJournalFeedback(pageId, {
      forText: savedText,
      at: new Date().toISOString(),
      result: outcome.result,
    });
    setState({ kind: 'idle' });
  };
  const unsaved = savedText === '' || savedText !== text.trim();

  return (
    <>
      <div className="journal-page__actions">
        <button
          type="button"
          className="button button--small button--quiet"
          disabled={state.kind === 'asking' || savedText === ''}
          onClick={() => void ask()}
        >
          {W.getFeedback}
        </button>
        {/* aria-live, not role="status": the page form has its own status. */}
        <span aria-live="polite" className="book__small" data-testid="feedback-status">
          {state.kind === 'asking'
            ? W.asking
            : state.kind === 'failed'
              ? W.failures[state.reason]
              : unsaved
                ? W.saveFirst
                : ''}
        </span>
      </div>
      {entry?.feedback && <FeedbackBlock saved={entry.feedback} currentText={text} />}
    </>
  );
}

/** Letters to characters, under the journal pages. */
export function LettersSection({ done }: { done: (questId: string) => boolean }) {
  if (!writingFeedbackOn) return null;
  const prompts = bookContent()
    .zones.flatMap((z) => z.letterPrompts ?? [])
    .filter((p) => done(p.after));
  if (prompts.length === 0) return null;
  return (
    <section aria-labelledby="letters-title">
      <h3 id="letters-title" className="letters__title">
        {W.lettersTitle}
      </h3>
      <p className="book__help">{W.lettersHelp}</p>
      {prompts.map((prompt) => (
        <LetterForm key={prompt.id} prompt={prompt} />
      ))}
    </section>
  );
}

function LetterForm({ prompt }: { prompt: LetterPrompt }) {
  const content = bookContent();
  const name =
    content.zones.flatMap((z) => z.characters).find((c) => c.id === prompt.to)?.name ?? prompt.to;
  const entry = useGameStore((s) => s.profile?.settings.letters?.[prompt.id]);
  const saveLetter = useGameStore((s) => s.saveLetter);
  const build = useWritingContext();
  const [text, setText] = useState(entry?.text ?? `${prompt.starter} `);
  const [showExample, setShowExample] = useState(false);
  const [state, setState] = useState<AskState>({ kind: 'idle' });
  const id = `letter-${prompt.id}`;

  const send = async () => {
    const clean = text.trim();
    if (clean === '') return;
    setState({ kind: 'asking' });
    const outcome = await requestFeedback(
      build({ kind: 'letter', text: clean, task: prompt.en, replyFrom: name }),
    );
    if (outcome.ok) {
      await saveLetter(prompt.id, clean, {
        forText: clean,
        at: new Date().toISOString(),
        result: outcome.result,
      });
      setState({ kind: 'idle' });
    } else {
      await saveLetter(prompt.id, clean);
      setState({ kind: 'failed', reason: outcome.reason });
    }
  };

  const reply = entry?.feedback?.result.reply;
  return (
    <form
      className="journal-page"
      data-letter={prompt.id}
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label htmlFor={id} className="journal-page__task">
        {W.letterTo(name)}: {prompt.en}
      </label>
      <textarea
        id={id}
        className="journal-page__text"
        lang="es"
        rows={5}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="book__small">
        {prompt.words
          .map((wordId) => content.words.get(wordId))
          .filter((w) => w !== undefined)
          .map((w, i) => (
            <span key={w.id}>
              {i > 0 && ', '}
              <span lang="es">{w.es}</span> ({w.en})
            </span>
          ))}
      </p>
      {showExample ? (
        <p className="book__small">
          <span lang="es">{prompt.example}</span>
        </p>
      ) : (
        <button type="button" className="link-button" onClick={() => setShowExample(true)}>
          {W.showExample}
        </button>
      )}
      <div className="journal-page__actions">
        <button type="submit" className="button button--small" disabled={state.kind === 'asking'}>
          {W.send}
        </button>
        <span role="status" className="book__small">
          {state.kind === 'asking'
            ? W.sending
            : state.kind === 'failed'
              ? state.reason === 'failed'
                ? W.sentNoReply
                : W.failures[state.reason]
              : ''}
        </span>
      </div>
      {entry?.feedback && <FeedbackBlock saved={entry.feedback} currentText={text} />}
      {reply && (
        <article className="letter-reply" data-testid="letter-reply" aria-label={W.replyFrom(name)}>
          <p className="letter-reply__from">{W.replyFrom(name)}</p>
          {reply.lines.map((line, i) => (
            <p key={i} className="letter-reply__line" lang="es">
              {line}
            </p>
          ))}
          {reply.newWords.length > 0 && (
            <p className="book__small">
              {W.newWords}:{' '}
              {reply.newWords.map((w, i) => (
                <span key={w.es}>
                  {i > 0 && ', '}
                  <span lang="es">{w.es}</span> ({w.en})
                </span>
              ))}
            </p>
          )}
        </article>
      )}
    </form>
  );
}
