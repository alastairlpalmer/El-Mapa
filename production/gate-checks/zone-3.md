# Gate check: Zone 3 (Toledo)

Date: 2026-12-23. Result: **NOT PASSED YET.** Built and tested. It needs an owner play session, final art and a native-speaker review.

The plan has no phase number for Zone 3 ("Later: Zones 3–6"). The owner asked to continue building after Phase 5.

## Items

| Item                             | Status | Evidence                                                                                                 |
| -------------------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| Toledo content                   | Done   | `content/zones/zone3/`: 105 words, 6 quests, the boss quest, 2 postcards, journal, letter.               |
| Power El Recuerdo (imperfect)    | Done   | Reward of Quest 4. Tool card "imperfecto".                                                               |
| Power El Futuro (future)         | Done   | Reward of Quest 5. Tool card "futuro".                                                                   |
| Culture lessons 7–8              | Done   | El Greco (public domain), Cantigas de Santa María (new recordings). Sources in each file.                |
| Spanish task instructions        | Done   | Zone setting `instructions`: "en", "es_on_tap" (Zone 3) or "es". Content check requires `instructionEs`. |
| About 15 new words in each quest | Done   | 14–16 in main quests.                                                                                    |
| 3 or more answers in each choice | Done   | All choice tasks in Zone 3.                                                                              |

## Tests

| Test                                       | Result                                                              |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `npm run check`                            | Pass. Content check: 0 errors.                                      |
| Unit: instruction modes, content rule      | Pass (`questRunner.test.ts`, `validate.test.ts`).                   |
| `tests/e2e/zone3.spec.ts` (desktop, phone) | Pass: load a save at the end of Zone 2, travel, play all of Zone 3. |

## Open points

| Point                                               | Owner             |
| --------------------------------------------------- | ----------------- |
| Zone 3 art is placeholder                           | Visual work       |
| Voices for the new lines                            | Voice work        |
| Native-speaker review                               | Owner             |
| Owner play session                                  | Owner             |
| Time-travel effect for Toledo (a geometric pattern) | Later: `IDEAS.md` |
