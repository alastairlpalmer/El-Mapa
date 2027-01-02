import type { ReviewRound } from '@/engine/contracts';
import { REVIEW_QUEST_ID } from '@/learner/review';
import { LineChart } from '@/score/LineChart';
import { SCORE_COPY as C } from '@/score/scoreCopy';
import { useGameStore } from '@/store/gameStore';
import { formatDay } from '@/ui/duration';
import { Icon } from '@/ui/icons';
import '@/score/score.css';

/** Rounds in the small graph at the end of a review. */
const SHORT_LIST = 10;

export const percent = (share: number) => `${Math.round(share * 100)}%`;

export function ScoreLine({ rounds, title }: { rounds: readonly ReviewRound[]; title: string }) {
  return (
    <LineChart
      title={title}
      series={[{ name: C.scoreChart, tone: 'score', values: rounds.map((r) => r.score) }]}
      max={1000}
      format={(v) => v.toLocaleString('en-GB')}
      labels={rounds.map((r) => formatDay(r.at))}
    />
  );
}

/** The score at the end of a daily review. Nothing shows after a quest or a very short round. */
export function RoundScore({ questId }: { questId: string }) {
  const result = useGameStore((s) => s.roundResult);
  const saved = useGameStore((s) => s.profile?.settings.reviewScores);
  if (questId !== REVIEW_QUEST_ID || !result) return null;
  const { round, previous, bestBefore, isRecord } = result;
  const rounds = (saved?.rounds ?? []).slice(-SHORT_LIST);
  return (
    <li className="summary__row round-score" data-row="score" data-testid="round-score">
      <div className="round-score__head">
        <p className="round-score__sum">
          <span>{C.score}</span>
          <strong data-testid="round-score-value">{round.score.toLocaleString('en-GB')}</strong>
          <span>{C.of}</span>
        </p>
        {isRecord && (
          <p className="round-score__record" data-testid="round-record">
            <Icon name="star" />
            {C.record}
          </p>
        )}
      </div>
      <p className="round-score__compare">
        {previous && bestBefore !== null
          ? C.compare(round.score - previous.score, Math.max(bestBefore, round.score))
          : C.first}
      </p>
      <dl className="round-score__parts">
        <div>
          <dt>{C.accuracy}</dt>
          <dd>{percent(round.accuracy)}</dd>
          <dd>{C.accuracyHelp}</dd>
        </div>
        <div>
          <dt>{C.speed}</dt>
          <dd>{percent(round.speed)}</dd>
          <dd>{round.seconds === null ? '' : C.seconds(round.seconds)}</dd>
        </div>
        <div>
          <dt>{C.streak}</dt>
          <dd>{round.streak}</dd>
          <dd>{C.streakHelp}</dd>
        </div>
      </dl>
      {rounds.length > 1 && <ScoreLine rounds={rounds} title={C.last(rounds.length)} />}
    </li>
  );
}
