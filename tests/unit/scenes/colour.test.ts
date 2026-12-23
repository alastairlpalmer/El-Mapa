import { describe, expect, it } from 'vitest';
import {
  CHARACTER_MIN_SATURATION,
  IDENTITY,
  LEARNING_MATRIX,
  NEW_MATRIX,
  applyMatrix,
  clampLevel,
  compose,
  contrastMatrix,
  fadingValues,
  gradeMatrix,
  gradeValues,
  isIdentity,
  isRestored,
  lerpMatrix,
  objectLook,
  saturationMatrix,
  washMatrix,
} from '@/scenes/colour';
import { PALETTE, toRgb } from '@/scenes/palette';
import type { ObjectVisualState } from '@/scenes/types';

const DOOR = 0x1f6f78; // --color-villaluz-door
const GERANIUM = 0xd1343f; // --color-villaluz-geranium

/** max − min of the channels: 0 = grey. */
function chroma(colour: number): number {
  const c = toRgb(colour);
  return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
}

describe('colour matrices', () => {
  it('identity does not change a colour', () => {
    expect(applyMatrix(IDENTITY, DOOR)).toBe(DOOR);
    expect(isIdentity(IDENTITY)).toBe(true);
    expect(isIdentity(saturationMatrix(1))).toBe(true);
    expect(isIdentity(saturationMatrix(0.5))).toBe(false);
  });

  it('saturation 0 gives grey', () => {
    expect(chroma(applyMatrix(saturationMatrix(0), GERANIUM))).toBeLessThan(0.01);
  });

  it('a full wash gives only the wash colour', () => {
    expect(applyMatrix(washMatrix(PALETTE.whitewash, 1), DOOR)).toBe(PALETTE.whitewash);
  });

  it('compose does the first matrix, then the second', () => {
    const greyThenWash = compose(saturationMatrix(0), washMatrix(PALETTE.gold, 1));
    expect(applyMatrix(greyThenWash, GERANIUM)).toBe(PALETTE.gold);
    const washThenGrey = compose(washMatrix(PALETTE.gold, 1), saturationMatrix(0));
    expect(chroma(applyMatrix(washThenGrey, GERANIUM))).toBeLessThan(0.01);
  });

  it('lower contrast pulls colours towards mid grey', () => {
    expect(applyMatrix(contrastMatrix(0.85), 0xffffff)).toBeLessThan(0xffffff);
    expect(applyMatrix(contrastMatrix(0.85), 0x000000)).toBeGreaterThan(0x000000);
  });

  it('mixes two matrices', () => {
    expect(lerpMatrix(IDENTITY, NEW_MATRIX, 0)).toEqual([...IDENTITY]);
    const end = lerpMatrix(IDENTITY, NEW_MATRIX, 1);
    end.forEach((value, i) => expect(value).toBeCloseTo(NEW_MATRIX[i] ?? 0));
  });
});

describe('village colour level (art bible 5.4)', () => {
  it('has the values of the table', () => {
    expect(gradeValues(0)).toEqual({ saturation: 0.12, sepiaTint: 0.55, contrast: 0.85, dust: 1 });
    const half = gradeValues(0.5);
    expect(half.saturation).toBeCloseTo(0.56);
    expect(half.sepiaTint).toBeCloseTo(0.275);
    expect(half.contrast).toBeCloseTo(0.925);
    expect(half.dust).toBeCloseTo(0.6);
    const full = gradeValues(1);
    expect(full.saturation).toBeCloseTo(1);
    expect(full.sepiaTint).toBeCloseTo(0);
    expect(full.dust).toBeCloseTo(0.2);
  });

  it('is full colour at 100%', () => {
    expect(isIdentity(gradeMatrix(1))).toBe(true);
    expect(applyMatrix(gradeMatrix(1), DOOR)).toBe(DOOR);
  });

  it('is warm sepia at 0%: little colour, more red than blue', () => {
    const faded = applyMatrix(gradeMatrix(0), DOOR);
    expect(chroma(faded)).toBeLessThan(chroma(DOOR) * 0.5);
    const white = toRgb(applyMatrix(gradeMatrix(0), 0xffffff));
    expect(white.r).toBeGreaterThan(white.b);
  });

  it('brings colour back step by step', () => {
    const levels = [0, 0.25, 0.5, 0.75, 1];
    const chromas = levels.map((level) => chroma(applyMatrix(gradeMatrix(level), GERANIUM)));
    for (let i = 1; i < chromas.length; i += 1) {
      expect(chromas[i] ?? 0).toBeGreaterThan(chromas[i - 1] ?? 0);
    }
  });

  it('limits the level to 0–1', () => {
    expect(clampLevel(-1)).toBe(0);
    expect(clampLevel(3)).toBe(1);
    expect(clampLevel(Number.NaN)).toBe(0);
  });

  it('keeps more colour in characters', () => {
    const scenery = chroma(applyMatrix(gradeMatrix(0), GERANIUM));
    const person = chroma(applyMatrix(gradeMatrix(0, CHARACTER_MIN_SATURATION), GERANIUM));
    expect(person).toBeGreaterThan(scenery);
  });
});

describe('mastery state → look (art bible 5.2)', () => {
  const nameable = { kind: 'nameable', level: 0 } as const;

  it('New: grey in the sepia range, with the outline', () => {
    const look = objectLook('new', nameable);
    expect(look.outline).toBe(true);
    expect(look.goldMark).toBe(false);
    expect(look.centre).toBeNull();
    expect(chroma(applyMatrix(look.base, GERANIUM))).toBeLessThan(0.12);
    // Black and white stay apart, so the shape of the object is clear.
    const dark = toRgb(applyMatrix(NEW_MATRIX, 0x000000));
    const light = toRgb(applyMatrix(NEW_MATRIX, 0xffffff));
    expect(light.r - dark.r).toBeGreaterThan(0.1);
  });

  it('Learning: pale colour, no outline', () => {
    const look = objectLook('learning', nameable);
    expect(look.outline).toBe(false);
    expect(look.base).toBe(LEARNING_MATRIX);
    const pale = chroma(applyMatrix(look.base, GERANIUM));
    expect(pale).toBeGreaterThan(chroma(applyMatrix(NEW_MATRIX, GERANIUM)));
    expect(pale).toBeLessThan(chroma(GERANIUM));
  });

  it('Known: full colour, also in a faded village', () => {
    const look = objectLook('known', nameable);
    expect(isIdentity(look.base)).toBe(true);
    expect(look.goldMark).toBe(false);
    expect(look.outline).toBe(false);
  });

  it('Mastered: full colour and the gold mark', () => {
    const look = objectLook('mastered', nameable);
    expect(isIdentity(look.base)).toBe(true);
    expect(look.goldMark).toBe(true);
  });

  it('Fading: the centre keeps more colour than the edges', () => {
    const look = objectLook('fading', { ...nameable, fade: 1 });
    expect(look.centre).not.toBeNull();
    const edge = chroma(applyMatrix(look.base, GERANIUM));
    const centre = chroma(applyMatrix(look.centre ?? IDENTITY, GERANIUM));
    expect(centre).toBeGreaterThan(edge);
    expect(look.coreShare).toBeCloseTo(0.2);
    expect(look.outline).toBe(false);
  });

  it('Fading never goes back to the New look', () => {
    const most = fadingValues(1);
    expect(most.centreSaturation).toBeCloseTo(0.45);
    expect(most.edgeSaturation).toBeCloseTo(0.1);
    expect(most.coreShare).toBeCloseTo(0.2);
    expect(fadingValues(0).centreSaturation).toBe(1);
    expect(fadingValues(0).edgeSaturation).toBe(1);
    expect(fadingValues(5)).toEqual(fadingValues(1));
  });

  it('an object that is not met follows the village colour level', () => {
    expect(objectLook('unmet', nameable).base).toEqual(gradeMatrix(0));
    expect(isIdentity(objectLook('unmet', { kind: 'nameable', level: 1 }).base)).toBe(true);
    expect(objectLook('unmet', nameable).outline).toBe(false);
  });

  it('props and characters do not show mastery states', () => {
    const states: ObjectVisualState[] = ['new', 'learning', 'known', 'mastered', 'fading'];
    for (const state of states) {
      const prop = objectLook(state, { kind: 'prop', level: 0.5 });
      expect(prop.base).toEqual(gradeMatrix(0.5));
      expect(prop.outline).toBe(false);
      expect(prop.goldMark).toBe(false);
    }
  });

  it('a speaking character shows full colour', () => {
    const quiet = objectLook('unmet', { kind: 'character', level: 0 });
    const speaking = objectLook('unmet', { kind: 'character', level: 0, highlighted: true });
    expect(isIdentity(quiet.base)).toBe(false);
    expect(isIdentity(speaking.base)).toBe(true);
  });

  it('knows which states show restored colour', () => {
    expect(isRestored('unmet')).toBe(false);
    expect(isRestored('new')).toBe(false);
    expect(isRestored('learning')).toBe(true);
    expect(isRestored('fading')).toBe(true);
  });
});
