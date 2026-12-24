import type * as Phaser from 'phaser';
import { PALETTE, toRgb } from '@/scenes/palette';
import type { TextureDef } from '@/scenes/types';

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
