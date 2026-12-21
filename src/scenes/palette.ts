/**
 * Colours for Phaser code, as numbers.
 * Source of truth: src/ui/tokens.css (and design/art/art-bible.md, section 4).
 * Each value here is the value of the token named in its comment. Do not add other colours.
 */
export const PALETTE = {
  /** --color-sepia-200 */
  sepia200: 0xdccbad,
  /** --color-sepia-300: the tint colour of the village colour filter */
  sepia300: 0xbfa884,
  /** --color-sepia-500 */
  sepia500: 0x74624a,
  /** --color-sepia-grey: fill grey of a New object */
  sepiaGrey: 0xb8b1a6,
  /** --color-sepia-outline: outline of a New object */
  sepiaOutline: 0x5f564b,
  /** --color-villaluz-whitewash: the wash over a Learning object */
  whitewash: 0xf6efe2,
  /** --color-gold: highlight outline, restoration glow */
  gold: 0xe8b33a,
  /** --color-gold-glow */
  goldGlow: 0xffe08a,
  /** --color-night: the focus mode scrim and the scene change cover */
  night: 0x1b2440,
  /** --color-villaluz-sun-pale: dust in light */
  sunPale: 0xffe9b8,
  /** --color-villaluz-sky-evening-top */
  skyEveningTop: 0x6c7fb8,
  /** --color-villaluz-earth */
  earth: 0xb98b5a,
  /** --color-villaluz-terracotta */
  terracotta: 0xc4623a,
  /** --color-villaluz-wood */
  wood: 0x7b5234,
} as const;

/** --color-sepia-200 as a CSS string: the page colour under the canvas while the engine loads. */
export const CANVAS_BACKGROUND = '#dccbad';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** 0xRRGGBB to channels in the range 0–1. */
export function toRgb(colour: number): Rgb {
  return {
    r: ((colour >> 16) & 0xff) / 255,
    g: ((colour >> 8) & 0xff) / 255,
    b: (colour & 0xff) / 255,
  };
}
