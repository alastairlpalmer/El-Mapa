# Stats page and fluency tracker

The page is in Rosa's book, tab "Stats".

## Where the numbers come from

| Number              | Rule                                                                                                  | Code                       |
| ------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------- |
| Time spent learning | Visits (maximum 20 minutes each), plus answers with breaks of 5 minutes or less. Time is counted once | `src/learner/studyTime.ts` |
| Learned word        | Known or Mastered. A fading word counts                                                               | `src/learner/mastery.ts`   |
| Minutes for a word  | All learning time ÷ learned words. It includes time on words that are not learned yet                 | `src/learner/studyTime.ts` |
| Answers for a word  | All answers for the learned words ÷ learned words                                                     | `src/learner/studyTime.ts` |
| Real speed          | Mean minutes a day in the last 14 days, with days off                                                 | `src/learner/studyTime.ts` |
| Date of the goal    | See below                                                                                             | `src/learner/fluency.ts`   |

The time is computed from saved visits and answers. So old play counts too. There is no database change.

## The date of the goal

1. Hours left = the hours of the level (middle of the range) − the hours in the game.
2. Words left × the player's own minutes for a word. This starts after 50 learned words and 60 minutes.
3. The longer of the two is used. Divide it by the minutes a day.

The goal and the minutes a day are in `profile.settings.fluency`.

## The timeline (the player sets the date)

The player selects "My finish date" and a number of months. The game saves the date (`finishBy`), not the months, so the time left is always real.

| Amount             | Rule                                                           |
| ------------------ | -------------------------------------------------------------- |
| Minutes a day      | The minutes left (the rule above) ÷ the days left              |
| New words a day    | (Words of the level − words met) ÷ the days left               |
| A week             | 7 × the day                                                    |
| Level at that date | Hours in the game + the real speed × the days left. Hours only |

- More than 2 hours a day shows a warning.

## Today and this week

The home screen and the top of the Stats page show the time that is left. The home button opens the Stats page. Code: `src/learner/weekPlan.ts` and `src/goal/`.

| Rule               | Detail                                                                  |
| ------------------ | ----------------------------------------------------------------------- |
| Week               | Monday to Sunday, on the player's clock                                 |
| First week         | It starts on the day the player set the date (`from`), so it is shorter |
| Amount for a day   | It is set on Monday and stays the same all week                         |
| Left this week     | The amount for a day × the days of the week − the work of this week     |
| Ahead              | The work of this week − the amount up to and with today                 |
| Left today, ahead  | Less than one day's amount, or "Done"                                   |
| Left today, behind | Never more than one day's amount. "Left this week" shows the rest       |
| After Sunday       | Extra or missed work is shared over all the days that are left          |
