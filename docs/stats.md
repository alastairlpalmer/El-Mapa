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

- The work of today does not change the amount of today.
- Each new day shares what is left again. So a missed day is not a debt.
- More than 2 hours a day shows a warning.

## Levels

"Fluent" is B2 by default. The player can choose B1, C1 or C2.

| Level | Known words | Hours from zero |
| ----- | ----------- | --------------- |
| A1    | up to 1,500 | 90–100          |
| A2    | 1,500       | 180–200         |
| B1    | 2,750       | 350–400         |
| B2    | 3,250       | 500–600         |
| C1    | 3,750       | 700–800         |
| C2    | 4,500       | 1,000–1,200     |

| Source                                                                                                                                    | Limit                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Words: [Milton and Alexiou](https://www.enl.auth.gr/gala/14th/Papers/English%20papers/Milton&Alexiou.pdf), X-Lex test                     | Learners of English, not Spanish. French learners had fewer words at each level. The test stops at 5,000 words, so C1 and C2 can need more |
| Hours: [Cambridge English](https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours), guided learning hours | English lessons with a teacher. Game time can be worth more or less                                                                        |
