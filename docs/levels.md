# XP, levels and rewards

Time in the app and finished work give XP. XP gives levels. Levels give clothes and things for the house.

## Rules

| Rule                               | Reason                                                       |
| ---------------------------------- | ------------------------------------------------------------ |
| XP never opens a quest or a region | Only learned words do that (`design/PLAN.md`)                |
| XP never goes down                 | A break costs nothing                                        |
| XP is not saved                    | It is computed from the saved sessions and quests            |
| There is no last level             | The titles and rewards stop at level 50. The levels continue |

Because XP is computed, old progress counts, and two devices show the same level.

## What gives XP

The numbers are in `src/progress/xp.ts`.

| Work                                    | XP  |
| --------------------------------------- | --- |
| One minute (maximum 20 minutes a visit) | 2   |
| A new word                              | 3   |
| A word that the player practised        | 2   |
| A finished visit                        | 15  |
| A finished visit with 90% correct       | +5  |
| A quest, the first time                 | 100 |
| The last quest of a region              | 250 |
| A culture quest                         | 80  |
| A favour                                | 60  |
| A quest with 90% correct or more        | +25 |

Level 2 needs 100 XP. Each next level needs 25 XP more than the level before it.

## Data

- `profile.settings.levels` has the last level that the player saw, and the things that they put away. There is no database change.
- `content/progress/progress.json` has the titles and the things for the house.
- `content/player/player.json` has the clothes. A choice with a `level` is a reward.

## Add a reward

| Reward              | Steps                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Clothes             | Follow "Add a choice" in `docs/character.md`. Add `level`.                                                                                                                     |
| Thing for the house | Draw it in `scripts/art/sources/home.mjs`. Add it to `content/progress/progress.json`. Add its place in `src/scenes/defs/casaHall.ts`. Make the voice file (`docs/voices.md`). |

Run `npm run check`.
