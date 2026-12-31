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
| La fuente     | Conversations (Talk to people)        | Its first quest is complete      |

While a quest is open, the garden and the well are closed. They would take its place.

## Rules

| Case                      | What the game does                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| A tap on a place          | The game says the Spanish name. The character walks there (less than 1 second). The place opens   |
| A second tap              | No wait: the place opens at once                                                                  |
| A tap on a closed place   | A short message says what opens it. The place is grey and has a lock                              |
| The best next step        | A gold star, and a gold light behind the name. It is the same step as the main button on the card |
| Something new or to do    | A number or "New" on the name                                                                     |
| A tap on an animal        | It jumps. The game says its name and shows the English                                            |
| A tap on the character    | The character screen                                                                              |
| The hour of the day       | Morning, day, evening and night. For a test: `?hour=21`                                           |
| Known words of the region | More known words give the ground stronger colours                                                 |
| Reduced motion            | No walk and no moving things. The place opens at once                                             |
| A phone                   | The tall map. It scrolls. The card stays below it                                                 |

## One picture

The map is one picture of a 3D model. Ground, roads and buildings have the same sun and the same shadows. It is not a background with stickers on it. After the render, the script paints it with the brush of the game. So the map and the other scenes look the same.

The village is a little in the future: solar roofs, lines of light, a glass garden and drones (`design/art/art-bible.md`, 1.1). These parts are in `future.py`.

- Each hour has its own picture: `wide-day.webp`, `tall-night.webp`. The game loads only one.
- Each place has a small outline file (`wide-plaza.webp`). The game shows the big picture through it. So a place can turn grey or light up, and the character can walk behind it.
- The animals and the sails of the mill are small separate pictures, because they move.

## Files

| File                           | Contents                                                                  |
| ------------------------------ | ------------------------------------------------------------------------- |
| `content/village/village.json` | The Spanish names. Each one must be a word of the game                    |
| `src/village/plan.ts`          | Where each place stands, and the roads. The wide and the tall map         |
| `src/village/usePlaces.ts`     | Which place is open, and what is new there                                |
| `src/village/Village.tsx`      | The map, the walk and the messages                                        |
| `src/village/village.css`      | The layout and the moving things                                          |
| `src/village/cutouts.json`     | Where each outline is. The art script writes it. Do not change it by hand |
| `scripts/art/village3d/`       | The 3D model                                                              |

| File of the model | Contents                                                         |
| ----------------- | ---------------------------------------------------------------- |
| `make.mjs`        | Runs all the steps                                               |
| `places.py`       | The buildings. One function for each place                       |
| `materials.py`    | Plaster, tiles, stone, wood, plants, water                       |
| `render.py`       | The land, the plants, the light and the camera                   |
| `scenery.json`    | Fields, walls and the houses of the neighbours                   |
| `animals.py`      | The donkey, the sheep, the cat and the sails                     |
| `future.py`       | Solar roofs, light, glass, drones                                |
| `finish.py`       | The sky, the far city, the glow, the outlines and the WebP files |
| `paint.mjs`       | The brush strokes                                                |

## Make the pictures again

Do this after a change in `plan.ts` or in the model. If not, the character walks beside the road.

| Command                                            | Use                            |
| -------------------------------------------------- | ------------------------------ |
| `npm run art:village -- --fast`                    | A rough look, some minutes     |
| `npm run art:village`                              | All pictures, about 40 minutes |
| `npm run art:village -- --shape tall --time night` | One picture                    |

It needs [uv](https://docs.astral.sh/uv/). Blender comes as a Python package, so there is nothing else to install.

## Add a place

1. Add its id to `PLACE_IDS`, and its position and road to both maps in `plan.ts`.
2. Write its function in `places.py`. Run `npm run art:village`.
3. Add its Spanish name in `village.json`, and its English line in `villageCopy.ts`.
4. Add its state in `usePlaces.ts`, and what it opens in `DoorScreen.tsx`.
