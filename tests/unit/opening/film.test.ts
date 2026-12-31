import { describe, expect, it } from 'vitest';
import {
  BEATS,
  cameraAt,
  captionAt,
  LEAVE_MS,
  project,
  routeAt,
  splashesAt,
  STOPS,
  stopSprites,
  toVector,
  VILLALUZ,
  WORD_FLIGHTS,
  wordSprites,
} from '@/opening/film';
import { OPENING_COPY } from '@/opening/openingCopy';

const times = Array.from({ length: 1300 }, (_, i) => i * 10);

describe('the opening film', () => {
  it('is 20 seconds or less, and each line stays 3 seconds or more', () => {
    expect(BEATS.end + LEAVE_MS).toBeLessThanOrEqual(20_000);
    OPENING_COPY.lines.forEach((_, line) => {
      const shown = times.filter((t) => t < BEATS.end && captionAt(t) === line);
      expect(shown.length * 10).toBeGreaterThanOrEqual(3000);
    });
  });

  it('moves the camera with no jumps', () => {
    for (const t of times.slice(1)) {
      const [a, b] = [cameraAt(t - 10), cameraAt(t)];
      expect(Math.abs(b.longitude - a.longitude)).toBeLessThan(10);
      expect(Math.abs(b.scale - a.scale)).toBeLessThan(0.02);
    }
  });

  it('puts a place in the middle when the camera looks at it', () => {
    const [x, y, z] = project(toVector(VILLALUZ), { ...VILLALUZ, scale: 2, roll: 1 });
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(2);
    const east = project(toVector({ longitude: 6, latitude: 0 }), {
      longitude: 0,
      latitude: 0,
      scale: 1,
      roll: 0,
    });
    expect(east[0]).toBeGreaterThan(0);
  });

  it('visits the years in order, and each stop is in view when the route arrives', () => {
    const years = STOPS.map((stop) => stop.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    for (const stop of STOPS) {
      expect(project(toVector(stop), cameraAt(stop.at))[2]).toBeGreaterThan(0);
      expect(captionAt(stop.at)).toBe(1);
    }
    expect(routeAt(BEATS.follow)).toEqual([]);
    expect(routeAt(BEATS.colour)).toHaveLength(STOPS.length);
  });

  it('starts with no colour and ends with all of it', () => {
    expect(splashesAt(BEATS.follow).every((s) => s.reach === 0)).toBe(true);
    // Half of the globe is π. A little more, because the edge is uneven.
    expect(splashesAt(BEATS.end)[0]!.reach).toBeGreaterThan(Math.PI + 0.3);
  });

  it('keeps each word still for a moment, then takes it into the globe', () => {
    WORD_FLIGHTS.forEach((word, i) => {
      const at = (t: number) => wordSprites(t)[i]!;
      expect(at(word.shows).opacity).toBe(0);
      expect(at(word.flies)).toMatchObject({ x: word.x, opacity: 1 });
      expect(word.flies - word.shows - 420).toBeGreaterThan(400);
      expect(at(word.lands).opacity).toBe(0);
    });
    expect(stopSprites(BEATS.title).every((s) => s.opacity === 0)).toBe(true);
  });
});
