import type { ReviewRound } from '@/engine/contracts';
import { LineChart } from '@/score/LineChart';
import { percent, ScoreLine } from '@/score/RoundScore';
import { SCORE_COPY as C } from '@/score/scoreCopy';
import { useGameStore } from '@/store/gameStore';
import { formatDay } from '@/ui/duration';

/** Rounds in the graphs of the stats page. */
const LONG_LIST = 30;
/** Rounds in each mean: one good or bad day does not change it much. */
const GROUP = 5;

const number = (n: number) => n.toLocaleString('en-GB');
const meanScore = (rounds: readonly ReviewRound[]) =>
  Math.round(rounds.reduce((sum, r) => sum + r.score, 0) / rounds.length);

/** The stats page: the scores of the daily reviews as graphs. */
export function ScoreHistory() {
  const saved = useGameStore((s) => s.profile?.settings.reviewScores);
  const all = saved?.rounds ?? [];
  const rounds = all.slice(-LONG_LIST);
  return (
    <section className="score-history" data-testid="score-history">
      <h3 className="book__subhead">{C.title}</h3>
      {!saved || rounds.length === 0 ? (
        <p>{C.none}</p>
      ) : (
        <>
          <dl className="stats">
            <Tile label={C.best} value={number(saved.best)} />
            {all.length >= GROUP * 2 && (
              <>
                <Tile label={C.before} value={number(meanScore(all.slice(-GROUP * 2, -GROUP)))} />
                <Tile label={C.rounds} value={number(meanScore(all.slice(-GROUP)))} />
              </>
            )}
          </dl>
          {rounds.length === 1 && <p>{C.one}</p>}
          <ScoreLine rounds={rounds} title={C.scoreChart} />
          <LineChart
            title={C.partsChart}
            series={[
              { name: C.accuracy, tone: 'accuracy', values: rounds.map((r) => r.accuracy) },
              { name: C.speed, tone: 'speed', values: rounds.map((r) => r.speed) },
            ]}
            max={1}
            format={percent}
            labels={rounds.map((r) => formatDay(r.at))}
          />
          <p className="book__help">{C.help}</p>
          <details className="score-history__table">
            <summary>{C.table}</summary>
            <table className="level-table">
              <thead>
                <tr>
                  {[C.date, C.scoreChart, C.accuracy, C.speed, C.time].map((name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...rounds].reverse().map((r) => (
                  <tr key={r.at}>
                    <th scope="row">{formatDay(r.at)}</th>
                    <td>{number(r.score)}</td>
                    <td>{percent(r.accuracy)}</td>
                    <td>{percent(r.speed)}</td>
                    <td>{r.seconds?.toFixed(1) ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="stats__row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
