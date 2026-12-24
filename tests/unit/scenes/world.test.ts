import { describe, expect, it } from 'vitest';
import { SCENE_DEFS, getSceneDef } from '@/scenes/defs';
import { SCENE_SPOTS } from '@/scenes/defs/spots';
import { DEFAULT_SUBJECT, panTransform } from '@/scenes/layout';
import { applyWorld } from '@/scenes/world/applyWorld';
import { isChristmas, readMoment, timeOfDay } from '@/scenes/world/clock';
import { GARLANDS, LIT_PLACES, SNOW_PLACES } from '@/scenes/world/places';

const scene = (id: string) => {
  const def = getSceneDef(id);
  if (!def) throw new Error(id);
  return def;
};
const kinds = (def: ReturnType<typeof scene>) => new Set(def.ambient?.map((a) => a.kind));

describe('the clock', () => {
  it('has the four times of day of the art bible', () => {
    const times = Array.from({ length: 24 }, (_, hour) => timeOfDay(hour));
    expect([times[5], times[6], times[11], times[12]]).toEqual([
      'night',
      'morning',
      'morning',
      'afternoon',
    ]);
    expect([times[17], times[18], times[20], times[21], times[0]]).toEqual([
      'afternoon',
      'evening',
      'evening',
      'night',
      'night',
    ]);
  });

  it('has Christmas from 1 December to 6 January', () => {
    expect([isChristmas(11, 30), isChristmas(12, 1), isChristmas(12, 31)]).toEqual([
      false,
      true,
      true,
    ]);
    expect([isChristmas(1, 6), isChristmas(1, 7)]).toEqual([true, false]);
  });

  it('reads the player’s clock, and the address can replace it', () => {
    const now = new Date(2026, 6, 1, 14);
    expect(readMoment(now)).toEqual({ time: 'afternoon', christmas: false });
    expect(readMoment(now, '?hour=21&date=2026-12-24')).toEqual({ time: 'night', christmas: true });
    expect(readMoment(now, '?hour=0')).toEqual({ time: 'night', christmas: false });
    for (const bad of ['?hour=99', '?hour=', '?hour=x&date=soon'])
      expect(readMoment(now, bad)).toEqual({ time: 'afternoon', christmas: false });
  });
});

describe('applyWorld', () => {
  it('changes nothing in the afternoon outside December', () => {
    for (const def of Object.values(SCENE_DEFS))
      expect(applyWorld(def, { time: 'afternoon', christmas: false }).light).toBeUndefined();
    expect(applyWorld(scene('plaza.main'), { time: 'afternoon', christmas: false })).toBe(
      scene('plaza.main'),
    );
  });

  it('lights the day paintings only', () => {
    for (const def of Object.values(SCENE_DEFS)) {
      const night = applyWorld(def, { time: 'night', christmas: false });
      expect(night.light !== undefined, def.id).toBe(def.id in LIT_PLACES);
    }
  });

  it('keeps the hour of the story in a quest, and still has the December lights', () => {
    const moment = { time: 'night', christmas: true, story: true } as const;
    const plaza = applyWorld(scene('plaza.main'), moment);
    expect(plaza.light).toBeUndefined();
    expect(plaza.scenery).toBe(scene('plaza.main').scenery);
    expect(kinds(plaza)).toContain('bulb');
  });

  it('puts every person in a pool of light at night', () => {
    const def = applyWorld(scene('reloj.torre'), { time: 'night', christmas: false });
    for (const person of def.objects) {
      const face = { x: person.rect.x + person.rect.width / 2, y: person.rect.y + 60 };
      const lit = def.light?.pools.some(
        (p) => Math.hypot(p.x + p.width / 2 - face.x, p.y + p.height / 2 - face.y) < p.width / 2,
      );
      expect(lit, person.id).toBe(true);
    }
  });

  it('has lights and snow in Villaluz in December, and no petals in the snow', () => {
    const plaza = applyWorld(scene('plaza.main'), { time: 'evening', christmas: true });
    expect(plaza.wires?.length).toBe(GARLANDS['plaza.main']?.length);
    expect(kinds(plaza)).toContain('bulb');
    expect(kinds(plaza)).toContain('snow');
    expect(kinds(plaza)).not.toContain('petals');
    const hall = applyWorld(scene('casa.hall'), { time: 'evening', christmas: true });
    expect(kinds(hall)).toContain('bulb');
    expect(kinds(hall)).not.toContain('snow');
    const other = applyWorld(scene('camino.albergue'), { time: 'evening', christmas: true });
    expect(kinds(other)).not.toContain('snow');
  });

  it('uses scenes that exist', () => {
    for (const id of [LIT_PLACES, GARLANDS, SCENE_SPOTS]
      .flatMap(Object.keys)
      .concat(...SNOW_PLACES))
      expect(getSceneDef(id), id).toBeDefined();
  });
});

describe('panTransform', () => {
  const phone = { width: 412, height: 839 };
  it('shows the left end and the right end of the subject', () => {
    const left = panTransform(phone, 0)!;
    const right = panTransform(phone, 1)!;
    expect(DEFAULT_SUBJECT.x * left.scale + left.offsetX).toBeCloseTo(0);
    expect((DEFAULT_SUBJECT.x + DEFAULT_SUBJECT.width) * right.scale + right.offsetX).toBeCloseTo(
      phone.width,
    );
    expect(panTransform(phone, 9)).toEqual(right);
  });
  it('is not needed when all of the subject fits', () => {
    expect(panTransform({ width: 1280, height: 720 }, 0.5)).toBeNull();
  });
});
