# Quest runner

The quest runner plays one quest. It is pure logic: no React, no storage, no clock.
The UI shows its **view** and sends it **actions**. The store applies its **events**.

| File                        | Contents                                              |
| --------------------------- | ----------------------------------------------------- |
| `src/engine/questRunner.ts` | State, reducer, view, start and resume                |
| `src/engine/tasks.ts`       | Helpers for each task type: answers, options, rating  |
| `src/engine/dialogue.ts`    | Lines and letters: templates, voice text, word tokens |

No Spanish text and no answers are in these files. All come from `content/`.

## Functions

| Function                           | Returns                             | Use                                                 |
| ---------------------------------- | ----------------------------------- | --------------------------------------------------- |
| `createQuestRun(ctx, options)`     | `{ state, events }`                 | Start a quest. The events belong to the first step. |
| `questReducer(state, action, ctx)` | `{ state, events, ignored? }`       | One player action. The input state does not change. |
| `currentView(state, ctx)`          | `QuestView`                         | All the UI needs for the screen.                    |
| `resumeQuestRun(saved, ctx)`       | `{ ok, state }` or `{ ok, reason }` | Check a saved state before play.                    |
| `questSignature(quest)`            | `string`                            | Fingerprint of the quest's steps.                   |
| `supportMode(state)`               | `'more' \| 'normal' \| 'less'`      | Adaptive support for the current task.              |

`ctx` (`QuestContext`) is never saved: `quest`, `words` and `letters` (maps by id), `checkAnswer` (injected), `zone?`, `settings?` (`englishHints`, `captions`), `knownWordIds?` (words that have a card).

`options`: `playerName`, `addressForm` (from the profile; a setting step is skipped if its value is set), `seed` (random number; it fixes the order of options).

## State

`QuestRunState` is plain JSON. Save it after every action (`settings.resume.runState`).

| Field                                 | Meaning                                                           |
| ------------------------------------- | ----------------------------------------------------------------- |
| `version`, `questId`, `signature`     | Checked by `resumeQuestRun`                                       |
| `seed`                                | Order of options. The same seed gives the same order after reload |
| `playerName`, `addressForm`           | Values for `{playerName}` and `{g:..\|..}`                        |
| `plan`, `pos`                         | Play order (step index + pass) and the place in it                |
| `beat`                                | Sub-state of the step: letter line, or the task's tries and hints |
| `introduced`, `ratedWords`, `results` | Words met, words rated, task results of the first pass            |
| `outcome`, `completed`, `finished`    | Accuracy and pass; `quest_completed` sent; the player left        |

## Actions

| Action                              | When                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `continue`                          | Line, narration, note, "Next line", after cards, after feedback, summary |
| `answer_setting { setting, value }` | Name (1 to 40 characters, trimmed) or address form (`m`, `f`)            |
| `submit { text, mode? }`            | Typed or spoken answer (`mode: 'speech'`)                                |
| `choose { optionId, mode? }`        | Tap on an option                                                         |
| `meet_word { wordId }`              | The player opened a word card (`name_object`, phase `meet`)              |
| `select_object { objectId }`        | The player touched a different object of the group first                 |
| `request_hint`                      | "Hint": level 1, then level 2                                            |
| `show_answer`                       | "Show the answer" (when `hint.next` is `show_answer`)                    |
| `toggle_english`                    | "English" button                                                         |
| `lookup { wordId }`                 | Tap on a word for its meaning                                            |
| `speech_not_caught`                 | The microphone heard nothing                                             |

An action that is not possible now does nothing: the same state comes back, with `ignored: 'reason'`.
Audio replay (normal or slow) is not an action. It is never recorded.

## Events

| Event                                                                                   | What the store does                                             |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `word_introduced { wordId }`                                                            | Create the card. No rating.                                     |
| `word_reviewed { wordId, taskType, rating, correct, stepId }`                           | Rate the card (FSRS) and add a `review_log` row.                |
| `word_lookup { wordId }`                                                                | `lookups` + 1.                                                  |
| `setting_changed { setting, value }`                                                    | Save to the profile.                                            |
| `task_completed { stepId, firstTryCorrect, tries, supportUsed, … }`                     | Save point: save the run state.                                 |
| `task_skipped { stepId, taskType }`                                                     | A task type of a later phase was passed over.                   |
| `step_changed { stepId, stepIndex, kind, pass }`                                        | Optional: scene change, analytics.                              |
| `audio_cue { what, rate }`                                                              | UI: play the prompt again, slowly, or play the answer.          |
| `quest_completed { accuracy, passed, rewards, newWords, reviewedWords, repeatedTasks }` | Mark the quest complete, save `bestAccuracy`, give the rewards. |
| `quest_finished { questId }`                                                            | The player left the last step. Clear `resume`. Go on.           |

`quest_completed` comes when the summary opens (or at the end, if the quest has no summary).

## View

Every view has `stepId`, `stepIndex`, `pass`, `sceneId`, `progress { stops, done, current }` (ink path) and `supportMode`.

| `kind`        | Main fields                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `setting`     | `setting`, `question`, `options` (address form), `maxLength`                                     |
| `narration`   | `en`, `es`, `newWords` (word cards)                                                              |
| `line`        | `line` (speaker, `es`, `en`, `speak`, `tokens`, `textHidden`), `english.visible`, `newWords`     |
| `note`        | `en`, `toolCard`                                                                                 |
| `letter`      | `letter.lines` (only the lines that show), `lineIndex`, `isLastLine`, `newWords` of the new line |
| `task`        | See below                                                                                        |
| `unsupported` | `taskType`, `reason`. Show a "Continue" button; `continue` passes the step                       |
| `summary`     | `en` (count filled), `newWords`, `reviewedWordIds`, `rewards`                                    |
| `finished`    | Leave the quest screen                                                                           |

Task view:

| Field                | Meaning                                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `phase`              | `meet` (word cards) → `answer` → `copy` (answer shown, type it) → `feedback` (`canContinue`)                                                                |
| `prompt`             | The line. `es` and `tokens` are empty while `textHidden`. `speak` is always set (for the voice)                                                             |
| `english.visible`    | Show English now. `en` fields are `null` while it is hidden                                                                                                 |
| `response` (options) | `options[]`: `id`, `text {value, lang}`, `gloss`, `image`, `alt`, `speak`, `state` (`active`, `tried`, `eliminated`, `correct`); `onlyOptionId`; `question` |
| `response` (text)    | `accentBar`; `gap {before, after, width}`; `model` (say_repeat, with `hideOnInput`); `object` (name_object, with `audioAllowed`); `typedInputForced`        |
| `newWords`           | Word cards of this step, with `met` and `objectId`                                                                                                          |
| `objects`            | The objects of a name_object group: `named`, `current`, `waiting`                                                                                           |
| `letter`             | read_choose: the full letter                                                                                                                                |
| `hint`               | `level` 0–3, `text`, `firstLetters`, `shape`, `answer`, `next` (`hint`, `show_answer`, `null`)                                                              |
| `feedback`           | `kind`, `note`, `answer`, `model`, `speak`, `optionId`, `afterAnswerShown`                                                                                  |
| `slowFirstPlay`      | Play the first audio slowly (more support)                                                                                                                  |

The view holds an answer only when the game may show it (support level 3, or after the answer).

## Rules that the runner applies

| Topic               | Rule                                                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typed ladder        | Wrong try 1: hint 1. Try 2: hint 2 (English, shape, slow audio). Try 3: answer shown, the player copies it. The copy cannot fail.                                                                                                                                                     |
| Almost              | The first "almost" is free. The second counts as a wrong try.                                                                                                                                                                                                                         |
| Notes               | Missing accent or article: correct, with `feedback.note`. Not a mistake.                                                                                                                                                                                                              |
| Choice ladder       | Wrong option: `tried`, hint 1. From the second wrong choice: English shows and one more wrong option goes out. One option left: `only_one_left`.                                                                                                                                      |
| Speech              | Speech that does not match is not a wrong try. After two misses: `typedInputForced`.                                                                                                                                                                                                  |
| Rating (D16)        | Try 1, no support: good. Hint, English on request, lookup of that word, or typed try 2: hard. Typed try 3, answer shown, or a wrong choice: again.                                                                                                                                    |
| First meeting       | A word that the same step introduces gets a card but no rating (text and English are in view). `name_object` always rates.                                                                                                                                                            |
| Word cards          | `name_object` with `introduces`: all cards first (`meet`), then the names. Listening task (`audioOnly`): all cards first (`meet`; `continue` meets them all), then the sound. If the options are only sounds (the vowels): cards after the answer. Letter: with the line of the word. |
| English             | Shown at a first meeting, with "always", with more support, at hint 2, or on request (support). Never by itself while a listening text is hidden.                                                                                                                                     |
| Accuracy            | Tasks correct on try 1 ÷ counted tasks. Counted = tasks with `check: true`, or all tasks if none has it. Tasks of later phases do not count.                                                                                                                                          |
| Come back           | A task rated "again" that has words comes back one time before the summary. Its words get a new rating.                                                                                                                                                                               |
| Below pass accuracy | Every missed counted task comes back one time with more support. Then the quest completes. `passed` is `false`; there is no "failed" state (D9).                                                                                                                                      |
| Adaptive support    | After 3 counted tasks: accuracy under 70% → `more` (hint 1 from the start, English, slow first audio). Over 95% → `less`.                                                                                                                                                             |
| Option order        | Shuffled by seed, step and pass. Labels of 1 or 2 letters (vowels, yes/no) keep the content order.                                                                                                                                                                                    |
| Lookup              | Counted one time for each word on each step. A tap on a word that was never met is its first meeting (D8).                                                                                                                                                                            |
| Resume              | A task that was not finished starts again from try 1. A finished task stays. A changed quest gives `content_changed`: start the quest again.                                                                                                                                          |

Prologue: 8 of the 18 words get no rating in a clean run (hola, soy, el cartero, la carta, para ti, gracias, sí, no). They only have a first meeting there. Their first rating comes in the next review or quest.

## Wiring sketch

```ts
import { checkAnswer } from '@/services/answerChecker';
import { createQuestRun, currentView, questReducer, resumeQuestRun } from '@/engine/questRunner';

const ctx = {
  quest,
  words: index.words,
  letters: index.letters,
  checkAnswer,
  settings: profile.settings,
  knownWordIds: new Set(allProgress.map((p) => p.wordId)),
};

// Start or resume
const saved = profile.settings.resume;
const resumed = saved?.questId === quest.id ? resumeQuestRun(saved.runState, ctx) : null;
let run = resumed?.ok
  ? { state: resumed.state, events: [] }
  : createQuestRun(ctx, {
      playerName: profile.playerName,
      addressForm: profile.addressForm,
      seed: Math.floor(Math.random() * 2 ** 31),
    });
apply(run.events);

// One player action
function dispatch(action: QuestAction) {
  run = questReducer(run.state, action, ctx);
  apply(run.events);
  render(currentView(run.state, ctx));
}

function apply(events: QuestEvent[]) {
  for (const e of events) {
    if (e.type === 'word_introduced') learner.createCard(e.wordId);
    if (e.type === 'word_reviewed') learner.review(e.wordId, e.rating, e.taskType, e.correct);
    if (e.type === 'word_lookup') learner.addLookup(e.wordId);
    if (e.type === 'setting_changed') repo.saveProfile({ [e.setting]: e.value });
    if (e.type === 'quest_completed') quests.complete(e.questId, e.accuracy, e.rewards);
    if (e.type === 'quest_finished') repo.saveProfile({ settings: { resume: null } });
    if (e.type === 'audio_cue') audio.play(e.what, e.rate);
  }
  if (!run.state.finished) {
    repo.saveProfile({ settings: { resume: { questId: quest.id, runState: run.state } } });
  }
}
```

## Not done

| Topic                            | Note                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 6 task types of later phases     | `listen_type`, `read_find`, `build_sentence`, `match_pairs`, `pay_coins`, `free_write` give the `unsupported` view |
| Spoken choice                    | Phase 2: match the recognised text to an option                                                                    |
| "Last line again" after a resume | The UI can show the line step before the task; the runner has no helper yet                                        |
| Kind of "almost"                 | `CheckResult` does not say why (one letter, wrong article, ñ). The banner cannot choose its text                   |
| Line to mark in a letter         | `read_choose` has no field for the line that holds the answer                                                      |
