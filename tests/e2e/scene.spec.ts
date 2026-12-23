import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Scene engine, tested through the built app (`/`).
 *
 * What this covers: Phaser starts, the first scene loads its art and draws,
 * the canvas fills the window at the right pixel size, follows a resize,
 * and stays out of the way of keyboard and screen-reader users.
 *
 * What this does NOT cover: the colour states, the restoration effect, focus mode
 * and the hotspots. The scene preview page (`/src/scenes/preview.html`) is a development
 * entry and is not in the production build. Those parts have unit tests in
 * `tests/unit/scenes/` and are checked by eye on the preview page (see `docs/scenes.md`).
 */

const READY = '.game-canvas[data-engine="ready"]';

/** Counts different colours on the canvas. It reads inside a frame, while the WebGL buffer is valid. */
async function countCanvasColours(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() => {
          const canvas = document.querySelector<HTMLCanvasElement>('.game-canvas canvas');
          if (!canvas) {
            resolve(0);
            return;
          }
          const copy = document.createElement('canvas');
          copy.width = 64;
          copy.height = 64;
          const context = copy.getContext('2d');
          if (!context) {
            resolve(0);
            return;
          }
          context.drawImage(canvas, 0, 0, 64, 64);
          const { data } = context.getImageData(0, 0, 64, 64);
          const colours = new Set<number>();
          for (let i = 0; i < data.length; i += 4) {
            colours.add(((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0));
          }
          resolve(colours.size);
        });
      }),
  );
}

test('the first scene loads and draws', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    // A missing art file shows as a failed request in the console.
    if (message.type() === 'error') problems.push(message.text());
  });
  const failedArt: string[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/art/') && !response.ok()) failedArt.push(response.url());
  });

  await page.goto('/');
  const host = page.locator(READY);
  await expect(host).toBeVisible();
  await expect(host).toHaveAttribute('data-scene', /^casa\./);
  await expect(host).toHaveAttribute('data-renderer', /^(webgl|canvas)$/);

  // More than a flat background: the scene art is on the canvas.
  await expect.poll(() => countCanvasColours(page)).toBeGreaterThan(8);
  expect(failedArt).toEqual([]);
  expect(problems).toEqual([]);
});

test('the canvas fills the window and follows a resize', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(READY)).toBeVisible();
  const canvas = page.locator('.game-canvas canvas');

  const check = async (): Promise<void> => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('no viewport');
    await expect
      .poll(async () => {
        const box = await canvas.boundingBox();
        return box ? [Math.round(box.width), Math.round(box.height)] : null;
      })
      .toEqual([viewport.width, viewport.height]);
    // The canvas is drawn at device pixels (2 at most), so it is sharp on a phone.
    const pixels = await canvas.evaluate((element: HTMLCanvasElement) => ({
      width: element.width,
      height: element.height,
      ratio: Math.min(Math.max(window.devicePixelRatio, 1), 2),
    }));
    expect(Math.abs(pixels.width - viewport.width * pixels.ratio)).toBeLessThanOrEqual(1);
    expect(Math.abs(pixels.height - viewport.height * pixels.ratio)).toBeLessThanOrEqual(1);
  };

  await check();
  const before = page.viewportSize();
  if (!before) throw new Error('no viewport');
  // Turn the screen: portrait becomes landscape, and the other way round.
  await page.setViewportSize({ width: before.height, height: before.width });
  await check();
  await expect.poll(() => countCanvasColours(page)).toBeGreaterThan(8);
});

test('the canvas is hidden from assistive technology and takes no focus', async ({ page }) => {
  await page.goto('/');
  const host = page.locator(READY);
  await expect(host).toBeVisible();
  await expect(host).toHaveAttribute('aria-hidden', 'true');
  const canvas = page.locator('.game-canvas canvas');
  await expect(canvas).not.toHaveAttribute('tabindex', /.*/);
  // Tab never lands on the canvas.
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press('Tab');
    const onCanvas = await page.evaluate(() => document.activeElement?.tagName === 'CANVAS');
    expect(onCanvas).toBe(false);
  }
});
