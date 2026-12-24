import { part } from '@/scenes/defs/art';
import { FRAME, OVERSCAN, OVERSCAN_RECT } from '@/scenes/layout';
import { PALETTE } from '@/scenes/palette';
import type { AmbientDef, Rect, SceneDef, SceneLight } from '@/scenes/types';
import type { TimeOfDay, WorldMoment } from '@/scenes/world/clock';
import { GARLANDS, LIT_PLACES, MOON, SKIES, SNOW_PLACES } from '@/scenes/world/places';
import type { Garland } from '@/scenes/world/places';

/** Space between two lights on a string, in logical pixels. */
const BULB_GAP = 44;
const BULB_SIZE = 46;
const HALL = 'casa.hall';

const light = (
  area: Rect,
  colour: number,
  alpha: number,
  kind: 'glow' | 'bulb' = 'glow',
): AmbientDef => ({
  kind,
  layer: 'fx',
  parallaxAs: 'mid',
  area,
  count: 1,
  velocity: { x: 0, y: 0 },
  colours: [colour],
  alpha,
});

const around = (x: number, y: number, size: number): Rect => ({
  x: x - size / 2,
  y: y - size / 2,
  width: size,
  height: size,
});

/** The height of a string at share `t` of its width. */
export function garlandPoint({ from, to, sag }: Garland, t: number): { x: number; y: number } {
  return {
    x: from[0] + (to[0] - from[0]) * t,
    y: from[1] + (to[1] - from[1]) * t + sag * 4 * t * (1 - t),
  };
}

function bulbs(garland: Garland): AmbientDef[] {
  const length = Math.hypot(garland.to[0] - garland.from[0], garland.to[1] - garland.from[1]);
  const count = Math.max(2, Math.round(length / BULB_GAP));
  return Array.from({ length: count }, (_, i) => {
    const { x, y } = garlandPoint(garland, (i + 0.5) / count);
    // The bulb hangs a little under the wire.
    return light(around(x, y + 7, BULB_SIZE), PALETTE.sunPale, 1, 'bulb');
  });
}

const SNOW: AmbientDef = {
  kind: 'snow',
  layer: 'fx',
  parallaxAs: 'mid',
  area: { x: -OVERSCAN.x, y: -OVERSCAN.y, width: OVERSCAN_RECT.width, height: 1240 },
  count: 90,
  velocity: { x: -5, y: 30 },
  colours: [PALETTE.whitewash],
  alpha: 0.9,
};

/** The light over the painting. Multiply only makes a picture darker, so the values stay high. */
const LIGHT: Readonly<Record<Exclude<TimeOfDay, 'afternoon'>, Omit<SceneLight, 'pools'>>> = {
  morning: {
    alpha: 0.5,
    stops: [
      { at: 0, colour: PALETTE.whitewash },
      { at: 1, colour: PALETTE.skyMorningHorizon },
    ],
  },
  evening: {
    alpha: 0.62,
    stops: [
      { at: 0, colour: PALETTE.whitewash },
      { at: 0.45, colour: PALETTE.skyMorningHorizon },
      { at: 1, colour: PALETTE.whitewashShade },
    ],
  },
  night: {
    alpha: 0.86,
    stops: [
      { at: 0, colour: PALETTE.whitewashShade },
      { at: 0.35, colour: PALETTE.skyEveningTop },
      { at: 1, colour: PALETTE.shadow },
    ],
  },
};

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** True when the scene has its own light at this lamp. */
const hasGlow = (def: SceneDef, at: { x: number; y: number }): boolean =>
  (def.ambient ?? []).some(
    ({ kind, area }) =>
      kind === 'glow' &&
      Math.hypot(area.x + area.width / 2 - at.x, area.y + area.height / 2 - at.y) < 80,
  );

function applyClock(def: SceneDef, time: TimeOfDay): SceneDef {
  const place = LIT_PLACES[def.id];
  if (!place || time === 'afternoon') return def;
  const dark = time === 'night';
  const lampsOn = dark || time === 'evening';
  const people = def.objects.filter((o) => o.kind === 'character');
  const sky = SKIES[time];

  const pools = !dark
    ? []
    : [
        ...(place.lamps ?? []).map((l) => ({ ...around(l.x, l.y + 60, 560), alpha: 0.85 })),
        // A person at night always stands in lamp light (art bible 6.2).
        ...people.map(({ rect }) => ({
          ...around(rect.x + rect.width / 2, rect.y + rect.height * 0.42, 620),
          alpha: 0.8,
        })),
      ];

  const lights: AmbientDef[] = [];
  if (time === 'morning') lights.push(light(around(-120, 60, 1700), PALETTE.sunPale, 0.2));
  if (time === 'evening') lights.push(light(around(2000, 330, 1700), PALETTE.lamp, 0.2));
  if (lampsOn) {
    for (const lamp of place.lamps ?? []) {
      if (hasGlow(def, lamp)) continue;
      lights.push(light(around(lamp.x, lamp.y, 240), PALETTE.lamp, dark ? 0.6 : 0.4));
    }
    for (const w of place.windows ?? []) {
      const area = {
        x: w.x - w.width * 0.35,
        y: w.y - w.height * 0.35,
        width: w.width * 1.7,
        height: w.height * 1.7,
      };
      // A light behind a person must not shine through them.
      if (people.some((p) => overlaps(p.rect, area))) continue;
      lights.push(light(area, PALETTE.sun, dark ? 0.6 : 0.34));
    }
  }

  return {
    ...def,
    bleed: dark ? { ...def.bleed, top: PALETTE.skyNightTop } : def.bleed,
    scenery: def.scenery.map((s) => {
      if (s.layer !== 'sky' || !sky) return s;
      if (!dark || !place.moon) return { ...s, texture: sky };
      const { width, height } = s.rect;
      const x = place.moon.x - MOON.x * width;
      return { ...s, texture: sky, rect: { ...s.rect, x, y: place.moon.y - MOON.y * height } };
    }),
    ambient: [
      ...(def.ambient ?? []).flatMap((a): AmbientDef[] => {
        // Birds sleep at night, and the clouds take the colour of the hour.
        if (dark && a.kind === 'petals') return [{ ...a, alpha: (a.alpha ?? 1) * 0.35 }];
        if (a.kind !== 'drift' || !lampsOn) return [a];
        const bird = a.texture?.path.endsWith('sky_birds.webp');
        if (dark && bird) return [];
        if (dark) return [{ ...a, alpha: (a.alpha ?? 1) * 0.22 }];
        return a.layer === 'sky' && !bird ? [{ ...a, texture: part('sky_cloud_dusk') }] : [a];
      }),
      ...lights,
    ],
    light: { ...LIGHT[time], pools },
  };
}

/** The hall: the window shows the sky of the hour. */
function applyWindow(def: SceneDef, time: TimeOfDay): SceneDef {
  if (def.id !== HALL || time === 'evening') return def;
  const night = time === 'night';
  return {
    ...def,
    scenery: def.scenery.map((s) => {
      // The wall hides all of the sky but the part in the window.
      if (s.layer === 'sky')
        return {
          ...s,
          texture: night ? part('fiesta_sky_night') : part('plaza_sky_day'),
          rect: night
            ? { x: -190, y: 100, width: 1440, height: 810 }
            : { x: -320, y: -20, width: FRAME.width, height: FRAME.height },
        };
      return night && s.layer === 'fx' ? { ...s, alpha: 0.25 } : s;
    }),
  };
}

function applyChristmas(def: SceneDef): SceneDef {
  const garlands = GARLANDS[def.id] ?? [];
  const snow = SNOW_PLACES.has(def.id);
  if (garlands.length === 0 && !snow) return def;
  return {
    ...def,
    wires: garlands.map((g) => Array.from({ length: 13 }, (_, i) => garlandPoint(g, i / 12))),
    ambient: [
      // No petals and no summer leaves in the snow.
      ...(def.ambient ?? []).filter((a) => !(snow && a.kind === 'petals')),
      ...garlands.flatMap(bulbs),
      ...(snow ? [SNOW] : []),
    ],
  };
}

/** The scene at this hour and on this day. The definition itself does not change. */
export function applyWorld(def: SceneDef, moment: WorldMoment): SceneDef {
  const place = moment.story ? def : applyClock(def, moment.time);
  const lit = applyWindow(place, moment.time);
  return moment.christmas ? applyChristmas(lit) : lit;
}
