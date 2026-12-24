import type { MasteryState } from '@/engine/contracts';

/** The id of the player's own character in a scene. */
export const PLAYER_OBJECT = 'player';

/** The images of the player's character (src/player/look.ts), from back to front. */
export interface PlayerSprite {
  /** The same for the same look. */
  key: string;
  behind: readonly string[];
  /** One image for each face. */
  faces: { rest: string } & Record<keyof CharacterFaces, string>;
  front: readonly string[];
}

/** A scene id from the content, e.g. "casa.hall". */
export type SceneId = string;
/** A scene object id from the content, e.g. "hall.mesa". */
export type SceneObjectId = string;

export interface Size {
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Layer codes from the art bible, section 8.1. The interface layer is React, not Phaser. */
export type LayerCode = 'sky' | 'far' | 'mid' | 'char' | 'fg' | 'fx';

export const LAYER_ORDER: readonly LayerCode[] = ['sky', 'far', 'mid', 'char', 'fg', 'fx'];

/**
 * What an object looks like.
 * `unmet` = the player has not met the word yet: the object follows the village colour level.
 * The other values are the mastery states of the word.
 */
export type ObjectVisualState = MasteryState | 'unmet';

/** One image file, drawn at a chosen size. */
export interface TextureDef {
  /** Path under `assets/` (the public folder), e.g. "art/objects/mesa.svg". */
  path: string;
  /**
   * Pixels per logical pixel when the SVG becomes a texture.
   * 2 = sharp on phones and close views. Use less for large, soft images.
   */
  rasterScale?: number;
}

interface PlacedDef {
  texture: TextureDef;
  /** Position and size in the 1920 × 1080 logical frame. It can be larger than the frame (overscan). */
  rect: Rect;
  layer: LayerCode;
  /** The layer whose parallax this sprite follows. Default: its own layer. Use it for `fx` sprites. */
  parallaxAs?: LayerCode;
  /** 0 to 1. Default 1. */
  alpha?: number;
}

/** Scenery: a sprite with no id. It follows the village colour level. */
export type SceneryDef = PlacedDef;

/** A thing with an id. React can put a hotspot on it. */
export interface SceneObjectDef extends PlacedDef {
  id: SceneObjectId;
  /**
   * `nameable`: the object of a Spanish word. It shows the mastery state of the word.
   * `character`: a person. It never goes below 35% saturation.
   * `prop`: a usable thing with no word in this scene (the radio).
   */
  kind: 'nameable' | 'character' | 'prop';
  /** False = no hotspot rect is reported. Default true. */
  tappable?: boolean;
  /** `character` only: the same figure with other faces. All images have the size of `texture`. */
  faces?: CharacterFaces;
}

/** The faces of a character. `texture` is the face at rest. */
export interface CharacterFaces {
  blink: TextureDef;
  talkA: TextureDef;
  talkO: TextureDef;
  happy: TextureDef;
  puzzled: TextureDef;
}

/** A short reaction of a character (art bible 9.5). */
export type CharacterMood = 'happy' | 'puzzled';

/** Cheap ambient life. It slows in focus mode and stops in reduced motion. */
export interface AmbientDef {
  /**
   * `drift`: images that cross the area (clouds, birds). `dust`: motes in light.
   * `glow`: a light that breathes slowly. `area` is the pool of light.
   * `twinkle`: small stars. `petals`: leaves that fall. `steam`: soft puffs that rise.
   * `bloom`: slow fireworks (art bible 12.3). `bulb`: one light of a string of lights.
   * `snow`: sparse flakes. Off in reduced motion.
   */
  kind: 'drift' | 'dust' | 'glow' | 'twinkle' | 'petals' | 'steam' | 'bloom' | 'bulb' | 'snow';
  layer: LayerCode;
  parallaxAs?: LayerCode;
  /** The area the things move in (logical pixels). */
  area: Rect;
  /** How many things. For `dust`, this is the number at village colour level 0. */
  count: number;
  /** Logical pixels per second. */
  velocity: { x: number; y: number };
  /** `glow`, `petals`, `bloom`: colours from the palette. */
  colours?: readonly number[];
  /** For `drift`: the image and its logical size. `dust` uses a small soft dot made in code. */
  texture?: TextureDef;
  size?: Size;
  alpha?: number;
}

/** The light of the hour: one soft picture that is multiplied over the painting. */
export interface SceneLight {
  /** How strong it is in a village with full colour, 0 to 1. */
  alpha: number;
  /** Colours from the top of the painting (0) to its lower edge (1). */
  stops: readonly { at: number; colour: number }[];
  /** Pools of warm light that the dark does not cover. */
  pools: readonly (Rect & { alpha: number })[];
}

export interface SceneDef {
  id: SceneId;
  /**
   * The part of the frame that must stay in view: all objects and characters are inside it.
   * Default: the safe centre (1200 × 900) without the bottom zone that the dock can cover.
   */
  subject?: Rect;
  /** Colours that fill the canvas outside the art (very tall or very wide windows). */
  bleed: { top: number; bottom: number };
  /** Where the player's own character stands. Missing = the player is not in this scene. */
  player?: Rect;
  scenery: readonly SceneryDef[];
  /** Things that the player gets with the levels. Only the ones that the game asks for are shown. */
  extras?: readonly SceneObjectDef[];
  objects: readonly SceneObjectDef[];
  ambient?: readonly AmbientDef[];
  /** Set by the clock (src/scenes/world), not by a definition. */
  light?: SceneLight;
  /** Set by the calendar: the wires of the strings of lights, as points. */
  wires?: readonly (readonly { x: number; y: number }[])[];
}
