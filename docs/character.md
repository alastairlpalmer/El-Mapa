# The player's character

The player makes their own character. Each choice is a Spanish sentence that the character says.

## Where the player sees it

| Place           | What it shows                                              |
| --------------- | ---------------------------------------------------------- |
| First start     | The character screen, one time, after the ticket questions |
| Home            | The character in the hall, and the "You" button            |
| Settings        | Face, name, and a button to the screen                     |
| Quests          | The face next to the player's own words. The mouth moves   |
| Map             | The face on the region where the player is                 |
| End of a region | A line about the new keepsake                              |

## Data

- The look is in `profile.settings.character`: one id for each part. It is in the online save and in the save file. There is no database change.
- A missing or unknown id becomes the default choice. Old saves work.
- `addressForm` (`m` or `f`) controls the Spanish words, not the look.
- The name, the form and the look are saved when the screen closes (`savePlayer` in `src/store/gameStore.ts`).

## Hats and level clothes

- Some choices have a `level` in `content/player/player.json`. They open when the player reaches that level. See `docs/levels.md`.
- Before that level, the choice is grey and shows the level. "Surprise me" does not use it.
- `hat` is a part of the look. An old save has no hat, so it becomes `none`.
- A hat that covers the head hides a bun.

## Spanish about the player

A line about the player must be correct for both forms.

| Do this                                    | Example                       |
| ------------------------------------------ | ----------------------------- |
| Use `{g:man\|woman}` when the word changes | `Estoy {g:cansado\|cansada}.` |
| In a tile task, give both words as tiles   | `cansado.` and `cansada.`     |

## Add a choice

1. Add the drawing and the id in `scripts/art/sources/player.mjs`. Run `npm run art -- art/player/`.
2. Add the id in `src/player/look.ts`.
3. Add the words in `content/player/player.json`.
4. For a colour, add the token in `src/ui/tokens.css`.
5. Make the voice file (`docs/voices.md`).
6. Run `npm run check`. The tests find a missing image, word or colour.

## Not checked yet

A native speaker has not checked `content/player/player.json`. Ask about these: "Llevo el pelo afro", "Llevo media melena", "Tengo la piel dorada", "Tengo canas".
