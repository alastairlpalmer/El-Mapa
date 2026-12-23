import { describe, expect, it } from 'vitest';
import {
  FOCUS,
  MOTION,
  PARALLAX_FACTOR,
  changeDuration,
  restoreTiming,
  sceneChangeTiming,
} from '@/scenes/motion';

describe('motion values (art bible 12)', () => {
  it('nothing is faster than 150 ms', () => {
    for (const duration of Object.values(MOTION)) expect(duration).toBeGreaterThanOrEqual(150);
    for (const reduced of [true, false]) {
      const restore = restoreTiming(reduced);
      expect(restore.spread).toBeGreaterThanOrEqual(150);
      if (restore.glow > 0) expect(restore.glow).toBeGreaterThanOrEqual(150);
      const change = sceneChangeTiming(reduced);
      expect(change.out).toBeGreaterThanOrEqual(150);
      expect(change.in).toBeGreaterThanOrEqual(150);
      expect(changeDuration(reduced)).toBeGreaterThanOrEqual(150);
    }
  });

  it('the colour spread takes about one second', () => {
    const timing = restoreTiming(false);
    expect(timing.spread).toBe(1000);
    expect(timing.crossFade).toBe(false);
    // One soft glow, then the spread: far below 3 flashes per second.
    expect(timing.glow).toBeGreaterThanOrEqual(334);
  });

  it('reduced motion: one 150 ms cross-fade, no glow', () => {
    expect(restoreTiming(true)).toEqual({ glow: 0, spread: 150, crossFade: true });
    expect(sceneChangeTiming(true)).toEqual({ out: 150, in: 150 });
    expect(changeDuration(true)).toBe(150);
  });

  it('a scene change takes 600 ms', () => {
    const timing = sceneChangeTiming(false);
    expect(timing.out + timing.in).toBe(600);
  });

  it('has the parallax shares and focus values of the art bible', () => {
    expect(PARALLAX_FACTOR).toMatchObject({ far: 0.1, mid: 0.4, char: 0.6, fg: 1.2 });
    expect(FOCUS.scrimAlpha).toBe(0.25);
    expect(FOCUS.ambientSpeed).toBe(0.3);
  });
});
