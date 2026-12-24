# Rosa's lantern (the night game)

Free play. The owner asked for it on 23 December 2026. Code: `src/lantern/`. Content: `content/lantern/lantern.json`.

## One walk

| Part    | The player                                                       | Lights                                                 |
| ------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| 1. Find | Hears a word, moves the light, touches the thing                 | 2 at the first try, 1 later or with help               |
| 2. Name | The wind blows the lights out. Says or types each name           | 5 at the first try, 3 at the second, 1 when it is back |
| 3. End  | The place is bright again. New pages open in the night notebook. |                                                        |

## Rules

- Only words that the player met and that have a picture. Due words first, then weak words. 4 words are enough.
- Lights never go down. No timer. An error costs nothing.
- A wrong thing says its own name. After two wrong names the game says the answer, and the word comes back at the end.
- Each name gives one rating to the word progress. A word that is already strong gets "hard" at most, because the player heard it some minutes before. After a clue it keeps its rating.
- A place opens with its quest. All zones have places; the lobby shows them by zone, with the picture of the map page.
- 3 of the 5 words to find come from the zone of the place, when the player knows enough of them. The other 2 are the weakest of all words. The other things in the dark come from the zone of the place too.
- Only names of things (nouns). A picture of "happy" or "to eat" has no clear name.

## Add content

| Field           | Use                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `places`        | A scene, the quest that opens it, its name                                                                        |
| `painted`       | Words that the background already shows. They are not hidden there.                                               |
| `leaveOut`      | Words whose picture is not a thing to find: by tag (numbers, days) or one by one                                  |
| `neverTogether` | Words with pictures that look alike. One walk has only one of each group.                                         |
| `clues`         | A sentence that replaces a word that the player knows well (stability 2 days or more). It must not hold the word. |
| `secrets`       | Pages of the notebook. Each needs a source. Then run `npm run voices`.                                            |

A thing that is an object of the scene (the map on the wall) stays in its place. Other things lie anywhere.

Saved in the player settings: `lantern: { lights, walks, pagesRead }`.
