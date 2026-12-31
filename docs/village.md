# The village map (home page)

After the Prologue, the home page is a map of Villaluz. Each part of the game is a place on the map.

## The places

| Place         | Opens                                 | Closed until                     |
| ------------- | ------------------------------------- | -------------------------------- |
| La plaza      | The next quest, or the last one again |                                  |
| El jardín     | Daily review, or practice             | The player knows some words      |
| La casa       | The hall: the things of the player    |                                  |
| El correo     | Los recados (Messenger)               | Its first quest is complete      |
| El taller     | Word rules                            | Its quest is complete            |
| El pozo       | Echo well                             | The player knows more words      |
| El farol      | Night walk                            | The player knows 4 words to find |
| El cuadro     | Gallery                               |                                  |
| El museo      | Museum                                |                                  |
| La biblioteca | Story                                 |                                  |
| La escuela    | Journal                               |                                  |
| La torre      | Stats                                 |                                  |
| El mundo      | The map of the regions, and travel    |                                  |

While a quest is open, the garden and the well are closed. They would take its place.

## Rules

| Case                      | What the game does                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| A tap on a place          | The game says the Spanish name. The character walks there (less than 1 second). The place opens |
| A second tap              | No wait: the place opens at once                                                                |
| A tap on a closed place   | A short message says what opens it. The place is faded and has a lock                           |
| The best next step        | A gold star and a gold edge. It is the same step as the main button on the card                 |
| Something new or to do    | A number or "New" on the name                                                                   |
| A tap on an animal        | It jumps. The game says its name and shows the English                                          |
| A tap on the character    | The character screen                                                                            |
| The hour of the day       | Morning, afternoon, evening and night light. For a test: `?hour=21`                             |
| Known words of the region | More known words give the ground stronger colours                                               |
| Reduced motion            | No walk and no moving things. The place opens at once                                           |
| A phone                   | The tall map. It scrolls. The card stays below it                                               |

## Files

| File                              | Contents                                                          |
| --------------------------------- | ----------------------------------------------------------------- |
| `content/village/village.json`    | The Spanish names. Each one must be a word of the game            |
| `src/village/plan.ts`             | Where each place stands, and the roads. The wide and the tall map |
| `src/village/usePlaces.ts`        | Which place is open, and what is new there                        |
| `src/village/Village.tsx`         | The map, the walk and the messages                                |
| `src/village/village.css`         | The layout and the moving things                                  |
| `scripts/art/sources/village.mjs` | The paintings. The roads come from `plan.ts`                      |

After a change in `plan.ts`, run `npm run art -- art/village/ground`. If not, the character walks beside the painted road.

## Add a place

1. Add its id to `PLACE_IDS`, and its position and road to both maps in `plan.ts`.
2. Draw it in `scripts/art/sources/village.mjs`. Run `npm run art -- art/village/`.
3. Add its Spanish name in `village.json`, and its English line in `villageCopy.ts`.
4. Add its state in `usePlaces.ts`, and what it opens in `DoorScreen.tsx`.
