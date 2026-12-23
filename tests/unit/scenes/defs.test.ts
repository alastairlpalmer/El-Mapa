import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import prologue from '@content/zones/zone1/quests/p-llegada.json';
import words from '@content/zones/zone1/words.json';
import {
  DEFAULT_SCENE_ID,
  SCENE_DEFS,
  getSceneDef,
  listSceneIds,
  sceneTextures,
  textureKey,
} from '@/scenes/defs';
import { DEFAULT_SUBJECT, FRAME } from '@/scenes/layout';
import { GOLD_MARK_TEXTURE } from '@/scenes/phaser/textures';
import { LAYER_ORDER } from '@/scenes/types';
import type { Rect } from '@/scenes/types';

const ASSETS = resolve(__dirname, '../../../assets');

function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

/** Every `scene` and `objectId` value in a quest file. */
function collect(value: unknown, key: string, found: Set<string>): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collect(item, key, found);
  } else if (value !== null && typeof value === 'object') {
    for (const [name, child] of Object.entries(value)) {
      if (name === key && typeof child === 'string') found.add(child);
      else collect(child, key, found);
    }
  }
  return found;
}

describe('scene definitions', () => {
  it('has a registry with the default scene', () => {
    expect(listSceneIds()).toEqual(expect.arrayContaining(['casa.outside', 'casa.hall']));
    expect(getSceneDef(DEFAULT_SCENE_ID)).toBeDefined();
    expect(getSceneDef('nowhere')).toBeUndefined();
    expect(getSceneDef('toString')).toBeUndefined();
  });

  it('has every scene and every object that the Prologue uses', () => {
    for (const sceneId of collect(prologue, 'scene', new Set())) {
      expect(getSceneDef(sceneId), `scene "${sceneId}"`).toBeDefined();
    }
    const allObjects = new Set(
      Object.values(SCENE_DEFS).flatMap((def) => def.objects.map((object) => object.id)),
    );
    const used = collect(prologue, 'objectId', new Set());
    expect(used.size).toBeGreaterThan(0);
    for (const objectId of used) {
      expect(allObjects.has(objectId), `object "${objectId}"`).toBe(true);
    }
    for (const reward of prologue.rewards) {
      if ('placeId' in reward && typeof reward.placeId === 'string') {
        expect(getSceneDef(reward.placeId), reward.placeId).toBeDefined();
      }
    }
  });

  it('shows the Prologue objects as nameable objects in the hall', () => {
    const hall = getSceneDef('casa.hall');
    const nameable = hall?.objects.filter((o) => o.kind === 'nameable').map((o) => o.id);
    expect(nameable).toEqual(
      expect.arrayContaining([
        'hall.puerta',
        'hall.mesa',
        'hall.silla',
        'hall.lampara',
        'hall.llave',
        'hall.mapa',
      ]),
    );
  });

  for (const def of Object.values(SCENE_DEFS)) {
    describe(def.id, () => {
      it('has unique object ids', () => {
        const ids = def.objects.map((object) => object.id);
        expect(new Set(ids).size).toBe(ids.length);
      });

      it('keeps every usable object inside the subject area (safe centre, above the dock)', () => {
        const subject = def.subject ?? DEFAULT_SUBJECT;
        expect(contains({ x: 0, y: 0, ...FRAME }, subject)).toBe(true);
        for (const object of def.objects) {
          if (object.tappable === false) continue;
          expect(contains(subject, object.rect), object.id).toBe(true);
        }
      });

      it('uses known layers and sizes above zero', () => {
        for (const sprite of [...def.scenery, ...def.objects]) {
          expect(LAYER_ORDER).toContain(sprite.layer);
          expect(sprite.rect.width).toBeGreaterThan(0);
          expect(sprite.rect.height).toBeGreaterThan(0);
        }
        // Objects are never in the effects layer: effects are drawn on top of everything.
        for (const object of def.objects) expect(object.layer).not.toBe('fx');
      });

      it('has every image file, as WebP or as SVG with no text inside', () => {
        const textures = [...sceneTextures(def), GOLD_MARK_TEXTURE];
        expect(new Set(textures.map(textureKey)).size).toBe(textures.length);
        for (const texture of textures) {
          const file = resolve(ASSETS, texture.path);
          expect(existsSync(file), texture.path).toBe(true);
          if (texture.path.endsWith('.webp')) {
            const head = readFileSync(file).subarray(0, 12).toString('latin1');
            expect(head.startsWith('RIFF') && head.endsWith('WEBP'), texture.path).toBe(true);
            continue;
          }
          const svg = readFileSync(file, 'utf8');
          expect(svg).toContain('<svg');
          expect(svg).not.toMatch(/<text[\s>]/);
          // Phaser needs a width and a height to make a texture at a chosen scale.
          expect(svg).toMatch(/<svg[^>]*\swidth="\d+"/);
          expect(svg).toMatch(/<svg[^>]*\sheight="\d+"/);
        }
      });
    });
  }

  it('has the picture of every Prologue word that names one', () => {
    const images = words.words.flatMap((word) =>
      'image' in word && word.image ? [word.image] : [],
    );
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(existsSync(resolve(ASSETS, image)), image).toBe(true);
  });
});
