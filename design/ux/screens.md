# Screen specifications: vertical slice

**Status: APPROVED by the owner on 2026-12-23 (v0.1). See `production/decisions.md` for changes.**

The 9 screens are the plan's list "Screens to design for the vertical slice". The frame, the dock and the key map are in `layout-and-interaction.md`. Tasks are in `task-components.md`.

Rules for all screens:

- English interface copy in this file is final wording for the slice. Spanish lines come from `content/` files, never from components. Spanish in the wireframes is an example from the plan.
- Maximum 3 short lines of instruction on a screen.
- The gear is on each screen (top right).
- Wireframes show phone portrait. A laptop wireframe is given only where the layout differs in more than size.

| #   | Screen                                   | Phase that builds it              |
| --- | ---------------------------------------- | --------------------------------- |
| S1  | The arrival (opening cinematic)          | 1                                 |
| S2  | La Casa: front door (main menu) and hall | 1 (review in the hall: 2)         |
| S3  | El Mapa (on the wall, and zoomed in)     | 1 (simple), 3 (full)              |
| S4  | Rosa's letter                            | 1                                 |
| S5  | Dialogue                                 | 1                                 |
| S6  | Task components                          | 1 and 2. See `task-components.md` |
| S7  | Colour restoration moment                | 1                                 |
| S8  | Session summary                          | 1 (simple), 2 (full)              |
| S9  | Settings (gear panel)                    | 1 (simple), 2 (full)              |

---

## S1. The arrival (opening cinematic)

**Purpose:** Set the story and the mood in 20 seconds or less. Show the sepia village. Bring the player to Rosa's door.

**Entry:** From the ticket card ("Go to Villaluz"), first run only.
**Exit:** To S5 at the door with Javi (Prologue step 1). By the end of the cinematic, or by "Skip".

```
┌──────────────────────────────┐
│                       [Skip] │  shows after the first tap or key press,
│                              │  and for the first 3 seconds
│                              │
│      (bus, plaza at dusk,    │
│       sepia, dust in light)  │
│                              │
│                              │
│ ┌──────────────────────────┐ │
│ │ You arrive in Villaluz.  │ │  caption panel: 1 line at a time
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

**Elements**

| Element                      | Layer   | Notes                                                                           |
| ---------------------------- | ------- | ------------------------------------------------------------------------------- |
| Bus, plaza, walk to the door | Scene   | Storyboard by the art director. No flashes.                                     |
| Narration caption            | Overlay | 3 beats, one line each (copy below). Shows with the voice-over if there is one. |
| "Skip" button                | Overlay | Top right. 44 px. Also Escape or Enter (press, then press again).               |
| Gear                         | Overlay | Hidden while the cinematic plays. It is in the pause state (tap or Escape).     |

**Copy (English narration, from the plan)**

1. "You arrive in Villaluz."
2. "This is Tía Rosa's house."
3. "Rosa disappeared one year ago."

**States**

| State                      | Behaviour                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| Loading                    | The ticket card stays until the cinematic can play. Button text: "Getting ready…".           |
| Skip cinematics is on      | One still image (the door at dusk) with the 3 lines as one caption, and a "Continue" button. |
| Reduced motion             | No camera movement. Cuts become fades.                                                       |
| Tab hidden or phone locked | The cinematic pauses. It continues when the player comes back.                               |
| Asset error                | The still image form is used. No error message.                                              |
| Offline                    | No difference (assets are loaded before the ticket card closes).                             |

**Accessibility:** Captions are DOM text. Each caption stays until the next beat, 3 seconds or more. The cinematic is not needed for play: all facts are in the 3 lines. Sound starts quietly (no sudden loud sound).

---

## S2. La Casa: front door (main menu) and hall

### S2a. Front door (main menu)

**Purpose:** The start screen. One clear action: go in. It also shows progress: the door and house get colour as the player learns.

**Entry:** App start. "Done for today" on the summary. "Go to the front door" in the gear panel.
**Exit:** Door → hall (S2b), or directly to the unfinished quest step. "I have played before" → sign-in panel.

First run:

```
┌──────────────────────────────┐
│                          (⚙) │
│       El Mapa del Tiempo     │  title (title font, DOM text)
│                              │
│        ┌──────────┐          │
│        │          │          │  the door: sepia, dusk
│        │   door   │          │
│        │          │          │
│        └──────────┘          │
│ ┌──────────────────────────┐ │
│ │          Start           │ │  primary button
│ └──────────────────────────┘ │
│     I have played before     │  text link, 44 px high
└──────────────────────────────┘
```

Return visit:

```
┌──────────────────────────────┐
│                          (⚙) │
│        ┌──────────┐          │
│        │  ┌────┐  │          │  the door, in its colour state
│        │  │note│  │          │  a paper note is pinned on the door
│        │  └────┘  │          │
│        └──────────┘          │
│ ┌──────────────────────────┐ │
│ │ Today                    │ │  the door note, readable copy in the dock
│ │ 6 words to brighten.     │ │
│ │ Then: En la plaza.       │ │
│ │ ┌──────────────────────┐ │ │
│ │ │   Entrar · Go in     │ │ │  primary button, has focus
│ │ └──────────────────────┘ │ │
│ │ Day 3 in Villaluz        │ │  small text
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Laptop: the door is in the centre. The note panel is at the bottom centre (maximum 480 px).

**Elements**

| Element                               | Layer                                      | Notes                                                                |
| ------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------- |
| Door, wall, light by real time of day | Scene                                      | Sepia before the Prologue. Colour after "la puerta" is restored.     |
| Door hotspot                          | Overlay                                    | Same action as the primary button. Name: "Go in".                    |
| Title                                 | Overlay                                    | First run only. After that, the title is on the loading screen only. |
| Door note                             | Overlay (text) + scene (paper on the door) | Maximum 3 lines. Shows the next action only.                         |
| Primary button                        | Overlay                                    | Has focus at load. Enter goes in.                                    |
| "I have played before"                | Overlay                                    | First run and guests only.                                           |
| Days played                           | Overlay                                    | "Day 3 in Villaluz". A count of days played. Never a streak.         |
| Gear                                  | Overlay                                    | With the sync mark if needed.                                        |

**Copy**

| Situation                  | Door note                                                                        |
| -------------------------- | -------------------------------------------------------------------------------- |
| First run                  | (no note) Button: "Start"                                                        |
| Quest not finished         | "Continue: La llegada." / "Stop 5 of 9." Button: "Entrar · Continue"             |
| Words due, quest open      | "Today" / "6 words to brighten." / "Then: En la plaza."                          |
| Nothing due, quest open    | "Today" / "Next: En la plaza."                                                   |
| After a break of some days | "Some colours faded." / "12 words to brighten."                                  |
| All slice content done     | "You did all there is for now." / "Come back tomorrow to keep the words bright." |
| Session already done today | "Done for today. See you tomorrow." Button: "Entrar · Keep playing"              |

**States**

| State                                        | Behaviour                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Loading                                      | Title on a sepia background. An ink line draws. No percent.                                                              |
| Empty (no save)                              | First-run form.                                                                                                          |
| Error (save cannot be read)                  | "We could not read the save on this device." Buttons: "Load from your account", "Start again". See `flows.md` section 3. |
| Offline                                      | No difference. The gear shows the mark.                                                                                  |
| No Spanish voice and a voice file is missing | One line under the button, once: "No Spanish voice on this device. Some lines show as text only."                        |

**Accessibility:** One `h1` (the title, visually hidden on return visits). The primary button has focus at load. The note is normal text, not an image.

### S2a-1. The village map (home page after the Prologue)

The owner asked for a home page that is more fun than a control panel (2026-12-31). The home page is now a map of the village. On the same day the owner asked for a more realistic map, with buildings that are part of the land. So it is one picture of a 3D model. See `docs/village.md`.

### S2a-2. Ticket card (first-run questions)

A card in the style of a bus ticket to Villaluz. Two parts, one question each.

```
┌──────────────────────────────┐   ┌──────────────────────────────┐
│  BILLETE · TICKET            │   │  BILLETE · TICKET            │
│  How should characters       │   │  What is your name?          │
│  talk to you?                │   │  ┌────────────────────────┐  │
│  ┌────────────────────────┐  │   │  │ Alex|                  │  │
│  │ querido · bienvenido · │  │   │  └────────────────────────┘  │
│  │ encantado           ▶  │  │   │  Characters use this name.   │
│  └────────────────────────┘  │   │                              │
│  ┌────────────────────────┐  │   │  ▶ Test sound                │
│  │ querida · bienvenida · │  │   │  ┌────────────────────────┐  │
│  │ encantada           ▶  │  │   │  │    Go to Villaluz      │  │
│  └────────────────────────┘  │   │  └────────────────────────┘  │
│  You can change this in      │   │  ‹ Back                      │
│  Settings.                   │   │                              │
└──────────────────────────────┘   └──────────────────────────────┘
```

| Element          | Notes                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Two choice cards | Radio group. Keys 1 and 2. Each has an audio button that says the 3 words. A choice moves to part 2 at once. No English gloss is needed here: the words are met again in play. |
| Name field       | 1 to 20 characters. Letters, spaces, hyphen, apostrophe, accents. Empty → "Go to Villaluz" is not active and a line says "Type a name to continue."                            |
| "Test sound"     | Plays one short guitar note and "¡Hola!". Line after it: "No sound? Check the volume of your device."                                                                          |
| Back             | Returns to part 1. Keeps the choice.                                                                                                                                           |

Phaser: the door scene stays behind the card, dim. All of the card is DOM.

### S2b. The hall

**Purpose:** Home base. The objects are the player's words. In the Prologue the player restores them (steps 7b, 7c, 8). On return visits the player reviews here (Phase 2). The map on the wall leads to quests.

**Entry:** Through the door. **Exit:** The map hotspot (S3). The gear ("Go to the front door").

```
┌──────────────────────────────┐
│                          (⚙) │
│   ┌─────┐            ╭─╮     │
│   │ map │            │L│ lamp│   scene: hall, lamp light,
│   └─────┘            ╰─╯     │   window light with dust
│        ┌───────┐  ┌──┐       │
│        │ table │  │ch│ chair │   each object: hotspot + Rosa's label
│        └───────┘  └──┘       │
├──── ● ─ ● ─ ● ─ ● ─ ○ ─ ○ ────┤
│ Touch an object.             │   dock: 1 instruction line
│ Rosa left a label on each.   │
└──────────────────────────────┘
```

**Elements**

| Element           | Layer                                              | Notes                                                                                                                                                                                                                                                              |
| ----------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hall, light, dust | Scene                                              | Colour state of each object follows its word state (plan: Word mastery states).                                                                                                                                                                                    |
| Object hotspots   | Overlay                                            | Table, chair, lamp, key, map. In a task, only the task's objects are active.                                                                                                                                                                                       |
| Rosa's labels     | Scene (paper tag) + overlay (text in the WordCard) | A small paper tag on each object. Empty outline tag = not named. Tag with a tick = restored. Tag with a small gold star = mastered. Tag with a faded corner = fading. This is the non-colour signal. The Spanish word is read in the WordCard, not on the tag art. |
| Dock              | Overlay                                            | Instruction or task.                                                                                                                                                                                                                                               |

**Object states (what the player sees)**

| Word state   | Object                       | Label tag               | Hotspot name                              |
| ------------ | ---------------------------- | ----------------------- | ----------------------------------------- |
| Not met      | Sepia, no outline            | None                    | Not focusable                             |
| New          | Grey with an outline         | Empty tag               | "Object, not named yet"                   |
| Learning     | Pale colour                  | Tag with a tick         | "la mesa, learning"                       |
| Known        | Full colour                  | Tag with a tick         | "la mesa, known"                          |
| Mastered     | Full colour, small gold mark | Tag with a gold star    | "la mesa, mastered"                       |
| Fading (due) | Colour drains from the edges | Tag with a faded corner | "la mesa, fading. Name it to restore it." |

**Free look (no task active):** A tap on a restored object opens its WordCard (picture, audio, Spanish, English on request). This is not recorded as a lookup, because there is no task.

**States**

| State                        | Behaviour                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| Loading                      | The door stays until the hall is ready. Then a fade.                                        |
| Empty (nothing due, no task) | Dock: "All bright here." / "Look at the map for the next place." The map hotspot has focus. |
| Review (Phase 2)             | Dock: "Some colours faded." / "Name each object to restore it." Ink path: "4 to go".        |
| Error (scene asset)          | Placeholder shapes with the same hotspots. Play continues.                                  |
| Offline                      | No difference.                                                                              |

**Accessibility:** Hotspots are in Tab order after the dock. In a task, the first active object has focus. The scene description is updated when states change ("3 of 5 objects are in colour").

---

## S3. El Mapa (on the wall, and zoomed in)

**Purpose:** Level select and progress. In the slice it shows one region (Villaluz) and its places.

**Entry:** Map hotspot in the hall. End of Prologue step 8 ("The map wakes"). **Exit:** A place → its quest. "Back to the hall".

On the wall (part of S2b): a hotspot named "El Mapa. Open the map." Before step 8 it is a grey object like the others.

Zoomed in:

```
┌──────────────────────────────┐
│ ‹ Hall                   (⚙) │  back button, top left
│ ┌──────────────────────────┐ │
│ │      · · dark paper · ·  │ │  dark regions: faint, no labels
│ │   ╭────────────────╮     │ │
│ │   │   VILLALUZ     │     │ │  region in ink (and colour by progress)
│ │   │  ⌂ La Casa ✓   │     │ │  places = pins with labels
│ │   │  ◉ La plaza    │     │ │  ◉ = open now (gold outline)
│ │   │  ○ La panadería│     │ │  ○ = not open yet (faint ink)
│ │   ╰────────────────╯     │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ La plaza                 │ │  dock: the chosen place
│ │ En la plaza · In the plaza│ │
│ │ About 10 minutes         │ │
│ │ ┌──────────────────────┐ │ │
│ │ │     Ir · Go there    │ │ │
│ │ └──────────────────────┘ │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Laptop: the map fills the scene view. The dock is at the bottom centre. The place list can also be reached with the arrow keys.

**Elements**

| Element                        | Layer                                | Notes                                                                                      |
| ------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| Map paper, ink drawing, colour | Scene                                | "The map wakes": ink draws Villaluz. 20 seconds or less, can be skipped.                   |
| Place pins                     | Overlay hotspots on top of scene art | Label text is DOM. Each pin is 44 px or more.                                              |
| Place card                     | Overlay (dock)                       | Place name, quest title (Spanish · English), time, button.                                 |
| "‹ Hall"                       | Overlay                              | Top left. Escape does the same. This button is a control of this screen, not a fixed icon. |

**Place states**

| State                           | Sign (not only colour)            | Card text                      | Button                      |
| ------------------------------- | --------------------------------- | ------------------------------ | --------------------------- |
| Open, not started               | Gold outline + ◉                  | Title + "About 10 minutes"     | "Ir · Go there"             |
| Started                         | Gold outline + ◉ + ink path stops | "Stop 5 of 9"                  | "Ir · Continue"             |
| Complete                        | Tick ✓, full ink                  | "Done. You can play it again." | "Ir · Play again" (Phase 3) |
| Not open yet                    | Faint ink + ○                     | "Not yet. First: En la plaza." | None                        |
| Not built yet (after the slice) | Faint ink + ○                     | "This place comes later."      | None                        |

**Copy**

- First time on this screen, one line in the dock: "Touch a place to go there."
- Dark map (before step 8): the player cannot open this screen.

**States**

| State                             | Behaviour                                                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading                           | The wall map grows to full screen with a fade. No spinner if less than 1 second.                                                                 |
| Empty                             | Not possible: La Casa is always there.                                                                                                           |
| One place open                    | That place is chosen at entry. Focus is on "Go there". One key press starts the quest.                                                           |
| Error (quest content cannot load) | Card: "This place cannot open now. Try again." + "Try again".                                                                                    |
| Offline                           | No difference before Phase 3 if the content is in the app. If a zone's art is not on the device: "This place needs the internet the first time." |

**Accessibility:** The places are also a list (`role="list"`) in DOM order: open place first. Arrow keys move between pins. Each pin's name has its state: "La plaza, open". The time-travel zoom effect (Phase 5) is not in the slice.

---

## S4. Rosa's letter

**Purpose:** Reading practice and story. The letter gives the next action. Tap a word to see its meaning.

**Entry:** Prologue step 5 (Javi gives the letter). Later: from the hall (letters box, Phase 3). **Exit:** The `read_choose` task under the letter, then the next step.

```
┌──────────────────────────────┐
│                          (⚙) │
│ ┌──────────────────────────┐ │
│ │ ╱╲ wax seal (broken)     │ │  paper panel, strong contrast
│ │                          │ │
│ │ Hola, querido Alex:      │ │  line 1  (read)
│ │ Estoy bien.              │ │  line 2  (read)
│ │ La casa es para ti.      │ │  line 3  (now: words glow with the voice)
│ │ ░░░░░░░░░░░░             │ │  line 4  (not shown yet)
│ │ ░░░░░░░░                 │ │  line 5
│ │                          │ │
│ │ ▶ Listen  🐢 Slowly      │ │
│ │ [Aa Clean text]          │ │  toggle: handwriting / clean text
│ └──────────────────────────┘ │
│ Touch a word to see its      │  instruction: 1 line (2 on a phone)
│ meaning.                     │
│ ┌──────────────────────────┐ │
│ │       Next line          │ │  primary button; last line: "Continue"
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Word popover:

```
        ┌───────────────────┐
        │ la casa      ▶    │   Spanish (lang="es") + audio
        │ [picture]         │   picture if the word has one
        │ the house         │   English
        └─────────▽─────────┘
 La  [casa]  es para ti.
```

Laptop: the letter is in the centre (maximum 560 px wide). The scene behind it is soft and dim. Controls are under the paper.

**Elements**

| Element                   | Layer                           | Notes                                                                                                                                               |
| ------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seal breaks, paper opens  | Scene                           | Signature moment "Rosa's first letter". Skippable.                                                                                                  |
| Paper and all letter text | Overlay                         | Real text. Each word is a button. `lang="es"`.                                                                                                      |
| Line-by-line reveal       | Overlay                         | One line appears, the voice reads it, each word glows when it is read. Then the game waits for "Next line". Lines that were read stay on the paper. |
| "Listen" / "Slowly"       | Overlay                         | Replays the current line. After the last line: the full letter.                                                                                     |
| Clean text toggle         | Overlay                         | Changes `--font-hand` to `--font-ui`. Label changes: "Aa Clean text" ↔ "✎ Handwriting". The choice is saved.                                        |
| Word popover              | Overlay                         | Opens on tap, click, or Enter on a word. One popover at a time.                                                                                     |
| `read_choose` task        | Overlay (dock under the letter) | Shows after the last line. The letter stays in view or can be scrolled.                                                                             |

**Lookup rule**

| Case                                                                   | Recorded                                   |
| ---------------------------------------------------------------------- | ------------------------------------------ |
| The player taps a word that they have not met                          | First meeting. Not a lookup. (decision D8) |
| The player taps a word that they met before                            | A lookup for that word (`lookups` + 1).    |
| The player taps a word that is not a core word (for example "un beso") | Nothing. The popover shows the meaning.    |
| The same word tapped again in the same letter                          | Not counted again.                         |
| "Listen" and "Slowly"                                                  | Not recorded as support.                   |

Chunks: a tap on a word that is part of a chunk ("para" in "para ti") marks the full chunk and shows the chunk meaning.

**Copy**

- Instruction: "Touch a word to see its meaning."
- Task after the letter (from the plan): "What does Rosa want?" Options: "Look at the map" / "Sell the house".
- No instruction about lookups and scores. The player is not told about the small mastery cost. The owner can change this.

**States**

| State                                              | Behaviour                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Loading                                            | The closed letter with the seal.                                                                       |
| First read                                         | Line-by-line reveal as above.                                                                          |
| Read again (later phases)                          | The full letter shows at once. No reveal.                                                              |
| Reduced motion                                     | Lines fade in. Words do not glow one by one: the full line gets an underline while the voice reads it. |
| High contrast or text size Large                   | Clean text is the default.                                                                             |
| No audio (voice file missing and no Spanish voice) | "Listen" is not active. Label: "No sound for this line". The text is enough to continue.               |
| Error                                              | Not expected (content is in the app).                                                                  |
| Offline                                            | No difference.                                                                                         |

**Accessibility:** The letter is an `article` with the name "Letter from Rosa". Words are buttons in reading order. Tab moves word by word. Arrow left/right also moves between words. A screen-reader user can read the full line as one text first (each line also has a visually hidden full-line text). The handwriting font must keep clear á é í ó ú ñ. Handwriting contrast is 4.5:1 or more on the paper. The paper texture is light and has no pattern behind the text.

---

## S5. Dialogue

**Purpose:** A character speaks. The player listens, reads, and answers with a task. Dialogue is the frame for `dialogue_choice`, `say_repeat`, `fill_gap`, `build_sentence` and `listen_choose`.

**Entry:** A quest step with a `Line`. **Exit:** "Continue" to the next line or task.

```
┌──────────────────────────────┐
│                          (⚙) │
│                              │
│        ( Javi, in light,     │  speaker: sharp, lit, lip-sync,
│          looks at the        │  looks at the player
│          player )            │  background: soft (depth of field), dim
│                              │
├──── ● ─ ○ ─ ○ ─ ○ ─ ○ ─ ○ ────┤
│ JAVI                 ▶   🐢  │  speaker name · play · play slowly
│ Soy Javi. Soy el cartero.    │  caption (Spanish line), --text-es
│ I am Javi. I am the postman. │  English: only after a tap, smaller
│ ┌──────────────────────────┐ │
│ │        Continue          │ │  or the task's response area
│ └──────────────────────────┘ │
│ (EN) English                 │  shows the English line
└──────────────────────────────┘
```

**Elements**

| Element                                     | Layer   | Notes                                                                                                                                                           |
| ------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Speaker with idle life, lip sync, reactions | Scene   | Kept inside `sceneSafeRect`. Reaction after each answer: smile or nod (correct), friendly puzzled look (wrong). Never mocking.                                  |
| Depth of field, light on the speaker        | Scene   | Starts when the dialogue starts. Camera does not move while text is on screen.                                                                                  |
| Speaker name                                | Overlay | Small label in capitals is allowed for the name only (a name, not Spanish text to learn). With the role at the first meeting: "JAVI · el cartero" after step 2. |
| Spanish line (caption)                      | Overlay | Shows with the audio. New words of this beat are in bold. Each word can be tapped for its meaning (same popover and lookup rule as S4).                         |
| English line                                | Overlay | Hidden. In a task, it shows after the answer. "English" button (key T) shows it.                                                                                |
| Audio buttons                               | Overlay | "Play" (R), "Play slowly" (S, 0.75×). The line plays one time by itself when it appears.                                                                        |
| "Continue"                                  | Overlay | Shows when the line has no task. Has focus.                                                                                                                     |
| Player's own line                           | Overlay | After a correct answer the player's line shows as a second bubble, right side: "TÚ · ¡Hola!" and it is spoken by the model voice.                               |

**Audio-only lines (`audioOnly`):** The dock shows the speaker name, the audio buttons and a sound-wave icon with the text "Listen." No Spanish text. Caption rules are in `layout-and-interaction.md` section 9.

**Copy**

- "Continue". "English". "Play". "Play slowly". "Listen."
- If the audio cannot play by itself (browser rule): the play button pulses one time and the line "Touch ▶ to hear Javi." shows.

**States**

| State                                          | Behaviour                                                                                                                              |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Line is playing                                | The play button shows a "playing" state (icon change + `aria-pressed`). Words are not marked one by one in dialogue (only in letters). |
| Line ended                                     | Nothing changes. The text stays. No auto-advance.                                                                                      |
| Captions off                                   | Only speaker name and audio buttons, plus "Show text".                                                                                 |
| Voice file missing                             | The browser es-ES voice reads the line. No message.                                                                                    |
| No Spanish voice                               | The text shows. The audio buttons are not active: "No sound for this line".                                                            |
| Reduced motion                                 | No depth-of-field animation: the background is soft at once. Lip sync and blinking stay.                                               |
| Long line (more than 3 lines on a small phone) | The text area scrolls inside the dock. Content rule for writers: a dialogue line in Zone 1 has 8 words or less.                        |
| Offline                                        | No difference if the audio is on the device. If not: as "Voice file missing".                                                          |

**Accessibility:** The Spanish line has `lang="es"`. The English line has no `lang` attribute (page language). The speaker name is part of the announced text: "Javi: Soy Javi. Soy el cartero." Audio never starts while a screen reader announcement of the game's own live region is expected: the feedback text is short, and the next line starts only after "Continue".

---

## S6. Task components

One component for each task type. See `task-components.md`.

Used in the Prologue: `dialogue_choice`, `listen_choose`, `say_repeat` (typed), `read_choose`, `name_object`.
Added for Quest 1: `fill_gap`, `build_sentence`.

---

## S7. Colour restoration moment

**Purpose:** The reward for each word. The signature mechanic: Spanish brings colour back. It must feel good each time and must never slow the player.

**Entry:** A correct answer in `name_object` (and at the end of a quest: place restoration). **Exit:** "Continue" (active from the first moment).

Sequence (normal motion, about 1 second):

```
 t = 0.0 s   answer is correct. Banner: ✓ + "la puerta". Chime starts.
 t = 0.0 s   the word shows as gold letters at the top edge of the dock
 t = 0.2 s   the letters fly to the object (ease-out, about 400 ms)
 t = 0.6 s   colour spreads from the touch point like watercolour (about 1 s)
 t = 0.6 s   Rosa's label on the object gets its tick
 t = 1.6 s   end. The object keeps a soft light for a moment. No loop.
```

```
┌──────────────────────────────┐
│                          (⚙) │
│        ┌──────────┐          │
│        │ ░▒▓ door │  ✦l a    │  gold letters fly to the door;
│        │ ░▒▓▓▓    │   p u…   │  colour spreads from the touch point
│        └──────────┘          │
├──── ● ─ ● ─ ● ─ ● ─ ● ─ ● ────┤
│ ✓  la puerta            ▶    │  feedback banner: tick + word + audio
│    the door                  │  English: only after a tap
│ ┌──────────────────────────┐ │
│ │        Continue          │ │  active at once
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

**Elements**

| Element                    | Layer   | Notes                                                                            |
| -------------------------- | ------- | -------------------------------------------------------------------------------- |
| Gold letters               | Scene   | Decoration. The same word is DOM text in the banner.                             |
| Colour spread (noise mask) | Scene   | Starts at the object's centre or the tap point.                                  |
| Chime                      | Audio   | Soft. Same family of sound each time. Pitch can rise a little through a session. |
| Label tick                 | Scene   | Stays. Non-colour signal of "restored".                                          |
| Feedback banner            | Overlay | Tick icon + Spanish word + audio button. `role="status"`.                        |
| Village colour level       | Scene   | Changes a little after each Known word. No extra animation in the slice.         |

**The three sizes of the moment**

| Size       | When                                              | Length                                                | Skippable    |
| ---------- | ------------------------------------------------- | ----------------------------------------------------- | ------------ |
| Small      | Each restored word (and each review)              | About 1 second. Does not block: "Continue" is active. | Not needed   |
| First word | "la puerta", first time only (signature moment)   | 20 seconds or less. The door opens after it.          | Yes ("Skip") |
| Place      | End of a quest: the hall, the bakery, a map piece | 20 seconds or less                                    | Yes ("Skip") |

**States**

| State                                    | Behaviour                                                                                                             |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Reduced motion                           | No flying letters and no spread. Short cross-fade to colour (150 ms). A gold outline shows for 1 second. Chime plays. |
| Skip cinematics                          | First word and Place moments become a still image with a caption: "The door has its colour again."                    |
| Low effects quality                      | Simple radial fade in place of the noise mask.                                                                        |
| Sound effects off                        | Visual only. The banner has all the information.                                                                      |
| Review of a fading word                  | Small size. Colour returns from the edges.                                                                            |
| Player presses "Continue" before the end | The object goes to its final colour at once. The next task starts.                                                    |

**Accessibility:** No flash. Brightness changes are slow (more than 333 ms). The gold letters have no meaning that the banner does not have. Status text: "Correct. la puerta. The door has its colour again."

---

## S8. Session summary

**Purpose:** End the session with clear, kind proof of progress. Give a clean stopping point.

**Entry:** End of a quest (Prologue step 9). "Take a break" in the gear panel. End of a review if the player stops there. **Exit:** "Done for today" → front door. "Keep playing" → map or hall.

```
┌──────────────────────────────┐
│                          (⚙) │
│ ┌──────────────────────────┐ │   a paper card on the hall table
│ │ Today in Villaluz        │ │   h1
│ │                          │ │
│ │ ✦ 18 new words           │ │   row 1: new words
│ │   hola · adiós · gracias │ │   chips: tap = hear (first 6, then "+12")
│ │   la puerta · la mesa +12│ │
│ │ ↻ 0 words made bright    │ │   row 2: reviewed words
│ │   again                  │ │
│ │ ▣ Villaluz is on the map │ │   row 3: map progress + small map picture
│ │ ☀ Day 1 in Villaluz      │ │   row 4: days played
│ │                          │ │
│ │ Come back tomorrow to    │ │   closing line (from the plan)
│ │ keep them bright.        │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │     Done for today       │ │   primary
│ └──────────────────────────┘ │
│        Keep playing          │   secondary
│ Saved on this device only.   │   save state line (+ "Add your email")
└──────────────────────────────┘
```

Laptop: the card is in the centre (maximum 560 px). The hall is behind it, in its new colour, a little soft.

**Elements**

| Row            | Content                              | Notes                                                                                 |
| -------------- | ------------------------------------ | ------------------------------------------------------------------------------------- |
| New words      | Count + word chips (`lang="es"`).    | A tap on a chip plays the word. Not a lookup. "+12" opens the full list in the card.  |
| Reviewed words | Count.                               | 0 on day 1: the row shows "0", it is not hidden, so the layout is the same each day.  |
| XP             | XP of this visit, the level, a bar.  | Under the new words. At a new level: the title and the rewards. See `docs/levels.md`. |
| Map progress   | One line + small picture of the map. | Examples below.                                                                       |
| Days played    | "Day N in Villaluz".                 | N = count of dates in `daysPlayed`. Never "streak". Never a broken chain.             |
| Closing line   | One line.                            | Changes by case.                                                                      |
| Save state     | One small line.                      | See `flows.md` section 4.1.                                                           |

Not on this screen: accuracy percent, time played, scores, stars, comparison with other days. (Accuracy is on the stats screen in Phase 3.)

**Copy**

| Case                                                  | Text                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Title                                                 | "Today in Villaluz"                                                                                                 |
| Prologue done                                         | "18 new words" · "Villaluz is on the map" · "Day 1 in Villaluz" · "Come back tomorrow to keep them bright."         |
| Normal day                                            | "7 new words" · "12 words made bright again" · "Map piece 1 of 7 found" · "Day 4 in Villaluz" · "See you tomorrow." |
| Review only                                           | "0 new words" · "9 words made bright again" · "Day 5 in Villaluz" · "Good. The hall is bright again."               |
| After missed days                                     | Same as a normal day. No mention of missed days.                                                                    |
| Stopped mid-quest                                     | Extra line: "En la plaza waits for you. Stop 5 of 8."                                                               |
| Buttons                                               | "Done for today" · "Keep playing"                                                                                   |
| Guest card (after this screen, `flows.md` 1.3 step 8) | "Keep your progress safe." / "Add your email. No password." Buttons: "Add email" · "Not now"                        |

**States**

| State            | Behaviour                                                                          |
| ---------------- | ---------------------------------------------------------------------------------- |
| Loading          | None. All data is on the device.                                                   |
| Sync in progress | Line: "Saving…" then "Saved to your account." The buttons are active at all times. |
| Offline          | Line: "Offline. Saved on this device. It will sync later."                         |
| Guest            | Line: "Saved on this device only." + "Add your email".                             |
| Reduced motion   | Counts do not count up. They show at once.                                         |

**Accessibility:** Focus goes to the title (`h1`, `tabindex="-1"`), so a screen reader reads from the top. Then Tab reaches the chips and the buttons. Each row is text with an icon that has no meaning alone. "Done for today" does not close the tab. It goes to the front door, where the note says "Done for today. See you tomorrow."

---

## S9. Settings (gear panel)

**Purpose:** Comfort, sound, learning and account settings. Also the pause screen.

**Entry:** The gear, on each screen. Escape when nothing else is open. **Exit:** "Back to the game", Escape, tap outside (laptop).

```
┌──────────────────────────────┐
│ Settings                  ✕  │
│ ┌──────────────────────────┐ │
│ │     Back to the game     │ │  primary (has focus)
│ └──────────────────────────┘ │
│  Take a break   Front door   │  secondary actions
│ ──────────────────────────── │
│ COMFORT                      │
│ Reduced motion       [ on ]  │
│ High contrast        [ off]  │
│ Text size        [A] [A] [A] │
│ Captions             [ on ]  │
│ Skip cinematics      [ off]  │
│ Effects quality  High Med Low│
│ SOUND                        │
│ Voice speed    Normal Slower │
│ Voices  ▁▂▃▅▆  Music  ▁▂▃    │
│ LEARNING                     │
│ New words a day    ‹  15  ›  │
│ English  After I try/At once │
│ YOU · ACCOUNT · KEYS · SAVE  │
│ …                            │
└──────────────────────────────┘
```

Phone: full-screen sheet, one column, groups under each other, scrolls. Laptop: right-side panel, 420 px, the scene stays visible and paused at the left.

**Behaviour**

1. The game pauses when the panel opens: audio stops, the task keeps its state and typed text.
2. Each setting applies at once. There is no "Save" button. The panel shows the effect live where possible (text size, contrast).
3. Settings are saved to the device at once and synced with the profile.
4. Each control is a native control or follows its ARIA pattern: switch, radio group, slider, stepper.

**Settings list**

| Group    | Setting                                 | Control                             | Values                                                                               | Default                                             | Phase |
| -------- | --------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------- | ----- |
| Comfort  | Reduced motion                          | Switch                              | On, off                                                                              | The system setting                                  | 1     |
| Comfort  | High contrast                           | Switch                              | On, off                                                                              | The system setting                                  | 1     |
| Comfort  | Text size                               | 3 buttons                           | Small, Standard, Large                                                               | Standard                                            | 1     |
| Comfort  | Captions                                | Switch                              | On, off                                                                              | On                                                  | 1     |
| Comfort  | Always show captions in listening tasks | Switch                              | On, off                                                                              | Off                                                 | 1     |
| Comfort  | Skip cinematics                         | Switch                              | On, off                                                                              | Off                                                 | 1     |
| Comfort  | Effects quality                         | 3 buttons                           | High, Medium, Low                                                                    | By device test at first run. Saved for each device. | 1     |
| Sound    | Voice speed                             | 3 buttons                           | Normal (1×), Slower (0.9×), Slow (0.75×)                                             | Normal                                              | 1     |
| Sound    | Voices volume                           | Slider                              | 0–100                                                                                | 100                                                 | 1     |
| Sound    | Music volume                            | Slider                              | 0–100                                                                                | 60                                                  | 1     |
| Sound    | Sounds volume (background and effects)  | Slider                              | 0–100                                                                                | 70                                                  | 1     |
| Learning | New words a day                         | Stepper                             | 5 to 30, step 5                                                                      | 15                                                  | 2     |
| Learning | English hints                           | 2 buttons                           | "After I try", "At once"                                                             | After I try                                         | 1     |
| You      | Player name                             | Text field + "Change"               | 1–20 characters                                                                      | —                                                   | 1     |
| You      | How characters talk to you              | 2 choices (same as the ticket card) | querido… / querida…                                                                  | —                                                   | 1     |
| Account  | State line                              | Text                                | See `flows.md` 4.1                                                                   | —                                                   | 1     |
| Account  | Add your email / Sign in                | Button                              | Opens the sign-in panel                                                              | —                                                   | 1     |
| Account  | Sync now                                | Button                              | —                                                                                    | —                                                   | 1     |
| Account  | Sign out                                | Button                              | Asks one question (see `flows.md` 5.3)                                               | —                                                   | 1     |
| Keys     | Keyboard shortcuts                      | Switch                              | On, off                                                                              | On                                                  | 1     |
| Keys     | List of keys                            | Text list                           | The key map                                                                          | —                                                   | 1     |
| Save     | Export save                             | Button                              | Not active. Label: "Comes in Phase 3" (in the owner build), hidden in a public build | —                                                   | 3     |
| Save     | Import save                             | Button                              | Same                                                                                 | —                                                   | 3     |
| About    | Version, credits, content review state  | Text                                | —                                                                                    | —                                                   | 1     |

Speech settings (Phase 2): "Microphone: on, off". Not in the slice.

**Copy (helper lines, one each, under the control)**

| Setting                                 | Helper line                                                                |
| --------------------------------------- | -------------------------------------------------------------------------- |
| Reduced motion                          | "Less movement. Short fades."                                              |
| High contrast                           | "Stronger panels and outlines."                                            |
| Captions                                | "Show the words of each spoken line."                                      |
| Always show captions in listening tasks | "For play with no sound. Listening tasks become reading tasks."            |
| Skip cinematics                         | "Show one picture with a caption."                                         |
| Effects quality                         | "Use Low if the game is slow on this device."                              |
| Voice speed                             | "The speed of each line. The slow button in tasks stays."                  |
| New words a day                         | "Fewer words: shorter days. More words: faster progress."                  |
| English hints                           | "After I try: English shows when you press English, and after you answer." |
| How characters talk to you              | "This changes words like querido and querida."                             |
| Take a break                            | "The game saves. You see today's summary."                                 |

**States**

| State                                            | Behaviour                                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Opened in a task                                 | The task is paused behind the panel. "Back to the game" returns to the same state.                                                          |
| Opened in a cinematic                            | The cinematic pauses.                                                                                                                       |
| Offline                                          | Account line shows the offline text. "Sync now" is not active: "You are offline." All other settings work.                                  |
| Guest                                            | Account group shows "Saved on this device only." + "Add your email". No "Sign out".                                                         |
| Name change                                      | Applies from the next line. No restart.                                                                                                     |
| Address form change                              | Applies from the next line.                                                                                                                 |
| Frame rate fell and the game lowered the quality | A line at the top of the panel, one time: "The game is now on Medium effects to run smoothly. You can change this here." No pop-up in play. |
| Error (a setting cannot sync)                    | No message. It is in the outbox like other data.                                                                                            |

**Accessibility:** The panel is a modal dialog with the name "Settings". Focus starts on "Back to the game". Groups have headings (`h2`). Each control has a visible label and a helper line connected with `aria-describedby`. Switches show "on/off" as text, not only by colour or position. Sliders work with the arrow keys. The stepper buttons are 44 px.
