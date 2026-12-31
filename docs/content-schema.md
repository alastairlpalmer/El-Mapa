# Content guide for authors

All Spanish text, answers and quest data are JSON files in `content/`. Code never
holds Spanish lines or correct answers. The schemas are in `src/content/schema.ts`.
The cross-file checks are in `src/content/validate.ts`.

## How to run the check

```bash
npm run content:check                         # the same as: npx tsx scripts/validate-content.ts
npx tsx scripts/validate-content.ts --verbose # also lists every missing art/audio file
npx vitest run tests/content                  # tests for the schemas, the checks and the real content
```

The check prints each problem with the file, the JSON path, the rule name and a message:

```
content/zones/zone1/quests/p-llegada.json
  ERROR  steps[5].words[3]  [unknown-word]  word "z1.la-cartera" is not in any words.json
```

An **error** gives exit code 1 and stops `npm run build`. A **warning** is only printed.

## Files

```
content/
  grammar/powers.json              grammar powers and tool cards
  story/recaps.json                the story so far, for the book
  village/village.json             the names on the village map (home page)
  story/opening.json               the Spanish words of the opening film
  player/player.json               names and lines for the player's character
  zones/zone1/
    zone.json                      zone data, characters, quest order, unlock rule
    words.json                     all words of the zone
    quests/p-llegada.json          one file for each quest
    letters/rosa-01.json           one file for each letter
    postcards/plaza.json           one file for each postcard
```

- Every file has `"review": "not_reviewed"` or `"reviewed"`. Change it to `"reviewed"` only after a native speaker of Castilian Spanish has checked the file. If you change Spanish text in a reviewed file, set it back to `"not_reviewed"`.
- Unknown fields are errors. This finds spelling mistakes in field names.
- The file name comes from the id: `z1.p-llegada` → `quests/p-llegada.json`, `z1.letter-rosa-01` → `letters/rosa-01.json`, `z1.postcard-plaza` → `postcards/plaza.json`.

## Ids

Ids use lower-case letters a–z, digits and hyphens. No accents, no ñ, no spaces (`z1.la-lampara`, not `z1.la-lámpara`).

| Thing                                              | Pattern                                                                                                                                           | Example                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Word                                               | `z<zone>.<slug>`                                                                                                                                  | `z1.la-mesa`                                    |
| Quest                                              | `z<zone>.<code>-<slug>`. Code: `p` (prologue), `q1`…`q9` (main quest), `boss` (final event), `c1`… (culture lesson), `f1`… (favour: a side quest) | `z1.p-llegada`, `z1.q1-plaza`, `z1.boss-fiesta` |
| Step or task                                       | `z<zone>.<code>.s<number>`, with an optional `.<number>` for several steps inside one step of the plan                                            | `z1.p.s1`, `z1.p.s6.3`                          |
| Letter                                             | `z<zone>.letter-<slug>`                                                                                                                           | `z1.letter-rosa-01`                             |
| Postcard                                           | `z<zone>.postcard-<slug>`                                                                                                                         | `z1.postcard-plaza`                             |
| Character, place, region, grammar power, tool card | `<slug>`                                                                                                                                          | `javi`, `la-voz`, `tu-usted`                    |
| Scene, scene object                                | slugs joined by dots                                                                                                                              | `casa.hall`, `hall.mesa`                        |
| Image, audio                                       | path inside `assets/`                                                                                                                             | `art/objects/mesa.svg`, `audio/z1/la-mesa.mp3`  |

A step id must start with the code of its quest: steps of `z1.q1-plaza` start with `z1.q1.`. Player data in Supabase refers to these ids, so do not change an id after release.

## Text rules

- Castilian Spanish (Spain). Write all accents, ñ, ¿ and ¡. Every `?` needs a `¿`, and every `!` needs a `¡`.
- No space at the start or the end of a text.
- **Placeholders in Spanish text** (`es`, `answer`, `text`, `examples`):
  - `{playerName}`: the player's name.
  - `{g:querido|querida}`: the first form if the player chose the masculine address form, the second if feminine.
- **Placeholders in English text** (`en`): `{playerName}` and `{newWordCount}` (for the session summary).
- Any other `{...}` is an error. So is a `{` without `}`.

## words.json

```json
{
  "review": "not_reviewed",
  "zone": 1,
  "words": [
    {
      "id": "z1.la-mesa",
      "es": "la mesa",
      "en": "the table",
      "gender": "f",
      "partOfSpeech": "noun",
      "image": "art/objects/mesa.svg",
      "zone": 1,
      "tags": ["house", "furniture"]
    }
  ]
}
```

- `partOfSpeech`: `noun`, `verb`, `adj`, `chunk`, `number` or `other`. A noun needs `gender` (`m` or `f`) and has its article in `es`.
- Optional: `audio`, `alternatives` (other accepted answers), `note` (short English note for the word card), `core` (default `true`; set `false` for extra words that do not count for the zone unlock rule).
- A missing image or audio file is only a warning.

## zone.json

`quests` lists every quest of the zone in play order. A quest with `"status": "planned"` has no file yet. A quest with `"status": "ready"` must have a file in `quests/`, with the same `requires`.

```json
{
  "id": "z1.q1-plaza",
  "kind": "main",
  "title": { "es": "En la plaza", "en": "In the plaza" },
  "place": "plaza",
  "requires": ["z1.p-llegada"],
  "status": "planned"
}
```

- `kind`: `prologue`, `main`, `boss`, `culture` or `side`. A `side` quest (a favour) has the quest code `f1`, `f2`… It is free play: the next quest, the boss and the map pieces do not count it. The map page lists it under the stops.
- `characters`: every `speaker` in a quest must be in this list. `"kind": "object"` is for things with a voice, such as the old radio.
- `unlock`: when the next zone opens. `{ "zone": 1, "bossQuest": "z1.boss-fiesta", "minKnownShare": 0.8, "listeningCheck": null }`. `null` means "not decided yet" and gives a warning.

## Quest files

```json
{
  "review": "not_reviewed",
  "id": "z1.q1-plaza",
  "zone": 1,
  "title": { "es": "En la plaza", "en": "In the plaza" },
  "place": "plaza",
  "minutes": 10,
  "requires": ["z1.p-llegada"],
  "newWords": ["z1.buenos-dias"],
  "steps": [],
  "passAccuracy": 0.7,
  "rewards": [{ "kind": "friend", "characterId": "tomas" }]
}
```

- `newWords`: the words this quest adds to the review queue. Each one must be in the `introduces` list of one step and in the `words` of at least one task. A word can be a new word of one quest only.
- `passAccuracy`: 0.7 means 70%. If some tasks have `"check": true`, only those count. If no task has it, all tasks count.
- `rewards`: `restore_place` (`placeId`), `open_room` (`roomId`), `map_piece` (`regionId`), `postcard` (`postcardId`), `tool_card` (`grammarId`), `grammar_power` (`powerId`), `friend` (`characterId`).
- `culture` (only for culture lessons, quest code `c1`…): `{ "person": "Diego Velázquez", "rights": "public_domain", "sources": ["https://www.museodelprado.es/..."] }`. `rights` is `public_domain`, `describe_only` or `new_recordings`. At least one source URL is needed.

### Fields that every step can have

| Field        | Meaning                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`       | `line`, `narration`, `note`, `letter`, `setting`, `summary` or `task`                                                                                |
| `id`         | Step id                                                                                                                                              |
| `scene`      | Optional. The scene to show from this step on, for example `casa.hall`                                                                               |
| `introduces` | Optional. New words the player meets for the first time on this step. The game shows a word card (picture, audio, text) for each one. **Maximum 3.** |

### The rule "maximum 3 new words on a screen"

A program cannot know which Spanish words are new in free text. So the author says it: `introduces` lists the new words of each step, and one step is one screen. The check then makes sure that:

- no step introduces more than 3 words (error),
- every word in `newWords` is introduced by a step (error) and only words from `newWords` are introduced (error),
- no new word is used in a line or a task before its step of introduction (warning), and no word is introduced twice (warning).

The check does not read the Spanish text itself. A native-speaker review must still confirm that a line holds no other unknown words.

### Step kinds

**`line`**: a character says something. No answer is needed. `audioOnly: true` hides the text (listening); captions stay available.

```json
{
  "kind": "line",
  "id": "z1.q1.s7.1",
  "speaker": "tomas",
  "es": "Muy bien. Soy amigo de Rosa. Hasta luego.",
  "en": "Very well. I am Rosa’s friend. See you later.",
  "words": ["z1.muy-bien"]
}
```

**`narration`**: English narration.

```json
{ "kind": "narration", "id": "z1.p.s0.3", "scene": "casa.outside", "en": "You arrive in Villaluz." }
```

**`note`**: a short grammar or culture note. `toolCard` is the id of a tool card in `powers.json`.

```json
{
  "kind": "note",
  "id": "z1.q1.s6",
  "en": "“Usted” is the polite “you” for older people and strangers.",
  "toolCard": "tu-usted"
}
```

**`letter`**: shows a letter.

```json
{ "kind": "letter", "id": "z1.p.s5.1", "letter": "z1.letter-rosa-01", "introduces": ["z1.mira"] }
```

**`setting`**: asks the player for a setting. `playerName` has no options. `addressForm` needs the two options `m` and `f`.

```json
{
  "kind": "setting",
  "id": "z1.p.s0.2",
  "setting": "addressForm",
  "en": "How should characters talk to you?",
  "options": [
    { "value": "m", "examples": ["querido", "bienvenido", "encantado"] },
    { "value": "f", "examples": ["querida", "bienvenida", "encantada"] }
  ]
}
```

**`summary`**: the end-of-session summary.

```json
{
  "kind": "summary",
  "id": "z1.p.s9",
  "en": "{newWordCount} new words. Come back tomorrow to keep them bright."
}
```

**`task`**: the player does something. See the next section.

### Tasks

Every task has `"kind": "task"`, an `id`, a `type` and `words` (the word ids the task practises, for the review system; the list can be empty). Optional for every task: `instruction` (one short English line, maximum 120 characters), `hint` (English, shown after a mistake), `check`, `scene`, `introduces`.

A `prompt` is the character line that belongs to the task: `{ "speaker": "javi", "es": "¡Hola!", "en": "Hello!" }`. Add `"audioOnly": true` for listening.

Each task type has its own fields. A field from another type is an error.

**`name_object`**: says or types the name of an object in the scene. The accepted answers are the word's `es` and `alternatives`.

```json
{
  "kind": "task",
  "id": "z1.p.s7.2",
  "type": "name_object",
  "word": "z1.la-mesa",
  "objectId": "hall.mesa",
  "words": ["z1.la-mesa"],
  "introduces": ["z1.la-mesa"]
}
```

**`listen_choose`**: hears audio, chooses a picture or a text. Needs `prompt` and 2 or more `options`. An option has `es` or `en`; a picture option has `image` and `en` (the description). At least one option is `correct`.

```json
{
  "kind": "task",
  "id": "z1.p.s2",
  "type": "listen_choose",
  "prompt": {
    "speaker": "javi",
    "es": "Soy Javi. Soy el cartero.",
    "en": "I am Javi. I am the postman."
  },
  "options": [
    { "image": "art/objects/cartero.svg", "en": "a postman", "correct": true },
    { "image": "art/objects/panadera.svg", "en": "a baker", "correct": false }
  ],
  "words": ["z1.soy", "z1.el-cartero"]
}
```

**`listen_type`**: hears audio, types it (dictation). Needs `prompt` and `answer`.

```json
{
  "kind": "task",
  "id": "z1.q1.s9",
  "type": "listen_type",
  "prompt": { "speaker": "tomas", "es": "Buenos días.", "en": "Good morning.", "audioOnly": true },
  "answer": ["Buenos días"],
  "words": ["z1.buenos-dias"]
}
```

**`read_choose`**: reads a `prompt` or a `letter`, then answers a `question`.

```json
{
  "kind": "task",
  "id": "z1.p.s5.2",
  "type": "read_choose",
  "letter": "z1.letter-rosa-01",
  "question": { "en": "What does Rosa want?" },
  "options": [
    { "en": "Look at the map", "correct": true },
    { "en": "Sell the house", "correct": false }
  ],
  "words": ["z1.mira", "z1.el-mapa"]
}
```

**`read_find`**: reads a `text` (a sign, a list, a note), taps the `target` object in the scene. `distractors` is optional.

```json
{
  "kind": "task",
  "id": "z1.q2.s1",
  "type": "read_find",
  "text": { "es": "pan", "en": "bread" },
  "target": "bakery.pan",
  "words": ["z1.el-pan"]
}
```

**`say_repeat`**: repeats the `say` line, by voice or typed. `answer` must include the `say` text.

```json
{
  "kind": "task",
  "id": "z1.q1.s7.2",
  "type": "say_repeat",
  "say": { "es": "Hasta luego.", "en": "See you later." },
  "answer": ["Hasta luego."],
  "words": ["z1.hasta-luego"]
}
```

**`dialogue_choice`**: chooses what to say, by tap or voice. Needs `prompt` and 2 or more `options`; each option needs `es`.

```json
{
  "kind": "task",
  "id": "z1.q1.s3",
  "type": "dialogue_choice",
  "prompt": {
    "speaker": "tomas",
    "es": "Mucho gusto. ¿De dónde eres?",
    "en": "Nice to meet you. Where are you from?"
  },
  "options": [
    { "es": "Soy de Inglaterra.", "correct": true },
    { "es": "Soy de España.", "correct": false }
  ],
  "words": ["z1.mucho-gusto", "z1.de-donde-eres", "z1.soy-de", "z1.inglaterra"]
}
```

**`fill_gap`**: types the missing word. `text` holds exactly one gap, written `___` (three underscores). `en` is the meaning of the full sentence.

```json
{
  "kind": "task",
  "id": "z1.q1.s2",
  "type": "fill_gap",
  "prompt": {
    "speaker": "tomas",
    "es": "Me llamo Tomás. ¿Cómo te llamas?",
    "en": "My name is Tomás. What is your name?"
  },
  "text": "Me llamo ___.",
  "en": "My name is ...",
  "answer": ["{playerName}"],
  "words": ["z1.me-llamo"]
}
```

**`build_sentence`**: puts `tiles` in order. Each `answer` is a full sentence with punctuation. The check makes sure the tiles can form every answer (each tile used once; capitals and punctuation are ignored). Extra tiles are distractors.

```json
{
  "kind": "task",
  "id": "z1.q1.s5",
  "type": "build_sentence",
  "tiles": ["Bien", "gracias", "¿Y", "usted?"],
  "answer": ["Bien, gracias. ¿Y usted?"],
  "en": "Well, thank you. And you?",
  "words": ["z1.bien", "z1.y-usted"]
}
```

**`match_pairs`**: matches words to their picture, audio or English meaning. `pairs` holds 2–8 word ids. With `"matchWith": "image"`, each word needs an image.

```json
{
  "kind": "task",
  "id": "z1.q2.s7",
  "type": "match_pairs",
  "matchWith": "image",
  "pairs": ["z1.el-pan", "z1.la-leche", "z1.el-queso"],
  "words": []
}
```

**`pay_coins`**: hears or reads a price, pays with coins. `priceCents` is the price in euro cents. `wallet` (optional) is the list of coins the player holds, in cents; it must be able to pay the exact price.

```json
{
  "kind": "task",
  "id": "z1.q2.s3.1",
  "type": "pay_coins",
  "prompt": { "speaker": "carmen", "es": "Un euro.", "en": "One euro.", "audioOnly": true },
  "priceCents": 100,
  "wallet": [200, 100, 50, 50],
  "words": ["z1.uno", "z1.el-euro"]
}
```

**`free_write`**: writes freely (checked in Phase 4). Optional: `starter` (Spanish text that starts the entry), `minWords`.

```json
{
  "kind": "task",
  "id": "z1.q7.s4",
  "type": "free_write",
  "instruction": "Write a short letter to Rosa.",
  "starter": "Hola, Rosa:",
  "minWords": 10,
  "words": []
}
```

## Letters

```json
{
  "review": "not_reviewed",
  "id": "z1.letter-rosa-01",
  "zone": 1,
  "from": "rosa",
  "title": { "en": "Rosa’s first letter" },
  "lines": [{ "es": "Mira el mapa.", "en": "Look at the map." }],
  "glosses": [
    { "text": "Mira", "en": "look", "word": "z1.mira" },
    { "text": "el mapa", "en": "the map", "word": "z1.el-mapa" }
  ]
}
```

`glosses` gives the meaning the player sees after a tap on a word or phrase. Add `word` if it is a vocabulary word; the game then records the tap as a lookup. Each gloss must appear in the letter (error). A word in the letter with no gloss gives a warning. For `{g:querido|querida}`, write one gloss for each form.

## Postcards

```json
{
  "review": "not_reviewed",
  "id": "z1.postcard-plaza",
  "zone": 1,
  "title": { "es": "La plaza", "en": "The plaza" },
  "fact": { "en": "One short fact." },
  "sources": ["https://example.org/source"]
}
```

At least one source URL is needed for every postcard.

## player/player.json

The Spanish of the character screen. See `docs/character.md`.

| Field             | Meaning                                                                   |
| ----------------- | ------------------------------------------------------------------------- |
| `address`         | The two forms: `m` and `f`                                                |
| `parts[].id`      | The part of the character, such as `hair`. The code has the same ids      |
| `parts[].title`   | The name of the part, in Spanish and English                              |
| `options[].id`    | The choice. The image files use the same id                               |
| `options[].es/en` | The label                                                                 |
| `options[].line`  | The sentence that the character says. It has a voice file. `{g:}` is used |
| `options[].zone`  | Only for keepsakes: the zone that gives it                                |

## grammar/powers.json

```json
{
  "review": "not_reviewed",
  "powers": [
    {
      "id": "la-voz",
      "name": { "es": "La Voz", "en": "The voice" },
      "grammar": "Present tense, ser and estar, el/la/un/una, hay",
      "zone": 1,
      "description": "The player can talk and act in the present."
    }
  ],
  "toolCards": [
    {
      "id": "tu-usted",
      "title": { "en": "tú and usted" },
      "power": "la-voz",
      "zone": 1,
      "status": "planned",
      "summary": "“Usted” is the polite “you” for older people and strangers."
    }
  ]
}
```

A tool card with `"status": "ready"` needs a `summary` and exactly 3 `examples` (`{ "es": ..., "en": ... }`). A `planned` card is a stub.

## echo/echo.json

El Pozo de los Ecos, the dictation game. The rounds are built from the player's words and the lines of finished quests (`src/learner/echo.ts`). This file holds only the name and one line of help.

```json
{
  "review": "not_reviewed",
  "title": { "es": "El Pozo de los Ecos", "en": "Echo well" },
  "help": "Hear words and lines from your journey. Type what the echo says."
}
```

## story/recaps.json

The Story page in Rosa's book shows one short recap for each finished main quest and favour. The key is the quest id.

```json
{
  "review": "not_reviewed",
  "recaps": {
    "z1.q1-plaza": "You met Don Tomás on his bench by the fountain. He was Rosa’s friend, and he welcomed you to Villaluz."
  }
}
```

- One or two English sentences, in the past tense, 240 characters or less. Say what happened. End with what is still unknown, if that fits.
- No placeholders such as `{playerName}`.
- A quest with no recap is not on the page. This is not an error. Culture lessons are never on the page.
- An id with no quest is an error (`unknown-quest`).
- Letters come from the `letter` steps of the quest. Do not copy them here.

## village/village.json

The Spanish names on the village map, the home page (`docs/village.md`).

- One name for each place and each animal, 16 characters or less, with the article.
- Each one must be a word of the game, spelled the same (`unknown-word`). So it has a voice file and an English meaning.

## story/opening.json

The opening film (`docs/opening.md`) shows three Spanish words that fly to the globe.

```json
{ "review": "not_reviewed", "words": ["hola", "la casa", "el sol"] }
```

- Three words, 14 characters or less.
- Each one must be a word of the game, spelled the same (`unknown-word`).

## challenge/challenge.json

Desafío, the challenge replays. Each finished quest can be played again, harder (`src/engine/challenge.ts`):

| First play                           | Challenge                 |
| ------------------------------------ | ------------------------- |
| Word tiles (build_sentence)          | The whole sentence, typed |
| Sound-only choice, 10 words or fewer | Type what you hear        |
| Word cards, hints, settings          | Left out                  |
| Pass mark of the quest               | 80%, every task counts    |

Lines with a placeholder do not change. The best result is saved as 0–3 stars. This file holds the name, the help, the two new instructions and the summary.

```json
{
  "review": "not_reviewed",
  "title": { "es": "Desafío", "en": "Challenge" },
  "help": "Play a finished quest again with less help: more typing, more listening, no hints.",
  "instructions": {
    "listen": { "en": "Listen, then type what you hear.", "es": "Escucha y escribe lo que oyes." },
    "write": { "en": "Write the whole sentence in Spanish.", "es": "Escribe la frase entera." }
  },
  "summary": "Challenge over. Your stars are on the map."
}
```

## List of cross-file rules

| Rule name                                                                  | Level   | What it checks                                                                     |
| -------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `schema`, `json`                                                           | error   | The file is valid JSON and has the correct shape                                   |
| `duplicate-id`                                                             | error   | No id is used twice (words, quests, steps, letters, postcards, powers, tool cards) |
| `unknown-word`                                                             | error   | Every word id exists in a `words.json`                                             |
| `new-word-zone`, `new-word-twice`                                          | error   | New words belong to the quest's zone, and to one quest only                        |
| `new-word-not-practised`, `new-word-not-introduced`                        | error   | Each new word is in a task and in an `introduces` list                             |
| `max-new-words`, `introduces-not-new`                                      | error   | Maximum 3 new words on a step                                                      |
| `used-before-introduced`, `introduced-twice`                               | warning | Order of introduction                                                              |
| `unknown-quest`, `requires-cycle`                                          | error   | `requires` and the unlock rule point at quests that exist                          |
| `missing-quest-file`, `unlisted-quest`, `zone-list-mismatch`               | error   | `zone.json` and the quest files agree                                              |
| `step-id-prefix`, `file-name`, `zone-mismatch`, `missing-file`             | error   | Ids, file names, zone numbers and folders agree                                    |
| `unknown-speaker`, `unknown-letter`, `unknown-postcard`, `unknown-grammar` | error   | Other references exist                                                             |
| `options-correct`                                                          | error   | At least one option is correct (warning if all are correct)                        |
| `tiles-form-answer`, `answer-model`, `pair-needs-image`, `cannot-pay`      | error   | Task-specific rules                                                                |
| `culture`                                                                  | error   | A culture lesson has a rights value and at least one source                        |
| `gloss-not-in-letter` (error), `gloss-missing` (warning)                   |         | Letter glosses                                                                     |
| `missing-asset`, `open-decision`, `quest-status`, `unknown-file`           | warning | Things that are not finished yet                                                   |

## For programmers

- `src/content/schema.ts`: Zod schemas and TypeScript types. Browser-safe.
- `src/content/template.ts`: `renderSpanish`, `renderEnglish`, `templateErrors`. Browser-safe.
- `src/content/validate.ts`: `validateContent(bundle)`. Pure functions. Browser-safe.
- `src/content/parse.ts`: `checkContentFiles(rawJsonByPath)` (schemas + cross-file checks). Browser-safe.
- `src/content/index.ts`: for the app. `getContent()`, `requireContent()`, `indexContent()`. Uses Vite's `import.meta.glob`.
- `src/content/load.ts`: for Node only (the check script and tests). `loadContent()` reads `content/` from disk.
