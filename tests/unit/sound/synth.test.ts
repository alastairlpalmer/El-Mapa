import { describe, expect, it } from 'vitest';
import { seeded } from '@/sound/random';
import {
  makeBed,
  makeDrum,
  makePluck,
  makeSmall,
  type BedSound,
  type SmallSound,
} from '@/sound/synth';
import { PLACES } from '@/sound/places';

const RATE = 16000;
const peak = (data: Float32Array) => data.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
const mean = (data: Float32Array) => data.reduce((sum, v) => sum + v, 0) / data.length;

const places = Object.values(PLACES);
const beds = [...new Set(places.flatMap((p) => p.beds.map((b): BedSound => b.sound)))];
const smalls = [...new Set(places.flatMap((p) => p.now.map((n): SmallSound => n.sound)))];

describe.each(beds)('the bed %s', (sound) => {
  it('has no offset and no seam', () => {
    const data = makeBed(sound, RATE, seeded(1));
    expect(peak(data)).toBeCloseTo(1, 3);
    expect(Math.abs(mean(data))).toBeLessThan(0.001);
    // The step from the end to the start is not bigger than the steps inside.
    let step = 0;
    for (let i = 1; i < data.length; i += 1)
      step = Math.max(step, Math.abs((data[i] ?? 0) - (data[i - 1] ?? 0)));
    expect(Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0))).toBeLessThanOrEqual(step);
  });
});

describe('sounds that play one time', () => {
  it.each(smalls)('%s starts and ends at zero, with no offset', (sound) => {
    for (let seed = 0; seed < 5; seed += 1) {
      const data = makeSmall(sound, RATE, seeded(seed));
      expect(peak(data)).toBeCloseTo(1, 3);
      expect(Math.abs(data[0] ?? 1)).toBeLessThan(0.01);
      expect(Math.abs(data.at(-1) ?? 1)).toBeLessThan(0.01);
      expect(Math.abs(mean(data))).toBeLessThan(0.02);
    }
  });

  it.each(['palma', 'cajon'] as const)('%s is a clean drum', (drum) => {
    const data = makeDrum(drum, RATE, seeded(1));
    expect(peak(data)).toBeCloseTo(1, 3);
    expect(Math.abs(data.at(-1) ?? 1)).toBeLessThan(0.02);
  });
});

describe('a string', () => {
  /** The pitch: the delay at which the sound is most like itself. */
  function pitch(data: Float32Array, rate: number, near: number): number {
    const from = Math.round(rate * 0.2);
    const match = (lag: number) => {
      let sum = 0;
      for (let i = 0; i < 8000; i += 1) sum += (data[from + i] ?? 0) * (data[from + i + lag] ?? 0);
      return sum;
    };
    const middle = Math.round(rate / near);
    let best = middle;
    for (let lag = middle - 6; lag <= middle + 6; lag += 1)
      if (match(lag) > match(best)) best = lag;
    const [a, b, c] = [match(best - 1), match(best), match(best + 1)];
    return rate / (best + (a - c) / (2 * (a - 2 * b + c)));
  }

  it.each([73.4, 110, 220, 293.66, 440, 587.33])('is in tune at %s Hz', (hz) => {
    const data = makePluck(hz < 100 ? 'bass' : 'guitar', hz, 32000, seeded(2));
    const cents = 1200 * Math.log2(pitch(data, 32000, hz) / hz);
    expect(Math.abs(cents)).toBeLessThan(8);
  });

  it('rings and then dies away', () => {
    const data = makePluck('guitar', 220, 32000, seeded(2));
    expect(peak(data)).toBeCloseTo(1, 3);
    expect(peak(data.slice(-3200))).toBeLessThan(0.15);
    expect(data.at(-1)).toBeCloseTo(0, 3);
  });
});
