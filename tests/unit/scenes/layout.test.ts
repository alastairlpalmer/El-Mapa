import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SUBJECT,
  FRAME,
  MIN_HOTSPOT,
  OVERSCAN,
  computeSceneTransform,
  hotspotRect,
  lerpTransform,
  logicalToCanvasRect,
  normaliseSafeRect,
  parallaxShift,
  pixelRatioFor,
  sameTransform,
  smoothTowards,
} from '@/scenes/layout';
import type { Rect, Size } from '@/scenes/types';

const DESKTOP: Size = { width: 1280, height: 800 };
const PHONE: Size = { width: 390, height: 844 };

function subjectOnCanvas(canvas: Size, safe: Rect | null, subject: Rect = DEFAULT_SUBJECT): Rect {
  return logicalToCanvasRect(subject, computeSceneTransform(canvas, safe, subject));
}

function inside(inner: Rect, outer: Rect, tolerance = 0.01): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.height <= outer.y + outer.height + tolerance
  );
}

describe('computeSceneTransform', () => {
  it('shows the full frame on a 16:9 canvas', () => {
    expect(computeSceneTransform({ width: 1920, height: 1080 }, null)).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
    const half = computeSceneTransform({ width: 960, height: 540 }, null);
    expect(half.scale).toBeCloseTo(0.5);
    expect(half.offsetX).toBeCloseTo(0);
    expect(half.offsetY).toBeCloseTo(0);
  });

  it('covers a 16:10 laptop and cuts the sides by the same amount', () => {
    const t = computeSceneTransform(DESKTOP, null);
    expect(t.scale).toBeCloseTo(800 / 1080);
    expect(t.offsetY).toBeCloseTo(0);
    expect(t.offsetX).toBeCloseTo((1280 - FRAME.width * t.scale) / 2);
    expect(t.offsetX).toBeLessThan(0);
  });

  it('covers a very wide canvas and cuts the top and the bottom', () => {
    const canvas = { width: 2560, height: 1080 };
    const t = computeSceneTransform(canvas, null);
    expect(t.scale).toBeCloseTo(2560 / 1920);
    expect(t.offsetX).toBeCloseTo(0);
    expect(inside(subjectOnCanvas(canvas, null), { x: 0, y: 0, ...canvas })).toBe(true);
  });

  it('keeps the whole subject in view on a portrait phone when the dock is open', () => {
    const safe: Rect = { x: 0, y: 0, width: 390, height: 500 };
    const t = computeSceneTransform(PHONE, safe);
    // Cover would cut the subject, so the scene is smaller: the subject fills the width.
    expect(t.scale).toBeCloseTo(390 / DEFAULT_SUBJECT.width);
    const subject = subjectOnCanvas(PHONE, safe);
    expect(subject.x).toBeCloseTo(0);
    expect(subject.width).toBeCloseTo(390);
    expect(inside(subject, safe)).toBe(true);
  });

  it('shows the middle of the scene larger on a portrait phone with no dock', () => {
    const t = computeSceneTransform(PHONE, null);
    expect(t.scale).toBeGreaterThan(390 / DEFAULT_SUBJECT.width);
    const subject = subjectOnCanvas(PHONE, null);
    // The same amount is cut on the left and on the right.
    expect(subject.x + subject.width / 2).toBeCloseTo(195);
  });

  it('keeps the subject above the dock on a phone', () => {
    const safe: Rect = { x: 0, y: 0, width: 390, height: 420 };
    const subject = subjectOnCanvas(PHONE, safe);
    expect(inside(subject, safe)).toBe(true);
    // It is as low as the centre of the free part, but the painting always reaches the top edge.
    const t = computeSceneTransform(PHONE, safe);
    expect(subject.y + subject.height / 2).toBeLessThanOrEqual(210);
    expect(t.offsetY - OVERSCAN.y * t.scale).toBeCloseTo(0);
  });

  it('moves the scene up when a dock covers the lower part of a laptop screen', () => {
    const safe: Rect = { x: 0, y: 0, width: 1280, height: 440 };
    const withDock = computeSceneTransform(DESKTOP, safe);
    const noDock = computeSceneTransform(DESKTOP, null);
    expect(withDock.scale).toBeLessThanOrEqual(noDock.scale);
    expect(withDock.offsetY).toBeLessThan(noDock.offsetY);
    expect(inside(subjectOnCanvas(DESKTOP, safe), safe)).toBe(true);
  });

  it('paints to both sides of a laptop screen when a tall dock is open', () => {
    const safe: Rect = { x: 0, y: 0, width: 1280, height: 280 };
    const t = computeSceneTransform({ width: 1280, height: 720 }, safe);
    expect(t.offsetX - OVERSCAN.x * t.scale).toBeLessThanOrEqual(0.01);
    expect(t.offsetX + (FRAME.width + OVERSCAN.x) * t.scale).toBeGreaterThanOrEqual(1279.99);
    // The top of the subject (the faces) is in view.
    expect(DEFAULT_SUBJECT.y * t.scale + t.offsetY).toBeGreaterThanOrEqual(-0.01);
  });

  it('keeps the subject inside the safe rect for many screen shapes', () => {
    const sizes: Size[] = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
      { width: 3440, height: 1440 },
    ];
    for (const canvas of sizes) {
      for (const dockShare of [0, 0.35, 0.55]) {
        const safe: Rect = {
          x: 0,
          y: 0,
          width: canvas.width,
          height: canvas.height * (1 - dockShare),
        };
        const t = computeSceneTransform(canvas, safe);
        expect(t.scale).toBeGreaterThan(0);
        const cover = Math.max(canvas.width / FRAME.width, canvas.height / FRAME.height);
        expect(t.scale).toBeLessThanOrEqual(cover + 1e-9);
        const subject = subjectOnCanvas(canvas, safe);
        if (subject.height <= safe.height + 0.01) expect(inside(subject, safe)).toBe(true);
        else {
          // Only the lower edge can go behind a tall dock, and only a small part of it.
          expect(subject.y).toBeCloseTo(0);
          expect(safe.height / subject.height).toBeGreaterThan(0.75);
        }
      }
    }
  });

  it('uses the subject rect of the scene', () => {
    const narrow: Rect = { x: 660, y: 200, width: 600, height: 500 };
    const safe: Rect = { x: 0, y: 0, ...PHONE };
    const t = computeSceneTransform(PHONE, safe, narrow);
    expect(t.scale).toBeCloseTo(390 / 600);
    expect(inside(subjectOnCanvas(PHONE, safe, narrow), safe)).toBe(true);
  });

  it('does not fail on an empty canvas', () => {
    expect(computeSceneTransform({ width: 0, height: 0 }, null)).toEqual({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  });
});

describe('normaliseSafeRect', () => {
  it('gives the full canvas when there is no safe rect', () => {
    expect(normaliseSafeRect(DESKTOP, null)).toEqual({ x: 0, y: 0, width: 1280, height: 800 });
  });

  it('cuts the safe rect to the canvas', () => {
    expect(normaliseSafeRect(DESKTOP, { x: -50, y: 100, width: 2000, height: 300 })).toEqual({
      x: 0,
      y: 100,
      width: 1280,
      height: 300,
    });
  });

  it('ignores a safe rect that is too small to hold a scene', () => {
    expect(normaliseSafeRect(DESKTOP, { x: 0, y: 0, width: 1280, height: 20 })).toEqual({
      x: 0,
      y: 0,
      width: 1280,
      height: 800,
    });
  });
});

describe('object rects', () => {
  it('converts a logical rect to CSS pixels of the canvas', () => {
    const rect = logicalToCanvasRect(
      { x: 400, y: 150, width: 270, height: 540 },
      { scale: 0.5, offsetX: -100, offsetY: 20 },
    );
    expect(rect).toEqual({ x: 100, y: 95, width: 135, height: 270 });
  });

  it('makes a small object a 44 × 44 hotspot around its centre', () => {
    const hotspot = hotspotRect({ x: 100, y: 200, width: 30, height: 50 }, DESKTOP);
    expect(hotspot).toEqual({ x: 93, y: 200, width: MIN_HOTSPOT, height: 50 });
  });

  it('does not change a large object', () => {
    const rect = { x: 10, y: 10, width: 200, height: 100 };
    expect(hotspotRect(rect, DESKTOP)).toEqual(rect);
  });

  it('keeps the hotspot inside the canvas', () => {
    const hotspot = hotspotRect({ x: 380, y: -10, width: 20, height: 20 }, PHONE);
    expect(hotspot.x + hotspot.width).toBeLessThanOrEqual(PHONE.width);
    expect(hotspot.y).toBeGreaterThanOrEqual(0);
    expect(hotspot.width).toBe(MIN_HOTSPOT);
    expect(hotspot.height).toBe(MIN_HOTSPOT);
  });
});

describe('parallax', () => {
  it('moves each layer by its share (art bible 8.1)', () => {
    const edge = { x: 1, y: 0 };
    expect(parallaxShift('sky', edge).x).toBeCloseTo(0);
    expect(parallaxShift('far', edge).x).toBeCloseTo(-2.4);
    expect(parallaxShift('mid', edge).x).toBeCloseTo(-9.6);
    expect(parallaxShift('char', edge).x).toBeCloseTo(-14.4);
    expect(parallaxShift('fg', edge).x).toBeCloseTo(-28.8);
  });

  it('does not move when the pointer is in the centre', () => {
    const shift = parallaxShift('fg', { x: 0, y: 0 });
    expect(shift.x).toBeCloseTo(0);
    expect(shift.y).toBeCloseTo(0);
  });

  it('limits the pointer to the screen edge', () => {
    expect(parallaxShift('mid', { x: 5, y: -5 })).toEqual(parallaxShift('mid', { x: 1, y: -1 }));
  });

  it('follows the pointer with a soft delay and then stops on the target', () => {
    let value = 0;
    const first = smoothTowards(value, 1, 16, 130);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.2);
    for (let i = 0; i < 25; i += 1) value = smoothTowards(value, 1, 16, 130);
    // After 400 ms the layer is almost there.
    expect(value).toBeGreaterThan(0.94);
    for (let i = 0; i < 200; i += 1) value = smoothTowards(value, 1, 16, 130);
    expect(value).toBe(1);
  });

  it('jumps to the target when there is no smoothing (reduced motion)', () => {
    expect(smoothTowards(0.7, 0, 16, 0)).toBe(0);
  });
});

describe('helpers', () => {
  it('mixes two transforms', () => {
    const a = { scale: 1, offsetX: 0, offsetY: 0 };
    const b = { scale: 2, offsetX: 10, offsetY: -20 };
    expect(lerpTransform(a, b, 0.5)).toEqual({ scale: 1.5, offsetX: 5, offsetY: -10 });
    expect(sameTransform(lerpTransform(a, b, 1), b)).toBe(true);
    expect(sameTransform(a, b)).toBe(false);
  });

  it('limits the pixel ratio to the range 1–2', () => {
    expect(pixelRatioFor(undefined)).toBe(1);
    expect(pixelRatioFor(0.5)).toBe(1);
    expect(pixelRatioFor(1.5)).toBe(1.5);
    expect(pixelRatioFor(3)).toBe(2);
  });
});
