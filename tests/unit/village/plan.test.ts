import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  PLACE_IDS,
  PLANS,
  RESIDENT_IDS,
  roadPoints,
  stopPoint,
  walk,
  walkLength,
} from '@/village/plan';

describe.each(['wide', 'tall'] as const)('the %s village map', (shape) => {
  const plan = PLANS[shape];

  it('has a road from each place to each other place', () => {
    for (const from of PLACE_IDS) {
      for (const to of PLACE_IDS) {
        const points = walk(plan, from, to);
        expect(points[0]).toEqual(stopPoint(plan, from));
        expect(points.at(-1)).toEqual(stopPoint(plan, to));
      }
    }
  });

  it('walks the same way there and back, and never jumps off the road', () => {
    const there = walk(plan, 'world', 'workshop');
    const back = walk(plan, 'workshop', 'world');
    expect(walkLength(back)).toBeCloseTo(walkLength(there));
    const onRoads = new Set(
      plan.roads.flatMap((road) => roadPoints(plan, road)).map((p) => p.map(Math.round).join()),
    );
    for (const point of there) expect(onRoads).toContain(point.map(Math.round).join());
  });

  it('stays in one place when the player is there already', () => {
    expect(walk(plan, 'home', 'home')).toHaveLength(1);
  });

  it('keeps the places apart and inside the map', () => {
    const at = PLACE_IDS.map((id) => plan.places[id]);
    for (const [i, [x, y]] of at.entries()) {
      expect(x - plan.size / 2).toBeGreaterThan(0);
      expect(x + plan.size / 2).toBeLessThan(plan.width);
      expect(y).toBeLessThan(plan.height);
      for (const [x2, y2] of at.slice(i + 1)) {
        const apart = Math.abs(x - x2) > plan.size * 0.9 || Math.abs(y - y2) > plan.size * 0.9;
        expect(apart).toBe(true);
      }
    }
  });

  it('has a picture of everything', () => {
    const animals = RESIDENT_IDS.filter((id) => id !== 'mill');
    const parts = ['day', 'evening', 'night', ...PLACE_IDS].map((name) => `${shape}-${name}`);
    for (const name of [...parts, ...animals, 'sails'])
      expect(existsSync(`assets/art/village/${name}.webp`), name).toBe(true);
  });
});
