# Voices

Every Spanish line has a sound file. The files play in every browser and offline.

## Add a voice to new lines

1. Write the Spanish line in `content/`.
2. Install the tools one time: `pip install -r scripts/voices/requirements.txt`. You also need `ffmpeg`.
3. Run `npm run voices`. It makes only the new and changed lines, and removes old files.
4. Read the list "files to check by ear". Listen to each one.
5. Run `npm run check`. Commit `assets/audio/voice/` and `src/content/voiceFiles.json`.

The first run downloads two free models (about 600 MB) to `~/.cache/el-mapa-voices`.

If two branches change `voiceFiles.json`, merge the content first. Then run `npm run voices` again.

## Change the voice of a character

Change `scripts/voices/voices.json`. Then run `npm run voices`.

| Voice | Sound (pitch) | Castilian z |
| ----- | ------------- | ----------- |
| 0     | Woman, middle | Clear       |
| 1     | Woman, high   | Clear       |
| 5     | Man, middle   | Clear       |
| 6     | Man, low      | Clear       |

Do not use voices 2, 3, 4, 7, 8 and 9. They often say "z" like "s".

## How it works

| Part                          | Job                                                         |
| ----------------------------- | ----------------------------------------------------------- |
| `src/content/voiceLines.ts`   | Lists every line and its speaker                            |
| `scripts/voices/make.py`      | Makes the MP3 files. A speech-to-text model checks each one |
| `src/content/voiceFiles.json` | The list of files. The tool writes it. Do not edit it       |
| `src/content/voiceKey.ts`     | Finds the file: voice of the character, then narrator       |
| `src/services/tts.ts`         | Plays the file. The browser voice is the fallback           |

`npm run content:check` tells you how many lines have no file. A test fails if a line that the
player only hears has no file.

A line with the player's name plays with no name. The name is not known when the file is made.

## Licence

| Item                         | Licence    | Note                                                                      |
| ---------------------------- | ---------- | ------------------------------------------------------------------------- |
| Supertonic 3 (voice)         | OpenRAIL-M | Free use. You must say that a computer made the voice. Settings says this |
| Parakeet TDT 0.6b v3 (check) | CC BY 4.0  | Used only to check the files. It is not in the game                       |
| sherpa-onnx (tool)           | Apache-2.0 | Not in the game                                                           |

## Limits

No native speaker has checked these files. The check finds wrong words. It does not measure
how natural a voice sounds.
