import * as Phaser from 'phaser';
import { isIdentity, lerpMatrix } from '@/scenes/colour';
import type { Matrix, ObjectLook } from '@/scenes/colour';
import {
  CHARACTER,
  EASE,
  FOCUS,
  GOLD_MARK_SIZE,
  MOTION,
  NEW_OUTLINE_WIDTH,
  type RestoreTiming,
} from '@/scenes/motion';
import { PALETTE } from '@/scenes/palette';
import { BLOB_SOLID_SHARE, FX_TEXTURE } from '@/scenes/phaser/textures';
import type { CharacterMood, Rect, SceneObjectDef } from '@/scenes/types';

/** Eight directions: copies of the sprite in one flat colour, moved a little, make an outline. */
const OUTLINE_DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];

/** The order of the mouth shapes while a voice plays. '' = the mouth at rest. */
const MOUTHS = ['talkA', '', 'talkO', 'talkA', 'talkO', ''] as const;

/** The smallest gold mark in canvas pixels, so it can be seen on a phone. */
const MIN_MARK_PIXELS = 12;

interface Filtered {
  image: Phaser.GameObjects.Image;
  matrix: Phaser.Filters.ColorMatrix | null;
}

/**
 * One scene object on the canvas, in all its looks.
 * - `base`: the sprite with a colour matrix filter (the state look).
 * - `over`: a second copy with another look, shown through a soft mask.
 *   It is the centre of a Fading object, and the new colour while a restoration spreads.
 * - `outline`: flat copies behind the sprite (New outline, focus highlight).
 * - `mark`: the gold sun of a Mastered object.
 */
export class ObjectView {
  readonly def: SceneObjectDef;
  private readonly scene: Phaser.Scene;
  private readonly textureKey: string;
  private readonly markTextureKey: string;
  private readonly depth: number;
  private readonly useFilters: boolean;
  private readonly base: Filtered;
  private over: (Filtered & { mask: Phaser.Filters.Mask; shape: Phaser.GameObjects.Image }) | null =
    null;
  private outline: Phaser.GameObjects.Image[] = [];
  private mark: Phaser.GameObjects.Image | null = null;
  private glow: Phaser.GameObjects.Image | null = null;

  /** Characters only: the texture keys of the faces, and what the face does now. */
  private readonly faces: Readonly<Record<string, string>> | null;
  private shownFace: string;
  private speaking = false;
  private mood: { face: string; left: number } | null = null;
  private clock = Math.random() * CHARACTER.breath;
  private nextBlink: number = CHARACTER.blinkGapMin;
  private blinkLeft = 0;
  private breath = 0;

  private look: ObjectLook;
  private shownBase: Matrix;
  private highlighted = false;
  private outlineAlpha = 0;
  private lookTween: Phaser.Tweens.Tween | null = null;
  private outlineTween: Phaser.Tweens.Tween | null = null;
  private restoreTweens: Phaser.Tweens.Tween[] = [];
  private finishRestore: (() => void) | null = null;

  /** Last placement in canvas pixels, and canvas pixels per logical pixel. */
  private placed: Rect = { x: 0, y: 0, width: 1, height: 1 };
  private unit = 1;

  constructor(
    scene: Phaser.Scene,
    def: SceneObjectDef,
    textureKey: string,
    markTextureKey: string,
    depth: number,
    look: ObjectLook,
    faces: Readonly<Record<string, string>> | null = null,
  ) {
    this.faces = faces;
    this.shownFace = textureKey;
    this.markTextureKey = markTextureKey;
    this.scene = scene;
    this.def = def;
    this.textureKey = textureKey;
    this.depth = depth;
    this.useFilters = scene.renderer.type === Phaser.WEBGL;
    this.look = look;
    this.shownBase = look.base;
    this.base = this.makeFiltered(depth);
    this.applyBase(look.base);
    this.syncParts(0);
  }

  /** Moves the object. All values are canvas pixels. */
  place(rect: Rect, unit: number): void {
    // A breath makes the figure a little taller. The feet stay on the ground.
    const extra = rect.height * this.breath;
    this.placed = { ...rect, y: rect.y - extra, height: rect.height + extra };
    rect = this.placed;
    this.unit = unit;
    this.base.image.setPosition(rect.x, rect.y).setDisplaySize(rect.width, rect.height);
    this.over?.image.setPosition(rect.x, rect.y).setDisplaySize(rect.width, rect.height);
    this.placeOutline();
    this.placeMark();
    this.glow?.setPosition(rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  get alive(): boolean {
    return this.faces !== null;
  }

  setSpeaking(on: boolean): void {
    this.speaking = on;
  }

  react(mood: CharacterMood): void {
    this.mood = { face: mood, left: CHARACTER.mood };
  }

  /** One frame of a character: breath, blink, mouth, reaction. */
  live(delta: number): void {
    if (!this.faces) return;
    this.clock += delta;
    this.breath =
      ((1 - Math.cos((this.clock / CHARACTER.breath) * Math.PI * 2)) / 2) * CHARACTER.breathScale;
    this.nextBlink -= delta;
    if (this.nextBlink <= 0) {
      this.blinkLeft = CHARACTER.blink;
      this.nextBlink =
        CHARACTER.blinkGapMin + Math.random() * (CHARACTER.blinkGapMax - CHARACTER.blinkGapMin);
    }
    this.blinkLeft = Math.max(this.blinkLeft - delta, 0);
    if (this.mood) {
      this.mood.left -= delta;
      if (this.mood.left <= 0) this.mood = null;
    }

    let face: string | undefined;
    if (this.speaking) {
      const shape = Math.floor(this.clock / CHARACTER.mouth) % MOUTHS.length;
      face = MOUTHS[shape];
    } else if (this.mood) {
      face = this.mood.face;
    } else if (this.blinkLeft > 0) {
      face = 'blink';
    }
    this.showFace((face && this.faces[face]) || this.textureKey);
  }

  private showFace(key: string): void {
    if (key === this.shownFace) return;
    this.shownFace = key;
    this.base.image.setTexture(key);
    this.over?.image.setTexture(key);
    // The outline copies are flat: all faces have the same outline, so they keep one texture.
  }

  /** Changes the look with a fade of the colour matrix. duration 0 = at once. */
  setLook(look: ObjectLook, duration: number): void {
    this.endRestore();
    this.look = look;
    this.fadeBase(look.base, duration);
    this.syncParts(duration);
  }

  setHighlight(on: boolean, duration: number): void {
    if (this.highlighted === on) return;
    this.highlighted = on;
    this.syncOutline(duration);
  }

  /**
   * The restoration effect: a soft gold glow (it stands in for the gold letters),
   * then the new colour spreads from the centre of the object.
   */
  restore(look: ObjectLook, timing: RestoreTiming): Promise<void> {
    this.endRestore();
    const previous = this.look;
    this.look = look;

    if (timing.crossFade || !this.useFilters) {
      this.fadeBase(look.base, timing.spread);
      this.syncParts(timing.spread);
      return this.wait(timing.spread);
    }

    // The old look stays below. The new look grows on top through the blob mask.
    this.stopLookTween();
    this.applyBase(previous.base);
    this.removeOver();
    const over = this.makeOver(look.base);
    const frame = this.base.image.frame;
    const diagonal = Math.hypot(frame.realWidth, frame.realHeight);
    const full = diagonal / BLOB_SOLID_SHARE / over.shape.width;
    over.shape.setScale(0.02);
    this.syncOutline(timing.glow + timing.spread / 2, look.outline);
    this.syncMark(timing.glow + timing.spread, look.goldMark);

    return new Promise<void>((resolve) => {
      const done = (): void => {
        this.finishRestore = null;
        this.stopRestoreTweens();
        this.removeGlow();
        this.removeOver();
        this.applyBase(look.base);
        this.syncParts(0);
        resolve();
      };
      this.finishRestore = done;
      this.playGlow(timing.glow);
      this.restoreTweens.push(
        this.scene.tweens.add({
          targets: over.shape,
          scale: full,
          delay: timing.glow,
          duration: timing.spread,
          ease: EASE.spread,
          onComplete: done,
        }),
      );
    });
  }

  destroy(): void {
    this.endRestore();
    this.stopLookTween();
    this.outlineTween?.stop();
    this.removeOver();
    this.removeGlow();
    for (const image of this.outline) image.destroy();
    this.outline = [];
    if (this.mark) {
      this.scene.tweens.killTweensOf(this.mark);
      this.mark.destroy();
      this.mark = null;
    }
    this.base.image.destroy();
  }

  // ---- parts ---------------------------------------------------------------

  private makeFiltered(depth: number): Filtered {
    const image = this.scene.add.image(0, 0, this.shownFace).setOrigin(0, 0).setDepth(depth);
    let matrix: Phaser.Filters.ColorMatrix | null = null;
    if (this.useFilters) {
      image.enableFilters();
      matrix = image.filters?.internal.addColorMatrix() ?? null;
    }
    return { image, matrix };
  }

  private setMatrix(target: Filtered, matrix: Matrix): void {
    if (target.matrix) {
      const identity = isIdentity(matrix);
      target.matrix.setActive(!identity);
      if (!identity) target.matrix.colorMatrix.set([...matrix]);
    }
    // Canvas fallback: no filters, so the object stays in full colour.
  }

  private applyBase(matrix: Matrix): void {
    this.shownBase = matrix;
    this.setMatrix(this.base, matrix);
  }

  private fadeBase(to: Matrix, duration: number): void {
    this.stopLookTween();
    if (duration <= 0) {
      this.applyBase(to);
      return;
    }
    const from = this.shownBase;
    this.lookTween = this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: EASE.linear,
      onUpdate: (tween) => this.applyBase(lerpMatrix(from, to, tween.getValue() ?? 1)),
      onComplete: () => {
        this.lookTween = null;
        this.applyBase(to);
      },
    });
  }

  /** Outline, gold mark and the Fading centre follow `this.look`. */
  private syncParts(duration: number): void {
    this.syncOutline(duration);
    this.syncMark(duration);
    if (this.look.centre && this.useFilters) {
      if (!this.over) {
        const over = this.makeOver(this.look.centre);
        if (duration > 0) {
          over.image.setAlpha(0);
          this.scene.tweens.add({ targets: over.image, alpha: 1, duration, ease: EASE.linear });
        }
      } else {
        this.setMatrix(this.over, this.look.centre);
      }
      this.placeFadeShape();
    } else {
      this.removeOver();
    }
  }

  private makeOver(matrix: Matrix): NonNullable<ObjectView['over']> {
    const filtered = this.makeFiltered(this.depth + 0.001);
    const shape = this.scene.make.image({ key: FX_TEXTURE.blob }, false);
    const frame = filtered.image.frame;
    // The mask shape is in the local space of the sprite: (0, 0) = top left of its texture frame.
    shape.setPosition(frame.realWidth / 2, frame.realHeight / 2);
    const filters = filtered.image.filters;
    if (!filters) throw new Error('ObjectView: filters are not available');
    const mask = filters.internal.addMask(shape);
    const over = { ...filtered, mask, shape };
    this.over = over;
    this.setMatrix(over, matrix);
    // A sprite with only a mask and no colour change still needs the filter pass.
    over.image.setPosition(this.placed.x, this.placed.y);
    over.image.setDisplaySize(this.placed.width, this.placed.height);
    return over;
  }

  /** Fading: the centre keeps more colour. The soft mask leaves the edges to the base. */
  private placeFadeShape(): void {
    if (!this.over) return;
    const frame = this.over.image.frame;
    const share = Math.max(this.look.coreShare, 0.1) / BLOB_SOLID_SHARE;
    this.over.shape.setDisplaySize(frame.realWidth * share, frame.realHeight * share);
    // The fading mask does not move: draw it one time, not every frame.
    this.over.mask.autoUpdate = false;
    this.over.mask.needsUpdate = true;
  }

  private removeOver(): void {
    if (!this.over) return;
    this.scene.tweens.killTweensOf([this.over.image, this.over.shape]);
    this.over.image.destroy();
    this.over.shape.destroy();
    this.over = null;
  }

  private syncOutline(duration: number, wanted = this.look.outline): void {
    // The outline needs the flat tint of WebGL. The Canvas fallback has no outline.
    const target = this.useFilters && (wanted || this.highlighted) ? 1 : 0;
    if (target === 1 && this.outline.length === 0) {
      this.outline = OUTLINE_DIRECTIONS.map(() =>
        this.scene.add
          .image(0, 0, this.textureKey)
          .setOrigin(0, 0)
          .setDepth(this.depth - 0.001)
          .setAlpha(this.outlineAlpha),
      );
    }
    const colour = this.highlighted ? PALETTE.gold : PALETTE.sepiaOutline;
    for (const image of this.outline) {
      image.setTint(colour).setTintMode(Phaser.TintModes.FILL);
    }
    this.placeOutline();
    this.outlineTween?.stop();
    this.outlineTween = null;
    const apply = (alpha: number): void => {
      this.outlineAlpha = alpha;
      for (const image of this.outline) image.setAlpha(alpha).setVisible(alpha > 0);
    };
    if (duration <= 0 || this.outlineAlpha === target) {
      apply(target);
      return;
    }
    this.outlineTween = this.scene.tweens.addCounter({
      from: this.outlineAlpha,
      to: target,
      duration,
      ease: EASE.linear,
      onUpdate: (tween) => apply(tween.getValue() ?? target),
      onComplete: () => apply(target),
    });
  }

  private placeOutline(): void {
    if (this.outline.length === 0) return;
    const logical = this.highlighted
      ? Math.max(FOCUS.outlineWidth, this.look.outline ? NEW_OUTLINE_WIDTH : 0)
      : NEW_OUTLINE_WIDTH;
    // Never thinner than 1.5 canvas pixels, so the outline is still there on a phone.
    const width = Math.max(logical * this.unit, 1.5);
    this.outline.forEach((image, i) => {
      const direction = OUTLINE_DIRECTIONS[i] ?? [0, 0];
      image
        .setPosition(this.placed.x + direction[0] * width, this.placed.y + direction[1] * width)
        .setDisplaySize(this.placed.width, this.placed.height);
    });
  }

  private syncMark(duration: number, wanted = this.look.goldMark): void {
    if (wanted && !this.mark) {
      this.mark = this.scene.add
        .image(0, 0, this.markTextureKey)
        .setOrigin(1, 1)
        .setDepth(this.depth + 0.002);
      this.placeMark();
      if (duration > 0) {
        this.mark.setAlpha(0);
        this.scene.tweens.add({ targets: this.mark, alpha: 1, duration, ease: EASE.out });
      }
    } else if (!wanted && this.mark) {
      this.scene.tweens.killTweensOf(this.mark);
      this.mark.destroy();
      this.mark = null;
    }
  }

  private placeMark(): void {
    if (!this.mark) return;
    const size = Math.max(GOLD_MARK_SIZE * this.unit, MIN_MARK_PIXELS);
    const inset = Math.min(4 * this.unit, this.placed.width * 0.05);
    this.mark
      .setDisplaySize(size, size)
      .setPosition(
        this.placed.x + this.placed.width - inset,
        this.placed.y + this.placed.height - inset,
      );
  }

  // ---- restoration ----------------------------------------------------------

  private playGlow(duration: number): void {
    if (duration <= 0) return;
    const size = Math.min(Math.max(this.placed.width, this.placed.height) * 0.9, 220 * this.unit);
    const glow = this.scene.add
      .image(
        this.placed.x + this.placed.width / 2,
        this.placed.y + this.placed.height / 2,
        FX_TEXTURE.glow,
      )
      .setDepth(this.depth + 0.003)
      .setTint(PALETTE.goldGlow)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0)
      .setDisplaySize(size * 0.4, size * 0.4);
    this.glow = glow;
    // One soft rise and fall. It is small and slow: it is not a flash (art bible 12.3).
    this.restoreTweens.push(
      this.scene.tweens.add({
        targets: glow,
        alpha: 0.85,
        displayWidth: size,
        displayHeight: size,
        duration,
        ease: EASE.out,
      }),
      this.scene.tweens.add({
        targets: glow,
        alpha: 0,
        delay: duration,
        duration: MOTION.slow,
        ease: EASE.linear,
      }),
    );
  }

  private removeGlow(): void {
    if (!this.glow) return;
    const glow = this.glow;
    this.glow = null;
    this.scene.tweens.killTweensOf(glow);
    if (glow.alpha <= 0.01) {
      glow.destroy();
      return;
    }
    this.scene.tweens.add({
      targets: glow,
      alpha: 0,
      duration: MOTION.fast,
      ease: EASE.linear,
      onComplete: () => glow.destroy(),
    });
  }

  private stopRestoreTweens(): void {
    for (const tween of this.restoreTweens) tween.stop();
    this.restoreTweens = [];
  }

  /** Ends a running restoration at once, in its final look. */
  private endRestore(): void {
    this.finishRestore?.();
  }

  private stopLookTween(): void {
    this.lookTween?.stop();
    this.lookTween = null;
  }

  private wait(duration: number): Promise<void> {
    return new Promise((resolve) => {
      this.scene.time.delayedCall(Math.max(duration, 0), resolve);
    });
  }
}
