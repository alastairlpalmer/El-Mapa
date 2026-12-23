# Gate check: Zone 5 (La Biblioteca)

Date: 2026-12-23. Result: **NOT PASSED YET.** Built and tested. It needs an owner play session, final art and a native-speaker review.

The plan has no phase number for Zone 5 ("Later: Zones 3–6"). The owner asked to continue building.

## Items

| Item                             | Status | Evidence                                                                                                                      |
| -------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| La Biblioteca content            | Done   | `content/zones/zone5/`: 101 words, 6 quests, the boss "El capítulo nuevo", 2 postcards, journal, letter.                      |
| El Deseo (full)                  | Done   | Doubt, feelings and advice with the subjunctive. Tool cards "subjuntivo-duda", "subjuntivo-emociones", "subjuntivo-consejos". |
| Storytelling                     | Done   | Pluperfect (tool card "pluscuamperfecto"), cuando + subjunctive, connectors. The boss builds a chapter.                       |
| Books from the plan              | Done   | Don Quijote, Lazarillo de Tormes, Bécquer, Rubén Darío. Short quotes, all published before 1929.                              |
| Culture lesson 10                | Done   | Albéniz, Granados, Falla (new recordings). Falla only described until 1 January 2027.                                         |
| Spanish task instructions        | Done   | `instructions: "es_on_tap"`. Every task has `instructionEs`.                                                                  |
| About 15 new words in each quest | Done   | 15–16 in main quests. A task for each new word.                                                                               |
| More writing and speaking        | Done   | "Tap the meaning" tasks are 38% of 120 tasks. 30 fill-gap, 14 build-sentence, 7 typing, 7 speaking.                           |
| Voices                           | Done   | Voice set A for every new line. Seven new speakers. Voice set C later, from the voice work.                                   |
| List for a native speaker        | Done   | `production/native-check/zone-5.md`: 7 quotes and 19 phrases.                                                                 |

## Tests

| Test                                       | Result                                                              |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `npm run check`                            | See the pull request.                                               |
| `tests/e2e/zone5.spec.ts` (desktop, phone) | Pass: load a save at the end of Zone 4, travel, play all of Zone 5. |

## Open points

| Point                         | Owner             |
| ----------------------------- | ----------------- |
| Zone 5 art is placeholder     | Visual work       |
| Voice set C for the new lines | Voice work        |
| Native-speaker review         | Owner             |
| Owner play session            | Owner             |
| Ink-spread travel effect      | Later: `IDEAS.md` |
