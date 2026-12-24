/**
 * Records each place and each theme without speakers and prints the levels.
 *   1. npx vite --port 4311
 *   2. node scripts/sound/measure.mjs [folder for raw audio] [places|music|mix|long]
 * Rules: no clipping, no offset, and 12 dB or more below a voice.
 */
import { readdirSync, writeFileSync } from 'node:fs';
/* global OfflineAudioContext */
import { chromium } from '@playwright/test';

const folder = process.argv[2];
const only = process.argv[3];
const root = new URL('../../assets/audio/voice/', import.meta.url);
const all = readdirSync(root);
const voices = all.filter((_, i) => i % Math.ceil(all.length / 12) === 0);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${process.env.URL ?? 'http://localhost:4311'}/privacy/`);

/** Runs in the page. */
async function record({ place, theme, seconds, colour, changes, mix, wav }) {
  const { SoundEngine } = await import('/src/sound/engine.ts');
  const { layersFor } = await import('/src/sound/mix.ts');
  const { seeded } = await import('/src/sound/random.ts');
  const { THEMES } = await import('/src/sound/themes.ts');
  const rate = 44100;
  const audio = new OfflineAudioContext(2, seconds * rate, rate);
  let engine;
  let worst = 0;
  let live = 0;
  const timed = (run) => {
    const t = performance.now();
    run();
    const ms = performance.now() - t;
    worst = Math.max(worst, ms);
    live = Math.max(live, engine?.liveSources ?? 0);
  };
  timed(() => {
    engine = new SoundEngine(audio, audio.destination, seeded(7));
    engine.setMix(mix ?? { music: 1, places: 1 });
    engine.setLayers(layersFor(colour ?? 1, theme ? THEMES[theme].fullBand : false));
    engine.setPlace(place ?? null);
    engine.setTheme(theme ?? null);
  });
  const steps = [];
  for (let t = 0.6; t < seconds; t += 0.6) steps.push({ t });
  for (const change of changes ?? []) steps.push(change);
  for (const step of steps.sort((a, b) => a.t - b.t))
    void audio.suspend(step.t).then(() => {
      timed(() => {
        if (step.mix) engine.setMix(step.mix);
        if (step.place !== undefined) engine.setPlace(step.place);
        if (step.theme !== undefined) engine.setTheme(step.theme);
        engine.tick();
      });
      void audio.resume();
    });
  const began = performance.now();
  const buffer = await audio.startRendering();
  const render = performance.now() - began;
  const [left, right] = [buffer.getChannelData(0), buffer.getChannelData(1)];
  // A-weighting: about how loud a person hears it (low tones count less).
  const ears = new OfflineAudioContext(1, buffer.length, rate);
  const source = ears.createBufferSource();
  source.buffer = buffer;
  let node = source;
  for (const [type, hz, q] of [
    ['highpass', 20.6, -6.02],
    ['highpass', 281.9, -9.54],
    ['lowpass', 12194, -6.02],
  ]) {
    const filter = ears.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    node.connect(filter);
    node = filter;
  }
  node.connect(ears.destination);
  source.start();
  const heard = (await ears.startRendering()).getChannelData(0);
  let ear = 0;
  for (const v of heard) ear += v * v;
  const db = (v) => (v > 1e-7 ? 20 * Math.log10(v) : -140);
  const size = Math.round(rate / 10);
  const windows = [];
  let [peak, sum, mean, jump] = [0, 0, 0, 0];
  for (let i = 0; i < left.length; i += size) {
    let w = 0;
    const end = Math.min(left.length, i + size);
    for (let n = i; n < end; n += 1) {
      peak = Math.max(peak, Math.abs(left[n]), Math.abs(right[n]));
      w += (left[n] ** 2 + right[n] ** 2) / 2;
      mean += left[n] + right[n];
      if (n > 0) jump = Math.max(jump, Math.abs(left[n] - left[n - 1]));
    }
    sum += w;
    windows.push(db(Math.sqrt(w / (end - i))));
  }
  const loud = windows.filter((w) => w > -65);
  const active = loud.reduce((s, w) => s + 10 ** (w / 10), 0) / Math.max(1, loud.length);
  let wave;
  if (wav) {
    const pcm = new Int16Array(left.length * 2);
    for (let i = 0; i < left.length; i += 1) {
      pcm[2 * i] = left[i] * 32767 * 8;
      pcm[2 * i + 1] = right[i] * 32767 * 8;
    }
    const bytes = new Uint8Array(pcm.buffer);
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    wave = btoa(text);
  }
  const round = (v) => Math.round(v * 10) / 10;
  return {
    peak: round(db(peak)),
    rms: round(db(Math.sqrt(sum / left.length))),
    heard: round(10 * Math.log10(ear / heard.length + 1e-14) + 2),
    active: round(10 * Math.log10(active || 1e-14)),
    loudest: round(Math.max(...windows)),
    offset: round(db(Math.abs(mean / left.length / 2))),
    jump: round(db(jump)),
    silent: Math.round((100 * windows.filter((w) => w < -65).length) / windows.length),
    sources: live,
    worstMs: Math.round(worst),
    cpu: round((100 * render) / (seconds * 1000)),
    windows: windows.map(Math.round),
    wave,
  };
}

async function show(name, options) {
  const result = await page.evaluate(record, { ...options, wav: Boolean(folder) });
  const { windows, wave, ...numbers } = result;
  if (folder && wave) writeFileSync(`${folder}/${name}.pcm`, Buffer.from(wave, 'base64'));
  console.log(
    name.padEnd(16),
    Object.entries(numbers)
      .map(([k, v]) => `${k} ${String(v).padStart(6)}`)
      .join('  '),
  );
  return windows;
}

const levels = await page.evaluate(async (files) => {
  const audio = new OfflineAudioContext(1, 44100, 44100);
  const out = [];
  for (const file of files) {
    const bytes = await (await fetch(`/audio/voice/${file}`)).arrayBuffer();
    const data = (await audio.decodeAudioData(bytes)).getChannelData(0);
    let sum = 0;
    for (const v of data) sum += v * v;
    out.push(10 * Math.log10(sum / data.length));
  }
  return out;
}, voices);
console.log('voices rms (dB):', levels.map((v) => v.toFixed(1)).join(' '));

const { places, themes } = await page.evaluate(async () => ({
  places: Object.keys((await import('/src/sound/places.ts')).PLACES),
  themes: Object.keys((await import('/src/sound/themes.ts')).THEMES),
}));
if (!only || only === 'places')
  for (const place of places) await show(place, { place, seconds: 20 });
if (!only || only === 'music')
  for (const theme of themes)
    for (const colour of theme === 'fiesta' ? [1] : [0, 1])
      await show(`${theme}-${colour}`, { theme, colour, seconds: 45 });
if (!only || only === 'mix') {
  await show('market+villaluz', { place: 'market', theme: 'villaluz', seconds: 20 });
  const duck = await show('duck', {
    place: 'market',
    theme: 'fiesta',
    seconds: 20,
    changes: [
      { t: 6.1, mix: { music: 0.2, places: 0.2 } },
      { t: 9.1, mix: { music: 1, places: 1 } },
      { t: 14.2, mix: { music: 0, places: 0 } },
      { t: 17.2, mix: { music: 1, places: 1 } },
    ],
  });
  console.log('  voice 6-9 s, microphone 14-17 s:', duck.join(' '));
  const change = await show('change', {
    place: 'plaza',
    theme: 'villaluz',
    seconds: 20,
    changes: [
      { t: 8.1, place: 'library', theme: 'libros' },
      { t: 14.8, place: null, theme: null },
    ],
  });
  console.log('  new place 8 s, off 15 s:', change.join(' '));
}
if (only === 'long') {
  // Fifteen minutes are the same as four, if the number of sources does not grow.
  await show('long-60', { place: 'plaza', theme: 'fiesta', seconds: 60 });
  await show('long-240', { place: 'plaza', theme: 'fiesta', seconds: 240 });
}
await browser.close();
