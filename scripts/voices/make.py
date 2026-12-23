"""Makes one voice file (MP3) for each Spanish line in content/.

Run:  npm run voices            only the new and changed lines
      npm run voices -- --all   every line again

Guide: docs/voices.md
"""
import argparse
import concurrent.futures as cf
import difflib
import hashlib
import json
import pathlib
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
CACHE = pathlib.Path.home() / ".cache/el-mapa-voices"
RELEASES = "https://github.com/k2-fsa/sherpa-onnx/releases/download"
MODELS = {
    "tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11": "82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427",
    "asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8": "a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1",
}
WORKERS = 2
TAKES = 4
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
        if digest != MODELS[name]:
            raise SystemExit(f"{folder.name}: wrong checksum {digest}")
        with tarfile.open(archive) as tar:
            tar.extractall(CACHE, filter="data")
        archive.unlink()
    return folder


def make_tts():
    d = model("tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11")
    parts = sherpa_onnx.OfflineTtsSupertonicModelConfig(
        duration_predictor=str(d / "duration_predictor.int8.onnx"),
        text_encoder=str(d / "text_encoder.int8.onnx"),
        vector_estimator=str(d / "vector_estimator.int8.onnx"),
        vocoder=str(d / "vocoder.int8.onnx"),
        tts_json=str(d / "tts.json"),
        unicode_indexer=str(d / "unicode_indexer.bin"),
        voice_style=str(d / "voice.bin"),
    )
    config = sherpa_onnx.OfflineTtsModelConfig(supertonic=parts, num_threads=2)
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=config))


def make_asr():
    d = model("asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8")
    return sherpa_onnx.OfflineRecognizer.from_transducer(
        *(str(d / f"{p}.int8.onnx") for p in ("encoder", "decoder", "joiner")),
        str(d / "tokens.txt"), num_threads=2, model_type="nemo_transducer")


def spoken(text):
    """The text for the voice: a full sentence, with no space before a sign."""
    text = re.sub(r"\s+([,.:;!?])", r"\1", text.strip()).rstrip(":,;")
    text = text[0].upper() + text[1:]
    return text if text[-1] in ".!?…" else text + "."


def plain(text):
    text = re.sub(r"\d+", lambda m: " " + num2words(int(m[0]), lang="es") + " ", text)
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", text)


def tidy(samples, rate):
    """Cuts the silence at the ends and gives every file the same loudness."""
    a = np.array(samples, dtype=np.float64)
    loud = np.where(np.abs(a) > 0.012 * np.abs(a).max())[0]
    a = a[max(0, loud[0] - int(0.05 * rate)): loud[-1] + int(0.15 * rate)]
    speech = a[np.abs(a) > 0.05 * np.abs(a).max()]
    a *= 0.13 / np.sqrt((speech**2).mean())
    return np.tanh(a / 0.95) * 0.95 if np.abs(a).max() > 0.95 else a


def say(tts, asr, line, voice):
    """Best of a few takes. A second program writes down what it hears."""
    text = spoken(line["text"])
    want, best = plain(text), None
    for take in range(TAKES):
        config = sherpa_onnx.GenerationConfig()
        config.sid = voice["voice"]
        config.speed = voice["speed"] * (1 - 0.05 * take)
        config.num_steps = 16
        config.extra = {"lang": "es"}
        audio = tts.generate(text, config)
        samples = tidy(audio.samples, audio.sample_rate)
        stream = asr.create_stream()
        pad = np.zeros(audio.sample_rate // 2)
        stream.accept_waveform(audio.sample_rate, np.concatenate([pad, samples, pad]).astype(np.float32))
        asr.decode_stream(stream)
        heard = stream.result.text.strip()
        score = difflib.SequenceMatcher(None, want, plain(heard)).ratio()
        if best is None or score > best[0]:
            best = (score, samples, audio.sample_rate, heard)
        if score >= GOOD:
            break
    return best


def write_mp3(path, samples, rate):
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1",
         "-i", "-", "-ar", "32000", "-b:a", "48k", "-map_metadata", "-1", str(path)],
        input=pcm, check=True)


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--all", action="store_true", help="make every file again")
    args = args.parse_args()
    voices = json.loads((HERE / "voices.json").read_text())
    lines = json.loads(subprocess.run(
        ["npx", "tsx", "scripts/voices/lines.ts"], cwd=ROOT, check=True, capture_output=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)

    index, todo = {}, []
    for line in lines:
        voice = voices["characters"].get(line["speaker"], voices["narrator"])
        # A new voice gives a new name, so no browser plays an old copy.
        tag = hashlib.sha256(json.dumps([voices["engine"], voice]).encode()).hexdigest()[:4]
        name = f"{line['key']}-{tag}"
        index[line["key"]] = name
        if args.all or not (OUT / f"{name}.mp3").exists():
            todo.append((line, voice, name))
    print(f"{len(lines)} lines, {len(todo)} to make")

    weak = []
    if todo:
        for name in MODELS:
            model(name)

        def work(part):
            tts, asr = make_tts(), make_asr()
            for line, voice, name in part:
                score, samples, rate, heard = say(tts, asr, line, voice)
                write_mp3(OUT / f"{name}.mp3", samples, rate)
                if score < GOOD:
                    weak.append((score, line["speaker"] or "narrator", line["text"], heard))

        with cf.ThreadPoolExecutor(WORKERS) as pool:
            list(pool.map(work, [todo[i::WORKERS] for i in range(WORKERS)]))

    keep = {f"{name}.mp3" for name in index.values()}
    for old in OUT.glob("*.mp3"):
        if old.name not in keep:
            old.unlink()
    INDEX.write_text(json.dumps(dict(sorted(index.items())), indent=2) + "\n")
    print(f"Done. {len(weak)} files to check by ear:")
    for score, who, text, heard in sorted(weak):
        print(f"  {score:.2f}  {who}: {text!r}  heard: {heard!r}")


if __name__ == "__main__":
    sys.exit(main())
