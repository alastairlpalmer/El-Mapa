import type * as Phaser from 'phaser';
import { PALETTE, toRgb } from '@/scenes/palette';
import { OVERSCAN_RECT } from '@/scenes/layout';
import type { Rect, SceneLight, TextureDef } from '@/scenes/types';

/** Textures that are made in code (art bible 15.5). */
export const FX_TEXTURE = {
  /** A soft blob with an uneven edge: the mask of the colour spread and of a fading object. */
  blob: 'fx-blob',
  /** A smooth round glow: the gold glow and the focus spotlight. */
  glow: 'fx-glow',
  /** From clear to dark blue, from top to bottom: the floor below the painting. */
  shade: 'fx-shade',
  /** One falling petal or leaf. */
  petal: 'fx-petal',
  /** One small star with four soft points. */
  star: 'fx-star',
  /** A slow firework: a ring of soft sparks. */
  bloom: 'fx-bloom',
  /** One bulb of the December lights, with its soft light. */
  bulb: 'fx-bulb',
  /** One dust mote. */
  dust: 'fx-dust',
  /** Shown when an image did not load. Play continues. */
  missing: 'fx-missing',
} as const;

/** Not a power of two: WebGL repeats those, and the last row then shows above the first one. */
const GRADIENT_HEIGHT = 100;

/** Share of the blob texture radius that is solid at every angle. */
export const BLOB_SOLID_SHARE = 0.55;

/** The gold mark of a Mastered object. Loaded with every scene. */
export const GOLD_MARK_TEXTURE: TextureDef = {
  path: 'art/fx/gold-mark.svg',
  rasterScale: 1.5,
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

function paint(
  scene: Phaser.Scene,
  key: string,
  size: number,
  alphaAt: (distance: number, angle: number) => number,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return;
  const context = texture.getContext();
  const image = context.createImageData(size, size);
  const half = size / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const alpha = alphaAt(Math.hypot(dx, dy), Math.atan2(dy, dx));
      const i = (y * size + x) * 4;
      image.data[i] = 255;
      image.data[i + 1] = 255;
      image.data[i + 2] = 255;
      image.data[i + 3] = Math.round(Math.min(Math.max(alpha, 0), 1) * 255);
    }
  }
  context.putImageData(image, 0, 0);
  texture.refresh();
}

function rgba(colour: number, alpha: number): string {
  const [r, g, b] = [16, 8, 0].map((shift) => (colour >> shift) & 0xff);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Makes the code textures one time per game. */
export function ensureFxTextures(scene: Phaser.Scene): void {
  // The edge moves in and out with the angle, like watercolour on wet paper.
  paint(scene, FX_TEXTURE.blob, 256, (distance, angle) => {
    const wobble =
      1 +
      0.09 * Math.sin(3 * angle + 1.3) +
      0.06 * Math.sin(5 * angle + 0.4) +
      0.04 * Math.sin(9 * angle + 2.1);
    return 1 - smoothstep(0.66, 0.98, distance * wobble);
  });
  paint(scene, FX_TEXTURE.glow, 128, (distance) => 1 - smoothstep(0.15, 1, distance));
  paint(scene, FX_TEXTURE.dust, 16, (distance) => 1 - smoothstep(0.3, 1, distance));

  if (!scene.textures.exists(FX_TEXTURE.bulb)) {
    const texture = scene.textures.createCanvas(FX_TEXTURE.bulb, 64, 64);
    if (texture) {
      const { context } = texture;
      const halo = context.createRadialGradient(32, 32, 4, 32, 32, 32);
      halo.addColorStop(0, rgba(PALETTE.lamp, 0.6));
      halo.addColorStop(0.45, rgba(PALETTE.lamp, 0.2));
      halo.addColorStop(1, rgba(PALETTE.lamp, 0));
      context.fillStyle = halo;
      context.fillRect(0, 0, 64, 64);
      const core = context.createRadialGradient(31, 31, 1, 32, 32, 9);
      core.addColorStop(0, rgba(PALETTE.whitewash, 1));
      core.addColorStop(0.55, rgba(PALETTE.goldGlow, 1));
      core.addColorStop(1, rgba(PALETTE.lamp, 1));
      context.fillStyle = core;
      context.beginPath();
      context.ellipse(32, 32, 7, 9, 0, 0, Math.PI * 2);
      context.fill();
      texture.refresh();
    }
  }
  if (!scene.textures.exists(FX_TEXTURE.shade)) {
    const height = GRADIENT_HEIGHT;
    const texture = scene.textures.createCanvas(FX_TEXTURE.shade, 4, height);
    const gradient = texture?.context.createLinearGradient(0, 0, 0, height);
    if (texture && gradient) {
      const [r, g, b] = [16, 8, 0].map((shift) => (PALETTE.night >> shift) & 0xff);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.55)`);
      texture.context.fillStyle = gradient;
      texture.context.fillRect(0, 0, 4, height);
      texture.refresh();
    }
  }
  paint(scene, FX_TEXTURE.petal, 32, (distance, angle) => {
    const width = 0.35 + 0.6 * Math.abs(Math.cos(angle));
    return 1 - smoothstep(0.8, 1, distance / width);
  });
  paint(scene, FX_TEXTURE.star, 32, (distance, angle) => {
    const point = Math.abs(Math.cos(2 * angle)) ** 6;
    return (
      (1 - smoothstep(0.05, 0.28, distance)) * 0.9 + point * (1 - smoothstep(0, 1, distance)) * 0.6
    );
  });
  paint(scene, FX_TEXTURE.bloom, 256, (distance, angle) => {
    const rays = 0.5 + 0.5 * Math.cos(20 * angle);
    const beads = 0.5 + 0.5 * Math.cos(distance * 34);
    const edge = smoothstep(0.12, 0.7, distance) * (1 - smoothstep(0.84, 1, distance));
    return rays ** 5 * edge * (0.45 + 0.55 * beads) + 0.25 * (1 - smoothstep(0, 0.35, distance));
  });

  if (!scene.textures.exists(FX_TEXTURE.missing)) {
    const texture = scene.textures.createCanvas(FX_TEXTURE.missing, 32, 32);
    if (texture) {
      const c = toRgb(PALETTE.sepiaGrey);
      const context = texture.getContext();
      context.fillStyle = `rgb(${c.r * 255}, ${c.g * 255}, ${c.b * 255})`;
      context.fillRect(0, 0, 32, 32);
      texture.refresh();
    }
  }
}

/** From clear to one floor colour, from top to bottom. One texture for each colour. */
export function floorTexture(scene: Phaser.Scene, colour: number): string {
  const key = `fx-floor-${colour.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const height = GRADIENT_HEIGHT;
  const context = scene.textures.createCanvas(key, 4, height)?.context;
  if (!context) return FX_TEXTURE.shade;
  const rgb = [16, 8, 0].map((shift) => (colour >> shift) & 0xff).join(', ');
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, `rgba(${rgb}, 0)`);
  gradient.addColorStop(1, `rgba(${rgb}, 1)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 4, height);
  (scene.textures.get(key) as Phaser.Textures.CanvasTexture).refresh();
  return key;
}

/** The light picture covers the painting and the plain floor below it. */
export const LIGHT_RECT: Rect = { x: -400, y: -260, width: 2720, height: 3400 };
const LIGHT_TEXTURE = 'fx-light';
/** It is very soft, so one texture pixel for 8 logical pixels is enough. */
const LIGHT_SCALE = 1 / 8;

/** Paints the light of the hour of one scene. There is one light texture: the newest. */
export function lightTexture(scene: Phaser.Scene, light: SceneLight): string {
  if (scene.textures.exists(LIGHT_TEXTURE)) scene.textures.remove(LIGHT_TEXTURE);
  const width = LIGHT_RECT.width * LIGHT_SCALE;
  const height = LIGHT_RECT.height * LIGHT_SCALE;
  const texture = scene.textures.createCanvas(LIGHT_TEXTURE, width, height);
  if (!texture) return FX_TEXTURE.missing;
  const { context } = texture;
  const toY = (y: number): number => (y - LIGHT_RECT.y) * LIGHT_SCALE;
  const sky = context.createLinearGradient(
    0,
    toY(OVERSCAN_RECT.y),
    0,
    toY(OVERSCAN_RECT.y + OVERSCAN_RECT.height),
  );
  for (const { at, colour } of light.stops) sky.addColorStop(at, rgba(colour, 1));
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  for (const pool of light.pools) {
    const x = (pool.x + pool.width / 2 - LIGHT_RECT.x) * LIGHT_SCALE;
    const y = toY(pool.y + pool.height / 2);
    const radius = (pool.width / 2) * LIGHT_SCALE;
    const warm = context.createRadialGradient(x, y, radius * 0.15, x, y, radius);
    warm.addColorStop(0, rgba(PALETTE.sunPale, pool.alpha));
    warm.addColorStop(0.5, rgba(PALETTE.sunPale, pool.alpha * 0.45));
    warm.addColorStop(1, rgba(PALETTE.sunPale, 0));
    context.fillStyle = warm;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  texture.refresh();
  return LIGHT_TEXTURE;
}

/** A copy of a white code texture in one colour, for the canvas renderer. */
export function tintedTexture(scene: Phaser.Scene, key: string, colour: number): string {
  const copy = `${key}-${colour.toString(16)}`;
  if (scene.textures.exists(copy)) return copy;
  const source = scene.textures.get(key).getSourceImage() as HTMLCanvasElement;
  const texture = scene.textures.createCanvas(copy, source.width, source.height);
  if (!texture) return key;
  const { context } = texture;
  context.drawImage(source, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = rgba(colour, 1);
  context.fillRect(0, 0, source.width, source.height);
  texture.refresh();
  return copy;
}
