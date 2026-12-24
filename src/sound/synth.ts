/**
 * Makes every sound of the places and the instruments as plain samples.
 * Pure functions: tests can measure them with no Web Audio.
 * Each result has a peak of 1 or less, starts and ends at zero (or loops with no seam).
 */
import { between, type Rng } from '@/sound/random';

type Samples = Float32Array<ArrayBuffer>;
const TAU = Math.PI * 2;

/** Removes any constant offset, then sets the peak. */
function level(data: Samples, peak = 1): Samples {
  let sum = 0;
  for (const v of data) sum += v;
  const mean = sum / data.length;
  let max = 1e-9;
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (data[i] ?? 0) - mean;
    max = Math.max(max, Math.abs(data[i] ?? 0));
  }
  const scale = peak / max;
  for (let i = 0; i < data.length; i += 1) data[i] = (data[i] ?? 0) * scale;
  return data;
}

/** Short fades, so a one-time sound never clicks. */
function edges(data: Samples, rate: number, fadeIn = 0.002, fadeOut = 0.02): Samples {
  const a = Math.max(1, Math.round(rate * fadeIn));
  const b = Math.max(1, Math.round(rate * fadeOut));
  const n = data.length;
  for (let i = 0; i < Math.min(a, n); i += 1) data[i] = ((data[i] ?? 0) * i) / a;
  for (let i = 0; i < Math.min(b, n); i += 1) data[n - 1 - i] = ((data[n - 1 - i] ?? 0) * i) / b;
  return data;
}

/** Folds the extra tail into the start: the end then runs into the start with no seam. */
function seamless(data: Samples, overlap: number): Samples {
  const n = data.length - overlap;
  const out = data.slice(0, n);
  for (let i = 0; i < overlap; i += 1) {
    const t = ((i + 0.5) / overlap) * (Math.PI / 2);
    out[i] = (data[i] ?? 0) * Math.sin(t) + (data[n + i] ?? 0) * Math.cos(t);
  }
  return out;
}

const make = (rate: number, seconds: number): Samples =>
  new Float32Array(Math.ceil(rate * seconds));

// ---- Beds: long sounds that loop -------------------------------------------

export type BedSound = 'pink' | 'water' | 'murmur';
const OVERLAP = 0.6;

/** Pink noise: the start of wind, leaves and the air of a room. */
function noise(rate: number, seconds: number, rng: Rng): Samples {
  const data = make(rate, seconds);
  let a = 0;
  let b = 0;
  let c = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = rng() * 2 - 1;
    a = 0.99765 * a + white * 0.099046;
    b = 0.963 * b + white * 0.2965164;
    c = 0.57 * c + white * 1.0526913;
    data[i] = a + b + c + white * 0.1848;
  }
  return data;
}

/** Water is many small bubbles. Each one is a short tone that rises a little. */
function water(rate: number, seconds: number, rng: Rng): Samples {
  const data = make(rate, seconds);
  const bubbles = Math.round(seconds * 110);
  for (let n = 0; n < bubbles; n += 1) {
    const hz = 380 * 2 ** (rng() * 2.6);
    const length = Math.min(0.06, 14 / hz);
    const size = Math.round(length * rate);
    const start = Math.floor(rng() * (data.length - size));
    const loud = (0.2 + rng() ** 3) * (500 / hz) ** 0.4;
    for (let i = 0; i < size; i += 1) {
      const t = i / size;
      const phase = (TAU * hz * i * (1 + 0.12 * t)) / rate;
      const away = 1 - t;
      const shape = t * away * away * away * 9.5;
      data[start + i] = (data[start + i] ?? 0) + Math.sin(phase) * loud * shape;
    }
  }
  return data;
}

/** Many people, far away. Voices with vowels and pauses, but no words. */
function murmur(rate: number, seconds: number, rng: Rng): Samples {
  const data = make(rate, seconds);
  const vowels = [
    [700, 1200],
    [480, 1750],
    [340, 1950],
    [500, 950],
    [360, 800],
  ] as const;
  for (let person = 0; person < 7; person += 1) {
    const base = person % 2 ? between(rng, 95, 145) : between(rng, 165, 235);
    let phase = 0;
    let [y1, y2, z1, z2] = [0, 0, 0, 0];
    let at = 0;
    while (at < data.length) {
      const pause = rng() < 0.22;
      const size = Math.round(rate * (pause ? between(rng, 0.3, 1.4) : between(rng, 0.11, 0.26)));
      const [f1, f2] = vowels[Math.floor(rng() * vowels.length)] ?? vowels[0];
      const pitch = base * between(rng, 0.88, 1.16);
      const loud = pause ? 0 : between(rng, 0.4, 1);
      const r = Math.exp((-Math.PI * 110) / rate);
      const c1 = 2 * r * Math.cos((TAU * f1) / rate);
      const c2 = 2 * r * Math.cos((TAU * f2) / rate);
      for (let i = 0; i < size && at + i < data.length; i += 1) {
        phase = (phase + pitch / rate) % 1;
        const t = i / size;
        const breath = (rng() - 0.5) * 0.5;
        const glottis = (1 - 2 * phase + breath) * loud * 4 * t * (1 - t);
        const y = glottis * 0.05 + c1 * y1 - r * r * y2;
        y2 = y1;
        y1 = y;
        const z = glottis * 0.03 + c2 * z1 - r * r * z2;
        z2 = z1;
        z1 = z;
        data[at + i] = (data[at + i] ?? 0) + y + z;
      }
      at += size;
    }
  }
  return data;
}

export function makeBed(sound: BedSound, rate: number, rng: Rng): Samples {
  // Two copies of a bed play at two speeds, so the ear never finds the loop.
  const seconds = sound === 'murmur' ? 8 : 6;
  const raw =
    sound === 'water'
      ? water(rate, seconds + OVERLAP, rng)
      : sound === 'murmur'
        ? murmur(rate, seconds + OVERLAP, rng)
        : noise(rate, seconds + OVERLAP, rng);
  return level(seamless(raw, Math.round(rate * OVERLAP)));
}

// ---- Small sounds that come now and then -----------------------------------

export type SmallSound =
  | 'songbird'
  | 'sparrow'
  | 'cricket'
  | 'crackle'
  | 'tick'
  | 'page'
  | 'drip'
  | 'clink'
  | 'bell'
  | 'doorbell'
  | 'cowbell';

/** Adds one tone that glides from one pitch to the next. */
function glide(
  data: Samples,
  rate: number,
  at: number,
  length: number,
  from: number,
  to: number,
  loud: number,
): void {
  const start = Math.round(at * rate);
  const size = Math.round(length * rate);
  let phase = 0;
  for (let i = 0; i < size && start + i < data.length; i += 1) {
    const t = i / size;
    phase += (TAU * (from + (to - from) * t)) / rate;
    const shape = Math.sin(Math.PI * t) ** 1.5;
    data[start + i] = (data[start + i] ?? 0) + Math.sin(phase) * shape * loud;
  }
}

function ring(rate: number, seconds: number, hz: number, parts: readonly number[][]): Samples {
  const data = make(rate, seconds);
  for (const [ratio = 1, loud = 1, decay = 1] of parts) {
    // A tone that feeds itself: the same as a sine that dies away, but much cheaper.
    const fall = Math.exp(-1 / (decay * rate));
    const turn = (TAU * hz * ratio) / rate;
    const c1 = 2 * fall * Math.cos(turn);
    const c2 = fall * fall;
    let y1 = 0;
    let y2 = (-loud * Math.sin(turn)) / fall;
    for (let i = 0; i < data.length; i += 1) {
      const y = c1 * y1 - c2 * y2;
      y2 = y1;
      y1 = y;
      data[i] = (data[i] ?? 0) + y;
    }
  }
  return data;
}

/** Filtered noise with a shape. `soft` is the smoothing: 0 = bright, 0.9 = dull. */
function brush(
  rate: number,
  seconds: number,
  soft: number,
  shape: (t: number) => number,
  rng: Rng,
): Samples {
  const data = make(rate, seconds);
  let low = 0;
  let previous = 0;
  for (let i = 0; i < data.length; i += 1) {
    low = low * soft + (rng() * 2 - 1) * (1 - soft);
    data[i] = (low - previous) * shape(i / data.length);
    previous = low;
  }
  return data;
}

export function makeSmall(sound: SmallSound, rate: number, rng: Rng): Samples {
  switch (sound) {
    case 'songbird': {
      // A short phrase: some whistles, then a repeated note.
      const data = make(rate, 1.7);
      const home = between(rng, 2300, 3300);
      let at = 0.02;
      for (let n = 2 + Math.floor(rng() * 3); n > 0; n -= 1) {
        const from = home * between(rng, 0.8, 1.25);
        const length = between(rng, 0.09, 0.2);
        glide(data, rate, at, length, from, from * between(rng, 0.82, 1.2), between(rng, 0.5, 1));
        at += length + between(rng, 0.03, 0.12);
      }
      for (let n = Math.floor(rng() * 5); n > 0; n -= 1) {
        glide(data, rate, at, 0.06, home * 1.15, home * 0.95, 0.6);
        at += 0.085;
      }
      return level(edges(data, rate));
    }
    case 'sparrow': {
      const data = make(rate, 0.9);
      let at = 0.01;
      for (let n = 1 + Math.floor(rng() * 4); n > 0; n -= 1) {
        const top = between(rng, 3300, 4200);
        glide(data, rate, at, 0.05, top * 0.8, top, 0.9);
        glide(data, rate, at + 0.045, 0.06, top, top * 0.72, 0.7);
        at += between(rng, 0.14, 0.24);
      }
      return level(edges(data, rate));
    }
    case 'cricket': {
      const data = make(rate, 0.32);
      const hz = between(rng, 3700, 4300);
      const pulses = 3 + Math.floor(rng() * 3);
      for (let n = 0; n < pulses; n += 1)
        glide(data, rate, 0.005 + n * 0.052, 0.042, hz, hz * 0.99, 0.6 + 0.1 * n);
      return level(edges(data, rate));
    }
    case 'crackle': {
      // A few dry snaps close together.
      const data = make(rate, 0.35);
      for (let n = 1 + Math.floor(rng() * 5); n > 0; n -= 1) {
        const start = Math.floor(rng() * 0.28 * rate);
        const decay = between(rng, 0.001, 0.005) * rate;
        const loud = between(rng, 0.25, 1);
        let low = 0;
        for (let i = 0; i < decay * 7 && start + i < data.length; i += 1) {
          low = low * 0.45 + (rng() * 2 - 1) * 0.55;
          data[start + i] =
            (data[start + i] ?? 0) + low * loud * Math.exp(-i / decay) * Math.min(1, i / 8);
        }
      }
      return level(edges(data, rate));
    }
    case 'tick': {
      // The wooden case of an old clock.
      const data = ring(rate, 0.12, between(rng, 720, 860), [
        [1, 1, 0.012],
        [2.6, 0.35, 0.006],
        [0.42, 0.6, 0.02],
      ]);
      return level(edges(data, rate, 0.0015));
    }
    case 'page': {
      const swish = (t: number) =>
        Math.sin(Math.PI * Math.min(1, t * 1.6)) ** 2 + 0.5 * Math.max(0, Math.sin(9 * t - 5));
      return level(
        edges(
          brush(rate, between(rng, 0.45, 0.7), 0.55, (t) => swish(t) * (1 - t), rng),
          rate,
          0.03,
        ),
      );
    }
    case 'drip': {
      const data = make(rate, 0.22);
      const hz = between(rng, 700, 1250);
      glide(data, rate, 0.002, 0.07, hz, hz * 1.5, 1);
      glide(data, rate, 0.09, 0.09, hz * 1.2, hz * 1.7, 0.3);
      return level(edges(data, rate));
    }
    case 'clink':
      // Plates and cups.
      return level(
        edges(
          ring(rate, 0.35, between(rng, 1700, 2500), [
            [1, 1, 0.05],
            [1.52, 0.6, 0.035],
            [2.31, 0.3, 0.02],
          ]),
          rate,
        ),
      );
    case 'bell':
      // A church bell, far away: the high parts are lost on the way.
      return level(
        edges(
          ring(rate, 4.5, between(rng, 290, 310), [
            [0.5, 0.5, 1.6],
            [1, 1, 1.1],
            [1.19, 0.45, 0.8],
            [1.5, 0.3, 0.6],
            [2, 0.35, 0.45],
          ]),
          rate,
          0.02,
          0.6,
        ),
      );
    case 'doorbell':
      // The small bell on the door of a shop.
      return level(
        edges(
          ring(rate, 1.3, between(rng, 1500, 1650), [
            [1, 1, 0.3],
            [2.4, 0.3, 0.14],
          ]),
          rate,
          0.004,
          0.2,
        ),
      );
    case 'cowbell':
      return level(
        edges(
          ring(rate, 0.6, between(rng, 480, 640), [
            [1, 1, 0.1],
            [1.51, 0.7, 0.07],
            [2.7, 0.2, 0.03],
          ]),
          rate,
        ),
      );
  }
}

// ---- Instruments -----------------------------------------------------------

export type Pluck = 'guitar' | 'bass';

/** One string (Karplus-Strong): a short push of noise that runs round and gets softer. */
export function makePluck(pluck: Pluck, hz: number, rate: number, rng: Rng): Samples {
  const bass = pluck === 'bass';
  const seconds = bass ? 2.4 : Math.min(3.4, Math.max(1.8, 900 / hz));
  const data = make(rate, seconds);
  // The low-pass in the loop adds `damp` samples of delay, the all-pass adds the rest.
  const damp = bass ? 0.42 : 0.3;
  const period = rate / hz - damp;
  let whole = Math.floor(period);
  let rest = period - whole;
  if (rest < 0.1) {
    whole -= 1;
    rest += 1;
  }
  const allpass = (1 - rest) / (1 + rest);
  // The sound falls by 60 dB in this time.
  const keep = 0.001 ** (1 / (hz * (bass ? 2.6 : 3.6)));

  // A finger, not a pick: soft noise, and no overtone that has its rest point at the finger.
  const line = new Float32Array(whole);
  const push = new Float32Array(whole);
  let low = 0;
  const soft = bass ? 0.86 : 0.62;
  for (let i = 0; i < whole * 2; i += 1) {
    low = low * soft + (rng() * 2 - 1) * (1 - soft);
    push[i % whole] = low;
  }
  const finger = Math.round(whole * 0.27);
  let mean = 0;
  for (let i = 0; i < whole; i += 1) {
    line[i] = (push[i] ?? 0) - (push[(i + finger) % whole] ?? 0);
    mean += (line[i] ?? 0) / whole;
  }
  for (let i = 0; i < whole; i += 1) line[i] = (line[i] ?? 0) - mean;

  let before = 0;
  let apIn = 0;
  let apOut = 0;
  for (let i = 0; i < data.length; i += 1) {
    const at = i % whole;
    const now = line[at] ?? 0;
    data[i] = now;
    const damped = keep * ((1 - damp) * now + damp * before);
    before = now;
    apOut = allpass * damped + apIn - allpass * apOut;
    apIn = damped;
    line[at] = apOut;
  }
  return level(edges(data, rate, 0.003, 0.35));
}

export type Drum = 'palma' | 'cajon';

export function makeDrum(drum: Drum, rate: number, rng: Rng): Samples {
  if (drum === 'palma') {
    // Soft hands: two claps that are almost together.
    const data = make(rate, 0.16);
    for (const [at, loud] of [
      [0, 0.7],
      [0.011, 1],
    ] as const) {
      const start = Math.round(at * rate);
      let [y1, y2] = [0, 0];
      const r = 0.86;
      const c = 2 * r * Math.cos((TAU * between(rng, 1050, 1350)) / rate);
      for (let i = 0; start + i < data.length; i += 1) {
        const y = (rng() * 2 - 1) * Math.exp(-i / (0.014 * rate)) * loud + c * y1 - r * r * y2;
        y2 = y1;
        y1 = y;
        data[start + i] = (data[start + i] ?? 0) + y;
      }
    }
    return level(edges(data, rate));
  }
  const data = make(rate, 0.4);
  let phase = 0;
  let low = 0;
  for (let i = 0; i < data.length; i += 1) {
    const t = i / rate;
    phase += (TAU * (82 + 60 * Math.exp(-t / 0.025))) / rate;
    low = low * 0.8 + (rng() * 2 - 1) * 0.2;
    data[i] = Math.sin(phase) * Math.exp(-t / 0.085) + low * 0.7 * Math.exp(-t / 0.018);
  }
  return level(edges(data, rate, 0.003));
}

/** The sound of a small stone room, for the reverb. Two sides, so it feels wide. */
export function makeRoom(rate: number, rng: Rng): [Samples, Samples] {
  const side = (): Samples => {
    const data = make(rate, 1.1);
    let low = 0;
    for (let i = 0; i < data.length; i += 1) {
      const t = i / data.length;
      const soft = 0.45 + 0.4 * t;
      low = low * soft + (rng() * 2 - 1) * (1 - soft);
      data[i] = low * Math.exp(-5.5 * t) * Math.min(1, i / (0.012 * rate));
    }
    edges(data, rate, 0.001, 0.1);
    let energy = 0;
    for (const v of data) energy += v * v;
    const scale = 1 / Math.sqrt(energy);
    for (let i = 0; i < data.length; i += 1) data[i] = (data[i] ?? 0) * scale;
    return data;
  };
  return [side(), side()];
}
