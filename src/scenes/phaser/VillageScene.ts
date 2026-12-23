import * as Phaser from 'phaser';
import { clampLevel, gradeMatrix, gradeValues, isIdentity, objectLook } from '@/scenes/colour';
import type { ObjectLook } from '@/scenes/colour';
import type { ObjectRects, ObjectStateOptions, SceneEngine } from '@/scenes/controller';
import { getSceneDef, sceneTextures, textureKey } from '@/scenes/defs';
import {
  DEFAULT_SUBJECT,
  FRAME,
  computeSceneTransform,
  hotspotRect,
  lerpTransform,
  logicalToCanvasRect,
  parallaxShift,
  sameTransform,
  smoothTowards,
} from '@/scenes/layout';
import type { SceneTransform } from '@/scenes/layout';
import {
  EASE,
  FOCUS,
  MOTION,
  PARALLAX,
  changeDuration,
  restoreTiming,
  sceneChangeTiming,
} from '@/scenes/motion';
import { PALETTE } from '@/scenes/palette';
import { ObjectView } from '@/scenes/phaser/ObjectView';
import { FX_TEXTURE, GOLD_MARK_TEXTURE, ensureFxTextures } from '@/scenes/phaser/textures';
import { LAYER_ORDER } from '@/scenes/types';
import type {
  AmbientDef,
  LayerCode,
  ObjectVisualState,
  Rect,
  SceneDef,
  SceneId,
  SceneObjectId,
  Size,
  TextureDef,
} from '@/scenes/types';
import type { MasteryState } from '@/engine/contracts';

export const VILLAGE_SCENE_KEY = 'village';

/** What the scene needs from the page. `GameCanvas` gives it through the game registry. */
export interface VillageSceneHost {
  /** Canvas pixels per CSS pixel. */
  pixelRatio: () => number;
  /** The URL of a file in `assets/`. */
  assetUrl: (path: string) => string;
  /** Rects changed: resize, scene change, safe-area change. */
  onLayout: () => void;
  /** The scene can take commands. */
  onReady: (scene: VillageScene) => void;
}

export const HOST_REGISTRY_KEY = 'villageHost';

const DEPTH = { slotStep: 10, objects: 5, scrim: 90, cover: 100 } as const;

interface StoredState {
  state: ObjectVisualState;
  fade?: number;
}

/** A sprite with a logical rect. The scene moves it when the layout or the parallax changes. */
interface Placed {
  image: Phaser.GameObjects.Image;
  rect: Rect;
  parallax: LayerCode;
}

interface AmbientItem extends Placed {
  def: AmbientDef;
  /** Dust only: 0 to 1. The mote shows when the dust amount is above this value. */
  rank: number;
  baseAlpha: number;
}

interface LayerGroup {
  layer: Phaser.GameObjects.Layer;
  grade: Phaser.Filters.ColorMatrix | null;
}

/**
 * The one Phaser scene of the game. It builds any scene definition (`src/scenes/defs`),
 * fits the 1920 × 1080 logical frame to the canvas, and draws the colour mechanic.
 * It holds no Spanish and no game rules: React tells it what to show.
 */
export class VillageScene extends Phaser.Scene implements SceneEngine {
  private host!: VillageSceneHost;
  private useFilters = false;

  // What React asked for. It stays when the scene changes.
  private readonly states = new Map<SceneObjectId, StoredState>();
  private level = 0;
  private focusMode = false;
  private reducedMotion = false;
  private safeRect: Rect | null = null;
  private highlightId: SceneObjectId | null = null;

  // What is on screen.
  private def: SceneDef | null = null;
  private shownLevel = 0;
  private levelTween: Phaser.Tweens.Tween | null = null;
  /** Scenery groups of the scene on screen. Layers that touch share one group (one filter pass). */
  private groups: LayerGroup[] = [];
  private readonly groupByLayer = new Map<LayerCode, LayerGroup>();
  private readonly objectDepth = new Map<LayerCode, number>();
  private readonly views = new Map<SceneObjectId, ObjectView>();
  private scenery: Placed[] = [];
  private ambient: AmbientItem[] = [];
  private bleedTop: Phaser.GameObjects.Rectangle | null = null;
  private bleedBottom: Phaser.GameObjects.Rectangle | null = null;
  private scrim!: Phaser.GameObjects.Rectangle;
  private scrimHole: Phaser.GameObjects.Image | null = null;
  private scrimMask: Phaser.Filters.Mask | null = null;
  private cover!: Phaser.GameObjects.Rectangle;

  // Layout.
  private cssSize: Size = { width: 0, height: 0 };
  private transform: SceneTransform = { scale: 1, offsetX: 0, offsetY: 0 };
  private transformFrom: SceneTransform | null = null;
  private transformTo: SceneTransform = { scale: 1, offsetX: 0, offsetY: 0 };
  private transformProgress = 1;
  private pointerTarget = { x: 0, y: 0 };
  private pointer = { x: 0, y: 0 };
  private ambientSpeed = 1;
  private layoutDirty = true;

  // Scene changes run one after the other. A newer request replaces older ones that wait.
  private sceneChain: Promise<void> = Promise.resolve();
  private sceneRequest = 0;

  constructor() {
    super(VILLAGE_SCENE_KEY);
  }

  create(): void {
    this.host = this.registry.get(HOST_REGISTRY_KEY) as VillageSceneHost;
    this.useFilters = this.renderer.type === Phaser.WEBGL;
    ensureFxTextures(this);

    this.scrim = this.add
      .rectangle(0, 0, 8, 8, PALETTE.night)
      .setOrigin(0, 0)
      .setDepth(DEPTH.scrim)
      .setAlpha(0)
      .setVisible(false);
    if (this.useFilters) {
      // The scrim has a soft hole over the task object or the speaker.
      this.scrimHole = this.make.image({ key: FX_TEXTURE.glow }, false);
      this.scrim.enableFilters();
      this.scrimMask = this.scrim.filters?.internal.addMask(this.scrimHole, true) ?? null;
      this.scrimMask?.setActive(false);
    }
    this.cover = this.add
      .rectangle(0, 0, 8, 8, PALETTE.sepia200)
      .setOrigin(0, 0)
      .setDepth(DEPTH.cover);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
    this.onResize();
    this.host.onReady(this);
  }

  // ---- commands (SceneEngine) ---------------------------------------------------

  setScene(sceneId: SceneId): Promise<void> {
    const def = getSceneDef(sceneId);
    if (!def) return Promise.reject(new Error(`Unknown scene id: "${sceneId}"`));
    this.sceneRequest += 1;
    const request = this.sceneRequest;
    const run = async (): Promise<void> => {
      if (request !== this.sceneRequest || this.def?.id === def.id) return;
      await this.changeScene(def);
    };
    this.sceneChain = this.sceneChain.then(run, run);
    return this.sceneChain;
  }

  setObjectState(
    objectId: SceneObjectId,
    state: ObjectVisualState,
    options?: ObjectStateOptions,
  ): void {
    this.states.set(objectId, { state, fade: options?.fade });
    this.views.get(objectId)?.setLook(this.lookFor(objectId), changeDuration(this.reducedMotion));
  }

  setObjectStates(states: Readonly<Record<SceneObjectId, ObjectVisualState>>): void {
    for (const [objectId, state] of Object.entries(states)) this.setObjectState(objectId, state);
  }

  restoreObject(objectId: SceneObjectId, toState: MasteryState = 'learning'): Promise<void> {
    this.states.set(objectId, { state: toState });
    const view = this.views.get(objectId);
    if (!view) return Promise.resolve();
    return view.restore(this.lookFor(objectId), restoreTiming(this.reducedMotion));
  }

  setVillageColour(level: number): void {
    this.level = clampLevel(level);
    this.levelTween?.stop();
    this.levelTween = null;
    if (!this.def) {
      this.applyLevel(this.level);
      return;
    }
    this.levelTween = this.tweens.addCounter({
      from: this.shownLevel,
      to: this.level,
      duration: changeDuration(this.reducedMotion),
      ease: EASE.linear,
      onUpdate: (tween) => this.applyLevel(tween.getValue() ?? this.level),
      onComplete: () => {
        this.levelTween = null;
        this.applyLevel(this.level);
      },
    });
  }

  setFocusMode(on: boolean): void {
    if (this.focusMode === on) return;
    this.focusMode = on;
    this.applyCalm();
    this.tweens.killTweensOf(this.scrim);
    if (on) this.scrim.setVisible(true);
    this.tweens.add({
      targets: this.scrim,
      alpha: on ? FOCUS.scrimAlpha : 0,
      duration: this.reducedMotion ? MOTION.fade : MOTION.slow,
      ease: EASE.linear,
      onComplete: () => this.scrim.setVisible(this.focusMode),
    });
    this.placeScrimHole();
  }

  setReducedMotion(on: boolean): void {
    if (this.reducedMotion === on) return;
    this.reducedMotion = on;
    this.applyCalm();
  }

  setSafeRect(rect: Rect | null): void {
    this.safeRect = rect;
    this.retarget(false);
  }

  highlightObject(objectId: SceneObjectId | null): void {
    if (this.highlightId === objectId) return;
    const previous = this.highlightId;
    this.highlightId = objectId;
    const duration = this.reducedMotion ? MOTION.fade : MOTION.base;
    for (const id of [previous, objectId]) {
      if (id === null) continue;
      const view = this.views.get(id);
      if (!view) continue;
      view.setHighlight(id === objectId, duration);
      // A speaking character shows full colour.
      if (view.def.kind === 'character') view.setLook(this.lookFor(id), duration);
    }
    this.placeScrimHole();
  }

  getObjectRects(): ObjectRects {
    const rects: ObjectRects = {};
    if (!this.def) return rects;
    for (const object of this.def.objects) {
      if (object.tappable === false) continue;
      // The target layout, with no parallax: hotspots do not move with the pointer.
      rects[object.id] = hotspotRect(
        logicalToCanvasRect(object.rect, this.transformTo),
        this.cssSize,
      );
    }
    return rects;
  }

  getSceneId(): SceneId | null {
    return this.def?.id ?? null;
  }

  /** Pointer position for the parallax: −1 to 1 on each axis. Not a controller command. */
  setPointer(x: number, y: number): void {
    this.pointerTarget = { x, y };
  }

  // ---- frame loop -----------------------------------------------------------------

  override update(_time: number, delta: number): void {
    if (this.transformFrom) {
      this.transformProgress = Math.min(this.transformProgress + delta / MOTION.slow, 1);
      const t = Phaser.Math.Easing.Sine.InOut(this.transformProgress);
      this.transform = lerpTransform(this.transformFrom, this.transformTo, t);
      if (this.transformProgress >= 1) {
        this.transformFrom = null;
        this.transform = this.transformTo;
      }
      this.layoutDirty = true;
    }

    const still = this.reducedMotion || this.focusMode;
    const targetX = still ? 0 : this.pointerTarget.x;
    const targetY = still ? 0 : this.pointerTarget.y;
    if (this.pointer.x !== targetX || this.pointer.y !== targetY) {
      const smoothing = this.reducedMotion ? 0 : PARALLAX.smoothing;
      this.pointer = {
        x: smoothTowards(this.pointer.x, targetX, delta, smoothing),
        y: smoothTowards(this.pointer.y, targetY, delta, smoothing),
      };
      this.layoutDirty = true;
    }

    if (this.layoutDirty) {
      this.layoutDirty = false;
      this.placeAll();
    } else if (this.ambientSpeed > 0 && this.ambient.length > 0) {
      this.moveAmbient(delta);
    }
  }

  // ---- scene change -----------------------------------------------------------------

  private async changeScene(def: SceneDef): Promise<void> {
    const timing = sceneChangeTiming(this.reducedMotion);
    if (this.def) await this.fadeCover(1, timing.out);
    this.teardown();
    await this.loadTextures([...sceneTextures(def), GOLD_MARK_TEXTURE]);
    this.build(def);
    this.retarget(true);
    this.placeAll();
    this.host.onLayout();
    await this.fadeCover(0, timing.in);
  }

  private fadeCover(alpha: number, duration: number): Promise<void> {
    this.tweens.killTweensOf(this.cover);
    this.cover.setVisible(true);
    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.cover,
        alpha,
        duration,
        ease: EASE.linear,
        onComplete: () => {
          this.cover.setVisible(alpha > 0);
          resolve();
        },
      });
    });
  }

  private loadTextures(textures: readonly TextureDef[]): Promise<void> {
    const missing = textures.filter((texture) => !this.textures.exists(textureKey(texture)));
    if (missing.length === 0) return Promise.resolve();
    return new Promise((resolve) => {
      for (const texture of missing) {
        this.load.svg(textureKey(texture), this.host.assetUrl(texture.path), {
          scale: texture.rasterScale ?? 1,
        });
      }
      // A file that fails is not fatal: the object shows a plain shape and play continues.
      this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
      this.load.start();
    });
  }

  private keyFor(texture: TextureDef): string {
    const key = textureKey(texture);
    return this.textures.exists(key) ? key : FX_TEXTURE.missing;
  }

  private teardown(): void {
    for (const view of this.views.values()) view.destroy();
    this.views.clear();
    for (const item of [...this.scenery, ...this.ambient]) item.image.destroy();
    this.scenery = [];
    this.ambient = [];
    this.bleedTop?.destroy();
    this.bleedBottom?.destroy();
    this.bleedTop = null;
    this.bleedBottom = null;
    for (const group of this.groups) group.layer.destroy();
    this.groups = [];
    this.groupByLayer.clear();
    this.objectDepth.clear();
    this.def = null;
  }

  private build(def: SceneDef): void {
    this.def = def;
    this.levelTween?.stop();
    this.levelTween = null;

    this.buildGroups(def);
    const sky = this.groupOf('sky').layer;
    this.bleedTop = this.add.rectangle(0, 0, 8, 8, def.bleed.top).setOrigin(0, 0);
    this.bleedBottom = this.add.rectangle(0, 0, 8, 8, def.bleed.bottom).setOrigin(0, 0);
    sky.add([this.bleedTop, this.bleedBottom]);

    for (const sprite of def.scenery) {
      const image = this.add
        .image(0, 0, this.keyFor(sprite.texture))
        .setOrigin(0, 0)
        .setAlpha(sprite.alpha ?? 1);
      this.groupOf(sprite.layer).layer.add(image);
      this.scenery.push({ image, rect: sprite.rect, parallax: sprite.parallaxAs ?? sprite.layer });
    }

    for (const ambient of def.ambient ?? []) this.buildAmbient(ambient);

    const markKey = this.keyFor(GOLD_MARK_TEXTURE);
    def.objects.forEach((object, index) => {
      const depth = (this.objectDepth.get(object.layer) ?? DEPTH.objects) + index * 0.01;
      const view = new ObjectView(
        this,
        object,
        this.keyFor(object.texture),
        markKey,
        depth,
        this.lookFor(object.id, def),
      );
      if (object.id === this.highlightId) view.setHighlight(true, 0);
      this.views.set(object.id, view);
    });

    this.applyLevel(this.level);
    this.applyCalm();
  }

  private buildAmbient(def: AmbientDef): void {
    const group = this.groupOf(def.layer).layer;
    const random = new Phaser.Math.RandomDataGenerator([`${def.kind}:${def.area.x}:${def.area.y}`]);
    for (let i = 0; i < def.count; i += 1) {
      const isDust = def.kind === 'dust';
      const size = isDust ? random.realInRange(3, 7) : 0;
      const width = isDust ? size : (def.size?.width ?? 64);
      const height = isDust ? size : (def.size?.height ?? 64);
      const baseAlpha = (def.alpha ?? 1) * (isDust ? random.realInRange(0.4, 1) : 1);
      const image = this.add
        .image(0, 0, isDust || !def.texture ? FX_TEXTURE.dust : this.keyFor(def.texture))
        .setOrigin(0, 0)
        .setAlpha(baseAlpha);
      if (isDust) image.setTint(PALETTE.sunPale).setTintMode(Phaser.TintModes.FILL);
      group.add(image);
      this.ambient.push({
        def,
        image,
        baseAlpha,
        rank: def.count > 1 ? i / (def.count - 1) : 0,
        parallax: def.parallaxAs ?? def.layer,
        rect: {
          x: def.area.x + random.frac() * Math.max(def.area.width - width, 0),
          y: def.area.y + random.frac() * Math.max(def.area.height - height, 0),
          width,
          height,
        },
      });
    }
  }

  /**
   * Draw order: scenery of a layer, then the objects of that layer, then the next layer.
   * Each scenery group is one Phaser Layer with one colour filter (one full-screen pass).
   * Layers with no objects between them share a group, so a scene needs 2 or 3 passes, not 5.
   */
  private buildGroups(def: SceneDef): void {
    let slot = 0;
    let open: LayerGroup | null = null;
    const newGroup = (graded: boolean): LayerGroup => {
      const layer = this.add.layer().setDepth(slot * DEPTH.slotStep);
      let grade: Phaser.Filters.ColorMatrix | null = null;
      if (graded && this.useFilters) {
        layer.enableFilters();
        grade = layer.filters?.internal.addColorMatrix() ?? null;
      }
      const group = { layer, grade };
      this.groups.push(group);
      return group;
    };
    for (const code of LAYER_ORDER) {
      if (code === 'fx') {
        // The effects layer is light and dust. It is on top and it is not graded.
        if (open) slot += 1;
        this.groupByLayer.set(code, newGroup(false));
        continue;
      }
      open ??= newGroup(true);
      this.groupByLayer.set(code, open);
      if (def.objects.some((object) => object.layer === code)) {
        this.objectDepth.set(code, slot * DEPTH.slotStep + DEPTH.objects);
        slot += 1;
        open = null;
      }
    }
  }

  private groupOf(code: LayerCode): LayerGroup {
    const group = this.groupByLayer.get(code);
    if (!group) throw new Error(`VillageScene: no layer "${code}"`);
    return group;
  }

  // ---- looks ---------------------------------------------------------------------------

  private lookFor(objectId: SceneObjectId, def: SceneDef | null = this.def): ObjectLook {
    const object = def?.objects.find((candidate) => candidate.id === objectId);
    const stored = this.states.get(objectId);
    return objectLook(stored?.state ?? 'unmet', {
      kind: object?.kind ?? 'prop',
      level: this.shownLevel,
      fade: stored?.fade,
      highlighted: objectId === this.highlightId,
    });
  }

  /** Draws the village colour level: layer grades, unmet objects, the amount of dust. */
  private applyLevel(level: number): void {
    this.shownLevel = level;
    const matrix = gradeMatrix(level);
    const identity = isIdentity(matrix);
    for (const group of this.groups) {
      if (!group.grade) continue;
      // An empty group needs no pass. Full colour needs no pass.
      const active = !identity && group.layer.list.length > 0;
      group.grade.setActive(active);
      if (active) group.grade.colorMatrix.set([...matrix]);
    }
    if (this.def) {
      for (const object of this.def.objects) {
        const state = this.states.get(object.id)?.state ?? 'unmet';
        if (object.kind === 'nameable' && state !== 'unmet') continue;
        this.views.get(object.id)?.setLook(this.lookFor(object.id), 0);
      }
    }
    this.showAmbient();
  }

  /** Focus mode and reduced motion make the world calm (art bible 8.4 and 12.4). */
  private applyCalm(): void {
    this.ambientSpeed = this.reducedMotion ? 0 : this.focusMode ? FOCUS.ambientSpeed : 1;
    this.showAmbient();
  }

  private showAmbient(): void {
    const dust = gradeValues(this.shownLevel).dust * (this.focusMode ? FOCUS.particleShare : 1);
    for (const item of this.ambient) {
      if (item.def.kind !== 'dust') continue;
      // Reduced motion: no particles.
      item.image.setVisible(!this.reducedMotion && item.rank <= dust);
    }
  }

  // ---- layout ---------------------------------------------------------------------------

  private onResize(): void {
    const ratio = this.host.pixelRatio();
    this.cssSize = { width: this.scale.width / ratio, height: this.scale.height / ratio };
    this.retarget(true);
    this.host.onLayout();
  }

  /** Works out the new fit. `snap` = jump there (resize, scene change). If not: a soft move. */
  private retarget(snap: boolean): void {
    const target = computeSceneTransform(
      this.cssSize,
      this.safeRect,
      this.def?.subject ?? DEFAULT_SUBJECT,
    );
    const changed = !sameTransform(target, this.transformTo);
    this.transformTo = target;
    if (snap || this.reducedMotion || !this.def) {
      this.transform = target;
      this.transformFrom = null;
    } else if (changed) {
      this.transformFrom = this.transform;
      this.transformProgress = 0;
    }
    this.layoutDirty = true;
    if (changed && !snap) this.host.onLayout();
  }

  /** A logical rect in canvas pixels, with the parallax of its layer. */
  private toCanvas(rect: Rect, parallax: LayerCode): Rect {
    const ratio = this.host.pixelRatio();
    const shift = parallaxShift(parallax, this.pointer);
    const css = logicalToCanvasRect(
      { x: rect.x + shift.x, y: rect.y + shift.y, width: rect.width, height: rect.height },
      this.transform,
    );
    return {
      x: css.x * ratio,
      y: css.y * ratio,
      width: css.width * ratio,
      height: css.height * ratio,
    };
  }

  private placeAll(): void {
    const { width, height } = this.scale;
    const ratio = this.host.pixelRatio();
    const unit = this.transform.scale * ratio;
    this.cover.setSize(width, height);
    this.scrim.setSize(width, height);

    if (this.bleedTop && this.bleedBottom) {
      const centre = this.transform.offsetY + (FRAME.height / 2) * this.transform.scale;
      const middle = Phaser.Math.Clamp(centre * ratio, 0, height);
      this.bleedTop.setSize(width, middle);
      this.bleedBottom.setPosition(0, middle).setSize(width, height - middle);
    }
    for (const sprite of this.scenery) this.placeImage(sprite);
    for (const item of this.ambient) this.placeImage(item);
    for (const view of this.views.values()) {
      view.place(this.toCanvas(view.def.rect, view.def.parallaxAs ?? view.def.layer), unit);
    }
    this.placeScrimHole();
  }

  private placeImage(item: Placed): void {
    const rect = this.toCanvas(item.rect, item.parallax);
    item.image.setPosition(rect.x, rect.y).setDisplaySize(rect.width, rect.height);
  }

  private moveAmbient(delta: number): void {
    const seconds = (delta / 1000) * this.ambientSpeed;
    for (const item of this.ambient) {
      const { area, velocity } = item.def;
      let x = item.rect.x + velocity.x * seconds;
      let y = item.rect.y + velocity.y * seconds;
      // Leave on one side, come back on the other side.
      if (x > area.x + area.width) x = area.x - item.rect.width;
      if (x < area.x - item.rect.width) x = area.x + area.width;
      if (y > area.y + area.height) y = area.y - item.rect.height;
      if (y < area.y - item.rect.height) y = area.y + area.height;
      item.rect = { ...item.rect, x, y };
      if (item.image.visible) this.placeImage(item);
    }
  }

  /** The soft hole in the focus scrim, over the highlighted object. */
  private placeScrimHole(): void {
    if (!this.scrimHole || !this.scrimMask) return;
    const view = this.highlightId === null ? undefined : this.views.get(this.highlightId);
    if (!view || !this.focusMode) {
      this.scrimMask.setActive(false);
      return;
    }
    const rect = this.toCanvas(view.def.rect, view.def.parallaxAs ?? view.def.layer);
    const size = Math.max(rect.width, rect.height) * 2.2;
    this.scrimHole
      .setPosition(rect.x + rect.width / 2, rect.y + rect.height / 2)
      .setDisplaySize(size, size);
    this.scrimMask.setActive(true);
  }
}
