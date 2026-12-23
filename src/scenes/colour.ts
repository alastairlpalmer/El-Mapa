import { DEFAULT_FADE } from '@/scenes/motion';
import { PALETTE, toRgb } from '@/scenes/palette';
import type { ObjectVisualState, SceneObjectDef } from '@/scenes/types';

/**
 * Colour maths for the mechanic "Spanish brings colour back" (art bible, section 5).
 * Everything here is a 4 × 5 colour matrix in the Phaser format:
 * 20 numbers, row by row (R, G, B, A); the 5th number of each row is an offset in the range 0–255.
 * The Phaser ColorMatrix filter applies it to straight (not premultiplied) colour.
 */
export type Matrix = readonly number[];

/** Rec. 601 luma weights. */
const LUMA = { r: 0.299, g: 0.587, b: 0.114 } as const;

export const IDENTITY: Matrix = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

function at(m: Matrix, index: number): number {
  return m[index] ?? 0;
}

/** 0 = grey, 1 = no change. */
export function saturationMatrix(amount: number): Matrix {
  const s = amount;
  const r = LUMA.r * (1 - s);
  const g = LUMA.g * (1 - s);
  const b = LUMA.b * (1 - s);
  return [r + s, g, b, 0, 0, r, g + s, b, 0, 0, r, g, b + s, 0, 0, 0, 0, 0, 1, 0];
}

/** A multiply tint. amount 0 = no change, 1 = full multiply by the colour. */
export function multiplyTintMatrix(colour: number, amount: number): Matrix {
  const c = toRgb(colour);
  const r = 1 + (c.r - 1) * amount;
  const g = 1 + (c.g - 1) * amount;
  const b = 1 + (c.b - 1) * amount;
  return [r, 0, 0, 0, 0, 0, g, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, 1, 0];
}

/** 1 = no change. Lower values pull every colour towards mid grey. */
export function contrastMatrix(amount: number): Matrix {
  const o = (0.5 - 0.5 * amount) * 255;
  return [amount, 0, 0, 0, o, 0, amount, 0, 0, o, 0, 0, amount, 0, o, 0, 0, 0, 1, 0];
}

/** A flat wash of one colour over the image. amount 0 = no change, 1 = only the colour. */
export function washMatrix(colour: number, amount: number): Matrix {
  const c = toRgb(colour);
  const k = 1 - amount;
  return [
    k,
    0,
    0,
    0,
    c.r * amount * 255,
    0,
    k,
    0,
    0,
    c.g * amount * 255,
    0,
    0,
    k,
    0,
    c.b * amount * 255,
    0,
    0,
    0,
    1,
    0,
  ];
}

/** Grey values mapped to a range of two colours: black becomes `dark`, white becomes `light`. */
export function toneRangeMatrix(dark: number, light: number): Matrix {
  const d = toRgb(dark);
  const l = toRgb(light);
  const row = (from: number, to: number): number[] => [
    LUMA.r * (to - from),
    LUMA.g * (to - from),
    LUMA.b * (to - from),
    0,
    from * 255,
  ];
  return [...row(d.r, l.r), ...row(d.g, l.g), ...row(d.b, l.b), 0, 0, 0, 1, 0];
}

/** The matrix that does `first`, then `second`. */
export function compose(first: Matrix, second: Matrix): Matrix {
  const out: number[] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += at(second, row * 5 + k) * at(first, k * 5 + col);
      if (col === 4) sum += at(second, row * 5 + 4);
      out.push(sum);
    }
  }
  return out;
}

export function lerpMatrix(a: Matrix, b: Matrix, t: number): Matrix {
  return IDENTITY.map((_, i) => at(a, i) + (at(b, i) - at(a, i)) * t);
}

export function isIdentity(m: Matrix): boolean {
  return IDENTITY.every((value, i) => Math.abs(at(m, i) - value) < 1e-4);
}

/** A matrix applied to one colour (0xRRGGBB). For tests and for the Canvas fallback. */
export function applyMatrix(m: Matrix, colour: number): number {
  const c = toRgb(colour);
  const channel = (row: number): number => {
    const v = at(m, row * 5) * c.r + at(m, row * 5 + 1) * c.g + at(m, row * 5 + 2) * c.b;
    const withOffset = v + at(m, row * 5 + 3) + at(m, row * 5 + 4) / 255;
    return Math.round(Math.min(Math.max(withOffset, 0), 1) * 255);
  };
  return (channel(0) << 16) | (channel(1) << 8) | channel(2);
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.min(Math.max(level, 0), 1);
}

/** Art bible 5.4: the values of the village colour grade at level L. */
export function gradeValues(level: number): {
  saturation: number;
  /** Share of the picture that is a warm sepia print. */
  sepia: number;
  dust: number;
} {
  const l = clampLevel(level);
  return {
    saturation: 0.12 + 0.88 * l,
    sepia: 0.88 * (1 - l),
    dust: 1 - 0.8 * l,
  };
}

/** Characters never go below this saturation (art bible 5.4, limits). */
export const CHARACTER_MIN_SATURATION = 0.35;

/**
 * A warm sepia print: black becomes sepia 600 and white becomes sepia 100, with a small lift of
 * warm light. The owner asked for a warmer faded village (production/decisions.md).
 */
export const SEPIA_PRINT: Matrix = compose(
  toneRangeMatrix(PALETTE.sepia600, PALETTE.sepia100),
  multiplyTintMatrix(PALETTE.sunPale, 0.45),
);

/** The village colour grade for scenery, props and objects that the player has not met. */
export function gradeMatrix(level: number, minSaturation = 0): Matrix {
  const colour = Math.max(gradeValues(level).saturation, minSaturation);
  return colour >= 1 ? IDENTITY : lerpMatrix(SEPIA_PRINT, IDENTITY, colour);
}

/** New: no saturation, values in the sepia range, mixed 60% with grey (art bible 5.2). */
export const NEW_MATRIX: Matrix = compose(
  toneRangeMatrix(PALETTE.sepia500, PALETTE.sepia200),
  washMatrix(PALETTE.sepiaGrey, 0.6),
);

/** Learning: 45% saturation and a 20% whitewash wash (art bible 5.2). */
export const LEARNING_MATRIX: Matrix = compose(
  saturationMatrix(0.45),
  washMatrix(PALETTE.whitewash, 0.2),
);

/** Art bible 5.5: the values of a fading object at progress f (0 to 1). */
export function fadingValues(fade: number): {
  centreSaturation: number;
  edgeSaturation: number;
  /** Share of the width that keeps the centre look (1 − 2 × the drained edge). */
  coreShare: number;
} {
  const f = clampLevel(fade);
  return {
    centreSaturation: Math.max(0.45, 1 - 0.55 * f),
    edgeSaturation: Math.max(0.1, 1 - 0.9 * f),
    coreShare: 1 - 2 * 0.4 * f,
  };
}

/** Everything the renderer needs to draw one object. */
export interface ObjectLook {
  /** The colour of the whole object. For Fading: the colour of the edges. */
  base: Matrix;
  /** Fading only: the colour of the centre, drawn over the base with a soft mask. */
  centre: Matrix | null;
  /** Fading only: share of the object's size that the centre covers. */
  coreShare: number;
  /** New only: the pencil outline. */
  outline: boolean;
  /** Mastered only: the small gold sun. */
  goldMark: boolean;
}

export interface LookContext {
  kind: SceneObjectDef['kind'];
  /** Village colour level, 0 to 1. */
  level: number;
  /** Fading progress, 0 to 1. */
  fade?: number;
  /** True while the object is the speaker or the task object: characters show full colour. */
  highlighted?: boolean;
}

/**
 * The look of an object for its state.
 * Only `nameable` objects show mastery states. Characters and props follow the village colour level.
 */
export function objectLook(state: ObjectVisualState, context: LookContext): ObjectLook {
  const plain = { centre: null, coreShare: 1, outline: false, goldMark: false } as const;
  if (context.kind !== 'nameable' || state === 'unmet') {
    if (context.kind === 'character') {
      if (context.highlighted) return { ...plain, base: IDENTITY };
      return { ...plain, base: gradeMatrix(context.level, CHARACTER_MIN_SATURATION) };
    }
    return { ...plain, base: gradeMatrix(context.level) };
  }
  switch (state) {
    case 'new':
      return { ...plain, base: NEW_MATRIX, outline: true };
    case 'learning':
      return { ...plain, base: LEARNING_MATRIX };
    case 'known':
      return { ...plain, base: IDENTITY };
    case 'mastered':
      return { ...plain, base: IDENTITY, goldMark: true };
    case 'fading': {
      const f = clampLevel(context.fade ?? DEFAULT_FADE);
      const v = fadingValues(f);
      return {
        ...plain,
        base: compose(saturationMatrix(v.edgeSaturation), washMatrix(PALETTE.sepia300, 0.5 * f)),
        centre: saturationMatrix(v.centreSaturation),
        coreShare: v.coreShare,
      };
    }
  }
}

/** How much colour a state shows, for text alternatives and tests. Not a learning value. */
export function isRestored(state: ObjectVisualState): boolean {
  return state === 'learning' || state === 'known' || state === 'mastered' || state === 'fading';
}
