# Voices

Every Spanish line has a sound file. The files play in every browser and offline.

## Add a voice to new lines

1. Write the Spanish line in `content/`.
2. Install the tools one time (see below).
3. Run `npm run voices`. It makes only the new and changed lines, and removes old files.
4. Read the list "files to check by ear". Listen to each one. If a file is bad, make it again
   with 25 new tries: `npm run voices -- --again ojo "el quipu"`.
5. To listen to all files again with the speech-to-text model, run `npm run voices -- --check`.
6. Run `npm run voices:upload` (see "Storage"). It copies the new files to the R2 bucket and
   writes `src/content/voiceIndex.json`.
7. Run `npm run check`. Commit `src/content/voiceFiles.json` and `src/content/voiceIndex.json`.
   Do not commit new mp3 files: Git ignores them.

One line takes about 2 to 4 seconds on 4 processors. You can stop the command and start it
again: it keeps the finished files.

## Install the tools

You need Python 3.11, `ffmpeg`, and 12 GB of free memory.

```sh
python3.11 -m venv ~/.venvs/voices && source ~/.venvs/voices/bin/activate
pip install -r scripts/voices/requirements.txt
pip install --no-deps chatterbox-tts==0.1.7
```

The first run downloads the models (about 3.8 GB) to `~/.cache/el-mapa-voices`. In a cloud
session, the network must allow `huggingface.co` and `us.aws.cdn.hf.co`.

If two branches change `voiceFiles.json`, merge the content first. Then run `npm run voices` again.

## Change the voice of a character

Change `scripts/voices/voices.json`. Then run `npm run voices`.

| Voice                           | Sound                      |
| ------------------------------- | -------------------------- |
| `woman`                         | Woman. Also the narrator   |
| `woman_high`                    | Young woman or girl        |
| `woman_low`                     | Older woman                |
| `man`, `man_high`, `man_low`    | Man 1: middle, young, old  |
| `man2`, `man2_high`, `man2_low` | Man 2: middle, young, deep |

`speed` is 1 for normal speech. Use 0.9 to 1.05.

Each voice is a sample of 5 seconds in `scripts/voices/refs/`. The model copies its sound and
its accent. To add a voice, use a sample from Spain, with a licence that allows it. Then
measure the "z": compare `caza` and `casa`. With a bad sample, the model says "z" like "s".

## How it works

| Part                                  | Job                                                         |
| ------------------------------------- | ----------------------------------------------------------- |
| `src/content/voiceLines.ts`           | Lists every line and its speaker                            |
| `scripts/voices/make.py`              | Makes the MP3 files. A speech-to-text model checks each one |
| `scripts/voices/chatterbox_engine.py` | Runs the voice model for many lines at a time               |
| `src/content/voiceFiles.json`         | The list of files. The tool writes it. Do not edit it       |
| `src/content/voiceKey.ts`             | Finds the file: voice of the character, then narrator       |
| `src/services/tts.ts`                 | Plays the file. The browser voice is the fallback           |

`npm run content:check` tells you how many lines have no file. A test fails if a line that the
player only hears has no file.

A line with the player's name plays with no name. The name is not known when the file is made.

## Licence

| Item                                               | Licence    | Note                                                     |
| -------------------------------------------------- | ---------- | -------------------------------------------------------- |
| Chatterbox Multilingual es-ES, Resemble AI (voice) | MIT        | Each file has a hidden mark that says a computer made it |
| Sample `man2`: "dave", Nabu Casa voice datasets    | CC0        | A recording that the speaker gave for computer voices    |
| Samples `man` and `woman`: Piper voice "sharvard"  | CC BY 3.0  | Made from the Sharvard Corpus, University of Edinburgh   |
| Parakeet TDT 0.6b v3 (check)                       | CC BY 4.0  | Used only to check the files. It is not in the game      |
| sherpa-onnx (tool)                                 | Apache-2.0 | Not in the game                                          |

## Storage

The sound is not in Git any more (it was 400 MB). It is in the Cloudflare R2 bucket
`el-mapa-voices`.

| Part          | What it is                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `voice/*.mp3` | In R2: one mp3 file for each line. The source of the bundles.                                                     |
| `vb/*.bin`    | In R2: the bundles. The files of one quest go together. At most 400 KB in one bundle.                             |
| Names         | Each bundle name has a hash of its content. The order is fixed, so a new pack changes only its own bundles.       |
| Index         | `src/content/voiceIndex.json` (in Git): file name to bundle, first byte and length.                               |
| Worker        | `worker/index.ts` serves `/audio/vb/*` from R2. Cloudflare serves all other files from `dist/`.                   |
| `vite build`  | `scripts/voices/bundle.ts` writes `dist/audio/voice-index.json` and removes `dist/audio/voice/`.                  |
| Game          | `src/services/voiceBundles.ts` reads the whole bundle (the server sends no parts of files) and cuts out the line. |
| Development   | No index: the game reads the single files in `assets/audio/voice/`.                                               |
| Tests (e2e)   | No Worker: the game reads the single files, which the e2e build keeps.                                            |

`npm run voices:upload` does these steps:

1. It copies the local mp3 files that R2 does not have.
2. It downloads the files that only R2 has (to `node_modules/.cache/el-mapa-voices`).
3. It makes the bundles and copies the new ones to R2.
4. It writes `src/content/voiceIndex.json`.

It needs a Cloudflare API token with "Workers R2 Storage: Edit" in `CLOUDFLARE_API_TOKEN`
(or as a network secret for `api.cloudflare.com`). `--local` writes the index from the local
files only and copies nothing.

The bundles in R2 stay after an update, so an old page can still play its sound. A page of the
old version still changes to the new version (`src/app/outdated.ts`).

The live server (Cloudflare Workers Free) holds 20,000 files in one version. The voices are not
among them. The build fails if `dist/` has more than 18,000 files. A test checks the same limit.

The tool measures the "z" at the start of a line. If it sounds like "s", the tool tries again.

No native speaker has checked these files. The check finds wrong words. It does not measure
how natural a voice sounds.
