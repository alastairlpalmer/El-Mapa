# Layout and interaction

**Status: APPROVED by the owner on 2026-12-23 (v0.1). See `production/decisions.md` for changes.**

Tokens are named by role. `src/ui/tokens.css` (art director) gives the values. Pixel numbers in this file are CSS pixels and are proposals.

## 1. The two layers

| Layer   | Technology      | Contents                                                               | Rules                                                                                      |
| ------- | --------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Scene   | Phaser 4 canvas | Painted world, characters, light, effects, gold letters, colour spread | Fills the full viewport. `aria-hidden="true"`. Never holds text that the player must read. |
| Overlay | React DOM       | Gear, dock (dialogue, tasks), hotspots, panels, cards, feedback        | On top of the canvas. Holds all text, all focus, all buttons.                              |

Contract between the layers:

1. The overlay tells the scene which part of the screen is free: `sceneSafeRect` (x, y, width, height, in CSS pixels). It changes when the dock opens, closes or changes size.
2. The scene keeps its subject (speaker, object) inside `sceneSafeRect`. It moves the camera only between tasks, never while the player reads or types.
3. The scene tells the overlay where each usable object is: a list of `{id, rect}`. The overlay puts one hotspot button on each rect.
4. The scene never takes keyboard input. Phaser keyboard capture is off.

## 2. The screen frame

### 2.1 Zones

| Zone       | Contents                                                                                  | Always there?                                                    |
| ---------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Gear       | Settings and pause. The only fixed icon.                                                  | Yes, on each screen. Not in the cinematic until the player taps. |
| Scene view | The part of the scene that the dock does not cover (`sceneSafeRect`). Hotspots live here. | Yes                                                              |
| Ink path   | Quest progress (see `task-components.md` section 9). Top edge of the dock.                | During quests and reviews                                        |
| Dock       | Dialogue or task: prompt, response, support row, feedback                                 | When there is dialogue or a task                                 |
| Accent bar | á é í ó ú ñ ü ¿ ¡                                                                         | Only when a Spanish text input has focus or is the active task   |

The support row (audio, slow, hint, English) is in the dock, not in the scene. It is part of the task, so it does not break "the gear is the only fixed icon".

### 2.2 Phone portrait (reference 390 × 844)

```
┌──────────────────────────────┐
│░░░░ safe-area top ░░░░░░░░░░░│
│                          (⚙) │  gear: 44×44, top right, inside safe area
│                              │
│         SCENE VIEW           │  about 50% of the height
│     (speaker or object       │  subject centred here
│      centred here)           │  hotspots here
│                              │
│                              │
├──── ink path ● ● ● ○ ○ ○ ────┤  top edge of the dock
│ JAVI                  ▶  🐢  │  speaker name, audio, slow
│ ¡Hola!                       │  Spanish line, --text-es
│ ──────────────────────────── │
│ ┌──────────────────────────┐ │
│ │  1  ¡Hola!               │ │  response area
│ └──────────────────────────┘ │  buttons: full width, min 48 high
│ ┌──────────────────────────┐ │
│ │  2  ¡Adiós!              │ │
│ └──────────────────────────┘ │
│  (?) Hint        (EN) English│  support row
│░░░░ safe-area bottom ░░░░░░░░│
└──────────────────────────────┘
```

- The way out is at the top left, in the same row as the gear: "Back to the village". It is always in view in a quest, a review and the echo well. The run stays saved. Menus outside the story keep their way out in view at the bottom of the card.
- Dock height: content height, maximum 55% of the visual viewport. If the content is higher, the response area scrolls inside the dock. The prompt stays in view.
- Dock padding: `--space-4`, plus `env(safe-area-inset-bottom)`.
- Thumb reach: all answer controls and "Continue" are in the bottom 45% of the screen. The gear is at the top because it is used rarely. Nothing that the task needs is at the top.
- Primary button ("Check", "Continue"): full width, at the bottom of the dock.

### 2.3 Phone portrait with the on-screen keyboard

```
┌──────────────────────────────┐
│                          (⚙) │
│   SCENE VIEW (smaller)       │  the scene does not resize or move
│   the object stays in view   │  if the dock hides the object, a small
├──── ink path ● ● ● ○ ○ ○ ────┤  picture of it shows in the prompt row
│ [img] What is it?    ▶  🐢   │  prompt: 1 line + picture + audio
│ ┌──────────────────┐ ┌─────┐ │
│ │ la me|           │ │Check│ │  input + submit in one row
│ └──────────────────┘ └─────┘ │
│ á  é  í  ó  ú  ñ  ü  ¿  ¡    │  accent bar: on top of the keyboard
├──────────────────────────────┤
│                              │
│      ON-SCREEN KEYBOARD      │
│                              │
└──────────────────────────────┘
```

Compact dock: when the keyboard is open, the dock shows the prompt (maximum 2 lines), the input row, the accent bar, and the feedback banner. The support row moves into the prompt row as icons (audio, slow, hint).

### 2.4 Phone landscape (reference 844 × 390)

```
┌────────────────────────────────────────────────────────────┐
│░│                               │ ● ● ● ○ ○ ○         (⚙) │░│
│░│                               │ JAVI             ▶  🐢  │░│
│░│        SCENE VIEW             │ ¡Hola!                  │░│
│░│        about 55% width        │ ┌─────────────────────┐ │░│
│░│   (subject centred here)      │ │ 1  ¡Hola!           │ │░│
│░│                               │ └─────────────────────┘ │░│
│░│                               │ ┌─────────────────────┐ │░│
│░│                               │ │ 2  ¡Adiós!          │ │░│
│░│                               │ └─────────────────────┘ │░│
│░│                               │ (?) Hint   (EN) English │░│
└────────────────────────────────────────────────────────────┘
 ░ = safe-area left and right (notch side)
```

- The dock is a side panel on the right: 45% width, full height, scrolls inside if needed.
- The gear is at the top right of the side panel.
- With the keyboard open in landscape, about 150 px of height stay free. The dock then shows only: one prompt line with the audio button, the input row, the accent bar. The scene view can be fully hidden. This is acceptable, because the picture of the object shows in the prompt row.
- The game does not lock the orientation (WCAG 1.3.4). A turn of the phone keeps the task state and the typed text.

### 2.5 Laptop and desktop (reference 1366 × 768 and larger)

```
┌──────────────────────────────────────────────────────────────────────┐
│                                                                  (⚙) │
│                                                                      │
│                         SCENE VIEW                                   │
│                   (subject in the top 55%)                           │
│                                                                      │
│                                                                      │
│          ┌─── ● ─ ● ─ ● ─ ○ ─ ○ ─ ○ ──────────────────────┐          │
│          │ JAVI                                   ▶   🐢  │          │
│          │ ¡Hola!                                         │          │
│          │ ┌───────────────────┐  ┌───────────────────┐   │          │
│          │ │ 1  ¡Hola!         │  │ 2  ¡Adiós!        │   │          │
│          │ └───────────────────┘  └───────────────────┘   │          │
│          │ (?) Hint   (EN) English                        │          │
│          └────────────────────────────────────────────────┘          │
└──────────────────────────────────────────────────────────────────────┘
```

- The canvas fills the window. The scene is composed for 16:9 and crops the sides or the top on other shapes ("cover"). Important things stay in the centre 4:3 area.
- The dock is at the bottom centre. Width: 100% minus margins, maximum 720 px. Bottom margin `--space-5`.
- Choice buttons can sit side by side if each has space for its text. If not, they stack.
- On very wide or very high windows the dock does not grow. Text lines stay 60 characters or less.

### 2.6 Breakpoints

| Name              | Condition                          | Dock                          |
| ----------------- | ---------------------------------- | ----------------------------- |
| Phone portrait    | width < 600 px                     | Bottom sheet, full width      |
| Phone landscape   | height < 500 px and width > height | Right side panel, 45% width   |
| Tablet and laptop | all other sizes                    | Bottom centre, maximum 720 px |

Smallest supported viewport: 320 × 480 CSS pixels. At this size the dock can scroll inside, but there is no horizontal scroll (WCAG 1.4.10).

### 2.7 Panels and cards on top of the frame

| Element                      | Phone                                                                  | Laptop                   | Closes with                                      |
| ---------------------------- | ---------------------------------------------------------------------- | ------------------------ | ------------------------------------------------ |
| Gear panel (Settings, pause) | Full-screen sheet                                                      | Right-side panel, 420 px | Escape, "Back to the game", tap outside (laptop) |
| WordCard                     | Card at the top of the dock                                            | Card next to the object  | Escape, "Got it", tap outside                    |
| Word popover in a letter     | Small popover on top of the word, never on top of the line it explains | Same                     | Escape, tap outside, tap another word            |
| Sign-in panel                | Full-screen sheet                                                      | Centre dialog, 420 px    | Escape, "Not now"                                |

Each panel is a real dialog: focus moves into it, stays in it, and returns to the control that opened it.

## 3. The on-screen keyboard on phones

Problem: on a phone, the on-screen keyboard can cover the input and the accent bar. iOS Safari does not resize the layout viewport. Android Chrome can.

Approach:

1. Viewport meta tag: `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual`. With this, Android behaves like iOS: only the visual viewport changes. One code path.
2. The canvas has a fixed size from the large viewport (`100lvh`). It does not resize when the keyboard opens. This prevents a scene jump and a WebGL resize while the player types.
3. The overlay root is `position: fixed` and follows the visual viewport. A small hook listens to `window.visualViewport` `resize` and `scroll` events and sets two CSS variables on the root:
   - `--vv-height` = `visualViewport.height`
   - `--kb-inset` = `window.innerHeight − visualViewport.height − visualViewport.offsetTop` (0 when the keyboard is closed)
4. The dock uses `bottom: var(--kb-inset)`. The accent bar is the last row of the dock, so it sits directly on top of the keyboard.
5. When `--kb-inset` is more than 120 px, the dock changes to the compact form (2.3).
6. The hook also stops page scroll that iOS does at focus: after focus, it sets `window.scrollTo(0, 0)`.
7. Fallback where `visualViewport` does not exist: the input calls `scrollIntoView({block: "center"})` at focus, and the dock is not fixed.

Input rules:

| Rule                                                                                                 | Reason                                                     |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Font size of inputs is 16 px or more                                                                 | iOS zooms the page for smaller inputs.                     |
| `lang="es"`, `autocapitalize="off"`, `autocorrect="off"`, `autocomplete="off"`, `spellcheck="false"` | The phone must not correct or complete the Spanish answer. |
| `inputmode="text"`, `enterkeyhint="done"`                                                            | The Enter key of the phone submits the answer.             |
| Accent-bar buttons do `preventDefault()` on `pointerdown`                                            | The input keeps focus. The keyboard stays open.            |
| After a wrong answer the input keeps focus and keeps its text                                        | The keyboard does not close and open again.                |
| After a correct answer the keyboard closes only when the next task has no text input                 | Fewer jumps.                                               |
| The player name field uses `autocapitalize="words"` and `autocomplete="given-name"`                  | It is a name, not a Spanish answer.                        |

Test devices for this part: iPhone Safari (portrait and landscape), Android Chrome (portrait and landscape), with the standard keyboard and with one third-party keyboard.

## 4. Focus mode during tasks

Focus mode is always on when a task is active. The player cannot turn it off.

| Part                             | Outside tasks          | In focus mode                                                                 |
| -------------------------------- | ---------------------- | ----------------------------------------------------------------------------- |
| Ambient life                     | Normal                 | Slow. Nothing new enters the scene.                                           |
| Background                       | Normal                 | Dims a little (about 15%). The object or speaker of the task keeps its light. |
| Camera                           | Slow, gentle           | No movement                                                                   |
| Particles                        | Normal                 | None behind the dock or near text                                             |
| Background sound and music       | Normal                 | Quieter (about −12 dB). Voices are the loudest sound.                         |
| Parallax                         | Follows the pointer    | Off                                                                           |
| Hotspots                         | All active             | Only the objects of the task are active                                       |
| Notifications (sync, frame rate) | Line in the gear panel | Nothing. They wait.                                                           |

Change into and out of focus mode: `--motion-slow` fade. No sudden change.

## 5. Keyboard-only play

The whole game works with the keyboard. Focus is always visible: a 3 px ring in `--color-focus` with a 2 px offset, on each focusable element, with 3:1 contrast or more against what is behind it.

### 5.1 Tab order (each screen)

1. The dock, top to bottom: audio, slow, response controls, primary button, hint, English.
2. Hotspots in the scene, in reading order (left to right, top to bottom), or in the order that the quest gives.
3. The way out of the quest ("Back to the village").
4. The gear (last).

When a task starts, focus goes to the first response control (the input, or the first choice). The player can answer at once.

### 5.2 Key map

| Key                                        | Where                                                            | Action                                                         |
| ------------------------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| Tab / Shift+Tab                            | All                                                              | Next / previous control                                        |
| Enter                                      | Input                                                            | Submit the answer                                              |
| Enter                                      | Feedback banner                                                  | Continue (focus is on "Continue")                              |
| Enter or Space                             | Button, hotspot, tile                                            | Activate                                                       |
| 1, 2, 3, 4                                 | Choice tasks (`dialogue_choice`, `listen_choose`, `read_choose`) | Choose option 1–4. The number shows on each option.            |
| a, e, i, o, u                              | Vowel task only                                                  | Choose that vowel                                              |
| Arrow keys                                 | Choice group                                                     | Move between options (focus only, no selection)                |
| Arrow left / right                         | Tiles (`build_sentence`)                                         | Move between tiles in the row                                  |
| Arrow up / down                            | Tiles                                                            | Move between the answer line and the tile tray                 |
| Enter or Space                             | Tile in the tray                                                 | Put the tile at the end of the answer line                     |
| Enter, Space, Backspace or Delete          | Tile in the answer line                                          | Send the tile back to the tray                                 |
| Shift + Arrow left / right                 | Tile in the answer line                                          | Move the tile one place                                        |
| Escape                                     | Popover, WordCard, hint                                          | Close it. Focus returns to the control that opened it.         |
| Escape                                     | Nothing open                                                     | Open the gear panel (pause)                                    |
| Escape                                     | Gear panel                                                       | Close it. Back to the game.                                    |
| Escape or Enter                            | Cinematic                                                        | Show "Skip". A second press skips.                             |
| R                                          | No text input has focus                                          | Replay audio, normal speed                                     |
| S                                          | No text input has focus                                          | Replay audio, slow (0.75×)                                     |
| H                                          | No text input has focus                                          | Show the next hint                                             |
| T                                          | No text input has focus                                          | Show or hide the English meaning ("translate")                 |
| M                                          | Speaking tasks, Phase 2                                          | Start or stop the microphone                                   |
| Alt+R, Alt+S, Alt+H, Alt+T (Option on Mac) | A text input has focus                                           | Same actions as R, S, H, T. The key does not type a character. |
| `'` then a, e, i, o, u                     | Spanish input                                                    | á é í ó ú                                                      |
| `'` then n, or `~` then n                  | Spanish input                                                    | ñ                                                              |
| `"` then u                                 | Spanish input                                                    | ü                                                              |
| `'` then ? or !                            | Spanish input                                                    | ¿ ¡                                                            |

Notes:

1. Single-letter shortcuts work only when no text input has focus. The setting "Keyboard shortcuts" turns R, S, H, T, M and the number keys off (WCAG 2.1.4).
2. The Alt shortcuts and the `'` method must be tested in Chrome, Edge, Firefox and Safari, on Windows and macOS (decision D18). If one fails, the buttons are still reachable with Tab. No task depends on a shortcut.
3. The operating system's own methods for accents still work (dead keys, long press, Spanish keyboard layout).
4. Each button shows its shortcut in its tooltip and in the "Keys" list in the gear panel.
5. No key needs to be held down. No action needs two keys at the same time, except the optional Alt shortcuts and Shift+Arrow.

### 5.3 Focus after feedback

| Result                       | Focus goes to                                                                    | Announcement (aria-live)                    |
| ---------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------- |
| Correct                      | "Continue" in the feedback banner                                                | "Correct. la mesa."                         |
| Correct, missing accent      | "Continue"                                                                       | "Correct. Note the accent: está."           |
| Almost correct               | The input. Text is kept. The caret is at the end.                                | "Almost. Check one letter."                 |
| Wrong, typed task            | The input. Text is kept and selected.                                            | "Not yet." + the hint text                  |
| Wrong, choice task           | The first option that the player did not try                                     | "Not this one." + the hint text             |
| Answer shown (after 3 tries) | The input, empty                                                                 | "Here it is: la mesa. Type it to continue." |
| Continue pressed             | First response control of the next task, or "Continue" of the next dialogue line | The new prompt is read once                 |
| Dialog closed                | The control that opened it                                                       | —                                           |

There is no auto-advance. The game waits for "Continue" (decision D15). Exception: a colour restoration plays at once after a correct answer, and "Continue" is active while it plays.

## 6. Pointer and touch

| Rule                   | Value                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Touch target           | `--touch-min` = 44 × 44 px or more. Choice buttons and tiles: 48 px high or more.                                             |
| Space between targets  | 8 px or more (`--space-2`)                                                                                                    |
| Hotspots               | The hotspot is the object's rect, extended to 44 × 44 if the object is smaller. Hotspots do not overlap.                      |
| Gestures               | One finger, one tap for each action. No swipe, pinch, long press or double tap is needed.                                     |
| Drag (tiles, coins)    | Optional. Tap does the same action.                                                                                           |
| Activation             | On pointer up (the player can slide off a button to cancel). Exception: accent-bar keys act on pointer down, like a keyboard. |
| Hover                  | Hover never shows information that is not available with focus or tap.                                                        |
| Pointer parallax       | Laptop only. Off in focus mode and with reduced motion.                                                                       |
| Tilt parallax          | Off in the slice (decision D11).                                                                                              |
| Pinch zoom of the page | Not blocked. The viewport tag has no `maximum-scale` and no `user-scalable=no`.                                               |

## 7. Screen-reader basics

| Topic                         | Rule                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page language                 | `<html lang="en">` in Zone 1.                                                                                                                                                                                                                                                                            |
| Spanish text                  | Each Spanish string has `lang="es"` (for example `<span lang="es">la mesa</span>`). This includes options, tiles, inputs, WordCards, letter text and captions. Screen-reader voices then use Spanish pronunciation.                                                                                      |
| Canvas                        | `aria-hidden="true"`. Each scene has a short text description in the overlay (visually hidden): "The hall of La Casa. A table, a chair, a lamp. All are grey."                                                                                                                                           |
| Hotspots                      | `<button>` with a name. Before the player names the object: "Object 2 of 3, not named yet". The name must not give the answer in English or in Spanish. After: "la mesa, restored", with `lang="es"` on the Spanish part.                                                                                |
| Dialogue                      | The dock is a `region` named "Dialogue". A new line is announced once: speaker name, then the Spanish line. Recorded audio plays at the same time, so the line has `aria-live="off"` when "Voices" audio is on, and the text is reachable by focus. With audio off, the line is in a polite live region. |
| Feedback                      | One `role="status"` (`aria-live="polite"`) element in the dock. Text only. It is not removed and added again. Its text changes.                                                                                                                                                                          |
| Errors in forms (email, code) | `aria-describedby` on the field, and the same text in the status region.                                                                                                                                                                                                                                 |
| Buttons with icons            | Each has a text name: "Play audio", "Play slowly", "Hint", "Show English", "Settings". Visible text and accessible name start with the same words (WCAG 2.5.3).                                                                                                                                          |
| Progress                      | The ink path has `role="img"` with the name "Stop 3 of 9".                                                                                                                                                                                                                                               |
| Cinematics                    | Captions are in the DOM. With "Skip cinematics" on, the still image has a caption that describes it.                                                                                                                                                                                                     |
| Reading order                 | DOM order = visual order of the dock. Hotspots come after the dock. The gear is last.                                                                                                                                                                                                                    |

Listening tasks cannot be done from the screen reader's own voice alone: the game's audio is the task. The audio buttons are normal buttons and work with a screen reader.

## 8. Text

The values come from `src/ui/tokens.css`. The setting "Text size" has 3 values: Small, Standard (default), Large. It changes the root font size (`data-text-size` on `<html>`), so all `rem` tokens scale together.

| Role                                                | Token                            | Small         | Standard | Large   |
| --------------------------------------------------- | -------------------------------- | ------------- | -------- | ------- |
| Spanish lines in dialogue and tasks                 | `--text-es`                      | 18 px         | 18 px    | 22.5 px |
| Interface text (English), buttons                   | `--text-base`                    | 15 px         | 16 px    | 20 px   |
| Small text (shortcut numbers, captions of pictures) | `--text-sm`                      | 13 px         | 14 px    | 17.5 px |
| Letter, handwriting                                 | `--text-hand` with `--font-hand` | 24 px or more | 26 px    | 32.5 px |

UX request to the art director: the UX draft wanted Spanish lines at 20 px on Standard. The token is 18 px (the plan's minimum). Test both in the first playtest.

Rules:

1. Spanish is never smaller than 18 px. Spanish is always in `--font-ui`, except Rosa's handwriting, which has a clean-font toggle.
2. Sizes use `rem`. The browser's own text size setting also works. The layout works at 200% browser zoom.
3. Line height 1.5 for text blocks. Maximum line length about 60 characters.
4. No text in images. No text drawn in the canvas, except decoration that the player does not need to read (for example the gold letters, which repeat a word that is also in the dock).
5. Spanish text is never in all capitals. Capitals hide accents and change word shapes.
6. Text can be selected in letters and WordCards (so browser tools work).

## 9. Captions

| Audio                                             | Caption                                                                                                                                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dialogue lines with text                          | The Spanish line in the dock is the caption. It shows when "Captions" is on (default: on). If the player turns captions off, the dock shows only the speaker name and the audio buttons, and a "Show text" button. |
| Listening lines (`audioOnly`) and listening tasks | No text before the answer. The text shows after the answer. With "Always show captions" on, the text shows from the start, and the result is recorded as a reading answer.                                         |
| Cinematic narration                               | Caption at the bottom centre, on a clean panel, maximum 2 lines, `--text-es` size.                                                                                                                                 |
| Sounds with meaning (door bell, church bell)      | Short caption in brackets in the cinematic: "[A bus stops]". In scenes, no captions for ambient sound.                                                                                                             |
| Feedback sounds (chime, soft "not yet" tone)      | No caption. The feedback banner has the same information.                                                                                                                                                          |

The quick toggle for captions is in the gear panel, first group.

## 10. Reduced motion

Default: the game follows the system setting (`prefers-reduced-motion`) at first run. The player can change it in Settings.

| Element                     | Normal                                                                    | Reduced motion                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parallax, camera drift      | On                                                                        | Off                                                                                                                                                   |
| Particles (dust, leaves)    | On                                                                        | Off                                                                                                                                                   |
| Ambient life                | Moves                                                                     | Still poses. Characters still blink and lip-sync.                                                                                                     |
| Scene and panel transitions | Slide or draw, `--motion-base`                                            | Fade, 150 ms (all motion tokens are 150 ms)                                                                                                           |
| Colour restoration          | Gold letters fly, watercolour spread, about 1 second (`--motion-restore`) | Short cross-fade to colour (`--motion-restore` is 150 ms with reduced motion). A gold outline shows for 1 second, with no animation. The chime plays. |
| Letter writes itself        | Stroke by stroke                                                          | The full line fades in                                                                                                                                |
| Map ink drawing             | Draws stroke by stroke                                                    | Fades in                                                                                                                                              |
| Cinematics                  | Play                                                                      | Still image with a caption if "Skip cinematics" is on. If it is off, they play with no camera movement.                                               |
| Feedback banner             | Small rise, `--motion-fast`                                               | Appears with no movement                                                                                                                              |

Rules for all motion: ease-out, nothing faster than 150 ms, no looping movement near text, no more than 3 flashes in one second, no flash that covers more than a quarter of the screen.

## 11. High contrast

| Element                    | Normal                                         | High contrast                                |
| -------------------------- | ---------------------------------------------- | -------------------------------------------- |
| Dock and panels            | `--color-surface`, can be a little transparent | Solid surface, no transparency, 2 px outline |
| Text                       | `--color-text`, contrast 4.5:1 or more         | Contrast 7:1 or more                         |
| Buttons                    | Fill + soft shadow                             | Fill + 2 px outline in `--color-text`        |
| Focus ring                 | 3 px `--color-focus`                           | 4 px, with a second inner line               |
| Scene behind the dock      | Dim in focus mode                              | Stronger dim (about 40%)                     |
| Hotspots of active objects | Soft outline                                   | Solid 3 px outline                           |
| Correct and wrong          | Colour + icon + text                           | Same, plus a 2 px outline on the banner      |
| Letter                     | Handwriting first                              | Clean font first                             |

The game also follows `prefers-contrast: more` at first run. In Windows forced-colours mode, buttons and inputs keep their borders (no information in background images).
