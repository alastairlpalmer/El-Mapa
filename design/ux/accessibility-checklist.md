# Accessibility checklist

**Status: APPROVED by the owner on 2026-12-23 (v0.1). See `production/decisions.md` for changes.**

Target: WCAG 2.2 level AA for the items that apply, plus the plan's own rules.
Use: QA marks each check as Pass, Fail or N/A for each screen. A screen is ready when it has no Fail.

## 1. How to use this checklist

1. Test each screen in three set-ups:
   - Laptop, Chrome or Edge, keyboard only (no mouse).
   - Phone portrait and landscape (iPhone Safari, Android Chrome), touch.
   - Laptop with a screen reader (NVDA + Chrome, or VoiceOver + Safari).
2. Test each screen two more times: with "Reduced motion" on, and with "High contrast" on + "Text size: Large".
3. Write results in the result sheet (section 5). One row for each check that applies.
4. A Fail needs a note: what happened, on which device.

Screen codes:

| Code | Screen                                                                                                                              |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- |
| S1   | The arrival (cinematic)                                                                                                             |
| S2   | Front door, ticket card, hall                                                                                                       |
| S3   | El Mapa                                                                                                                             |
| S4   | Rosa's letter                                                                                                                       |
| S5   | Dialogue                                                                                                                            |
| S6   | Tasks. Test each type: `dialogue_choice`, `listen_choose`, `read_choose`, `say_repeat`, `name_object`, `fill_gap`, `build_sentence` |
| S7   | Colour restoration                                                                                                                  |
| S8   | Session summary                                                                                                                     |
| S9   | Settings (gear panel)                                                                                                               |
| SI   | Sign-in panel and the link page                                                                                                     |

"All" = S1 to S9 and SI.

## 2. Plan rules (must pass before any WCAG check)

| ID  | Check                                                                                      | How to test                                                                                                                                        | Screens         |
| --- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| P1  | The whole Prologue can be played with the keyboard only.                                   | Unplug the mouse. Play from first run to the summary.                                                                                              | All             |
| P2  | Each audio line has captions that the player can turn on.                                  | Turn "Captions" on. Each spoken line shows its text (listening tasks: after the answer, or from the start with "Always show captions").            | S1, S4, S5, S6  |
| P3  | No time pressure.                                                                          | Wait 5 minutes on each screen and in each task state. Nothing changes, nothing is lost, nothing disappears.                                        | All             |
| P4  | Nothing flashes more than 3 times in one second.                                           | Watch each animation. Record the screen at 60 fps if not sure.                                                                                     | S1, S3, S7, All |
| P5  | Colour is never the only signal.                                                           | View each screen in greyscale (system colour filter). Correct, not yet, tried, restored, fading, open place, current stop: each can still be seen. | All             |
| P6  | Focus is always visible.                                                                   | Tab through each screen. The focus ring shows on each control, on scene hotspots too, with clear contrast on light and dark parts of the scene.    | All             |
| P7  | Reduced motion works.                                                                      | Turn it on. No parallax, camera drift, particles or flying letters. Transitions are short fades.                                                   | All             |
| P8  | Maximum 3 short lines of instruction.                                                      | Count the English instruction lines on each screen and task.                                                                                       | All             |
| P9  | Maximum 3 new words in one beat.                                                           | Count first-meeting words in each beat (see `flows.md` 1.4).                                                                                       | S4, S5, S6      |
| P10 | Feedback is immediate and has icon + text + colour.                                        | Answer right and wrong in each task type.                                                                                                          | S6, S7          |
| P11 | Correct is green with a tick. Not yet is orange with an icon and a hint. No red, no cross. | Look at each feedback state.                                                                                                                       | S6              |
| P12 | Each speaking task works with typing.                                                      | Do `say_repeat` with no microphone.                                                                                                                | S6              |
| P13 | Each drag has a tap and a keyboard alternative.                                            | Do `build_sentence` with taps only, then with keys only.                                                                                           | S6              |
| P14 | The game saves after each task.                                                            | Close the tab after "Continue". Open again. The door note shows the next step.                                                                     | S2, S6          |
| P15 | Mistakes are safe.                                                                         | Give 3 wrong answers in each task type. The game shows the answer and continues. No "failed" text, no lost progress.                               | S6              |
| P16 | Spanish that must be read is on a clean panel, 18 px or larger, never in sepia.            | Measure the text size at "Standard". Look at each Spanish text.                                                                                    | S4, S5, S6, S8  |
| P17 | Focus mode is on in tasks.                                                                 | In a task: no camera movement, no particles behind the dock, background sound is quieter than the voice.                                           | S5, S6          |
| P18 | The gear is the only fixed icon.                                                           | Look at each screen outside tasks.                                                                                                                 | All             |
| P19 | The summary never shows a lost streak.                                                     | Change the device date to skip 3 days. Play. Read the summary and the door note.                                                                   | S2, S8          |
| P20 | No sync or network message blocks play.                                                    | Turn the network off in the middle of a quest. Play on. Turn it on.                                                                                | All             |

## 3. WCAG 2.2 AA checks

### 3.1 Perceivable

| ID  | WCAG         | Check                                                                                                                                                    | How to test                                                                                                              | Screens        |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------- |
| W1  | 1.1.1        | Each picture, icon button and scene has a text alternative. Picture options in listening tasks have a description that does not give the Spanish answer. | Screen reader: read each control. Inspect the canvas: it has `aria-hidden="true"` and the scene has a short description. | All            |
| W2  | 1.2.1, 1.2.2 | Recorded speech has a text form (caption or the dock text).                                                                                              | Captions on. Compare text and audio.                                                                                     | S1, S4, S5, S6 |
| W3  | 1.2.3, 1.2.5 | Cinematics have a text alternative for what happens on screen.                                                                                           | Turn "Skip cinematics" on. The still image has a caption with the same facts.                                            | S1, S7         |
| W4  | 1.3.1        | Structure is in the code: headings, lists, groups, labels, dialog roles.                                                                                 | Screen reader: list the headings and form controls. Choices are a group with a name.                                     | All            |
| W5  | 1.3.2        | Reading order in the code matches the visual order.                                                                                                      | Screen reader: read from top to bottom. Dock first, hotspots, gear last.                                                 | All            |
| W6  | 1.3.3        | Instructions do not depend on shape, colour or place only.                                                                                               | Read each instruction. "Touch the gold place" also has a name or icon.                                                   | S2, S3, S6     |
| W7  | 1.3.4        | Portrait and landscape both work. The game does not lock the orientation.                                                                                | Turn the phone on each screen and in a task with typed text. The text and the task state are kept.                       | All            |
| W8  | 1.3.5        | The email, code and name fields have the correct `autocomplete` value.                                                                                   | Inspect: `email`, `one-time-code`, `given-name`.                                                                         | S2, S9, SI     |
| W9  | 1.4.1        | Colour is not the only signal (same as P5).                                                                                                              | Greyscale test.                                                                                                          | All            |
| W10 | 1.4.2        | The player can stop or turn down each sound that plays for more than 3 seconds.                                                                          | Music and background sound have volume sliders in Settings. A voice line stops with a second press on ▶.                 | All            |
| W11 | 1.4.3        | Text contrast is 4.5:1 or more (3:1 for text of 24 px or more, or 19 px bold).                                                                           | Measure each text and background token pair, and the letter in handwriting.                                              | All            |
| W12 | 1.4.4        | Text can grow to 200% with no loss of content or function.                                                                                               | Browser zoom 200% on laptop. "Large" + system large text on phone.                                                       | All            |
| W13 | 1.4.5        | No text in images.                                                                                                                                       | Inspect: letter, labels, captions, map labels and the door note are DOM text.                                            | S2, S3, S4, S8 |
| W14 | 1.4.10       | No horizontal scroll at 320 px width.                                                                                                                    | Set the viewport to 320 × 480. Play one task of each type.                                                               | All            |
| W15 | 1.4.11       | Controls, focus rings, hotspot outlines and the ink path have 3:1 contrast or more against what is next to them.                                         | Measure on a light part and a dark part of the scene.                                                                    | All            |
| W16 | 1.4.12       | Text spacing can change with no loss.                                                                                                                    | Apply a text-spacing test style (line height 1.5, letter spacing 0.12 em, word spacing 0.16 em). No text is cut.         | All            |
| W17 | 1.4.13       | Popovers and tooltips can be closed with Escape, stay while the pointer is on them, and do not disappear by themselves.                                  | Open a word popover and a tooltip.                                                                                       | S4, S5, S6     |

### 3.2 Operable

| ID  | WCAG   | Check                                                                                                                                                                            | How to test                                                                                                                              | Screens    |
| --- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| W18 | 2.1.1  | Each function works with the keyboard (same as P1). Scene hotspots are buttons.                                                                                                  | Keyboard only.                                                                                                                           | All        |
| W19 | 2.1.2  | No keyboard trap.                                                                                                                                                                | Tab and Shift+Tab through each screen and each panel. Escape closes each panel.                                                          | All        |
| W20 | 2.1.4  | Single-key shortcuts (R, S, H, T, M, 1–4, a e i o u) can be turned off, and do not act while a text input has focus.                                                             | Turn "Keyboard shortcuts" off. Type "r" in an input with them on.                                                                        | S5, S6, S9 |
| W21 | 2.2.1  | No time limits (same as P3). The sign-in code can be sent again with no loss.                                                                                                    | Let a code expire. Ask for a new one. The email is still in the field.                                                                   | All, SI    |
| W22 | 2.2.2  | Movement that starts by itself and lasts more than 5 seconds can be stopped.                                                                                                     | "Reduced motion" stops ambient life, parallax and particles. In tasks, focus mode slows them.                                            | S2, S3, S5 |
| W23 | 2.3.1  | No more than 3 flashes in one second (same as P4).                                                                                                                               | Watch S7 and S1 at High effects quality.                                                                                                 | S1, S3, S7 |
| W24 | 2.4.2  | The page has a title that names the game and the place.                                                                                                                          | Read the browser tab: "La Casa · El Mapa del Tiempo".                                                                                    | All        |
| W25 | 2.4.3  | Focus order follows the task: prompt audio, response, primary button, support, hotspots, gear. After feedback, focus moves as in `layout-and-interaction.md` 5.3.                | Tab through. Answer right and wrong.                                                                                                     | All        |
| W26 | 2.4.6  | Headings and labels say what the thing is.                                                                                                                                       | Screen reader: list of headings and buttons makes sense with no visual context. No two buttons with the same name and different actions. | All        |
| W27 | 2.4.7  | Focus is visible (same as P6).                                                                                                                                                   | Tab through.                                                                                                                             | All        |
| W28 | 2.4.11 | The focused control is not hidden behind the dock, the accent bar, a panel or the on-screen keyboard.                                                                            | Tab to each hotspot with the dock open. Focus an input on a phone: the input and the accent bar are above the keyboard.                  | S2, S3, S6 |
| W29 | 2.5.1  | No action needs a swipe, pinch, long press or multi-finger gesture.                                                                                                              | Play with one finger and single taps only.                                                                                               | All        |
| W30 | 2.5.2  | Actions happen on pointer up, and can be cancelled by sliding off. (Accent-bar keys act on pointer down, like keyboard keys.)                                                    | Press a choice, slide off, release. Nothing is chosen.                                                                                   | S5, S6     |
| W31 | 2.5.3  | The accessible name of a control starts with its visible text.                                                                                                                   | Compare: "Continue", "Check", "Hint", "English", "Go in".                                                                                | All        |
| W32 | 2.5.4  | No function needs device movement. Tilt parallax is off, or it has an off switch.                                                                                                | Tilt and shake the phone. Nothing changes.                                                                                               | All        |
| W33 | 2.5.7  | Dragging has a single-pointer alternative (same as P13).                                                                                                                         | Tiles by tap.                                                                                                                            | S6         |
| W34 | 2.5.8  | Targets are 24 × 24 px or more with space (WCAG). Project rule: 44 × 44 px or more. Exception: accent-bar keys can be 32 px wide and 44 px high on screens narrower than 420 px. | Measure each control and hotspot on a 320 px and a 390 px screen.                                                                        | All        |

### 3.3 Understandable

| ID  | WCAG         | Check                                                                                                                                          | How to test                                                                                        | Screens        |
| --- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------- |
| W35 | 3.1.1        | The page has `lang="en"`.                                                                                                                      | Inspect `<html>`.                                                                                  | All            |
| W36 | 3.1.2        | Each Spanish text has `lang="es"`: lines, options, tiles, inputs, word cards, letter words, chips, banner words, captions.                     | Screen reader: Spanish is read with a Spanish voice. Inspect one of each.                          | S2–S8          |
| W37 | 3.2.1, 3.2.2 | Focus or a setting change does not move the player to another screen. Exception that is told in the design: one tap on a choice is the answer. | Tab through choices: no selection on focus. Change each setting: the panel stays.                  | S6, S9         |
| W38 | 3.2.3, 3.2.4 | The gear, the audio buttons, hint, English and "Continue" are in the same place and have the same names on each screen.                        | Compare screens.                                                                                   | All            |
| W39 | 3.2.6        | Help (Hint, English) is in the same relative place in each task.                                                                               | Compare all task types.                                                                            | S6             |
| W40 | 3.3.1        | Errors in forms are in text, next to the field.                                                                                                | Submit an email with no "@". Type a wrong code.                                                    | S2, SI         |
| W41 | 3.3.2        | Each input has a visible label or instruction. A placeholder is not the only label.                                                            | Look at the name field, email, code, task inputs, the gap.                                         | S2, S6, S9, SI |
| W42 | 3.3.3        | An error message says how to correct the error.                                                                                                | Read each message in `flows.md` 5.3.                                                               | SI             |
| W43 | 3.3.7        | The game does not ask for the same information two times in one flow.                                                                          | Sign in: the email stays after "Send again". The player name is used in "Me llamo" as a help only. | S2, SI         |
| W44 | 3.3.8        | Sign-in needs no memory or puzzle. The code can be pasted. The link works with no typing.                                                      | Paste a code. Use a password manager or the mail app's code suggestion.                            | SI             |

### 3.4 Robust

| ID  | WCAG  | Check                                                                                                                                                                                                      | How to test                                                                          | Screens        |
| --- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------- |
| W45 | 4.1.2 | Each control has a name, a role and a state that assistive technology can read: switches (on/off), tried options (not available), tiles (placed, position), audio (playing), hotspots (state of the word). | Screen reader on each control.                                                       | All            |
| W46 | 4.1.3 | Feedback, hints, save state and errors are announced with no focus change (status messages). They are announced one time.                                                                                  | Screen reader: answer right and wrong. Hear "Correct…" and "Not yet…" with the hint. | S6, S7, S8, SI |

## 4. Extra checks for this game

| ID  | Check                                                                                                                                | How to test                                                                          | Screens           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------- |
| X1  | On a phone, the input, the "Check" button and the accent bar are visible above the on-screen keyboard, in portrait and in landscape. | iPhone Safari and Android Chrome. Focus each typed task.                             | S6, S2 (name), SI |
| X2  | An accent-bar key inserts at the caret and the input keeps focus. The keyboard stays open.                                           | Put the caret in the middle of a word. Tap "é".                                      | S6                |
| X3  | The accent bar and the `'` method work with the keyboard only.                                                                       | Type `'a`. Tab to the bar, arrow to "ñ", Enter. Focus is back in the input.          | S6                |
| X4  | The phone does not auto-correct or auto-capitalise Spanish answers.                                                                  | Type "esta" and "si". The phone does not change them.                                | S6                |
| X5  | The page does not zoom when an input gets focus (iOS).                                                                               | Focus each input on an iPhone.                                                       | S2, S6, SI        |
| X6  | Safe areas: no control is under the notch, the home bar or rounded corners.                                                          | iPhone with a notch, portrait and both landscape directions.                         | All               |
| X7  | The scene subject (speaker, object) is visible in the free area when the dock is open (keyboard closed).                             | Each dialogue and each `name_object` on a 390 × 844 screen and a 1366 × 768 screen.  | S2, S5, S6        |
| X8  | The camera does not move while text is on screen or while the player types.                                                          | Watch each dialogue and task.                                                        | S5, S6            |
| X9  | Audio: a voice line is always louder than music and background sound. A new voice line stops the old one.                            | Listen with default volumes. Press ▶ two times fast.                                 | S5, S6            |
| X10 | The first sound plays only after a tap or key press. If auto-play is blocked, the line "Touch ▶ to hear…" shows.                     | Open the game in a new tab. Reload in the middle of a dialogue.                      | S2, S5            |
| X11 | With no Spanish voice and no voice file, the text shows and play continues.                                                          | Remove the voice file of one line in a test build, in a browser with no es-ES voice. | S5, S6            |
| X12 | Slow audio is 0.75× and keeps the pitch.                                                                                             | Compare ▶ and 🐢.                                                                    | S4, S5, S6        |
| X13 | The letter's "Clean text" toggle works, is remembered, and is the default with High contrast or Large text.                          | Toggle. Reload. Turn High contrast on.                                               | S4                |
| X14 | A tap on a word in the letter shows its meaning, and the lookup is recorded by the rule in `screens.md` S4.                          | Tap a new word and a known word. Inspect `word_progress.lookups`.                    | S4, S5            |
| X15 | "Continue" is active during a colour restoration.                                                                                    | Press Enter at once after a correct `name_object`.                                   | S7                |
| X16 | A wrong answer never changes the ink path.                                                                                           | Give wrong answers. Watch the strip.                                                 | S6                |
| X17 | The gear panel pauses the game and returns to the same task state, with the typed text.                                              | Type half an answer. Press Escape two times.                                         | S6, S9            |
| X18 | Each setting applies at once and is still set after a reload and on a second device (not "Effects quality").                         | Change each setting. Reload. Sign in on a second device.                             | S9                |
| X19 | The sync mark on the gear has a text form in the gear's accessible name and in the panel. It never uses red and never animates.      | Go offline. Read the gear with a screen reader.                                      | All               |
| X20 | High contrast: panels are solid, outlines are visible, text contrast is 7:1 or more.                                                 | Turn it on. Measure.                                                                 | All               |
| X21 | Text size "Large": no text is cut, no control is off screen, the dock scrolls inside if needed.                                      | 320 × 480 and 390 × 844.                                                             | All               |
| X22 | The microphone (Phase 2) is asked for only after a tap on "Speak". Saying no gives the typed form with no blame.                     | Deny the permission.                                                                 | S6                |
| X23 | Feedback text is kind: no "Wrong", "Fail", "Incorrect", no cross icon, no buzzer sound.                                              | Read and hear each feedback state.                                                   | S6                |
| X24 | No screen shows accuracy percent, a score or a timer in the slice.                                                                   | Look at each screen.                                                                 | All               |
| X25 | Leaving is safe: no "Are you sure?" when the player closes or takes a break.                                                         | Take a break in the middle of a quest.                                               | S9                |

## 5. Result sheet (copy for each test run)

Build: ______ Date: ______ Tester: ______ Device and browser: ______

| ID  | S1  | S2  | S3  | S4  | S5  | S6  | S7  | S8  | S9  | SI  | Notes for each Fail |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ------------------- |
| P1  |     |     |     |     |     |     |     |     |     |     |                     |
| P2  |     |     |     |     |     |     |     |     |     |     |                     |
| …   |     |     |     |     |     |     |     |     |     |     |                     |
| W1  |     |     |     |     |     |     |     |     |     |     |                     |
| …   |     |     |     |     |     |     |     |     |     |     |                     |
| X1  |     |     |     |     |     |     |     |     |     |     |                     |
| …   |     |     |     |     |     |     |     |     |     |     |                     |

Mark: P = pass, F = fail, – = does not apply.

For S6, use one sheet for each task type.

## 6. Checks that automatic tools can do

| Tool                                     | Checks                                                               |
| ---------------------------------------- | -------------------------------------------------------------------- |
| axe (in Playwright) on each screen state | W1, W4, W11 (DOM text only), W35, W36 (presence of `lang`), W41, W45 |
| Playwright, keyboard only                | P1, P14, W19, W25, X17                                               |
| Playwright, viewport 320 × 480           | W14, X21                                                             |
| Playwright, `prefers-reduced-motion`     | P7 (no running CSS animations longer than 150 ms)                    |
| Unit test on tokens                      | W11, W15 for each token pair                                         |

Automatic tools do not check the canvas. Contrast of hotspot outlines and focus rings against the scene (W15, P6) needs a manual check.

## 7. Known limits (tell the owner)

1. A player who cannot hear can play with "Always show captions", but listening tasks then train reading, not listening.
2. A player who cannot see the screen can do typed, choice and tile tasks with a screen reader. The painted scenes and the colour reward have only short text descriptions. The game is not designed as a full audio game.
3. Speech recognition (Phase 2) is optional in all tasks. No task needs speech.
