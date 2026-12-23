# Gate check: Phase 2 (Home base and Quests 1–2)

Date: 2026-12-23. Result: **NOT PASSED YET.** The code is done. The owner must play it.

## "Done when" criteria from the plan

| Criterion                                   | Status           | Evidence                                                                                        |
| ------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| Quests 1–2 are playable                     | Pass             | `tests/e2e/phase2.spec.ts` plays the Prologue, Quest 1 and Quest 2, on desktop and phone sizes. |
| The next-day review shows the correct words | Pass             | `tests/unit/learner/review.test.ts`. The e2e test moves the clock 3 days and plays the review.  |
| Owner play session                          | **Not done**     | The owner plays Quests 1–2 and one review on a later day.                                       |
| Speech recognition on a real phone          | **Not verified** | Test browsers have no microphone. Unit tests use a stand-in. The typed answer is always there.  |
| Final art, animation, voices and sound      | **Not done**     | Waits for the art bible approval. New art (plaza, bakery, coins, food) is placeholder.          |

## Phase 2 task list

| Task                                             | Status | Notes                                                                                      |
| ------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------ |
| La Casa home after the Prologue                  | Done   | Front door becomes the home. Shows the next quest, or the review first when words are due. |
| Daily review session                             | Done   | `src/learner/review.ts`. Up to 12 due words: picture match, then listen and recall.        |
| Fading objects                                   | Done   | From Phase 1: objects fade as their words fade. The review makes them bright again.        |
| `build_sentence` (word tiles)                    | Done   | "Type it instead" is always there                                                          |
| `pay_coins`                                      | Done   | Euro coins and notes. Exact price. After 2 hints the coins to use are shown                |
| `listen_type`, `match_pairs`                     | Done   |                                                                                            |
| Speech for `say_repeat`, `dialogue_choice`, more | Done   | `src/services/speech.ts`. es-ES. Never blocks: no microphone means typing                  |
| Quest 1 (En la plaza), Quest 2 (La panadería)    | Done   | 57 new words. All marked `not_reviewed`                                                    |
| Session summary, settings                        | Done   | From Phase 1. Review sessions have their own summary                                       |

## Known gaps (small)

| Gap                                                               | Why                                                 |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| A word met but not yet rated waits 8 hours before it is reviewed. | Stops a review of the words a quest has just shown. |
| The kitchen (La Casa room) is a line of text only.                | It has no art and no task yet.                      |
| Coin sounds, shop sounds, character reactions.                    | Need final sound and art.                           |

## What the owner must do to pass the gate

1. Play Quests 1 and 2 on the live site.
2. Come back the next day and do the daily review.
3. Try the microphone once on your phone. Say if it hears you.
