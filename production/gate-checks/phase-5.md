# Gate check: Phase 5 (Zone 2 and the first time travel)

Date: 2026-12-23. Result: **NOT PASSED YET.** Built and tested. It needs an owner play session and a native-speaker review.

## Plan items

| Item                          | Status   | Evidence                                                                                                |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| El Camino content             | Done     | `content/zones/zone2/`: 97 words, 6 quests and the Santiago boss quest, 2 postcards, 1 letter prompt.   |
| Power El Mando (commands)     | Done     | Reward of Quest 2. Tool card "imperativo".                                                              |
| Power El Mañana (`ir a`)      | Done     | Reward of Quest 5. Tool card "ir-a".                                                                    |
| Power El Ayer (past tense)    | Done     | Reward of Quest 6 (the trip to 1211). Tool card "preterito".                                            |
| Culture lessons 4–6           | Done     | Picasso (described only), Gaudí (public domain), flamenco (new recordings). Each has sources.           |
| Time-travel effect on the map | Done     | `TimeTravel.tsx`: page curl, ink lines, colour wash. "Skip" button. Short with "Reduce motion".         |
| Travel between zones          | Done     | Map page: "Regions" list. Zone 2 opens after the Zone 1 boss and the listening check, or after a visit. |
| Optional: a village to walk   | Not done | Moved to `IDEAS.md`.                                                                                    |

## Tests

| Test                                         | Result                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run check`                              | Pass: 38 files, 922 tests. Content check: 0 errors.                      |
| `tests/unit/engine/zones.test.ts`            | Pass: open zones, active zone, new zone, never skip a zone.              |
| `tests/unit/scenes/contentScenes.test.ts`    | Pass: every scene in every quest has a scene definition.                 |
| `tests/e2e/phase5.spec.ts` (desktop, phone)  | Pass: load a Zone 1 save, travel, play all of Zone 2 with typed answers. |
| `tests/e2e/phase3.spec.ts`, `phase4.spec.ts` | Pass (no change to Zone 1).                                              |

## Open points

| Point                     | Owner       |
| ------------------------- | ----------- |
| Zone 2 art is placeholder | Visual work |
| Native-speaker review     | Owner       |
| Owner play session        | Owner       |

## What the owner must do to pass the gate

1. Finish Zone 1 (boss and listening check). The note "A new region is open" shows at home.
2. Open the book, Map page, "Travel to El Camino".
3. Play Zone 2 to Santiago. Write the playtest log in `production/playtest-log.md`.
