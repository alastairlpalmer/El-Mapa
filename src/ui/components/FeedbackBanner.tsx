import type { FeedbackView, HintView, TaskView } from '@/engine/questRunner';
import { PlayerFaceIcon } from '@/player/PlayerFaceIcon';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { COPY, correctText } from '@/ui/copy';
import { Icon, type IconName } from '@/ui/icons';

/** From this many right answers in a row, the banner says so. */
const RUN_FROM = 3;

type Tone = 'correct' | 'wrong' | 'shown';

function bannerText(
  view: TaskView,
  feedback: FeedbackView,
): { tone: Tone; icon: IconName; text: string } {
  const choice = view.response.mode === 'options';
  const listening = view.taskType === 'listen_choose';
  switch (feedback.kind) {
    case 'correct':
      return {
        tone: 'correct',
        icon: 'check',
        text: feedback.afterAnswerShown ? COPY.feedback.afterCopy : correctText(view.stepId),
      };
    case 'correct_with_note':
      return {
        tone: 'correct',
        icon: 'check',
        text: feedback.note ? COPY.feedback.note[feedback.note] : correctText(view.stepId),
      };
    case 'almost':
      return { tone: 'wrong', icon: 'almost', text: COPY.feedback.almost };
    case 'not_yet':
      return {
        tone: 'wrong',
        icon: 'again',
        text: listening
          ? COPY.feedback.notYetListen
          : choice
            ? COPY.feedback.notThisOne
            : COPY.feedback.notYet,
      };
    case 'only_one_left':
      return { tone: 'wrong', icon: 'again', text: COPY.feedback.onlyOne };
    case 'answer_shown':
      return { tone: 'shown', icon: 'arrow', text: COPY.feedback.answerShown };
    case 'not_caught':
      return { tone: 'wrong', icon: 'again', text: COPY.feedback.notCaught };
  }
}

function HintLines({ hint }: { hint: HintView }) {
  if (hint.level === 0) return null;
  return (
    <>
      {hint.text && <p className="banner__hint">{hint.text}</p>}
      {hint.firstLetters && (
        <p className="banner__hint">
          {COPY.feedback.hintStarts('')}
          <strong lang="es">{hint.firstLetters}</strong>
        </p>
      )}
      {hint.shape && (
        <p className="banner__hint">
          {COPY.feedback.hintShape} <strong className="banner__shape">{hint.shape}</strong>
        </p>
      )}
    </>
  );
}

/** The feedback banner and the hint lines (task-components 3.1 and 7.3). */
export function FeedbackBanner({ view }: { view: TaskView }) {
  const { feedback, hint } = view;
  if (!feedback && hint.level === 0) return <div className="banner-slot" role="status" />;

  if (!feedback) {
    return (
      <div className="banner-slot" role="status">
        <div className="banner banner--hint">
          <span className="banner__icon">
            <Icon name="hint" />
          </span>
          <div className="banner__body">
            <HintLines hint={hint} />
          </div>
        </div>
      </div>
    );
  }

  const { tone, icon, text } = bannerText(view, feedback);
  const showHint = feedback.kind === 'not_yet' || feedback.kind === 'almost';
  return (
    <div className="banner-slot" role="status">
      <div className={`banner banner--${tone}`} data-feedback={feedback.kind}>
        <span className="banner__icon">
          <Icon name={icon} />
        </span>
        <div className="banner__body">
          <p className="banner__text">
            {text}
            {feedback.answer && (
              <>
                {' '}
                <strong lang="es" className="banner__answer">
                  {feedback.answer}
                </strong>
              </>
            )}
          </p>
          {tone === 'correct' && view.progress.run >= RUN_FROM && (
            <p className="banner__run" data-run={view.progress.run}>
              <Icon name="star" />
              {COPY.dock.inARow(view.progress.run)}
            </p>
          )}
          {feedback.model && (
            <p className="banner__hint">
              {COPY.feedback.alsoSay} <strong lang="es">{feedback.model}</strong>
            </p>
          )}
          {feedback.kind === 'answer_shown' && (
            <p className="banner__hint">{COPY.feedback.answerShownAfter}</p>
          )}
          {showHint && <HintLines hint={hint} />}
        </div>
        {/* The player says the right answer. */}
        {feedback.speak && tone === 'correct' && <PlayerFaceIcon talks mood="happy" />}
        {feedback.speak && (
          <AudioButtons
            sound={{ speak: feedback.speak, speaker: feedback.speaker ?? undefined }}
            size="small"
          />
        )}
      </div>
    </div>
  );
}
