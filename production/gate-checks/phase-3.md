# Gate check: Phase 3 (Full Zone 1)

Date: 2026-12-23. Result: **NOT PASSED YET.** The code is done. The owner must play it.

## "Done when" criteria from the plan

| Criterion                                      | Status           | Evidence                                                                                              |
| ---------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------- |
| Zone 1 can be completed                        | Pass             | `tests/e2e/phase3.spec.ts` plays the Prologue, Quests 1–7 and La Fiesta del Pueblo to the end.        |
| Zone 2 opens only when the unlock rule is true | Pass             | `tests/unit/engine/unlocks.test.ts`. The e2e test checks the map: boss ✓, listening ✓, words not yet. |
| Owner play session                             | **Not done**     | The owner plays Zone 1 over several days.                                                             |
| Install on a phone, play offline               | **Not verified** | Tested in a desktop browser (offline reload works). Needs one try on the owner's phone.               |
| Native-speaker check of the Spanish            | **Not done**     | All content files are `not_reviewed`.                                                                 |
| Final art, sound, voices                       | **Not done**     | All new art is placeholder. Waits for the art and audio decisions.                                    |

## Phase 3 task list

| Task                                       | Status   | Notes                                                                                     |
| ------------------------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| Quests 3–7 and La Fiesta del Pueblo        | Done     | 84 new words. 4 new scenes. The Fiesta has the 5 audio-only items of the listening check. |
| El Mapa screen                             | Done     | Rosa's book, "Map" page: each quest, map pieces, the 3 conditions for the next region.    |
| Unlock rules                               | Done     | From Phase 1. Culture lessons are now free play (the door does not offer them).           |
| Postcards and El Museo, tool cards         | Done     | "Museum" page. 4 postcards, 2 tool cards (gender, present tense).                         |
| Journal (guided writing)                   | Done     | Opens after Quest 4. 5 pages with a start, help words and an example. Not marked.         |
| Stats screen                               | Done     | Words by state, days played, first-try accuracy. No streaks.                              |
| Save export and import                     | Done     | Settings → Save file.                                                                     |
| PWA                                        | Done     | `vite-plugin-pwa`: manifest, icons, offline cache of all game files.                      |
| La Galería del Tiempo, culture lessons 1–3 | Done     | Velázquez (Las Meninas), Sorolla, the jota. "Gallery" page in the book.                   |
| Polish pass (/team-polish)                 | Not done | The studio template is not installed (decision 1). Polish waits for final art.            |

## Known gaps (small)

| Gap                                                                | Why                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| The map is a list, not a drawn map.                                | Needs the map art from the illustrator.                |
| Rooms that quests open (bedroom, study, photo wall) have no scene. | Need art. The rewards are saved.                       |
| Journal pages get no feedback.                                     | Phase 4 (AI feedback) adds it.                         |
| Culture lessons describe the paintings; they do not show them.     | No image files yet. Public-domain images can be added. |

## What the owner must do to pass the gate

1. Play Zone 1 on the live site, over a few days.
2. On your phone: open the site, then "Add to Home Screen". Open it once with no signal.
3. Say what felt too hard, too easy or wrong.
