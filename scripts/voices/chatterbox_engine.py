"""Set C: Chatterbox Multilingual, the version made for Spanish from Spain (es-ES).

The normal Chatterbox code makes one line at a time. That takes about 11 seconds a line
on a computer with no graphics card. This file makes many lines of one voice together:
  1. the language model writes the speech tokens for all lines in one batch;
  2. the decoder turns the joined tokens into one sound, and we cut it at the token borders.
"""
import hashlib
import os
import pathlib
import urllib.request

os.environ["TQDM_DISABLE"] = "1"
# Each new length adds to this store. With no limit, it fills the memory in an hour.
os.environ["ONEDNN_PRIMITIVE_CACHE_CAPACITY"] = "32"

import numpy as np
import torch
import torch.nn.functional as F
from safetensors.torch import load_file

from chatterbox.models.s3gen import S3Gen
from chatterbox.models.t3 import T3
from chatterbox.models.t3.modules.cond_enc import T3Cond
from chatterbox.models.t3.modules.t3_config import T3Config
from chatterbox.models.tokenizers import MTLTokenizer
from chatterbox.models.voice_encoder import VoiceEncoder
from chatterbox.mtl_tts import ChatterboxMultilingualTTS, punc_norm

SITE = "https://huggingface.co/ResembleAI"
SPAIN = "Chatterbox-Multilingual-es-es/resolve/7262b364e3222ba9446c9289e7485eadc47ed902"
BASE = "chatterbox/resolve/5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18"
FILES = {  # name: (folder, SHA-256 of the file we tested)
    "t3_es_es.safetensors": (SPAIN, "d85844b13ea8cb45e95b8d84a55bcfeccb2d743035cf304ee3d778fc6be39546"),
    "s3gen_v3.safetensors": (SPAIN, "4a46190f3dccc2230fbb3488a930bccc925862ee68f2662433dfcfe93ce6c2cb"),
    "grapheme_mtl_merged_expanded_v1.json": (SPAIN, "69632f47220a788a52ce2661d096453c5655e9bf25289d89a8d832c46ee07dbf"),
    "ve.safetensors": (BASE, "f0921cab452fa278bc25cd23ffd59d36f816d7dc5181dd1bef9751a7fb61f63c"),
}
CACHE = pathlib.Path.home() / ".cache/el-mapa-voices/chatterbox-es-es"
REFS = pathlib.Path(__file__).resolve().parent / "refs"
RATE = 24000
TOKEN = RATE // 25  # samples of one speech token (40 ms)
JOIN = 500  # the most tokens (20 seconds) that the decoder makes together
LAST_TOKEN = 6561  # tokens from this number on are signs, not sound
# The settings of the maker's own es-ES demo. The owner chose the voices with them.
CFG, TEMPERATURE, TOP_P, MIN_P, REPETITION = 0.5, 0.8, 0.95, 0.05, 1.2
FAST = torch.bfloat16


def fetch(name):
    """Downloads a model file one time, and checks that it is the file we tested."""
    path = CACHE / name
    if not path.exists():
        folder, want = FILES[name]
        CACHE.mkdir(parents=True, exist_ok=True)
        print("Downloading", name)
        part = path.with_suffix(".part")
        digest = hashlib.sha256()
        with urllib.request.urlopen(f"{SITE}/{folder}/{name}") as source, open(part, "wb") as file:
            while block := source.read(1 << 20):
                digest.update(block)
                file.write(block)
        if digest.hexdigest() != want:
            raise SystemExit(f"{name}: wrong checksum {digest.hexdigest()}")
        part.rename(path)
    return str(path)


class Chatterbox:
    rate = RATE

    def __init__(self):
        with torch.device("meta"):
            t3 = T3(T3Config.multilingual())
        state = {k: v.to(FAST) for k, v in load_file(fetch("t3_es_es.safetensors")).items()}
        t3.load_state_dict(state, assign=True)
        # Values that are not in the file: build them again on the processor.
        t3.tfmr.rotary_emb = type(t3.tfmr.rotary_emb)(config=t3.cfg)
        self.t3 = t3.eval()
        gen = S3Gen()
        gen.load_state_dict(load_file(fetch("s3gen_v3.safetensors")), strict=False)
        encoder = VoiceEncoder()
        encoder.load_state_dict(load_file(fetch("ve.safetensors")))
        words = MTLTokenizer(fetch("grapheme_mtl_merged_expanded_v1.json"))
        self.gen = gen.eval()
        self.box = ChatterboxMultilingualTTS(self.t3, self.gen, encoder.eval(), words, "cpu")
        self.voices = {}

    def _voice(self, name):
        if name not in self.voices:
            self.box.prepare_conditionals(str(REFS / f"{name}.flac"))
            c = self.box.conds.t3
            cond = T3Cond(
                speaker_emb=c.speaker_emb.to(FAST),
                cond_prompt_speech_tokens=c.cond_prompt_speech_tokens,
                emotion_adv=c.emotion_adv.to(FAST),
            )
            self.voices[name] = (cond, self.box.conds.gen)
        return self.voices[name]

    def _start(self, cond, text):
        """The input of one line: with the text, and with no text (for the guidance)."""
        hp = self.t3.hp
        ids = self.box.tokenizer.text_to_tokens(punc_norm(text), language_id="es")
        ids = F.pad(F.pad(ids, (1, 0), value=hp.start_text_token), (0, 1), value=hp.stop_text_token)
        ids = torch.cat([ids, ids]).long()
        first = torch.full((2, 1), hp.start_speech_token)
        embeds, _ = self.t3.prepare_input_embeds(
            t3_cond=cond, text_tokens=ids, speech_tokens=first, cfg_weight=CFG)
        again = self.t3.speech_emb(first) + self.t3.speech_pos_emb.get_fixed_embedding(0)
        return torch.cat([embeds, again.to(embeds.dtype)], dim=1)

    @torch.inference_mode()
    def _tokens(self, cond, texts, rng):
        t3, stop = self.t3, self.t3.hp.stop_speech_token
        starts = [self._start(cond, t) for t in texts]
        size, width = len(texts), max(s.shape[1] for s in starts)
        x = torch.zeros(2 * size, width, starts[0].shape[2], dtype=FAST)
        mask = torch.zeros(2 * size, width, dtype=torch.long)
        for i, s in enumerate(starts):  # row i: with text. Row size + i: with no text.
            for row, part in ((i, s[0]), (size + i, s[1])):
                x[row, width - len(part):] = part
                mask[row, width - len(part):] = 1
        place = (mask.cumsum(1) - 1).clamp(min=0)
        # A line that does not end is a fault. Stop it, and the checker asks for a new take.
        limit = 45 + 4 * max(len(t) for t in texts)
        ids = torch.full((size, 1), t3.hp.start_speech_token)
        done = torch.zeros(size, dtype=torch.bool)
        past = None
        for step in range(limit):
            out = t3.tfmr(inputs_embeds=x, attention_mask=mask, position_ids=place,
                          past_key_values=past, use_cache=True)
            past = out.past_key_values
            logits = t3.speech_head(out.last_hidden_state[:, -1]).float()
            logits = logits[:size] + CFG * (logits[:size] - logits[size:])
            seen = logits.gather(1, ids)
            logits.scatter_(1, ids, torch.where(seen < 0, seen * REPETITION, seen / REPETITION))
            p = (logits / TEMPERATURE).softmax(-1)
            p = p.masked_fill(p < MIN_P * p.amax(-1, keepdim=True), 0)
            p = p / p.sum(-1, keepdim=True)
            top, order = p.sort(-1, descending=True)
            top[top.cumsum(-1) - top >= TOP_P] = 0
            new = order.gather(1, torch.multinomial(top, 1, generator=rng))
            new[done] = stop
            ids = torch.cat([ids, new], dim=1)
            done |= new[:, 0] == stop
            if done.all():
                break
            e = t3.speech_emb(new) + t3.speech_pos_emb.get_fixed_embedding(step + 1)
            x = torch.cat([e, e]).to(FAST)
            mask = torch.cat([mask, torch.ones(2 * size, 1, dtype=torch.long)], dim=1)
            place = place[:, -1:] + 1
        rows = []
        for i in range(size):
            row = ids[i, 1:]
            row = row[row < LAST_TOKEN]
            # The last token is about 40 ms of noise.
            rows.append(row[:-1] if len(row) > 1 else row)
        return rows, done.tolist()

    @torch.inference_mode()
    def _sound(self, ref, rows):
        with torch.autocast("cpu", dtype=FAST):
            mels = self.gen.flow_inference(torch.cat(rows), ref_dict=ref, finalize=True)
        mels = mels[0] if isinstance(mels, tuple) else mels
        wav, _ = self.gen.hift_inference(mels.float())
        wav = wav.squeeze(0).numpy()
        parts, at = [], 0
        for row in rows:
            part = wav[at: at + len(row) * TOKEN].copy()
            fade = np.linspace(0, 1, RATE // 100)
            part[: len(fade)] *= fade
            part[-len(fade):] *= fade[::-1]
            parts.append(part)
            at += len(row) * TOKEN
        return parts

    def say(self, texts, voice, seed):
        """Returns one sound for each text, or None for a line that did not end."""
        cond, ref = self._voice(voice)
        torch.manual_seed(seed)
        rows, ended = self._tokens(cond, texts, torch.Generator().manual_seed(seed))
        parts, group = [], []
        for row in rows:  # A very long sound needs much more time and memory.
            if group and sum(map(len, group)) + len(row) > JOIN:
                parts += self._sound(ref, group)
                group = []
            group.append(row)
        parts += self._sound(ref, group)
        mark = self.box.watermarker.apply_watermark
        return [mark(p, sample_rate=RATE) if ok and len(p) > RATE // 5 else None
                for p, ok in zip(parts, ended)]
