import * as Phaser from 'phaser';
import { clampLevel, gradeMatrix, gradeValues, isIdentity, objectLook } from '@/scenes/colour';
import type { ObjectLook } from '@/scenes/colour';
import type { ObjectRects, ObjectStateOptions, SceneEngine, WorldMode } from '@/scenes/controller';
import { getSceneDef, sceneTextures, textureKey } from '@/scenes/defs';
import {
  DEFAULT_SUBJECT,
  FRAME,
  OVERSCAN,
  computeSceneTransform,
  hotspotRect,
  lerpTransform,
  logicalToCanvasRect,
  panTransform,
  parallaxShift,
  sameTransform,
  smoothTowards,
} from '@/scenes/layout';
import type { SceneTransform } from '@/scenes/layout';
import {
  CAMERA_DRIFT,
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
import {
  FX_TEXTURE,
  GOLD_MARK_TEXTURE,
  LIGHT_RECT,
  ensureFxTextures,
  floorTexture,
  lightTexture,
  tintedTexture,
} from '@/scenes/phaser/textures';
import { SCENE_SPOTS, spotId } from '@/scenes/defs/spots';
import { applyWorld } from '@/scenes/world/applyWorld';
import type { WorldMoment } from '@/scenes/world/clock';
import { LAYER_ORDER, PLAYER_OBJECT } from '@/scenes/types';
import type {
  AmbientDef,
  CharacterMood,
  LayerCode,
  ObjectVisualState,
  PlayerSprite,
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
  /** The hour and the season of the player. */
  moment: () => WorldMoment;
}

export const HOST_REGISTRY_KEY = 'villageHost';

/** The lower share of the painting that goes over into the plain floor. */
const FLOOR_BLEND = 0.12;
/** The plain floor covers this many pixels of the edge of the painting. */
const FLOOR_OVERLAP = 3;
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
  /** Seconds since the start of its loop, and the length of the loop. */
  age: number;
  life: number;
}

interface LayerGroup {
  layer: Phaser.GameObjects.Layer;
  grade: Phaser.Filters.ColorMatrix | null;
}

interface AmbientShape {
  key: string | null;
  width: number;
  height: number;
  alpha: number;
  tint: number | null;
  /** True = it adds light. */
  light: boolean;
  /** Seconds for one loop. */
  life: number;
}

/** Size, colour and speed of one ambient thing. */
function ambientShape(def: AmbientDef, random: Phaser.Math.RandomDataGenerator): AmbientShape {
  const alpha = def.alpha ?? 1;
  const colour = def.colours?.length ? random.pick([...def.colours]) : PALETTE.sunPale;
  const square = (size: number): { width: number; height: number } => ({
    width: size,
    height: size,
  });
  const base = { tint: colour, light: false, alpha };
  switch (def.kind) {
    case 'drift':
      return {
        ...base,
        key: null,
        tint: null,
        width: def.size?.width ?? 64,
        height: def.size?.height ?? 64,
        life: 1,
      };
    case 'dust':
      return {
        ...base,
        ...square(random.realInRange(3, 7)),
        key: FX_TEXTURE.dust,
        alpha: alpha * random.realInRange(0.4, 1),
        life: 1,
      };
    case 'glow':
      return {
        ...base,
        key: FX_TEXTURE.glow,
        width: def.area.width,
        height: def.area.height,
        light: true,
        life: random.realInRange(4, 6),
      };
    case 'bulb':
      return {
        ...base,
        tint: null,
        key: FX_TEXTURE.bulb,
        width: def.area.width,
        height: def.area.height,
        life: random.realInRange(4, 7),
      };
    case 'snow':
      return {
        ...base,
        ...square(random.realInRange(5, 14)),
        key: FX_TEXTURE.dust,
        life: random.realInRange(7, 12),
      };
    case 'twinkle':
      return {
        ...base,
        ...square(random.realInRange(10, 24)),
        key: FX_TEXTURE.star,
        light: true,
        life: random.realInRange(4, 9),
      };
    case 'petals':
      return {
        ...base,
        ...square(random.realInRange(9, 17)),
        key: FX_TEXTURE.petal,
        life: random.realInRange(6, 10),
      };
    case 'steam':
      return { ...base, ...square(random.realInRange(26, 60)), key: FX_TEXTURE.glow, life: 8 };
    case 'bloom':
      return {
        ...base,
        ...square(random.realInRange(150, 280)),
        key: FX_TEXTURE.bloom,
        light: true,
        life: def.count * 2.4,
      };
  }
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
  private player: PlayerSprite | null = null;
  private extras: readonly SceneObjectId[] = [];
  private pan: number | null = null;
  private worldMode: WorldMode = 'clock';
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
  private floorShade: Phaser.GameObjects.Image | null = null;
  /** The end of the painted floor goes over into its mean colour. */
  private floorBlend: Phaser.GameObjects.Image | null = null;
  private floorRest: Phaser.GameObjects.Rectangle | null = null;
  /** The light of the hour, over the painting and the people, under the lamps. */
  private light: Phaser.GameObjects.Image | null = null;
  private wires: Phaser.GameObjects.Graphics | null = null;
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
  private driftClock = 0;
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
    // Phaser tests the canvas for "multiply" too late, so it never uses it. Every browser has it.
    if (this.renderer instanceof Phaser.Renderer.Canvas.CanvasRenderer)
      this.renderer.blendModes[Phaser.BlendModes.MULTIPLY] = 'multiply';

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

  setPan(position: number | null): void {
    if (this.pan === position) return;
    // A drag follows the finger. The start and the end are soft moves.
    const drag = this.pan !== null && position !== null;
    this.pan = position;
    this.retarget(drag);
    if (drag) this.host.onLayout();
  }

  setWorldMode(mode: WorldMode): void {
    this.worldMode = mode;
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

  setSpeaking(objectId: SceneObjectId | null): void {
    for (const [id, view] of this.views) view.setSpeaking(id === objectId);
  }

  setPlayer(sprite: PlayerSprite | null): void {
    if (sprite?.key === this.player?.key) return;
    this.player = sprite;
    const run = () => this.placePlayer();
    this.sceneChain = this.sceneChain.then(run, run);
  }

  setExtras(ids: readonly SceneObjectId[]): void {
    if (ids.join() === this.extras.join()) return;
    this.extras = ids;
    const run = () => this.placeExtras();
    this.sceneChain = this.sceneChain.then(run, run);
  }

  react(objectId: SceneObjectId, mood: CharacterMood): void {
    this.views.get(objectId)?.react(mood);
  }

  getObjectRects(): ObjectRects {
    const rects: ObjectRects = {};
    if (!this.def) return rects;
    const extras = (this.def.extras ?? []).filter((extra) => this.views.has(extra.id));
    for (const object of [...this.def.objects, ...extras]) {
      if (object.tappable === false) continue;
      rects[object.id] = this.hotspotOf(object.rect);
    }
    for (const spot of SCENE_SPOTS[this.def.id] ?? [])
      rects[spotId(spot.word)] = this.hotspotOf(spot.rect, false);
    if (this.def.player && this.views.has(PLAYER_OBJECT)) {
      rects[PLAYER_OBJECT] = this.hotspotOf(this.def.player);
    }
    return rects;
  }

  private hotspotOf(rect: Rect, inside = this.pan === null): Rect {
    // The target layout, with no parallax: hotspots do not move with the pointer.
    const place = logicalToCanvasRect(rect, this.transformTo);
    // A painted thing, or any thing while the player looks around, can be outside the screen.
    const room = inside ? this.cssSize : { width: 0, height: 0 };
    return hotspotRect(place, room);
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
    // The camera breathes a little when nobody reads or types (art bible 8.1).
    if (!still) this.driftClock += delta;
    const turn = (this.driftClock / CAMERA_DRIFT.period) * Math.PI * 2;
    const targetX = still ? 0 : this.pointerTarget.x + Math.sin(turn) * CAMERA_DRIFT.share;
    const targetY = still ? 0 : this.pointerTarget.y;
    if (this.pointer.x !== targetX || this.pointer.y !== targetY) {
      const smoothing = this.reducedMotion ? 0 : PARALLAX.smoothing;
      this.pointer = {
        x: smoothTowards(this.pointer.x, targetX, delta, smoothing),
        y: smoothTowards(this.pointer.y, targetY, delta, smoothing),
      };
      this.layoutDirty = true;
    }

    for (const view of this.views.values()) if (view.alive) view.live(delta);
    if (this.ambientSpeed > 0 && this.ambient.length > 0) this.moveAmbient(delta);
    if (this.layoutDirty) {
      this.layoutDirty = false;
      this.placeAll();
    } else {
      for (const view of this.views.values()) if (view.alive) this.placeView(view);
    }
  }

  // ---- scene change -----------------------------------------------------------------

  private async changeScene(painted: SceneDef): Promise<void> {
    const story = this.worldMode === 'story';
    const def =
      this.worldMode === 'painted'
        ? painted
        : applyWorld(painted, { ...this.host.moment(), story });
    const timing = sceneChangeTiming(this.reducedMotion);
    if (this.def) await this.fadeCover(1, timing.out);
    this.teardown();
    await this.loadTextures([...sceneTextures(def), GOLD_MARK_TEXTURE]);
    this.build(def);
    await this.placePlayer();
    await this.placeExtras();
    this.retarget(true);
    this.placeAll();
    this.host.onLayout();
    await this.fadeCover(0, timing.in);
  }

  /** Puts the player in the scene, or changes the look, or takes the player away. */
  private async placePlayer(): Promise<void> {
    const { def, player } = this;
    if (def?.player && player) {
      const paths = [...player.behind, ...Object.values(player.faces), ...player.front];
      await this.loadTextures(paths.map((path) => ({ path })));
    }
    this.views.get(PLAYER_OBJECT)?.destroy();
    this.views.delete(PLAYER_OBJECT);
    // A newer look or scene can come while the images load: it has its own turn after this one.
    if (def?.player && player && def === this.def && player === this.player) {
      const keys = Object.fromEntries(
        Object.entries(player.faces).map(([id, face]) => [id, this.paintPlayer(player, id, face)]),
      );
      const depth = this.objectDepth.get('char') ?? this.objectDepth.get('mid') ?? DEPTH.objects;
      const rest = keys.rest ?? FX_TEXTURE.missing;
      const view = new ObjectView(
        this,
        {
          id: PLAYER_OBJECT,
          kind: 'character',
          layer: 'char',
          texture: { path: rest },
          rect: def.player,
        },
        rest,
        this.keyFor(GOLD_MARK_TEXTURE),
        // In front of the things of the layer.
        depth + 0.9,
        // The player always has full colour: the player brings the colour back.
        objectLook('unmet', { kind: 'character', level: 1 }),
        keys,
      );
      this.views.set(PLAYER_OBJECT, view);
    }
    this.placeAll();
    this.host.onLayout();
  }

  /** Shows the extra things that the game asks for, and takes the others away. */
  private async placeExtras(): Promise<void> {
    const { def, extras } = this;
    if (!def?.extras) return;
    const wanted = def.extras.filter((extra) => extras.includes(extra.id));
    await this.loadTextures(wanted.map((extra) => extra.texture));
    if (def !== this.def || extras !== this.extras) return;
    def.extras.forEach((extra, index) => {
      const shown = this.views.has(extra.id);
      if (!wanted.includes(extra)) {
        this.views.get(extra.id)?.destroy();
        this.views.delete(extra.id);
      } else if (!shown) {
        // In front of the things of the layer, behind the player. A reward has full colour.
        const depth = (this.objectDepth.get(extra.layer) ?? DEPTH.objects) + 0.5 + index * 0.01;
        const look = objectLook('unmet', { kind: extra.kind, level: 1 });
        const mark = this.keyFor(GOLD_MARK_TEXTURE);
        const view = new ObjectView(
          this,
          extra,
          this.keyFor(extra.texture),
          mark,
          depth,
          look,
          null,
        );
        this.views.set(extra.id, view);
      }
    });
    this.placeAll();
    this.host.onLayout();
  }

  /** One texture from the layers of the player, with one face. Returns its key. */
  private paintPlayer(player: PlayerSprite, id: string, face: string): string {
    const key = `player:${id}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    const images = [...player.behind, face, ...player.front]
      .map((path) => textureKey({ path }))
      .filter((layer) => this.textures.exists(layer))
      .map((layer) => this.textures.get(layer).getSourceImage() as HTMLImageElement);
    const first = images[0];
    const canvas = first && this.textures.createCanvas(key, first.width, first.height);
    if (!canvas) return FX_TEXTURE.missing;
    for (const image of images) canvas.context.drawImage(image, 0, 0);
    canvas.refresh();
    return key;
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
        const url = this.host.assetUrl(texture.path);
        // Painted images have their size in the file. Drawings (SVG) get a size here.
        if (texture.path.endsWith('.svg')) {
          this.load.svg(textureKey(texture), url, { scale: texture.rasterScale ?? 1 });
        } else {
          this.load.image(textureKey(texture), url);
        }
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
    this.floorShade?.destroy();
    this.floorBlend?.destroy();
    this.floorRest?.destroy();
    this.light?.destroy();
    this.light = null;
    this.wires?.destroy();
    this.wires = null;
    this.bleedTop = null;
    this.bleedBottom = null;
    this.floorShade = null;
    this.floorBlend = null;
    this.floorRest = null;
    for (const group of this.groups) group.layer.destroy();
    this.groups = [];
    this.groupByLayer.clear();
    this.objectDepth.clear();
    this.def = null;
  }

  /** The mean colour of the lower edge of the painting, so the floor goes on with no line. */
  private floorColour(def: SceneDef): number {
    const ground = def.scenery.find((sprite) => sprite.layer === 'mid');
    const key = ground ? this.keyFor(ground.texture) : '';
    const source = ground ? this.textures.get(key).getSourceImage() : null;
    if (!source || !source.width) return def.bleed.bottom;
    const sum = [0, 0, 0];
    const samples = 24;
    for (let i = 0; i < samples; i += 1) {
      const x = Math.floor(((i + 0.5) / samples) * source.width);
      const pixel = this.textures.getPixel(x, source.height - 3, key);
      if (!pixel || pixel.alpha < 200) return def.bleed.bottom;
      sum[0] = (sum[0] ?? 0) + pixel.red;
      sum[1] = (sum[1] ?? 0) + pixel.green;
      sum[2] = (sum[2] ?? 0) + pixel.blue;
    }
    const [r = 0, g = 0, b = 0] = sum.map((value) => Math.round(value / samples));
    return (r << 16) | (g << 8) | b;
  }

  private build(def: SceneDef): void {
    this.def = def;
    this.levelTween?.stop();
    this.levelTween = null;

    this.buildGroups(def);
    const sky = this.groupOf('sky').layer;
    this.bleedTop = this.add.rectangle(0, 0, 8, 8, def.bleed.top).setOrigin(0, 0);
    const floor = this.floorColour(def);
    this.bleedBottom = this.add.rectangle(0, 0, 8, 8, floor).setOrigin(0, 0);
    sky.add([this.bleedTop, this.bleedBottom]);
    // On top of the painted floor, so that no row of the sky shows at its edge.
    this.floorBlend = this.add.image(0, 0, floorTexture(this, floor)).setOrigin(0, 0);
    this.floorRest = this.add.rectangle(0, 0, 8, 8, floor).setOrigin(0, 0);
    this.floorShade = this.add.image(0, 0, FX_TEXTURE.shade).setOrigin(0, 0);
    const floorParts = [this.floorBlend, this.floorRest, this.floorShade];
    for (const part of floorParts) part.setDepth(LAYER_ORDER.indexOf('mid') * 2 + 1.5);
    this.groupOf('mid').layer.add(floorParts);

    for (const sprite of def.scenery) {
      const image = this.add
        .image(0, 0, this.keyFor(sprite.texture))
        .setOrigin(0, 0)
        .setAlpha(sprite.alpha ?? 1);
      // Layers can share a group: the depth keeps their order in it.
      image.setDepth(LAYER_ORDER.indexOf(sprite.layer) * 2 + 1);
      this.groupOf(sprite.layer).layer.add(image);
      this.scenery.push({ image, rect: sprite.rect, parallax: sprite.parallaxAs ?? sprite.layer });
    }

    this.buildWorld(def);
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
        object.faces
          ? Object.fromEntries(
              Object.entries(object.faces).map(([id, face]) => [id, this.keyFor(face)]),
            )
          : null,
      );
      if (object.id === this.highlightId) view.setHighlight(true, 0);
      this.views.set(object.id, view);
    });

    this.applyLevel(this.level);
    this.applyCalm();
  }

  /** What the clock and the calendar add: the light of the hour, and the wires of the lights. */
  private buildWorld(def: SceneDef): void {
    const top = this.groupOf('fx').layer;
    if (def.light) {
      this.light = this.add
        .image(0, 0, lightTexture(this, def.light))
        .setOrigin(0, 0)
        .setBlendMode(Phaser.BlendModes.MULTIPLY)
        // Over the people, and under every lamp and every flake.
        .setDepth(top.depth - 1);
    }
    if (def.wires?.length) {
      this.wires = this.add.graphics().setDepth(LAYER_ORDER.indexOf('fx') * 2 + 1.5);
      this.wires.lineStyle(3, PALETTE.iron, 0.75);
      for (const wire of def.wires) {
        this.wires.beginPath();
        wire.forEach(({ x, y }, i) =>
          i === 0 ? this.wires?.moveTo(x, y) : this.wires?.lineTo(x, y),
        );
        this.wires.strokePath();
      }
      top.add(this.wires);
    }
  }

  /** In a faded village the light is weaker, so that the returned colour stays easy to see. */
  private showLight(): void {
    if (!this.light || !this.def?.light) return;
    const colour = 0.5 + 0.5 * this.shownLevel;
    this.light.setAlpha(this.def.light.alpha * colour * (this.focusMode ? 0.7 : 1));
  }

  private buildAmbient(def: AmbientDef): void {
    const group = this.groupOf(def.layer).layer;
    const random = new Phaser.Math.RandomDataGenerator([`${def.kind}:${def.area.x}:${def.area.y}`]);
    for (let i = 0; i < def.count; i += 1) {
      const shape = ambientShape(def, random);
      const key = shape.key ?? (def.texture ? this.keyFor(def.texture) : FX_TEXTURE.dust);
      // The canvas renderer has no tint: it gets a copy of the texture in the right colour.
      const tinted = shape.tint !== null && !this.useFilters;
      const image = this.add
        .image(0, 0, tinted ? tintedTexture(this, key, shape.tint ?? 0) : key)
        .setOrigin(0, 0)
        .setAlpha(shape.alpha);
      if (shape.tint !== null && !tinted)
        image.setTint(shape.tint).setTintMode(Phaser.TintModes.FILL);
      if (shape.light) image.setBlendMode(Phaser.BlendModes.ADD);
      image.setDepth(LAYER_ORDER.indexOf(def.layer) * 2 + 2);
      group.add(image);
      const { width, height } = shape;
      const whole = def.kind === 'glow' || def.kind === 'bulb';
      this.ambient.push({
        def,
        image,
        baseAlpha: shape.alpha,
        age: random.frac() * shape.life,
        life: shape.life,
        rank: def.count > 1 ? i / (def.count - 1) : 0,
        parallax: def.parallaxAs ?? def.layer,
        rect: {
          x: whole ? def.area.x : def.area.x + random.frac() * Math.max(def.area.width - width, 0),
          y: whole
            ? def.area.y
            : def.area.y + random.frac() * Math.max(def.area.height - height, 0),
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
    this.showLight();
    const dust = gradeValues(this.shownLevel).dust * (this.focusMode ? FOCUS.particleShare : 1);
    for (const item of this.ambient) {
      const { kind } = item.def;
      if (kind === 'drift') continue;
      if (kind === 'glow' || kind === 'twinkle' || kind === 'bulb') {
        // Still light in reduced motion. The colour of the light comes back with the village.
        if (this.reducedMotion) item.image.setAlpha(item.baseAlpha);
        continue;
      }
      // Reduced motion: no particles. Focus mode: fewer.
      const share = kind === 'dust' ? dust : this.focusMode ? FOCUS.particleShare : 1;
      item.image.setVisible(!this.reducedMotion && item.rank <= share);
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
    const pan = this.pan === null ? null : panTransform(this.cssSize, this.pan, this.def?.subject);
    const target =
      pan ??
      computeSceneTransform(this.cssSize, this.safeRect, this.def?.subject ?? DEFAULT_SUBJECT);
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
      // Below the painting, the floor goes into shadow.
      const edge = this.transform.offsetY + (FRAME.height + OVERSCAN.y) * this.transform.scale;
      const start = Math.floor(edge * ratio) - FLOOR_OVERLAP;
      const rest = height - start;
      const blend = Math.ceil(FRAME.height * FLOOR_BLEND * unit);
      const visible = rest > FLOOR_OVERLAP + 1;
      this.floorBlend?.setVisible(visible);
      this.floorRest?.setVisible(visible);
      this.floorShade?.setVisible(visible);
      if (visible) {
        this.floorBlend?.setPosition(0, start - blend).setDisplaySize(width, blend);
        this.floorRest?.setPosition(0, start).setSize(width, rest);
        this.floorShade?.setPosition(0, start - blend).setDisplaySize(width, rest + blend);
      }
    }
    if (this.light) this.placeImage({ image: this.light, rect: LIGHT_RECT, parallax: 'mid' });
    if (this.wires) {
      const origin = this.toCanvas({ x: 0, y: 0, width: 1, height: 1 }, 'mid');
      this.wires.setPosition(origin.x, origin.y).setScale(unit);
    }
    for (const sprite of this.scenery) this.placeImage(sprite);
    for (const item of this.ambient) this.placeImage(item);
    for (const view of this.views.values()) this.placeView(view, unit);
    this.placeScrimHole();
  }

  private placeView(view: ObjectView, unit = this.transform.scale * this.host.pixelRatio()): void {
    view.place(this.toCanvas(view.def.rect, view.def.parallaxAs ?? view.def.layer), unit);
  }

  private placeImage(item: Placed): void {
    const rect = this.toCanvas(item.rect, item.parallax);
    item.image.setPosition(rect.x, rect.y).setDisplaySize(rect.width, rect.height);
  }

  private moveAmbient(delta: number): void {
    const seconds = (delta / 1000) * this.ambientSpeed;
    for (const item of this.ambient) {
      item.age += seconds;
      const loop = (item.age % item.life) / item.life;
      const { area, velocity, kind } = item.def;
      if (kind === 'glow' || kind === 'bulb') {
        // Lamps change slowly and only a little (art bible 6.1, rule 8).
        item.image.setAlpha(item.baseAlpha * (1 + 0.09 * Math.sin(loop * Math.PI * 2)));
        continue;
      }
      if (kind === 'twinkle') {
        item.image.setAlpha(item.baseAlpha * (0.55 + 0.45 * Math.sin(loop * Math.PI * 2)));
        continue;
      }
      if (kind === 'bloom') {
        this.playBloom(item);
        continue;
      }
      const sway =
        kind === 'petals' || kind === 'snow'
          ? Math.sin(loop * Math.PI * (kind === 'snow' ? 2 : 4)) * 16
          : 0;
      let x = item.rect.x + (velocity.x + sway) * seconds;
      let y = item.rect.y + velocity.y * seconds;
      // Leave on one side, come back on the other side.
      if (x > area.x + area.width) x = area.x - item.rect.width;
      if (x < area.x - item.rect.width) x = area.x + area.width;
      if (y > area.y + area.height) y = area.y - item.rect.height;
      if (y < area.y - item.rect.height) y = area.y + area.height;
      item.rect = { ...item.rect, x, y };
      if (kind === 'petals' || kind === 'steam' || kind === 'snow') {
        // Soft at the start and at the end of the way, so nothing pops in or out.
        const way = Phaser.Math.Clamp((y - area.y) / area.height, 0, 1);
        item.image.setAlpha(item.baseAlpha * Math.sin(way * Math.PI));
        if (kind === 'petals') item.image.setRotation(loop * Math.PI * 2);
      }
      if (item.image.visible) this.placeImage(item);
    }
  }

  /** A firework: 600 ms to open, 1500 ms to fade, then dark until its next turn (art bible 12.3). */
  private playBloom(item: AmbientItem): void {
    const t = item.age % item.life;
    if (t < 0.05 || t > 2.1) {
      if (item.image.alpha > 0) {
        item.image.setAlpha(0);
        const { area } = item.def;
        const size = 150 + Math.random() * 130;
        item.rect = {
          x: area.x + Math.random() * (area.width - size),
          y: area.y + Math.random() * (area.height - size),
          width: size,
          height: size,
        };
      }
      return;
    }
    const open = Phaser.Math.Easing.Cubic.Out(Math.min(t / 0.6, 1));
    const fade = t < 0.6 ? t / 0.6 : 1 - (t - 0.6) / 1.5;
    const size = item.rect.width * (0.25 + 0.75 * open);
    const inset = (item.rect.width - size) / 2;
    item.image.setAlpha(item.baseAlpha * Math.max(fade, 0.001));
    this.placeImage({
      ...item,
      rect: {
        x: item.rect.x + inset,
        y: item.rect.y + inset + t * 6,
        width: size,
        height: size,
      },
    });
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
