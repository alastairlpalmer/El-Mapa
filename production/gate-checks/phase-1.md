# Gate check: Phase 1 (Core engine and Prologue)

Date: 2026-12-23. Result: **NOT PASSED YET.** The code is done. Three items need the owner.

## "Done when" criteria from the plan

| Criterion                                  | Status           | Evidence                                                                                      |
| ------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------- |
| The Prologue plays from start to end       | Pass             | `tests/e2e/prologue.spec.ts` plays all steps, desktop and phone sizes.                        |
| The 18 words go into the review queue      | Pass             | The summary shows "18 new words". Unit tests: `questRunner.prologue.test.ts`.                 |
| The same progress loads after a reload     | Pass             | The end-to-end test reloads in the middle (at the letter) and at the end.                     |
| The same progress loads on a second device | **Not verified** | Sync is built and tested with a stand-in server. It needs a real Supabase project.            |
| Final art, animation, voices and sound     | **Not done**     | Waits for the owner's approval of the art bible. All art is placeholder. Voice = browser TTS. |

## Phase 1 task list

| Task                                           | Status | Notes                                                                    |
| ---------------------------------------------- | ------ | ------------------------------------------------------------------------ |
| Quest runner, dialogue engine                  | Done   | `src/engine/`, `docs/quest-runner.md`                                    |
| 6 task types                                   | Done   | `fill_gap` has a screen but no Prologue step uses it                     |
| Text-to-speech with es-ES voice and slow speed | Done   | `src/services/tts.ts`, `src/ui/audio.ts`                                 |
| SRS, local save, sync outbox                   | Done   | `src/learner/`, `src/store/`, `src/services/sync.ts`                     |
| Accent bar, answer checker                     | Done   | Accent bar also turns `'a` into á on a desktop keyboard                  |
| Screens                                        | Done   | Front door, ticket card, dialogue dock, tasks, letter, summary, settings |
| End-to-end test: play, reload, progress kept   | Done   | `tests/e2e/prologue.spec.ts`                                             |

## Known gaps (small)

| Gap                                                                   | Why                                                      |
| --------------------------------------------------------------------- | -------------------------------------------------------- |
| No opening cinematic (S1). The 3 lines show as narration in the dock. | Needs final art.                                         |
| The map does not open after step 8 (S3).                              | S3 is a simple screen in Phase 1; no map art exists yet. |
| No "Day N in Villaluz" row on the summary or door.                    | The store does not count days played yet.                |
| "English hints" and "Captions" settings apply from the next quest.    | The quest runner reads them when the quest starts.       |
| Speaker reactions (smile, puzzled look) and sound effects.            | Need final art and sound.                                |
| End-to-end tests use the simple renderer (`?renderer=canvas`).        | WebGL with no GPU draws 7 frames a second on CI.         |

## What the owner must do to pass the gate

1. Create the Supabase project (Phase 0 gate). Then play on two devices and check that progress is the same.
2. Approve or change the art bible and the UX design.
3. Answer the open decisions in `production/decisions.md`.
