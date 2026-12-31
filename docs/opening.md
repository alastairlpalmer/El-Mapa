# The opening film

The film plays each time the page loads. It shows the aim of the story. Length: 13 seconds.

## What happens

| Time    | Picture                                                                                  | Line                                                  |
| ------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 0–3 s   | A faded globe comes near and turns fast. It stops at Spain.                              | Your great-aunt Rosa is lost inside a magic map.      |
| 3–7 s   | A gold route goes to the years 1200, 1211, 1519 and 1812. A picture opens at each stop.  | Follow her through Spain, the Americas and 800 years. |
| 7–10 s  | Three Spanish words fly into the globe. A wave of colour goes around the world.          | Every Spanish word you learn brings the colour back.  |
| 10–13 s | The title opens on its scroll. A pin falls on Villaluz. The camera flies into the globe. | (the same line)                                       |

## Rules

| Case                                        | What the game does                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| "Skip", Escape or Enter                     | Goes to the game at once.                                                       |
| A touch                                     | Turns the sound on, if the browser waits for a touch. If not, goes to the game. |
| Settings, "Opening film: Off"               | No film. This device only.                                                      |
| Reduced motion, or no WebGL 2               | One still picture with one line and a "Continue" button.                        |
| The world picture needs more than 4 seconds | No film.                                                                        |
| The game loads itself again after an update | No second film.                                                                 |
| The page opens from a "new password" email  | No film.                                                                        |
| End-to-end tests                            | No film. Add `?opening=on` to see it. `?opening=off` works everywhere.          |

## Sound

The sound is made in code, from the instruments of the game (`src/sound/synth.ts`). It is in D, like the music of Villaluz. There are no sound files.

| Moment                   | Sound                                            |
| ------------------------ | ------------------------------------------------ |
| The globe turns          | Wind. It is louder when the globe turns faster.  |
| The journey              | Guitar, hands and box drum. A bell at each stop. |
| A word touches the globe | A bell and a drum beat. Each bell is higher.     |
| The wave of colour       | A big guitar chord, then bells that climb.       |
| The title                | Paper, then the theme of Villaluz.               |

- Most browsers play no sound before the first touch. The film then shows a "Sound on" button. The sound joins at the right place.
- Some browsers allow sound at once for a page that the player uses often. Then the film starts with sound.
- "Game sounds: Off" in Settings also turns off the sound of the film.

## Files

| File                            | Contents                                                      |
| ------------------------------- | ------------------------------------------------------------- |
| `src/opening/film.ts`           | The plan: time, camera, route, words, colour. No drawing.     |
| `src/opening/globe.ts`          | The globe (WebGL).                                            |
| `src/opening/overlay.ts`        | The route, the pins and the sparks.                           |
| `src/opening/sound.ts`          | The sound: notes, wind, and playing in step with the picture. |
| `src/opening/openingCopy.ts`    | The English lines.                                            |
| `content/story/opening.json`    | The three Spanish words.                                      |
| `scripts/art/sources/world.mjs` | The world map. Run `npm run art -- opening` after a change.   |

To change the length of a part, change `BEATS` and the times below it in `film.ts`. The tests check that each line stays for 3 seconds or more.

The coast lines come from [Natural Earth](https://www.naturalearthdata.com/) (public domain).
