# Gate check: Zone 4 (Las Américas)

Date: 2026-12-23. Result: **NOT PASSED YET.** Built and tested. It needs an owner play session, final art, a native-speaker review and a cultural adviser.

The plan has no phase number for Zone 4 ("Later: Zones 3–6"). The owner asked to continue building after Phase 5.

## Items

| Item                             | Status | Evidence                                                                                                 |
| -------------------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| Las Américas content             | Done   | `content/zones/zone4/`: 103 words, 6 quests, the boss quest, 3 postcards, journal, letter.               |
| Power El Deseo (subjunctive)     | Done   | Reward of Quest 4. Tool card "subjuntivo-deseo". The plan opens it in Zone 4 and completes it in Zone 5. |
| Two points of view               | Done   | Quest 6 and the boss compare Cortés (1520) and the Florentine Codex (about 1577). Sources on postcards.  |
| Nahuatl and Quechua words        | Done   | Quests 2 and 5, postcards "Palabras del náhuatl" and "El Qhapaq Ñan".                                    |
| Culture lessons 9 and 11         | Done   | Goya (public domain), Frida Kahlo (describe only). Sources in each file.                                 |
| Spanish task instructions        | Done   | Zone setting `instructions: "es_on_tap"`. Every task has `instructionEs`.                                |
| About 15 new words in each quest | Done   | 13–15 in main quests. A task for each new word.                                                          |
| 3 or more answers in each choice | Done   | All choice tasks in Zone 4.                                                                              |

## Tests

| Test                                       | Result                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| `npm run check`                            | Pass. Content check: 0 errors, 0 warnings.                                          |
| `tests/e2e/zone4.spec.ts` (desktop, phone) | See the pull request. Load a save at the end of Zone 3, travel, play all of Zone 4. |

## Open points

| Point                                                                               | Owner                      |
| ----------------------------------------------------------------------------------- | -------------------------- |
| Scenes are nature backgrounds only, with no people (owner decision, art bible 16.4) | Visual work, with advisers |
| Voices for the new lines                                                            | Voice work                 |
| Native-speaker review                                                               | Owner                      |
| Cultural adviser review (plan, zone styles)                                         | Owner                      |
| Owner play session                                                                  | Owner                      |
| Water-ripple time-travel effect                                                     | Later: `IDEAS.md`          |
