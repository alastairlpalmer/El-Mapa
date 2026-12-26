# El taller de palabras (the word workshop)

Free play. The owner asked on 26 December 2026 for the rules that they learned in the podcast "Language Transfer: Complete Spanish". Code: `src/workshop/`. Content: `content/workshop/workshop.json`.

All words, sentences and texts are our own. We do not copy the recordings or the script of the course. The rules come from student notes and lesson summaries, not from the full transcript.

## One round

| Part      | The player                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------- |
| 1. Find   | Sees two pairs of words and finds what happens at the end                                          |
| 2. Change | Changes 5 English words into Spanish words. From the second rule, 2 words of older rules come back |
| 3. Build  | Says or types a sentence, then the same idea with more words, 3 times                              |

## Rules

- English comes first in this game only. The rest of the game shows Spanish first.
- Every answer can be said or typed. The player hears the Spanish only after they try.
- A rule opens when the rule before it is finished. The list does not show the Spanish ending before that.
- One hint gives the rule, or the first words of the sentence. After two wrong answers the game shows the answer.
- A missing accent or article is right, with a note.
- Stars: 3 for 90% right at the first try with no hint, 2 for 60%, else 1. Stars never go down.
- The end shows a word that does not follow the rule fully.
- An answer gives no rating to the word progress, the same as in Los recados.

## Add content

| Field               | Use                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `after`             | The quest that opens the workshop                                                              |
| `from`, `to`        | The endings. More than one: `-ent, -ant` and `-ente, -ante`, in the same order                 |
| `wrong`             | Two endings that are not right                                                                 |
| `examples`, `words` | They must follow the rule: the content check tests the endings                                 |
| `watch`             | Words that do not follow the rule fully                                                        |
| `help`              | Small words that the sentences need                                                            |
| `sentences`         | Each one is longer than the one before it. Use only words of this rule, older rules and `help` |

Then run `npm run content:check` and `npm run voices`.

Saved in the player settings: `workshop: { rounds, stars }`.
