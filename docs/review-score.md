# The score of the daily review

Each daily review ends with a score from 0 to 1,000. The graphs are on the stats page.

## Rules

| Part             | Rule                                                                        |
| ---------------- | --------------------------------------------------------------------------- |
| One answer       | 0 to 100 points                                                             |
| Right, first try | 70 points                                                                   |
| Speed            | Up to 30 more. The bonus is full at first, then goes down to 0              |
| Wrong first      | 0 points. The player still gets new tries                                   |
| Hint or English  | No speed points, if the player asked for it                                 |
| Score            | The mean of all answers × 10. A short round and a long round compare fairly |
| Accuracy         | Share of answers that were right on the first try                           |
| Speed (%)        | Mean speed bonus of the right answers                                       |
| Seconds          | Median time of a right answer. One long break does not change it            |

Each task has its own time. A long sentence gets more time than one word. The numbers are in `src/learner/reviewScore.ts`.

## No score

- The first meeting with a new word.
- A task that comes back after a mistake.
- A round with fewer than 5 answers.
- A round that the player leaves before the end.
- Quests and other games.

## The speed clock

A slow answer loses only the extra points. Nothing disappears. The player can hide the clock in Settings. The speed still counts then.

## Data

- `profile.settings.reviewScores` has the best score and the last 200 rounds. There is no database change.
- Older reviews have no saved times, so the graph starts with the first new round.
- The score gives no XP and does not change the dates of words.
