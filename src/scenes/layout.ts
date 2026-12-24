import { PARALLAX, PARALLAX_FACTOR } from '@/scenes/motion';
import type { LayerCode, Rect, Size } from '@/scenes/types';

/** The design frame (art bible 8.2). All scene positions are in these logical pixels. */
export const FRAME: Size = { width: 1920, height: 1080 };

/**
 * The part of the frame that must stay in view by default:
 * the safe centre (1200 × 900) without the bottom zone (the lower 35%) that the dock can cover.
 */
export const DEFAULT_SUBJECT: Rect = { x: 360, y: 90, width: 1200, height: 612 };

/** Scenery art is larger than the frame by this much on each side, so small pans show no edge. */
export const OVERSCAN = { x: 320, y: 180 } as const;

/** The logical rect of a full scenery image with overscan. */
export const OVERSCAN_RECT: Rect = {
  x: -OVERSCAN.x,
  y: -OVERSCAN.y,
  width: FRAME.width + 2 * OVERSCAN.x,
  height: FRAME.height + 2 * OVERSCAN.y,
};

/** Project rule: touch targets are 44 × 44 CSS pixels or more. */
export const MIN_HOTSPOT = 44;

/** The share of the subject width that a portrait phone shows when no dock is open. */
const PORTRAIT_SHARE = 0.66;

/** Safe rects smaller than this are ignored (a dock that covers almost all of the screen). */
const MIN_SAFE = 64;

/** canvas = logical × scale + offset. Canvas values are CSS pixels. */
export interface SceneTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** The safe rect, cut to the canvas. An empty or very small rect becomes the full canvas. */
export function normaliseSafeRect(canvas: Size, safeRect: Rect | null | undefined): Rect {
  const full: Rect = { x: 0, y: 0, width: canvas.width, height: canvas.height };
  if (!safeRect) return full;
  const x0 = clamp(safeRect.x, 0, canvas.width);
  const y0 = clamp(safeRect.y, 0, canvas.height);
  const x1 = clamp(safeRect.x + safeRect.width, 0, canvas.width);
  const y1 = clamp(safeRect.y + safeRect.height, 0, canvas.height);
  if (x1 - x0 < MIN_SAFE || y1 - y0 < MIN_SAFE) return full;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

function axisOffset(
  canvasSize: number,
  frameSize: number,
  scale: number,
  safeStart: number,
  safeSize: number,
  subjectStart: number,
  subjectSize: number,
  keepStart: boolean,
): number {
  // 1. Put the centre of the subject on the centre of the safe area.
  let offset = safeStart + safeSize / 2 - (subjectStart + subjectSize / 2) * scale;
  // Too tall for the safe area: its start (the faces) is more important than its end.
  if (keepStart && subjectSize * scale > safeSize) return safeStart - subjectStart * scale;
  const scaledFrame = frameSize * scale;
  if (scaledFrame >= canvasSize) {
    // 2. The frame can cover this axis: keep it covered.
    offset = clamp(offset, canvasSize - scaledFrame, 0);
    // 3. The subject is more important than the cover: move the least that shows all of it.
    const start = offset + subjectStart * scale;
    const end = start + subjectSize * scale;
    if (subjectSize * scale > safeSize) return offset;
    if (start < safeStart) offset += safeStart - start;
    else if (end > safeStart + safeSize) offset -= end - (safeStart + safeSize);
  }
  return offset;
}

/**
 * Fits the logical frame to the canvas.
 * Rule: "cover" (the frame fills the canvas and the sides or the top are cut),
 * but the subject area is always in view inside the safe rect.
 * On a portrait phone the scene becomes smaller than the canvas; the floor colour fills the rest.
 */
export function computeSceneTransform(
  canvas: Size,
  safeRect: Rect | null | undefined,
  subject: Rect = DEFAULT_SUBJECT,
  frame: Size = FRAME,
): SceneTransform {
  if (canvas.width <= 0 || canvas.height <= 0) return { scale: 1, offsetX: 0, offsetY: 0 };
  const safe = normaliseSafeRect(canvas, safeRect);
  const cover = Math.max(canvas.width / frame.width, canvas.height / frame.height);
  const fit = Math.min(safe.width / subject.width, safe.height / subject.height);
  // The painted sides always reach the edges of a landscape screen. With a very tall dock,
  // the subject then loses a little at its lower edge (feet, table legs), never at its top.
  const reach = canvas.width >= canvas.height ? canvas.width / (frame.width + 2 * OVERSCAN.x) : 0;
  // A portrait phone with no dock has much height: show the middle of the scene, but larger.
  const portrait = canvas.height > canvas.width && !safeRect;
  const closer = portrait
    ? Math.min(
        canvas.width / (subject.width * PORTRAIT_SHARE),
        canvas.height / (frame.height + 2 * OVERSCAN.y),
      )
    : 0;
  const scale = Math.min(cover, Math.max(fit, reach, closer));
  return {
    scale,
    offsetX: axisOffset(
      canvas.width,
      frame.width,
      scale,
      safe.x,
      safe.width,
      subject.x,
      subject.width,
      false,
    ),
    // The painting starts at the top of the screen. Spare room is at the bottom, below the floor.
    offsetY: Math.min(
      axisOffset(
        canvas.height,
        frame.height,
        scale,
        safe.y,
        safe.height,
        subject.y,
        subject.height,
        true,
      ),
      OVERSCAN.y * scale,
    ),
  };
}

/** The part of the painting that a tall view shows, from top to bottom. */
const TALL_VIEW = { top: -100, height: 1280 } as const;

/**
 * A portrait screen with no dock: the painting fills the height and the player looks from side
 * to side. `pan` is 0 (left end of the subject) to 1 (right end).
 * Null = all of the subject fits already, so there is nothing to pan.
 */
export function panTransform(
  canvas: Size,
  pan: number,
  subject: Rect = DEFAULT_SUBJECT,
): SceneTransform | null {
  const scale = canvas.height / TALL_VIEW.height;
  if (canvas.height <= 0 || subject.width * scale <= canvas.width) return null;
  const spare = subject.width * scale - canvas.width;
  return {
    scale,
    offsetX: -subject.x * scale - spare * clamp(pan, 0, 1),
    offsetY: -TALL_VIEW.top * scale,
  };
}

/** A logical rect in CSS pixels of the canvas. */
export function logicalToCanvasRect(rect: Rect, transform: SceneTransform): Rect {
  return {
    x: rect.x * transform.scale + transform.offsetX,
    y: rect.y * transform.scale + transform.offsetY,
    width: rect.width * transform.scale,
    height: rect.height * transform.scale,
  };
}

/** The part of a rect inside the canvas. A rect that is not in view, or no canvas: no change. */
function seenPart(rect: Rect, canvas: Size): Rect {
  const x = Math.max(rect.x, 0);
  const y = Math.max(rect.y, 0);
  const width = Math.min(rect.x + rect.width, canvas.width) - x;
  const height = Math.min(rect.y + rect.height, canvas.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : rect;
}

/**
 * The hotspot of an object: the part of its rect that the canvas shows, made larger around its
 * centre to 44 × 44 if it is smaller, and moved to stay inside the canvas.
 */
export function hotspotRect(full: Rect, canvas: Size, min: number = MIN_HOTSPOT): Rect {
  const rect = seenPart(full, canvas);
  const width = Math.max(rect.width, min);
  const height = Math.max(rect.height, min);
  let x = rect.x - (width - rect.width) / 2;
  let y = rect.y - (height - rect.height) / 2;
  if (canvas.width >= width) x = clamp(x, 0, canvas.width - width);
  if (canvas.height >= height) y = clamp(y, 0, canvas.height - height);
  return { x, y, width, height };
}

/**
 * The shift of one layer for a pointer position, in logical pixels.
 * `pointer` is −1 to 1 on each axis (the screen edge = 100% movement).
 */
export function parallaxShift(
  layer: LayerCode,
  pointer: { x: number; y: number },
): { x: number; y: number } {
  const factor = PARALLAX_FACTOR[layer];
  return {
    x: -clamp(pointer.x, -1, 1) * PARALLAX.maxShift * factor,
    y: -clamp(pointer.y, -1, 1) * PARALLAX.maxShift * factor * PARALLAX.verticalShare,
  };
}

/** Moves a value towards a target with a time constant. Frame-rate independent. */
export function smoothTowards(
  current: number,
  target: number,
  deltaMs: number,
  timeConstantMs: number,
): number {
  if (timeConstantMs <= 0) return target;
  const next = target + (current - target) * Math.exp(-deltaMs / timeConstantMs);
  return Math.abs(next - target) < 0.0005 ? target : next;
}

export function lerpTransform(a: SceneTransform, b: SceneTransform, t: number): SceneTransform {
  return {
    scale: a.scale + (b.scale - a.scale) * t,
    offsetX: a.offsetX + (b.offsetX - a.offsetX) * t,
    offsetY: a.offsetY + (b.offsetY - a.offsetY) * t,
  };
}

export function sameTransform(a: SceneTransform, b: SceneTransform): boolean {
  return (
    Math.abs(a.scale - b.scale) < 1e-6 &&
    Math.abs(a.offsetX - b.offsetX) < 0.01 &&
    Math.abs(a.offsetY - b.offsetY) < 0.01
  );
}

/** Canvas pixels per CSS pixel. More than 2 costs a lot and shows little. */
export function pixelRatioFor(devicePixelRatio: number | undefined): number {
  if (!devicePixelRatio || !Number.isFinite(devicePixelRatio)) return 1;
  return clamp(devicePixelRatio, 1, 2);
}
