# Gate check: Phase 4 (AI writing feedback)

Date: 2026-12-23. Result: **NOT PASSED YET.** The code is done and tested with a stand-in model. It needs a Claude API key to run for real.

## "Done when" criterion from the plan

| Criterion                                         | Status           | Evidence                                                                                                       |
| ------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------- |
| A journal entry gets feedback                     | Pass (stand-in)  | `tests/e2e/phase4.spec.ts`: save a page, "Get feedback", corrected text and tip show, and stay after a reload. |
| The feedback is correct and at the player's level | **Not verified** | Needs the real model. The prompt asks for max 3 corrections, one tip, simple English, Castilian Spanish.       |
| Less than 5 seconds                               | **Not verified** | Request timeout is 4.5 s, effort `low`. Measure with the real key.                                             |
| Owner play session                                | **Not done**     | After the key is in place.                                                                                     |

## Phase 4 task list

| Task                                                | Status | Notes                                                                                                      |
| --------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| Edge Function that calls the Claude API             | Done   | `ai-feedback`. Login required. Structured JSON output. Type-checked with Deno (`npm run functions:check`). |
| API key only in Edge Function secrets               | Done   | Not in Git, not in the browser. The browser calls the function with the player's login.                    |
| Daily limit on AI calls                             | Done   | `claim_ai_call()`, 50 a day. The player can read but not change the count. Plain-Postgres checks pass.     |
| Feedback on the journal                             | Done   | "Get feedback" under each saved page. A changed text marks the feedback as old.                            |
| Feedback on letters                                 | Done   | 3 letter prompts: Lucía (after Quest 4), Rosa (after Quest 7 and after the Fiesta).                        |
| Character replies: known words plus max 2 new words | Done   | Checked in code (`replyKeepsWordRule`) on the server and again in the browser. Unit tests.                 |
| Stand-in model for tests                            | Done   | `VITE_AI_FEEDBACK=stand-in` (e2e build) or `AI_MODEL=stand-in` (Edge Function).                            |
| Hidden in the live game until a key exists          | Done   | `VITE_AI_FEEDBACK` is not set in production.                                                               |

## Tests

| Test                                           | Result                                          |
| ---------------------------------------------- | ----------------------------------------------- |
| `npm run check` (types, lint, content, unit)   | Pass: 36 files, 886 tests                       |
| `tests/e2e/phase4.spec.ts` (desktop and phone) | Pass                                            |
| `tests/db/plain-postgres/ai_usage_checks.sql`  | Pass: limit, no reset, per player, anon refused |
| `npm run functions:check`                      | Pass                                            |

## What the owner must do to pass the gate

1. Decide to use the Claude API (cost: about 2 US cents for each feedback; see `docs/ai-feedback.md`).
2. Follow "Turn it on" in `docs/ai-feedback.md`.
3. Write two journal pages and one letter. Check that the feedback is right and fast.
