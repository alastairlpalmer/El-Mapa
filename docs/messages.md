# Los recados (the messenger game)

Free play. It trains two skills that the night walk does not: to understand a full sentence by ear, and to say a full sentence. Code: `src/messages/`. Content: `content/messages/messages.json`.

## One round

| Part       | The player                                                                             |
| ---------- | -------------------------------------------------------------------------------------- |
| 1. Collect | Goes to each person and hears one sentence. "Show the words" gives the text.           |
| 2. Find    | Goes to the person who waits. Reads the meaning in English and picks the right message |
| 3. Say     | Says it: word tiles for a new message, no tiles for a known one. Speech always works.  |

| Result                                              | Stamps |
| --------------------------------------------------- | ------ |
| From memory, no help                                | 5      |
| With tiles, no help                                 | 3      |
| With help: a wrong pick, "Hear it again", one error | 2      |
| The game showed the sentence                        | 1      |

## Rules

- The first round has 2 messages. The next five have 3. Then 4.
- One place is for a message that the player knows, if there is one. The others are new, in the order of the story.
- The message that the player said longest ago comes back first.
- When the game has to show a known message, it is new again.
- Each person gives one message in a round. Nobody waits for their own message. With one possible message, the player does not pick.
- `mix`: from 8 known messages in two zones, a round with messages from every zone. All from memory.
- A zone where the player knows every message has a star.
- Stamps never go down. No timer. After two wrong sentences the game shows the answer. The message comes back later.
- A message gives no rating to the word progress, the same as a review sentence.
- A message opens when its quest is complete.
- Stamps open the album: nine true stories about messages. A story of the Americas has no picture until an adviser agrees (art bible 16.4).

## Add content

| Field      | Use                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `homes`    | A person and the scene where they stand                                                             |
| `messages` | `after` = the quest. Use only words and grammar that the player met by then. `also` = other orders. |
| `mix`      | The name of the round with all zones                                                                |
| `names`    | Names that can start a sentence. They keep the capital on a tile.                                   |
| `stamps`   | A story. It needs a source. The picture is optional.                                                |

Then run `npm run content:check` and `npm run voices`.

Saved in the player settings: `messages: { stamps, runs, clean, storiesRead }`.
