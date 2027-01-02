# The plan of today

The home screen shows four blocks when the player has a finish date (docs/stats.md). One button starts the next block. The owner asked for it on 2 January 2027.

Code: `src/learner/dayPlan.ts` (rules), `src/learner/studyKinds.ts` (kinds), `src/goal/` (screens).

## The four blocks

| Block     | Up to 1,500 known words | From 1,500 | What counts                                                   |
| --------- | ----------------------- | ---------- | ------------------------------------------------------------- |
| Review    | 25%                     | 20%        | Daily review, night walk, a quest that is played again        |
| Listen    | 33%                     | 40%        | Echo well, and time outside the app                           |
| New words | 17%                     | 10%        | Quests, word packs, word workshop                             |
| Speak     | 25%                     | 30%        | Conversations, messenger, challenges, lessons outside the app |

The shares are a judgement. They start from Nation's "four strands" (about 25% each), with more review and new words for a beginner.

## The next block

1. An open quest comes first.
2. Then the first block with minutes left: review, listen, new words, speak.
3. A review with no waiting words is done. New words after the stop are not offered.
4. All blocks done, but time left today: more review if many words wait, else speaking.

## When to stop new words

It is advice. It never locks a quest.

| Reason             | Rule                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| Many words wait    | More than 36 words to review (3 rounds)                              |
| The limit          | "New words a day" in Settings (15)                                   |
| The player forgets | Half the limit, when less than 85% was remembered in the last 7 days |

"Remembered" = the first answer of a word on a later day was not "again". It needs 20 such answers.

## Time outside the app

- The player adds 5 to 60 minutes and the kind. A wrong entry can be removed on the same day.
- It counts for the day, the week and the finish date. It gives no XP.
- It does not count in "minutes for each word".

## Data

`profile.settings.study` has the kinds of the last 300 visits and the outside time. There is no database change. An older visit has no kind, so its words say it. Two devices that are used at the same moment keep only the newer settings, as with all settings.
