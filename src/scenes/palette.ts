/**
 * Colours for Phaser code, as numbers.
 * Source of truth: src/ui/tokens.css (and design/art/art-bible.md, section 4).
 * Each value here is the value of the token named in its comment. Do not add other colours.
 */
export const PALETTE = {
  /** --color-sepia-200 */
  sepia200: 0xdccbad,
  /** --color-sepia-100: the light end of the faded village */
  sepia100: 0xf1e6d2,
  /** --color-sepia-600: the dark end of the faded village */
  sepia600: 0x4e4233,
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
  /** --color-villaluz-lamp: lamps and windows at night */
  lamp: 0xffb45e,
  /** --color-villaluz-geranium: petals */
  geranium: 0xd1343f,
  /** --color-villaluz-olive: leaves */
  olive: 0x7a8450,
  /** --color-villaluz-wheat */
  wheat: 0xe2c36b,
  /** --color-villaluz-whitewash-shade: steam */
  whitewashShade: 0xb9c3d6,
  /** --color-villaluz-sky-afternoon-top */
  skyAfternoonTop: 0x4f9bd9,
  /** --color-villaluz-sky-night-top */
  skyNightTop: 0x101b3a,
  /** --color-villaluz-sky-evening-top */
  skyEveningTop: 0x6c7fb8,
  /** --color-villaluz-earth */
  earth: 0xb98b5a,
  /** --color-villaluz-terracotta */
  terracotta: 0xc4623a,
  /** --color-villaluz-wood */
  wood: 0x7b5234,
  /** --color-villaluz-sun: a window with a light inside */
  sun: 0xffd27a,
  /** --color-villaluz-shadow: moonlight on the ground */
  shadow: 0x5b6fa3,
  /** --color-villaluz-sky-morning-horizon: low sun on walls */
  skyMorningHorizon: 0xfce6c8,
  /** --color-villaluz-iron: the wire of the December lights */
  iron: 0x2f3338,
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
