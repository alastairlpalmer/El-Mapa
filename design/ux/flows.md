# User flows

**Status: APPROVED by the owner on 2026-12-23 (v0.1). See `production/decisions.md` for changes.**

Screen names (S1 to S9) refer to `screens.md`. Task names refer to `task-components.md`.

## 0. Rules for all flows

1. The game writes to the device first (IndexedDB), then syncs. Play never waits for the network.
2. The game saves after each task and after each setting change.
3. No flow has a blocking error. Each problem gives one calm line of text and a way to continue.
4. Each session has one clear next action. The door note shows it (see S2).
5. Browsers block sound before the first tap. The first tap on "Start" or on the door unlocks audio.

## 1. First run

### 1.1 Proposal: guest first (decision D1)

The plan asks for Supabase login from Phase 0, and also for local-first play. This design keeps both. Login exists from Phase 0, but it is not a gate.

| Option                      | Steps before the first Spanish word                                    | Risk                                                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Login first              | Type email, open mail app, find email, come back, questions, cinematic | The player loses focus in the mail app. The first session can end there.                                                                       |
| **B. Guest first (chosen)** | Tap Start, 2 questions, cinematic                                      | Progress is on one device until the player adds an email. The game asks after the first summary and shows a small mark on the gear until then. |

Technical note for the developers: a guest has a local profile only. At sign-in, the outbox sends all local rows to the new account.

### 1.2 Flow diagram

```mermaid
flowchart TD
  A[Open app] --> B{Save on this device?}
  B -- yes --> R[Return visit, section 2]
  B -- no --> C[S2 Front door, first-run state]
  C -- Start --> D[Ticket card: address form]
  C -- I have played before --> L[Sign-in panel, section 5]
  D --> E[Ticket card: name]
  E --> F[S1 Arrival cinematic]
  F --> G[Prologue steps 1 to 8]
  G --> H[S8 Session summary]
  H --> I{Guest?}
  I -- yes --> J[Card: keep your progress safe]
  J -- add email --> L
  J -- not now --> K[S2 Front door]
  I -- no --> K
  L -- signed in --> K2[Back to where the player was]
```

### 1.3 Numbered steps

| #   | The player sees                                                                                                           | The player does                      | The game does                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| 1   | Loading: the title on a sepia background, a small ink line that draws.                                                    | Waits (target: less than 3 seconds). | Loads the shell, the door scene and the Prologue content.            |
| 2   | **S2 front door, first-run state.** The door at dusk, in sepia. Title. Button "Start". Link "I have played before". Gear. | Taps "Start".                        | Unlocks audio. Starts quiet background sound.                        |
| 3   | **Ticket card, part 1.** "How should characters talk to you?" Two choices. Each has an audio button.                      | Chooses one.                         | Saves `address_form`. The 3 words of the choice are now "met".       |
| 4   | **Ticket card, part 2.** "What is your name?" One text field. Optional "Test sound".                                      | Types a name. Taps "Go to Villaluz". | Saves `player_name`. Creates the local profile.                      |
| 5   | **S1 arrival cinematic** (20 seconds or less). "Skip" is always available.                                                | Watches or skips.                    | Ends at the door of La Casa with Javi.                               |
| 6   | Prologue steps 1 to 8 (table 1.4).                                                                                        | Plays.                               | Saves after each task.                                               |
| 7   | **S8 session summary** (step 9).                                                                                          | Reads.                               | Ends the session row. Syncs if signed in.                            |
| 8   | Guest only: card "Keep your progress safe".                                                                               | Adds an email, or taps "Not now".    | "Not now" is remembered for 3 sessions. The gear keeps a small mark. |
| 9   | **S2 front door**, now in colour. The door note says what comes next.                                                     | Stops, or plays on.                  | —                                                                    |

### 1.4 Prologue: steps, screens and new words

Rule: maximum 3 new words in one beat. "New" = a core word at its first meeting.

| Step | Place                        | Screen    | Task                            | Beats                            | New core words                                                                                                                                                                 |
| ---- | ---------------------------- | --------- | ------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| —    | Bus, plaza, door             | S1        | —                               | English narration: 3 short lines | 0                                                                                                                                                                              |
| 1    | Outside the door             | S5 + task | `dialogue_choice`               | 1                                | hola, adiós (2)                                                                                                                                                                |
| 2    | Outside the door             | S5 + task | `listen_choose` (2 pictures)    | 1                                | soy, el cartero (2)                                                                                                                                                            |
| 3    | Outside the door             | S5 + task | `say_repeat` (typed in Phase 1) | 1                                | la carta, para ti, gracias (3)                                                                                                                                                 |
| 4    | Outside the door             | S5 + task | `dialogue_choice`               | 1                                | 0                                                                                                                                                                              |
| 5    | Outside the door             | S4        | Letter, then `read_choose`      | 5 lines, one at a time           | Line 1: 0 (querido/querida is known from the ticket). Line 2: estoy bien (1). Line 3: la casa (1). Line 4: mira, el mapa (2). Line 5: 0 (un beso is a gloss, not a core word). |
| 6    | Bench by the door, old radio | Task      | `listen_choose` × 5             | 5                                | sí, no (2). casa and mesa are heard here first. uno is an example only.                                                                                                        |
| 7a   | The door                     | Task + S7 | `name_object` × 1               | 1                                | la puerta (1). Signature moment "The first word".                                                                                                                              |
| 7b   | The hall                     | Task + S7 | `name_object` × 3               | 1 group of 3                     | la mesa, la silla, la lámpara (3)                                                                                                                                              |
| 7c   | The hall table               | Task + S7 | `name_object` × 1               | 1                                | la llave (1)                                                                                                                                                                   |
| 8    | The hall wall                | Task + S3 | `name_object` × 1               | 1                                | 0 new (el mapa is known from the letter). Signature moment "The map wakes".                                                                                                    |
| 9    | The hall                     | S8        | —                               | —                                | —                                                                                                                                                                              |

Total: 18 core words. This matches the plan.

Time budget (target 8 minutes): cinematic 0:20, steps 1–4 2:00, letter 1:30, radio 1:15, objects 2:15, map 0:30, summary 0:30.

## 2. Return visit

The plan's loop: review, one quest, a reward, a bigger village, summary.

```mermaid
flowchart TD
  A[Open app] --> B[S2 Front door with door note]
  B -- Enter --> C{Fading or due words?}
  C -- yes --> D[Hall: review, 3 to 5 minutes]
  C -- no --> E[S3 El Mapa]
  D --> E
  E -- choose the open place --> F[Quest]
  F --> G[Reward: colour, map piece, postcard]
  G --> H[S8 Session summary]
  H -- Done for today --> I[S2 Front door]
  H -- Keep playing --> E
```

| #   | The player sees                                                                                             | The player does                                           | Notes                                                            |
| --- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | S2 front door. The door note: "Today: 6 words to brighten. Then: En la plaza."                              | Taps the door or presses Enter.                           | One action. No menu to read.                                     |
| 2   | The hall. Due objects are pale or fading. Each has a soft outline. The first one has focus.                 | Names each object (`name_object`, review form).           | 3 to 5 minutes. The count shows on the ink path: "4 to go".      |
| 3   | Words that are not objects (hola, gracias) come as short lines from the old radio or from Javi at the door. | Answers (`listen_choose`, `dialogue_choice`, `fill_gap`). | Phase 2 detail. The slice needs the object form only.            |
| 4   | Review ends. One line: "The hall is bright again."                                                          | Taps "Continue", or "Stop here".                          | A stop here still gives the summary.                             |
| 5   | S3 El Mapa. The next place has a gold outline.                                                              | Taps the place.                                           | If only one place is open, the map shows it with focus. One tap. |
| 6   | The quest.                                                                                                  | Plays.                                                    | Section 3 covers a stop in the middle.                           |
| 7   | Reward moment (S7 form): the place gets colour, the map piece goes onto the map.                            | Watches or skips.                                         | 20 seconds or less.                                              |
| 8   | S8 session summary.                                                                                         | "Done for today" or "Keep playing".                       | Never shows a lost streak.                                       |

Missed days: the door note says "Some colours faded. 12 words to brighten." No blame. No count of missed days.

Review larger than 5 minutes: the game takes the most overdue words first, up to about 20 items. The note says "12 now. More tomorrow."

## 3. Quit mid-quest and resume

Rule: the save point is the end of each task. A stop in the middle of a task loses that task only.

| Case                                              | What happens                                                        | What the player sees next time                                                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The player closes the tab or the phone locks      | Nothing more to save. The last finished task is saved.              | Door note: "Continue: La llegada. Stop 5 of 9." Enter goes to the start of step 5.                                                                             |
| The player opens the gear and taps "Take a break" | The game ends the session and shows the summary (short form).       | Same as above.                                                                                                                                                 |
| The player presses Escape in a task               | The gear panel opens (pause). The task keeps its text.              | "Back to the game" returns to the task with the same text.                                                                                                     |
| Resume in the middle of a dialogue                | The game shows the last line of the character again, then the task. | One line of context. No replay of the full scene.                                                                                                              |
| Resume after the cinematic was seen               | The cinematic does not play again.                                  | It can be seen again from the map in a later phase.                                                                                                            |
| The app updates while the player is away          | The save has a `version`. A migration runs at load.                 | Nothing. If the migration fails: "We could not read the save on this device." + "Load from your account" (if signed in) + "Start again". The old save is kept. |

No "Are you sure?" question when the player leaves. Leaving is safe.

## 4. Offline and sync

### 4.1 States and what the player sees

The gear is the only fixed icon. The sync state is a small mark on the gear, and one line of text in the gear panel and in the summary.

| State                               | Mark on the gear      | Text (Settings → Account, and summary)                                            | Blocks play? |
| ----------------------------------- | --------------------- | --------------------------------------------------------------------------------- | ------------ |
| Guest (no account)                  | Small hollow dot      | "Saved on this device only." + link "Add your email"                              | No           |
| Signed in, all synced               | No mark               | "Saved to your account."                                                          | No           |
| Signed in, sync in progress         | No mark               | "Saving…" (shows only if it takes more than 2 seconds)                            | No           |
| Offline, changes waiting            | Small hollow dot      | "Offline. Saved on this device. It will sync later."                              | No           |
| Sync error (server or network)      | Small hollow dot      | "Could not sync now. The game will try again."                                    | No           |
| Session expired                     | Small dot with a ring | "Sign in again to sync. Your progress is safe on this device." + button "Sign in" | No           |
| Project paused (Supabase free plan) | Small hollow dot      | Same as sync error. Extra line for the owner in the developer console only.       | No           |

Rules:

1. The mark never animates. It never uses red.
2. The gear's accessible name includes the state: "Settings. Offline. Saved on this device."
3. The game shows no pop-up when the network goes away or comes back.
4. When the device comes back online, the outbox sends its rows. The mark goes away. There is no message.
5. The game retries by itself with longer waits. The gear panel also has "Sync now".
6. Before Phase 3 (PWA) the app cannot start with no network. If the page cannot load, the browser shows its own error. After the first load in a session, play continues offline.
7. A voice file that is not on the device when offline: the browser voice reads the line. If there is no Spanish voice: the text shows, and the audio button says "No sound offline".

### 4.2 Sync flow

```
answer a task
   │
   ▼
write to IndexedDB ──► add to outbox ──► show feedback (does not wait)
                           │
                 online? ──┼── no ──► keep in outbox, mark on gear
                           │
                          yes
                           ▼
                    upsert to Supabase ── fail ──► retry later, mark on gear
                           │
                           ok
                           ▼
                     clear outbox rows, no mark
```

## 5. Sign-in

### 5.1 Entry points

| Entry                                              | When                                            |
| -------------------------------------------------- | ----------------------------------------------- |
| "I have played before" on the front door           | First run on a second device                    |
| Card "Keep your progress safe" after the summary   | Guest, after session 1, then each third session |
| Settings → Account → "Add your email" or "Sign in" | Any time                                        |

Sign-in is never offered in the middle of a quest.

### 5.2 Flow (decision D2: one email with a 6-digit code and a link)

> **Changed 2026-12-23 (owner):** the game now uses email and password, with no login emails and no sign-up. The flow below is replaced by: email field, password field, "Log in". A wrong login shows "The email or the password is not right." The sync steps (upload, download, merge) stay the same.

```mermaid
flowchart TD
  A[Sign-in panel: email field] -- Send --> B[Panel: Check your email. Code field.]
  B -- types or pastes the code --> C{Code ok?}
  C -- yes --> D{Account has progress?}
  C -- wrong --> B1[That code does not match] --> B
  C -- too old --> B2[That code is too old] --> A
  B -- taps the link, same browser --> D
  B -- taps the link, other browser --> X[Link page: type the code in the game]
  D -- no --> E[Upload this device's progress] --> G[Done: Saved to your account]
  D -- yes, device empty --> F[Download: Getting your village…] --> G
  D -- yes, device has progress --> M[Merge, newer row wins] --> G
```

| #   | The player sees                                                                                                                 | The player does                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | "Keep your progress safe." "Type your email. We send you a code. No password." Email field. "Send code". "Not now".             | Types the email.                                                           |
| 2   | "Check your email." "Type the 6-digit code here." Code field. "Send again". "Use a different email". "Play now, sign in later". | Types or pastes the code. The link in the email also works on this device. |
| 3   | "Saved to your account."                                                                                                        | Taps "Continue". Goes back to where the sign-in started.                   |

The player can close the panel at step 2 and play. The code stays valid until it expires. The panel opens again from the gear.

### 5.3 Edge cases

| Case                                                                                     | What the player sees                                                                                                                                                                             | Way out                                                                                                                                      |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Link opened on another device or in another browser (for example the mail app's browser) | The link page: "This link opened in a different browser." "Go back to the game and type this code: 123 456."                                                                                     | The code works in the game tab.                                                                                                              |
| Link opened on the same browser, the game tab is still open                              | The new tab signs in and says "You are signed in. You can close this tab." The old tab sees the sign-in and closes its panel.                                                                    | —                                                                                                                                            |
| Code or link too old (default: 1 hour)                                                   | "That code is too old."                                                                                                                                                                          | "Send a new code" (the email is kept in the field).                                                                                          |
| Wrong code                                                                               | "That code does not match. Check the email and try again."                                                                                                                                       | The field keeps focus. No limit shown.                                                                                                       |
| Code or link used a second time                                                          | "That code was already used." If the device is signed in: "You are signed in."                                                                                                                   | "Send a new code".                                                                                                                           |
| The email does not arrive                                                                | After 30 seconds a line shows: "No email? Look in your spam folder."                                                                                                                             | "Send again" (the button is available again after 60 seconds: "You can send again in a minute.").                                            |
| Typing error in the email                                                                | The panel shows the address: "We sent a code to alex@exmaple.com."                                                                                                                               | "Use a different email".                                                                                                                     |
| Offline at step 1 or 2                                                                   | "You are offline. You can play now and add your email later."                                                                                                                                    | "Play now".                                                                                                                                  |
| Email of an account that does not exist yet                                              | No difference. The game creates the account.                                                                                                                                                     | —                                                                                                                                            |
| Sign-in on a device that has guest progress, and the account has progress too            | "Your progress from both devices is now together." (decision D3)                                                                                                                                 | —                                                                                                                                            |
| Sign out                                                                                 | "Sign out? Your progress stays in your account." If the outbox is not empty: "Some progress is not synced yet. Go online first, or it stays on this device only." Buttons: "Sign out", "Cancel". | After sign-out the device shows the first-run front door. Local data of the account is removed from the device only after a successful sync. |

Accessibility of sign-in: the code field allows paste and has `autocomplete="one-time-code"`. The email field has `autocomplete="email"`. No puzzle, no password (WCAG 3.3.8).

## 6. Second device, first login

| #   | The player sees                                                                          | The game does                                                                 |
| --- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | S2 front door, first-run state.                                                          | —                                                                             |
| 2   | Taps "I have played before". Sign-in panel (5.2).                                        | —                                                                             |
| 3   | After the code: "Getting your village…" with the ink line that draws. No percent number. | Downloads all rows into IndexedDB (plan sync rule 4).                         |
| 4   | S2 front door in the correct colour state. The door note shows the next action.          | Applies the settings from the profile (text size, reduced motion and others). |

Notes:

1. The ticket card (address form, name) does not show. The profile has these values.
2. Device-only settings: "Effects quality" is saved for each device, because devices differ. All other settings come from the profile.
3. If the download fails: "We could not get your progress now." + "Try again" + "Play as a guest". Guest progress merges later (D3).
4. Two devices open at the same time: each one syncs after each task. The newer row wins. No message.
