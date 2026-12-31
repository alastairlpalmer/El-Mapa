# La gente del pueblo (conversations)

Free play. The player goes to a region, meets a random person, and replies. Code: `src/talk/`. Content: `content/talk/talk.json`.

## One talk

| Part         | What happens                                                                           |
| ------------ | -------------------------------------------------------------------------------------- |
| The person   | Says a line. The Spanish is on the screen. "English" gives the meaning                 |
| The player   | Replies with a tap, the voice or the keyboard                                          |
| A good reply | Decides what the person says next                                                      |
| An odd reply | Correct Spanish that does not fit. The person says "¿Cómo?" and the player tries again |
| The end      | The full talk, to read and hear again. XP, as in the other games                       |

## Rules

- A talk opens when its quest is complete. The person must be in a place that the player knows.
- The next person is random, but never the same person two times in a row, if there is another.
- New talks come first. Then the talk from longest ago comes back.
- A known talk comes back **from memory**: the person's words are hidden, and the replies are in English. The player says or types the Spanish.
- No timer. No lost points.
- A talk gives no rating to the word progress.

## Two sources

| Source                   | Talks                                                       |
| ------------------------ | ----------------------------------------------------------- |
| `content/talk/talk.json` | Talks with choices, for Villaluz. They come first           |
| The word packs           | The short talk at the end of a pack, after the pack is done |

## Add a talk

| Field   | Use                                                                                  |
| ------- | ------------------------------------------------------------------------------------ |
| `id`    | `z1-carmen-5`. The number is the region where the person is                          |
| `after` | The quest. Use only words and grammar that the player met by then                    |
| `turns` | The first one starts the talk. A reply goes only to a later turn, so a talk must end |
| `to`    | The next turn. Missing = the talk ends                                               |
| `odd`   | The reply does not fit. It must still be correct Spanish                             |
| `also`  | Other correct ways to say it                                                         |

Then run `npm run content:check` and `npm run voices`. A line with no voice file uses the voice of the browser.

Saved in the player settings: `talk: { talks, done }`.
