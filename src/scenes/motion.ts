/**
 * Durations and motion values for Phaser code.
 * Source of truth: src/ui/tokens.css ("Motion") and design/art/art-bible.md (sections 8.1, 8.4, 12).
 * Nothing is faster than 150 ms.
 */
export const MOTION = {
  /** --motion-fast */
  fast: 150,
  /** --motion-base: the highlight outline */
  base: 250,
  /** --motion-slow: focus mode dim, the gold glow, a safe-area move */
  slow: 400,
  /** --motion-scene: scene change, colour-level change, state change */
  scene: 600,
  /** --motion-restore: the colour spread of a restored word */
  restore: 1000,
  /** --motion-fade: the fade that replaces everything in reduced motion */
  fade: 150,
} as const;

/** Phaser ease names that are closest to the tokens. */
export const EASE = {
  /** --ease-out */
  out: 'Cubic.easeOut',
  /** --ease-in-out */
  inOut: 'Sine.easeInOut',
  /** --ease-linear */
  linear: 'Linear',
  /** A soft ease-out for the growth of the colour-spread mask, so the spread is seen for the full second. */
  spread: 'Sine.easeOut',
} as const;

/** Art bible 8.1: share of the pointer movement that each layer follows. */
export const PARALLAX_FACTOR = {
  sky: 0,
  far: 0.1,
  mid: 0.4,
  char: 0.6,
  fg: 1.2,
  fx: 0,
} as const;

export const PARALLAX = {
  /** Logical pixels of shift at 100% pointer movement, before the layer factor. */
  maxShift: 24,
  /** The vertical shift is smaller than the horizontal shift. */
  verticalShare: 0.5,
  /** Time constant (ms) of the smoothing. The layers settle in about 400 ms. */
  smoothing: 130,
} as const;

/** Art bible 8.4: focus mode. */
export const FOCUS = {
  /** Opacity of the --color-night scrim. */
  scrimAlpha: 0.25,
  /** Ambient animation speed in focus mode. */
  ambientSpeed: 0.3,
  /** Share of the particles that stay in focus mode. */
  particleShare: 0.3,
  /** Highlight outline width in logical pixels (2 px gold, no pulse). */
  outlineWidth: 2,
} as const;

/** Art bible 12.2: the small life of a character. */
export const CHARACTER = {
  /** One breath, in ms. */
  breath: 4000,
  /** Extra height at the top of a breath. */
  breathScale: 0.008,
  blink: 150,
  blinkGapMin: 3000,
  blinkGapMax: 6000,
  /** One mouth shape while the voice plays. */
  mouth: 130,
  /** A reaction (art bible 9.5: under 1 s, then back to rest). */
  mood: 950,
} as const;

/** Art bible 8.1: idle camera drift, 8 px in 20 s, then back. As a share of the pointer range. */
export const CAMERA_DRIFT = { period: 40000, share: 0.3 } as const;

/** Art bible 5.2: outline of a New object, in logical pixels. */
export const NEW_OUTLINE_WIDTH = 3;
/** Art bible 5.3: size of the gold mark, in logical pixels. */
export const GOLD_MARK_SIZE = 20;
/** Default fading progress when the learner system gives none (art bible 5.5). */
export const DEFAULT_FADE = 0.6;

export interface RestoreTiming {
  /** The gold glow that stands in for the gold letters. 0 = none. */
  glow: number;
  /** The colour spread. */
  spread: number;
  /** True = one simple cross-fade, no spread and no glow. */
  crossFade: boolean;
}

export function restoreTiming(reducedMotion: boolean): RestoreTiming {
  return reducedMotion
    ? { glow: 0, spread: MOTION.fade, crossFade: true }
    : { glow: MOTION.slow, spread: MOTION.restore, crossFade: false };
}

export interface SceneChangeTiming {
  out: number;
  in: number;
}

/** Scene change: a fade out and a fade in. Reduced motion: two 150 ms fades. */
export function sceneChangeTiming(reducedMotion: boolean): SceneChangeTiming {
  return reducedMotion
    ? { out: MOTION.fade, in: MOTION.fade }
    : { out: MOTION.scene / 2, in: MOTION.scene / 2 };
}

/** A state or colour-level change that is not a restoration. */
export function changeDuration(reducedMotion: boolean): number {
  return reducedMotion ? MOTION.fade : MOTION.scene;
}
