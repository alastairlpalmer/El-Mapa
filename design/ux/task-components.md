# Task components

**Status: APPROVED by the owner on 2026-12-23 (v0.1). See `production/decisions.md` for changes.**

This file specifies screen S6: one component for each task type, and the shared pieces.
Layout, keys and focus rules are in `layout-and-interaction.md`. Spanish examples come from the plan. Components never hold Spanish text or answers: all come from `content/`.

Contents:

1. Rules for all tasks
2. Mistakes: the support ladder
3. Feedback: banner and wording
4. What the game records
5. Task types for the Prologue and Quest 1 (7 specs)
6. Task types for later phases (5 short notes)
7. Shared pieces: AccentBar, AudioButton, Hint, WordCard
8. Task states (one table for all types)
9. Quest progress: the ink path

## 1. Rules for all tasks

1. Each task is an action in the world. Each spec below gives the action as one verb.
2. A task has maximum 3 short lines of English instruction. Most have one line. From the third time the player sees a task type, the instruction line is hidden (the "?" hint button shows it again).
3. A task takes less than 2 minutes. No timer runs. Nothing disappears.
4. The first response control has focus when the task starts.
5. Feedback shows at once (less than 200 ms). The character reacts in the scene at the same time.
6. There is no auto-advance. "Continue" has focus after a correct answer.
7. The game saves when the player presses "Continue".
8. All parts work with touch, mouse and keyboard.
9. Focus mode is on (see `layout-and-interaction.md` section 4).

Task anatomy (the dock):

```
┌──── ink path ● ─ ● ─ ○ ─ ○ ───────────────────────┐
│ PROMPT      speaker line or object picture  ▶  🐢 │  what the world says or shows
│ INSTRUCTION one line of English (if needed)       │
│ RESPONSE    choices, input, tiles                 │  what the player does
│ FEEDBACK    banner: icon + text  [Continue]       │  shows after an answer
│ SUPPORT     (?) Hint   (EN) English               │  always in the same place
└───────────────────────────────────────────────────┘
```

## 2. Mistakes: the support ladder

There are no lives, no game over and no "failed" screen. A mistake gives more support.

### 2.1 Typed and built answers (`name_object`, `fill_gap`, `say_repeat`, `build_sentence`, `listen_type`)

| Event                        | What the game does                                                                                                                                                                                                                                                   | Rating effect              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Try 1 is wrong               | Orange banner + hint level 1 (the task's `hint`, or the picture again, or the audio again). The character looks puzzled, in a friendly way. The input keeps its text.                                                                                                | —                          |
| Try 2 is wrong               | Hint level 2: the English meaning shows, the slow audio plays one time, and the answer's shape shows: first letter and length (`l_  m___`). For tiles: the first tile goes to its place.                                                                             | —                          |
| Try 3 is wrong               | The answer shows in the banner with audio. The input clears. Instruction: "Type it to continue." (tiles: the tiles go to their places, the player presses "Continue"). The copy must match, with the normal checker rules. It cannot fail: the answer stays visible. | Again                      |
| The player copies the answer | Small restoration (pale colour). The quest continues.                                                                                                                                                                                                                | —                          |
| Later in the same session    | The word comes back one time, after 3 or more other tasks or at the end of the quest, as a short `name_object` or `listen_choose`.                                                                                                                                   | A new rating from that try |
| Next days                    | The word is due earlier (FSRS "Again").                                                                                                                                                                                                                              | —                          |

"Almost correct" (one wrong letter in a word of 5 letters or more): the first "almost" in a task is free. It does not count as a wrong try. The second "almost" counts as a wrong try.

### 2.2 Choice answers (`dialogue_choice`, `listen_choose`, `read_choose`)

| Event                               | What the game does                                                                                                                                             | Rating effect              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Wrong choice                        | Orange banner + hint. The wrong option gets a "tried" mark (a small ↺ icon and a dashed outline) and is not active. The audio plays again for listening tasks. | Again for the task's words |
| 2 options were there                | One option stays. The player chooses it, hears it, and continues.                                                                                              | —                          |
| 3 or 4 options, second wrong choice | English meaning of the prompt shows. One more wrong option goes out.                                                                                           | —                          |
| Only the correct option is left     | It gets the focus. The banner says: "It is this one."                                                                                                          | —                          |
| Later in the same session           | The word comes back one time (same rule as 2.1).                                                                                                               | A new rating               |

### 2.3 Speech (Phase 2)

| Event                                                    | What the game does                                              |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| The microphone hears nothing, or the text does not match | Not a wrong try. "I did not catch that. Try again, or type it." |
| A second time                                            | The typed input opens by itself. The microphone button stays.   |
| Recognised text is close (tolerant rule)                 | Correct.                                                        |

### 2.4 Adaptive support (plan: "Adaptive support")

| Quest accuracy (first try) | Change                                                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Less than 70%              | Hint level 1 shows from the start of each next task. Audio plays slowly the first time. English shows as with "Always show". |
| More than 95%              | The instruction line is hidden. Audio plays at normal speed. Hints show only on request or after a wrong try.                |

First meetings always keep picture, audio, text and English (teaching principle 2). The change of support is silent. The game does not tell the player that the level of support changed.

## 3. Feedback: banner and wording

### 3.1 The banner

```
 Correct            ┌────────────────────────────────────────┐
                    │ ✓  That's it.  la mesa            ▶    │  --color-correct
                    │                          [ Continue ]  │
                    └────────────────────────────────────────┘
 Correct + note     ┌────────────────────────────────────────┐
                    │ ✓  Correct. Note the accent: está  ▶   │  --color-correct
                    │                          [ Continue ]  │
                    └────────────────────────────────────────┘
 Almost             ┌────────────────────────────────────────┐
                    │ ≈  Almost. Check one letter.           │  --color-wrong (orange)
                    └────────────────────────────────────────┘
 Not yet            ┌────────────────────────────────────────┐
                    │ ↻  Not yet. Listen again.         ▶    │  --color-wrong (orange)
                    │    Hint: it starts with "la".          │
                    └────────────────────────────────────────┘
 Answer shown       ┌────────────────────────────────────────┐
                    │ ➜  Here it is: la lámpara         ▶    │  --color-surface + outline
                    │    Type it to bring the colour back.   │
                    └────────────────────────────────────────┘
```

| Rule                  | Detail                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Place                 | In the dock, between the response and the support row. It does not cover the input or the options.                                                                          |
| Signal                | Always three: colour + icon + text. Correct: `--color-correct`, tick. Not yet and almost: `--color-wrong` (orange), a turn-arrow or "≈" icon. Never red. Never a cross (✗). |
| Colour use            | The banner has a tinted background and a strong left edge. Text is `--color-text` on it, contrast 4.5:1 or more.                                                            |
| Sound                 | Correct: soft chime. Not yet: one soft, low, short tone (not a buzzer). Both follow the "Sounds" volume.                                                                    |
| Screen reader         | `role="status"`. The text is the full message.                                                                                                                              |
| Motion                | Small rise (`--motion-fast`). None with reduced motion. No shake.                                                                                                           |
| Time                  | The banner stays until the next action.                                                                                                                                     |
| Spanish in the banner | `lang="es"`, bold, with an audio button.                                                                                                                                    |

### 3.2 Wording rules

1. Short: 2 to 6 words, then the hint.
2. Kind. Talk about the answer, not about the player. Never "Wrong", "No", "Incorrect", "Fail", "Oops", "Try harder".
3. No jokes about the mistake. No exclamation marks for mistakes.
4. Say what to do next: listen, look, check one letter.
5. The correct text comes from a small set and changes, so it does not feel like a machine. In the world, the character's reaction is the main praise.
6. Do not praise too much. "That's it." is enough. Keep "¡Muy bien!" for the end of a quest.

### 3.3 Examples (English interface text)

| Case                          | Text                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------------- |
| Correct                       | "That's it." · "Yes." · "Correct." · "Javi understood you." · "Good ear." (listening)  |
| Correct, restoration          | "That's it. la mesa" + English at the first meeting                                    |
| Correct, accent missing       | "Correct. Note the accent: está"                                                       |
| Correct, ¿ ¡ missing          | No note (the checker ignores punctuation). The banner shows the full form: "¿Y usted?" |
| Correct, alternative accepted | "Yes. You can also say: mucho gusto"                                                   |
| Almost                        | "Almost. Check one letter." · "Almost. Look at the end of the word."                   |
| ñ missing                     | "Almost. This word needs ñ." (it counts as "almost", not as an accent note)            |
| Not yet, listening            | "Not yet. Listen again."                                                               |
| Not yet, choice with a clue   | "Not this one. Look at the sky." (the task's `hint`)                                   |
| Not yet, typed                | "Not yet. It starts with la."                                                          |
| Not yet, tiles                | "Not yet. The first two are right." (correct tiles from the left stay in place)        |
| Only one option left          | "It is this one."                                                                      |
| Answer shown                  | "Here it is: la lámpara. Type it to bring the colour back."                            |
| After the copy                | "Good. It comes back later."                                                           |
| Speech not caught             | "I did not catch that. Try again, or type it."                                         |
| Empty answer submitted        | No banner. The "Check" button is not active for an empty input.                        |

## 4. What the game records

For each task result, the game writes one `review_log` row for each word in `Task.words`, and updates `word_progress`.

| Field                                 | Value                                                                                                                               | In the plan's schema? |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `word_id`, `task_type`, `reviewed_at` | —                                                                                                                                   | Yes                   |
| `correct`                             | True if the first try was correct (accent note and alternatives count as correct; the free "almost" then correct counts as correct) | Yes                   |
| `rating`                              | See the table below                                                                                                                 | Yes                   |
| `attempts`                            | Number of tries, 1 to 4                                                                                                             | No (gap C9)           |
| `support`                             | List: `hint1`, `hint2`, `english`, `answer_shown`, `captioned`                                                                      | No (gap C9)           |
| `input_mode`                          | `tap`, `typed`, `spoken`, `tiles`                                                                                                   | No (gap C9)           |
| `lookups` (on `word_progress`)        | +1 for each word tapped for its meaning during a task, after its first meeting. Maximum 1 for each word in each task.               | Yes                   |

Rating (decision D16; the learner-systems owner can tune it):

| Result                                                                                     | FSRS rating                                                                           |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Correct on try 1, no support                                                               | Good                                                                                  |
| Correct on try 1, with a hint, English or a lookup                                         | Hard                                                                                  |
| Typed or built task: correct on try 2                                                      | Hard                                                                                  |
| Typed or built task: correct on try 3, or answer shown                                     | Again                                                                                 |
| Choice task: any wrong choice                                                              | Again                                                                                 |
| First meeting of a word (no retrieval yet: `dialogue_choice` with English shown, WordCard) | New card is created. No rating. The first rating comes from the first real retrieval. |
| Speech not caught                                                                          | No effect                                                                             |
| Slow audio or replay                                                                       | No effect. Listening again is good practice.                                          |

"Easy" is not used in the slice.

Quest accuracy = tasks correct on try 1 ÷ tasks with a check. Dialogue lines and first meetings do not count.

## 5. Task types for the Prologue and Quest 1

### 5.1 `dialogue_choice`

**Action in the world:** _Answer_ a person. The player chooses what to say. The player's character says it. The other person reacts.
**Not a quiz because:** the choices are the player's own lines in the talk, shown as speech bubbles, not "Which is correct?" The wrong choice gets a human reaction (Javi laughs kindly and says "¡Hola!" again), not a mark.

Used in: Prologue 1, 4. Quest 1 steps 1, 3, 4.

```
│ JAVI                               ▶   🐢    │
│ ¡Hola!                                       │
│ Hello!                    (first meeting)    │
│ What do you say?                             │
│ ╭──────────────────────╮ ╭──────────────────╮│
│ │ 1  ¡Hola!       ▶    │ │ 2  ¡Adiós!   ▶   ││  speech-bubble shape,
│ ╰──────────────────────╯ ╰──────────────────╯│  tail to the player side
│ (?) Hint   (EN) English                      │
```

| Step                                                  | Pointer / touch           | Keyboard                  |
| ----------------------------------------------------- | ------------------------- | ------------------------- |
| 1. Hear the line (plays one time by itself)           | ▶ or 🐢 to hear again     | R, S                      |
| 2. Hear an option (optional)                          | The small ▶ in the bubble | Focus the bubble, then R  |
| 3. Choose                                             | Tap the bubble            | 1 or 2, or arrows + Enter |
| 4. The player's line is spoken. The character reacts. | —                         | —                         |
| 5. Continue                                           | Tap "Continue"            | Enter                     |

Details:

- Instruction: "What do you say?" (1 line).
- Options are in random order each time, except "Sí / No" (fixed order).
- First meeting: the English of each new option shows under it in small text. Later: hidden, "English" (T) shows it.
- A scene clue can be part of the task ("the sun is in the sky"). The hint text points to it: "Look at the sky."
- Phase 2: a microphone button next to the bubbles. "Say your answer." The spoken text is matched to the options.
- One selection = one answer. There is no separate "Check" button. Reason: 2 options, low risk, faster flow. Activation is on pointer up, so a wrong touch can be cancelled.

Records: rating for each word in `words`. `input_mode`: `tap` or `spoken`.

### 5.2 `listen_choose`

**Action in the world:** _Recognise_ what a person or the radio said, and act: point to the right thing, tune the radio, show that you understood.
**Not a quiz because:** the sound comes from the world (Javi, the old radio, Don Tomás), and the answer is a thing to touch (a picture card, a radio button), not a line in a list.

Used in: Prologue 2 (2 pictures), Prologue 6 (5 vowels × 5 rounds), Quest 1 step 8 (× 3).

Picture form (Prologue 2):

```
│ JAVI                               ▶   🐢    │
│ ♪ Listen.               (text shows if       │
│                          captions rule allows)│
│ Who is Javi?                                 │
│ ┌───────────────┐   ┌───────────────┐        │
│ │   [picture:   │   │   [picture:   │        │
│ │    postman]   │   │    baker]     │        │
│ │       1       │   │       2       │        │
│ └───────────────┘   └───────────────┘        │
│ (?) Hint   (EN) English                      │
```

Vowel form (Prologue 6, the old radio). The 5 buttons are the radio's buttons:

```
│ LA RADIO                           ▶   🐢    │
│ ♪ Listen. Which sound is it?                 │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐           │
│ │ a  │ │ e  │ │ i  │ │ o  │ │ u  │           │  each 56 × 56 px
│ └────┘ └────┘ └────┘ └────┘ └────┘           │
│ ○ ○ ○ ○ ○   the radio's 5 small lamps        │  one lamp lights for each round
```

| Step                                          | Pointer / touch           | Keyboard                                              |
| --------------------------------------------- | ------------------------- | ----------------------------------------------------- |
| 1. Hear the audio (plays one time by itself)  | ▶ or 🐢                   | R, S                                                  |
| 2. Choose                                     | Tap a picture or a button | 1–4 (pictures), a e i o u (vowels), or arrows + Enter |
| 3. Feedback. The text of the audio shows now. | —                         | —                                                     |
| 4. Continue                                   | "Continue"                | Enter                                                 |

Details:

- Instruction: one line, a question about the world: "Who is Javi?" "Which sound is it?"
- Pictures have no text before the answer. After the answer, the correct picture shows its Spanish word.
- Picture cards are 120 px or more on the short side. Each has a text alternative that does not give the answer in Spanish: "Picture: a man with a mail bag."
- Vowel form: the radio says the vowel alone, then the example word ("a… casa"). After a correct answer, the word shows with the vowel marked in bold and underlined: "c**a**s**a**". The 5 rounds use the plan's words: casa, mesa, sí, no, uno (decision D12).
- Vowel rounds are fast: after a correct answer, "Continue" becomes "Next sound". Enter moves on. The 5 lamps are the progress of this step. The ink path counts the 5 rounds as one stop.
- Audio-only check (Quest 1 step 8): options are short English or picture answers to "What is his name?", "Where are you from?", "How is he?". The line is audio only.
- There is no limit on replays. Replays are not recorded as support.

Records: rating for each word. `support` has `captioned` if "Always show captions" is on.

### 5.3 `read_choose`

**Action in the world:** _Read and decide_ what to do next. The choice is the player's next action in the story.
**Not a quiz because:** the text is a real object (Rosa's letter, a sign, a note), and the choice moves the story: "Look at the map" leads to the map.

Used in: Prologue 5 (after the letter).

```
│ (the letter stays in view above the dock)    │
│ What does Rosa want?                         │
│ ┌──────────────────────────────────────────┐ │
│ │ 1  Look at the map                       │ │
│ └──────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────┐ │
│ │ 2  Sell the house                        │ │
│ └──────────────────────────────────────────┘ │
│ (?) Hint                                     │
```

| Step                                                                   | Pointer / touch | Keyboard               |
| ---------------------------------------------------------------------- | --------------- | ---------------------- |
| 1. Read the text. Tap words for meanings.                              | Tap a word      | Tab to a word, Enter   |
| 2. Choose                                                              | Tap an option   | 1–4, or arrows + Enter |
| 3. Feedback. The line of the letter that holds the answer gets a mark. | —               | —                      |
| 4. Continue                                                            | "Continue"      | Enter                  |

Details:

- The question and the options are in English in Zone 1 when they test understanding (as in the plan). Options in Spanish have `lang="es"`.
- The text stays visible. On a phone, the letter scrolls above the dock. This is a reading task, not a memory task.
- Wrong choice: the hint marks the line to read again: "Not this one. Read this line again." and the line "Mira el mapa." gets an underline.
- Lookups in the text are recorded (see `screens.md` S4).

Records: rating for the words of the line that holds the answer (`mira`, `el mapa`). Lookups.

### 5.4 `say_repeat` (with typed fallback)

**Action in the world:** _Say_ something to a person: thank Javi, say goodbye to Don Tomás.
**Not a quiz because:** the player gives their line in a real exchange (Javi gives the letter, the player thanks him), and the person reacts.

Used in: Prologue 3 ("Gracias."), Quest 1 step 7 ("Hasta luego.").

Phase 1 form (typing only):

```
│ JAVI                               ▶   🐢    │
│ Una carta para ti.                           │
│ A letter for you.                            │
│ ╭──────────────────────────────────────────╮ │
│ │ TÚ:  Gracias.                    ▶  🐢   │ │  the player's line (model voice)
│ │      Thank you.                          │ │  English: first meeting
│ ╰──────────────────────────────────────────╯ │
│ Say it aloud. Then type it.                  │
│ ┌──────────────────────────────┐ ┌─────────┐ │
│ │ gra|                         │ │  Check  │ │
│ └──────────────────────────────┘ └─────────┘ │
│  á  é  í  ó  ú  ñ  ü  ¿  ¡                   │
│ (?) Hint   (EN) English                      │
```

Phase 2 form (microphone available):

```
│ Say it to Javi.                              │
│ ┌──────────────────────────────────────────┐ │
│ │                🎤  Speak                 │ │  one tap starts; no hold
│ └──────────────────────────────────────────┘ │
│              or type it  ⌨                   │
```

| Step                                                                                                                     | Pointer / touch      | Keyboard                         |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------- | -------------------------------- |
| 1. Hear the character's line                                                                                             | ▶ / 🐢               | R, S (Alt+R, Alt+S in the input) |
| 2. Hear the model of the player's line (plays one time by itself)                                                        | ▶ / 🐢 in the bubble | Tab to it, Enter                 |
| 3a. Phase 1: say it aloud (free), then type it                                                                           | Type, "Check"        | Type, Enter                      |
| 3b. Phase 2: tap "Speak", say it. The button shows "Listening…". It stops by itself after silence, or with a second tap. | Tap                  | M                                |
| 4. Feedback                                                                                                              | —                    | —                                |
| 5. Continue                                                                                                              | "Continue"           | Enter                            |

Details:

- Instruction, Phase 1: "Say it aloud. Then type it." Phase 2: "Say it to Javi." + link "or type it".
- Microphone button label: "Speak". Listening state label: "Listening… tap to stop". One tap starts. No hold is needed.
- First meeting of the phrase: the text of the player's line stays visible while the player types (copy). Later meetings: the text hides when the input gets focus. The player types from memory. "Hint" shows it again.
- The microphone permission question of the browser comes only after the first tap on "Speak". Before it, one line: "Your browser will ask to use the microphone." If the player says no: the typed form shows, with no message of blame. Settings has "Microphone: on, off".
- If speech recognition does not exist in the browser: no microphone button. No message.
- Privacy line in Settings (Phase 2): "Your browser's speech service hears your voice. The game does not save it."
- The game never plays the player's voice back and never gives a pronunciation score in the slice.

States special to this type: `listening` (button pulse is slow, one colour change, no flash; a small level meter shows that the microphone hears sound), `not caught` (section 2.3), `permission denied` (typed form).

Records: rating for each word. `input_mode`: `typed` or `spoken`.

### 5.5 `name_object`

**Action in the world:** _Name_ a thing to restore its colour. The signature action of the game.
**Not a quiz because:** the player touches a grey thing in the room and gives it its name. The room changes. The reward is in the world, not in a score.

Used in: Prologue 7 (door; table, chair, lamp; key), Prologue 8 (map). Daily review in the hall (Phase 2).

```
┌──────────────────────────────┐
│                          (⚙) │
│   ┌─────┐            ╭─╮     │
│   │ map │            │L│     │  the active objects have a soft outline
│   └─────┘            ╰─╯     │  and Rosa's empty label
│        ┏━━━━━━━┓  ┌──┐       │  the chosen object: stronger outline
│        ┃ table ┃  │ch│       │
│        ┗━━━━━━━┛  └──┘       │
├──── ● ─ ● ─ ● ─ ● ─ ◐ ─ ○ ────┤
│ [img table]  What is it?  ▶🐢│  ▶ only in review of a word in "learning"
│ ┌──────────────────┐ ┌─────┐ │
│ │ la me|           │ │Check│ │
│ └──────────────────┘ └─────┘ │
│  á  é  í  ó  ú  ñ  ü  ¿  ¡   │
│ (?) Hint   (EN) English      │
└──────────────────────────────┘
```

First meeting (the player has not seen the word): two parts.

| Part    | What happens                                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Meet | The player touches each object of the group (maximum 3). Rosa's label opens as a WordCard: picture, audio (plays), "la mesa", "the table". Button: "Got it". Instruction in the dock: "Touch each object. Listen to its name." |
| B. Name | When all objects of the group are met, the labels close. Instruction: "Now name them. Touch an object." The player touches an object and types its name. Order is free. Each correct name gives a colour restoration (S7).     |

Because part B comes after all cards of the group, the player must remember the word for a short time. With a group of 1 (the door, the key, the map), part B comes directly after part A. This is easy on purpose: these are the signature moments.

| Step                                          | Pointer / touch                    | Keyboard                                                                    |
| --------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------- |
| 1. Choose an object                           | Tap the object                     | Tab or arrows to the hotspot, Enter. With one object: it is chosen already. |
| 2. (First meeting) read and hear the WordCard | "Got it"                           | Enter or Escape                                                             |
| 3. Type the name                              | Type, accent bar, "Check"          | Type, `'a` for á, Enter                                                     |
| 3b. Phase 2: say the name                     | "Speak"                            | M                                                                           |
| 4. Feedback + colour restoration              | —                                  | —                                                                           |
| 5. Continue                                   | "Continue", or tap the next object | Enter. Focus then goes to the next object that is not named.                |

Details:

- Instruction: "What is it?" (1 line), with a small picture of the object in the prompt row (needed when the keyboard hides the scene).
- The article is part of the answer: "la mesa". If the player types "mesa": correct, with a note: "Correct. With its article: la mesa." Rating as correct. The writer and the owner can change this to "almost" in a later zone.
- Wrong article ("el mesa"): "Almost. It is la mesa." It counts as an "almost".
- Audio: in a first-meeting group and in normal review, there is no audio button before the answer (the audio would give the answer). For words in "Learning" state after a wrong try, the audio is hint level 2.
- Hint level 1 for this type: the first letters ("la m…"). Hint level 2: English + audio + shape.
- Review form (Phase 2): step 2 does not exist. Due objects have Rosa's label with a faded corner.
- The map (step 8): same component. After the correct name, the signature moment "The map wakes" plays and S3 opens.

Records: rating for the word. `input_mode`. In part A, a card is created with no rating.

### 5.6 `fill_gap`

**Action in the world:** _Complete_ your own sentence in a talk: give your name, ask a price.
**Not a quiz because:** the sentence is the player's line in the dialogue. The character waits for it and answers it.

Used in: Quest 1 step 2 ("Me llamo ___.").

```
│ DON TOMÁS                          ▶   🐢    │
│ Me llamo Tomás. ¿Cómo te llamas?             │
│ Tell him your name.                          │
│ ╭──────────────────────────────────────────╮ │
│ │ TÚ:  Me llamo ┌──────────────┐ .         │ │  the gap is the input,
│ │               │ Alex|        │           │ │  inside the sentence
│ │               └──────────────┘           │ │
│ ╰──────────────────────────────────────────╯ │
│  á  é  í  ó  ú  ñ  ü  ¿  ¡        [ Check ]  │
│ (?) Hint   (EN) English                      │
```

| Step                                                                                | Pointer / touch | Keyboard                             |
| ----------------------------------------------------------------------------------- | --------------- | ------------------------------------ |
| 1. Hear the line                                                                    | ▶ / 🐢          | Alt+R, Alt+S (focus is in the input) |
| 2. Type the missing part                                                            | Type, "Check"   | Type, Enter                          |
| 3. Feedback. The full sentence is spoken by the model voice. The character answers. | —               | —                                    |
| 4. Continue                                                                         | "Continue"      | Enter                                |

Details:

- The gap is a real input inside the sentence. Its width fits the longest accepted answer plus 2 characters, minimum 6 characters. On a narrow phone, the gap goes to its own line.
- Accessible name of the input: "Missing words. Sentence: Me llamo, blank." The sentence parts have `lang="es"`.
- One gap for each task in Zone 1.
- Quest 1 step 2: the answer is the player's name. Any text is accepted (gap C13). If the text is different from the saved name, nothing is asked. The saved name does not change.
- Gaps with a Spanish answer (Quest 2: "¿Cuánto ___ el queso?"): normal checker rules and the support ladder of section 2.1.
- Instruction: one line that names the action: "Tell him your name." "Ask the price."

Records: rating for the words of the chunk (`me llamo`). For the name gap: rating Good if the player submits any text on the first try.

### 5.7 `build_sentence`

**Action in the world:** _Build_ your answer from words, then say it to the person.
**Not a quiz because:** the tiles are the player's words for this talk, and the built sentence is spoken to the character, who answers.

Used in: Quest 1 step 5 ("Bien, gracias. ¿Y usted?"). Phase 2.

```
│ DON TOMÁS                          ▶   🐢    │
│ Bienvenido a Villaluz. ¿Qué tal?             │
│ Build your answer.                           │
│ ╭──────────────────────────────────────────╮ │
│ │ TÚ: [ Bien ] [ gracias ] ___ ___         │ │  answer line (slots)
│ ╰──────────────────────────────────────────╯ │
│        [ usted? ]     [ ¿Y ]                 │  tile tray (random order)
│                                  [ Say it ]  │  active when all slots are full
│ (?) Hint   (EN) English                      │
```

| Step                                                        | Pointer / touch                                               | Keyboard                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------- |
| 1. Hear the line                                            | ▶ / 🐢                                                        | R, S                                        |
| 2. Put a tile in the line                                   | Tap a tile: it goes to the first free slot. Drag is optional. | Arrows to the tile, Enter or Space          |
| 3. Take a tile back                                         | Tap it in the line                                            | Focus it, Enter, Space, Backspace or Delete |
| 4. Change the order                                         | Take back and put again. Or drag.                             | Shift + Arrow left/right moves the tile     |
| 5. Submit                                                   | "Say it"                                                      | Tab to "Say it", Enter                      |
| 6. Feedback. The sentence is spoken. The character answers. | —                                                             | —                                           |
| 7. Continue                                                 | "Continue"                                                    | Enter                                       |

Details:

- A tap on a tile plays its audio (short). The setting "Sounds" controls this.
- Tiles are 48 px high or more, with 8 px between them. Text in `--text-es`. Tiles wrap to more lines on a phone.
- Tiles keep their capital letters and punctuation as the content gives them (`¿Y`, `usted?`). In Zone 1 this is a help. Later zones can remove it.
- No extra (wrong) tiles in Zone 1. The task is word order.
- Wrong order: tiles that are correct from the left stay and get a small tick. The other tiles go back to the tray. Banner: "Not yet. The first two are right."
- Each move is announced: "gracias, placed. Position 2 of 4." The answer line and the tray are two groups with names: "Your sentence", "Words".
- Drag follows the pointer with no delay. A drop outside a slot sends the tile back. Drag is never needed (WCAG 2.5.7).
- Accepted alternatives (for example a different valid order) come from `Task.answer`.

Records: rating for each word in `words`. `input_mode`: `tiles`.

## 6. Task types for later phases (short notes)

| Type                                           | Action in the world                                              | UX notes for later                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listen_type` (Phase 2)                        | _Write down_ what the well of echoes says (El Pozo de los Ecos). | Same input, AccentBar and ladder as `name_object`. No text before the answer. Audio replay is free. Hint level 2 shows the number of words and the first letters. With "Always show captions" on, this type cannot work: the game gives `read_choose` or `fill_gap` for the same words in its place. |
| `read_find` (Phase 2)                          | _Find_ the place or thing that a note or a list names.           | The text is in the dock. The scene has hotspots. Keyboard: Tab through the hotspots. Hotspot names must not give the answer in Spanish ("Shelf 1", "Shelf 2"), so screen-reader users get a picture description for each. A wrong tap = choice ladder (2.2).                                         |
| `match_pairs` (Phase 2)                        | _Sort_ things: put Rosa's labels on the right objects.           | Tap one, then tap its pair. No drag needed. No timer. A wrong pair: both get the orange "tried" mark for 1 second, then go back. Maximum 4 pairs on a phone screen. Keyboard: Enter on the first, arrows, Enter on the second.                                                                       |
| `pay_coins` (Phase 2)                          | _Pay_ at the counter with euro coins.                            | Tap a coin to put it on the counter. Tap it on the counter to take it back. Drag is optional. A text total for screen readers updates in a live region only in support level 2 (it gives the count). "Pay" button submits. Coins are 48 px or more.                                                  |
| `free_write` (Phase 3 guided, Phase 4 checked) | _Write_ in the diary or a letter.                                | A text area with the AccentBar. No check in Phase 3: the text is saved, and the diary page gets an ink drawing as the reward. In Phase 4 the feedback gives one tip only. A wait for AI feedback shows "Rosa's friend reads your letter…" and the player can leave and come back.                    |

## 7. Shared pieces

### 7.1 AccentBar

```
┌────┬────┬────┬────┬────┬────┬────┬────┬────┐
│ á  │ é  │ í  │ ó  │ ú  │ ñ  │ ü  │ ¿  │ ¡  │
└────┴────┴────┴────┴────┴────┴────┴────┴────┘
```

| Topic           | Rule                                                                                                                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where           | Last row of the dock, directly under the input (on a phone: directly on top of the on-screen keyboard). It shows with each Spanish text input. Not with the name field or the email field.                                                                                          |
| Size            | 9 keys in one row. On a 320 px screen each key is 32 px wide and 44 px high, with a 2 px space. This is the one place where the width is less than 44 px: the height is 44 px, and the keys do not overlap. On screens of 420 px or more, each key is 44 × 44 px.                   |
| Action          | A key inserts its character at the caret, replaces the selection if there is one, and moves the caret after the new character.                                                                                                                                                      |
| Focus           | The input keeps focus. Keys use `pointerdown` + `preventDefault()`. The on-screen keyboard stays open.                                                                                                                                                                              |
| Capitals        | If the caret is at the start of the input, or Shift is held, or the phone keyboard is in capital mode, the vowels and ñ insert as capitals. A small "⇧" key is not needed in Zone 1: the checker ignores capitals.                                                                  |
| Keyboard access | The bar is one Tab stop (`role="toolbar"`, name "Spanish letters"). Arrow left/right moves in it. Enter or Space inserts and sends focus back to the input.                                                                                                                         |
| Desktop typing  | `'` + vowel gives á é í ó ú. `'n` or `~n` gives ñ. `"u` gives ü. `'?` gives ¿. `'!` gives ¡. Typing `'` two times gives a real `'`. The rule is active only in Spanish inputs. A tip line shows on devices with a hardware keyboard, the first 3 times: "Tip: type ' then a for á." |
| Names           | Each key has a name: "a with accent", "n with tilde", "u with two dots", "opening question mark", "opening exclamation mark".                                                                                                                                                       |
| Undo            | Ctrl+Z / Cmd+Z works after an insert (the insert uses the browser's edit command or keeps its own undo step).                                                                                                                                                                       |
| Checker link    | In Zone 1 a missing accent is accepted with a note, and ¿ ¡ are ignored. The bar is a help, not a gate. ñ is needed.                                                                                                                                                                |

### 7.2 AudioButton

```
 ┌──────┐ ┌──────┐
 │  ▶   │ │  🐢  │      ▶ = Play (normal speed)     🐢 = Play slowly (0.75×)
 └──────┘ └──────┘
```

| Topic               | Rule                                                                                                                                                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form                | Two buttons, always together, always in this order, at the right of the prompt row. 44 × 44 px each. The slow button has a text label "Slow" under the icon on laptop, and a tooltip. The icon alone is not the only label: accessible names are "Play audio" and "Play slowly". |
| Speeds              | Normal = the "Voice speed" setting (1×, 0.9× or 0.75×). Slow = 0.75× of the recorded speed, pitch kept. If the setting is 0.75× already, slow is 0.6×.                                                                                                                           |
| States              | Idle. Playing (icon changes to a stop square, `aria-pressed="true"`; a second press stops). Loading (the icon keeps its shape; a thin ring shows after 300 ms). Not available (dim, with the text "No sound for this line").                                                     |
| One sound at a time | A new play stops the voice that is playing.                                                                                                                                                                                                                                      |
| Auto-play           | Each new line plays one time by itself after the dock is ready (about 300 ms). Not after a resume from pause: then the player presses ▶.                                                                                                                                         |
| Small form          | A 32 px icon inside a 44 px touch area, used in option bubbles, WordCards, chips and the feedback banner.                                                                                                                                                                        |
| Keys                | R and S (or Alt+R, Alt+S in an input).                                                                                                                                                                                                                                           |
| Source              | Voice file first. Browser es-ES voice if there is no file. Slow speed then uses the speech rate of the browser voice.                                                                                                                                                            |
| Recording           | Not recorded as support.                                                                                                                                                                                                                                                         |

### 7.3 Hint

| Topic                    | Rule                                                                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form                     | A button "(?) Hint" in the support row. Key H.                                                                                                                                                                                |
| Levels                   | Level 1: the task's `hint` text, or the default hint of the task type (first letters, "Look at the picture", "Listen again"). Level 2: English meaning + slow audio + shape of the answer. Level 3: the answer.               |
| On request               | Each press gives the next level, up to level 2. After level 2 the button changes to "Show the answer". This is allowed: the player is never stuck. It gives the same result as 3 wrong tries (rating Again, copy the answer). |
| Automatic                | Wrong try 1 gives level 1. Wrong try 2 gives level 2. Wrong try 3 gives the answer.                                                                                                                                           |
| Where it shows           | In the feedback banner area, as text. It stays until the task ends.                                                                                                                                                           |
| First use of a task type | The hint button also shows the instruction line again if it was hidden.                                                                                                                                                       |
| Recording                | `hint1`, `hint2`, `answer_shown` in `support`. See the rating table.                                                                                                                                                          |

English hint ("(EN) English", key T):

| Topic     | Rule                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| What      | Shows the English of the prompt line (`Line.en`) under the Spanish line, in smaller text. A second press hides it.                                                             |
| Default   | Shown at the first meeting of a line with new words. Hidden after that. With the setting "English hints: Always show", it is shown each time, and the button is a hide button. |
| Recording | `english` in `support` if the player asked for it. Not recorded when it showed by itself at a first meeting.                                                                   |
| Zone 1    | Always available (plan: "On request, always available").                                                                                                                       |

### 7.4 WordCard

```
┌──────────────────────────────┐
│ ┌──────────┐                 │
│ │ [picture]│   la mesa    ▶ 🐢│   Spanish: --text-es, bold, lang="es"
│ │          │   the table     │   English: first meeting only
│ └──────────┘                 │
│ ( f )  feminine: la          │   small gender note for nouns
│                  [ Got it ]  │
└──────────────────────────────┘
```

Later meetings:

```
┌──────────────────────────────┐
│ ┌──────────┐                 │
│ │ [picture]│   la mesa    ▶ 🐢│
│ │          │   (EN) English  │   English is hidden until the player asks
│ └──────────┘                 │
│ ✓ Known · next review: 3 days│   word state as text + icon
└──────────────────────────────┘
```

| Topic                                 | Rule                                                                                                                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Order of meaning                      | Picture first (largest), then sound (plays one time when the card opens), then the Spanish text, then English (smallest).                                                               |
| Where it is used                      | First meeting in `name_object`. Free look in the hall. The full word list in the summary. Later: the diary. A smaller form is the word popover in letters and dialogue (no state line). |
| Style                                 | Rosa's paper label: paper surface, with the Spanish in `--font-ui` (not handwriting), strong contrast.                                                                                  |
| Words with no picture (hola, gracias) | The card shows a small scene picture or the speaker's face in place of the object picture. If there is none: no picture area.                                                           |
| Gender                                | Nouns show the article as part of the word ("la mesa"). The small note "feminine: la" uses text. A colour code for gender is not used in the slice.                                     |
| English on request                    | Pressing "English" during a task is `english` support. In free look it is not recorded.                                                                                                 |
| Close                                 | "Got it", Escape, tap outside. Focus returns to the object or word.                                                                                                                     |
| Accessible name                       | "Word card: la mesa". Reading order: Spanish, English (if shown), state.                                                                                                                |

## 8. Task states (one table for all types)

| State                              | What the player sees                                                                                                                                                          | Applies to       |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Idle                               | Prompt and response controls. First control has focus. Audio has played one time.                                                                                             | All              |
| Focused                            | Focus ring on the active control. On a phone, the keyboard is open for inputs.                                                                                                | All              |
| Input has text                     | "Check" is active.                                                                                                                                                            | Typed            |
| Listening                          | "Speak" shows "Listening… tap to stop" and a level meter. Other controls stay active.                                                                                         | Speech (Phase 2) |
| Checking                           | No visible state. The check is local and takes less than 50 ms. No spinner.                                                                                                   | All              |
| Correct                            | Green banner + tick + text. Character smiles or nods. Chime. "Continue" has focus. Response controls are locked. The player's answer stays visible in its final correct form. | All              |
| Correct, missing accent            | As correct, with the note "Note the accent: está". The input text changes to the correct form.                                                                                | Typed            |
| Almost correct                     | Orange banner + "≈" + "Almost. Check one letter." Input keeps text and focus. First one is free.                                                                              | Typed            |
| Wrong with hint                    | Orange banner + turn-arrow + "Not yet." + hint level 1. Character looks puzzled, friendly. Soft low tone.                                                                     | All              |
| Retry                              | Input keeps its text (selected). Tried options are marked and not active.                                                                                                     | All              |
| More support (after 2 wrong tries) | Hint level 2: English, slow audio, answer shape.                                                                                                                              | All              |
| Answer shown (after 3 wrong tries) | Banner with the answer and audio. "Type it to continue."                                                                                                                      | Typed, tiles     |
| English hint on request            | English line under the prompt. The button shows the pressed state.                                                                                                            | All              |
| Paused                             | The gear panel is open. The task keeps all state.                                                                                                                             | All              |
| Audio not available                | Audio buttons dim. Text of the line shows (also in listening tasks, as reading).                                                                                              | All              |
| Done                               | After "Continue": the dock content changes with a short fade. The ink path fills one stop.                                                                                    | All              |

## 9. Quest progress: the ink path

Problem: a normal progress bar makes a quest feel like a test. The plan asks for progress that is always visible.

Design: a thin strip of map paper on the top edge of the dock. A dotted path crosses it. Each step of the quest is a stop on the path. When a step is done, ink fills its stop and draws the line to the next one. The last stop is a small picture of the reward (a house, a map piece, a postcard).

```
 Start of quest      ○ ┄ ○ ┄ ○ ┄ ○ ┄ ○ ┄ ○ ┄ ○ ┄ ○ ┄ ▣
 Step 4 of 9         ● ━ ● ━ ● ━ ◐ ┄ ○ ┄ ○ ┄ ○ ┄ ○ ┄ ▣
 End of quest        ● ━ ● ━ ● ━ ● ━ ● ━ ● ━ ● ━ ● ━ ▣ (in colour)

 ● done (ink)   ◐ now (ink ring, larger)   ○ to come (pencil dot)   ▣ reward
```

| Topic                     | Rule                                                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stops                     | One stop for each step of the quest that has a task or a key moment (Prologue: 9). A step with many rounds (5 vowels, 3 objects) is one stop. Rounds show inside the task (radio lamps, objects in the room). |
| Many steps                | Maximum 10 stops in view. A quest with more steps groups them.                                                                                                                                                |
| No numbers in view        | The strip shows no percent and no "4/9". The count is in the accessible name: "Stop 4 of 9", and in the door note.                                                                                            |
| Never goes back           | A wrong answer changes nothing on the path. No stop turns orange. Mistakes leave no mark here.                                                                                                                |
| Motion                    | The ink line draws in `--motion-base` after "Continue". With reduced motion: the stop fills at once.                                                                                                          |
| Size                      | Strip height 24 px. Stops 12 px, the current stop 16 px. It is not a control: it has no hotspot and no focus stop.                                                                                            |
| Contrast                  | Done and to-come stops differ by shape (filled, ring, hollow), not only by colour. Contrast 3:1 or more against the strip.                                                                                    |
| Review session            | Same strip. The stops are the due words (maximum 10 in view), and the text "4 to go" is in the accessible name and in the instruction line.                                                                   |
| Where else progress shows | In the room (objects in colour), on El Mapa (places), on the front door note, in the summary.                                                                                                                 |
| Link to the world         | At the end of the quest, the strip's reward picture flies to the map or the room as part of the reward moment (no flight with reduced motion).                                                                |
