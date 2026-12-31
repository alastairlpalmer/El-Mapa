"""Makes one voice file (MP3) for each Spanish line in content/.

Run:  npm run voices            only the new and changed lines
      npm run voices -- --all   every line again
      npm run voices -- --check listen to every file, and list the ones that sound wrong
      npm run voices -- --again ojo vivo   these lines again, with 25 new tries for each

Guide: docs/voices.md
"""
import argparse
import difflib
import hashlib
import json
import pathlib
import os
import re
import subprocess
import sys
import tarfile
import unicodedata
import urllib.request

import numpy as np
import sherpa_onnx
from num2words import num2words

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / "assets/audio/voice"
INDEX = ROOT / "src/content/voiceFiles.json"
STORED = ROOT / "src/content/voiceIndex.json"  # the files in the R2 bucket (upload.ts writes it)
CACHE = pathlib.Path.home() / ".cache/el-mapa-voices"
RELEASES = "https://github.com/k2-fsa/sherpa-onnx/releases/download"
CHECKER = "asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"
CHECKER_SHA = "a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1"
LINUX = sys.platform == "linux"
MAX_MEMORY = 10e9  # bytes. The model library does not give all memory back
MIN_PACE = 0.75  # compared with the usual pace of the set. A lower number is faster
BATCH = 16
FIRST_Z = re.compile("z|c[eéií]", re.I)
MAX_HISS = -20
# The Castilian "z" and "s" stay different.
SOUNDS = [("ch", "#"), ("qu(?=[ei])", "k"), ("c(?=[ei])", "z"), ("[cq]", "k"), ("kk", "k"), ("g(?=[ei])", "j"),
          ("gu(?=[ei])", "g"), ("h", ""), ("v", "b"), ("ll", "y"), ("y(?![aeiou])", "i")]
TAKES = 5
GOOD = 0.8  # how close the text that the checker hears must be to the line


def model(name):
    """Downloads a model one time, and checks that it is the file we tested."""
    folder = CACHE / name.split("/")[1]
    if not folder.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        archive = CACHE / f"{folder.name}.tar.bz2"
        print("Downloading", folder.name)
        urllib.request.urlretrieve(f"{RELEASES}/{name}.tar.bz2", archive)
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        if digest != CHECKER_SHA:
            raise SystemExit(f"{folder.name}: wrong checksum {digest}")
        with tarfile.open(archive) as tar:
            tar.extractall(CACHE, filter="data")
        archive.unlink()
    return folder


def make_asr():
    d = model(CHECKER)
    return sherpa_onnx.OfflineRecognizer.from_transducer(
        *(str(d / f"{p}.int8.onnx") for p in ("encoder", "decoder", "joiner")),
        str(d / "tokens.txt"), num_threads=4, model_type="nemo_transducer")


def spoken(text):
    """The text for the voice: a full sentence, with no space before a sign."""
    text = re.sub(r"\s+([,.:;!?])", r"\1", text.strip()).rstrip(":,;")
    text = text[0].upper() + text[1:]
    return text if text[-1] in ".!?…" else text + "."


CYRILLIC = dict(zip("абвгдежзийклмнопрстуфхцчшыэюяіь", "a b b g d e y s i i k l m n o p r s t u f j z ch s i e iu ia i".split() + [""]))


def plain(text):
    """The letters for the comparison. Two spellings of the same sound become equal ("vaca", "baka")."""
    text = re.sub(r"\d+", lambda m: " " + num2words(int(m[0]), lang="es") + " ", text)
    text = "".join(CYRILLIC.get(c, c) for c in text.lower())  # the checker sometimes writes so
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-z]", "", text)
    for spelling, sound in SOUNDS:
        text = re.sub(spelling, sound, text)
    return text


def tidy(samples, rate):
    """Cuts the silence at the ends and gives every file the same loudness."""
    a = np.array(samples, dtype=np.float64)
    loud = np.where(np.abs(a) > 0.012 * np.abs(a).max())[0]
    a = a[max(0, loud[0] - int(0.05 * rate)): loud[-1] + int(0.15 * rate)]
    speech = a[np.abs(a) > 0.05 * np.abs(a).max()]
    a *= 0.13 / np.sqrt((speech**2).mean())
    return np.tanh(a / 0.95) * 0.95 if np.abs(a).max() > 0.95 else a


def hear(asr, samples, rate):
    """A second program writes down what it hears."""
    pad = np.zeros(rate // 2)
    stream = asr.create_stream()
    stream.accept_waveform(rate, np.concatenate([pad, samples, pad]).astype(np.float32))
    asr.decode_stream(stream)
    return stream.result.text.strip()


def write_mp3(path, samples, rate, speed):
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    part = path.with_suffix(".part")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1",
         "-i", "-", "-af", f"atempo={speed}", "-b:a", "48k", "-map_metadata", "-1",
         "-f", "mp3", str(part)],
        input=pcm, check=True)
    part.rename(path)  # a stopped run leaves no half file


def score_of(line, heard):
    return difflib.SequenceMatcher(None, plain(spoken(line["text"])), plain(heard)).ratio()


def pace_of(line, seconds):
    """1 is the usual pace of the set. Less than 1 is faster."""
    letters = len(re.sub(r"\W", "", line["text"]))
    return seconds / (0.49 + 0.074 * letters)


def hiss_of(samples, rate):
    """How strong the first consonant is, in dB below the vowel. "s" is near -16, "z" near -26."""
    size, step = rate * 23 // 1000, rate * 6 // 1000
    parts = [samples[i:i + size] * np.hanning(size) for i in range(0, len(samples) - size, step)]
    power = np.abs(np.fft.rfft(np.stack(parts), axis=1)) ** 2
    pitch = np.fft.rfftfreq(size, 1 / rate)
    high = power[:, (pitch > 3500) & (pitch < 10000)].sum(1)
    low = power[:, (pitch > 150) & (pitch < 2500)].sum(1)
    vowel = int(np.argmax(low > 0.15 * low.max()))
    return 10 * np.log10(high[max(0, vowel - 40):vowel + 1].max() / low.max())


def read_mp3(path, rate=16000):
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "s16le", "-ar", str(rate), "-ac", "1", "-"],
        check=True, capture_output=True).stdout
    return np.frombuffer(raw, "<i2") / 32768, rate


def check_all(lines, index):
    asr, bad = make_asr(), 0
    for line in lines:
        path = OUT / f"{index[line['key']]}.mp3"
        heard = hear(asr, *read_mp3(path)) if path.exists() else "no file"
        score = score_of(line, heard)
        if score < GOOD:
            bad += 1
            print(f"  {score:.2f}  {line['speaker'] or 'narrator'}: {line['text']!r}  heard: {heard!r}  {path.name}")
    print(f"{bad} of {len(lines)} files to check by ear")


def have(name, stored):
    """A fresh copy of the repository does not have the newer files. They are in the bucket."""
    return name in stored or (OUT / f"{name}.mp3").exists()


def stored_names():
    return set(json.loads(STORED.read_text())["files"]) if STORED.exists() else set()


def save_index(index):
    """Writes the list of the files that exist, so a stopped run is also useful."""
    stored = stored_names()
    ready = {key: name for key, name in sorted(index.items()) if have(name, stored)}
    INDEX.write_text(json.dumps(ready, indent=2) + "\n")
    return len(index) - len(ready)


def memory():
    return int(pathlib.Path("/proc/self/statm").read_text().split()[1]) * os.sysconf("SC_PAGE_SIZE")


def make_group(tts, asr, voice, group, takes=range(TAKES)):
    """Makes the lines of one voice. A line that sounds wrong gets a new take; the best stays."""
    best = {}
    for take in takes:
        left = [row for row in group if best.get(row[1], (0,))[0] < GOOD]
        for start in range(0, len(left), BATCH):
            part = left[start:start + BATCH]
            sounds = tts.say([spoken(line["text"]) for line, _ in part], voice["voice"], take)
            for (line, name), sound in zip(part, sounds):
                if sound is None:
                    continue
                file = OUT / f"{name}.mp3"
                trial = OUT / f"{name}.trial"
                clean = tidy(sound, tts.rate)
                pace = pace_of(line, len(clean) / tts.rate / voice["speed"])
                # A beginner cannot follow a very fast line, so it plays slower (20 % at most).
                write_mp3(trial, clean, tts.rate, voice["speed"] * min(1, max(0.8, pace / MIN_PACE)))
                samples, rate = read_mp3(trial)  # the finished file, as the player hears it
                heard = hear(asr, samples, rate)
                score = score_of(line, heard)
                if FIRST_Z.match(line["text"]) and hiss_of(*read_mp3(trial, 22050)) > MAX_HISS:
                    score *= 0.75  # the "z" sounds like an "s", as in Latin America: try again
                if name not in best or score > best[name][0]:
                    best[name] = (score, heard)
                    trial.replace(file)
                trial.unlink(missing_ok=True)
    return [(best.get(name, (0, "no sound")), line) for line, name in group
            if best.get(name, (0,))[0] < GOOD]


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--all", action="store_true", help="make every file again")
    args.add_argument("--check", action="store_true", help="only listen to the files")
    args.add_argument("--again", nargs="+", default=[], metavar="TEXT", help="make these lines again")
    args = args.parse_args()
    takes = range(100, 125) if args.again else range(TAKES)
    voices = json.loads((HERE / "voices.json").read_text())
    lines = json.loads(subprocess.run(
        ["npx", "tsx", "scripts/voices/lines.ts"], cwd=ROOT, check=True, capture_output=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)

    # The live server holds 20,000 files. So a word that a character says alone (in a word
    # pack) gets no file of its own: the game plays the narrator's file.
    words = {line["text"] for line in lines if line["audioOnly"] and not line["speaker"]}
    index, todo, stored = {}, [], stored_names()
    for line in lines:
        voice = voices["characters"].get(line["speaker"], voices["narrator"])
        # A new voice gives a new name, so no browser plays an old copy.
        tag = hashlib.sha256(json.dumps([voices["engine"], voice]).encode()).hexdigest()[:4]
        name = f"{line['key']}-{tag}"
        ready = have(name, stored)
        if line["speaker"] and line["text"] in words and not ready:
            continue
        index[line["key"]] = name
        if args.all or line["text"] in args.again or not ready:
            todo.append((line, voice, name))
    lines = [line for line in lines if line["key"] in index]
    if args.check:
        return check_all(lines, index)
    print(f"{len(lines)} lines, {len(todo)} to make")

    weak = []
    if todo:
        from chatterbox_engine import Chatterbox

        tts, asr = Chatterbox(), make_asr()
        groups = {}
        for line, voice, name in sorted(todo, key=lambda row: len(row[0]["text"])):
            groups.setdefault((line["speaker"] != "", json.dumps(voice)), []).append((line, name))
        # Groups of similar length: one batch is as slow as its longest line.
        # The narrator goes first: a line of a character that has no file uses the narrator.
        jobs = [(json.loads(key[1]), rows[i:i + 4 * BATCH])
                for key, rows in sorted(groups.items(), key=lambda g: g[0][0]) for i in range(0, len(rows), 4 * BATCH)]
        done = 0
        for voice, rows in jobs:
            for (score, heard), line in make_group(tts, asr, voice, rows, takes):
                weak.append((score, line["speaker"] or "narrator", line["text"], heard))
                print(f"  {score:.2f}  {weak[-1][1]}: {line['text']!r}  heard: {heard!r}", flush=True)
            done += len(rows)
            print(f"{done} of {len(todo)}", flush=True)
            save_index(index)
            if LINUX and not (args.all or args.again) and memory() > MAX_MEMORY:
                print("Start again, to free the memory", flush=True)
                os.execv(sys.executable, [sys.executable, *sys.argv])

    lost = save_index(index)
    if lost:
        raise SystemExit(f"{lost} lines have no sound. Run the command again.")
    keep = {f"{name}.mp3" for name in index.values()}
    for old in OUT.glob("*.mp3"):
        if old.name not in keep:
            old.unlink()
    print(f"Done. {len(weak)} files to check by ear (see the lines above).")


if __name__ == "__main__":
    sys.exit(main())
