/* global window */
/** Paints the renders with the brush of the game (`../painter.js`), so the map looks like the other art. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const painter = readFileSync(fileURLToPath(new URL('../painter.js', import.meta.url)), 'utf8');
const BRUSHES = { map: [14, 7, 4, 2.4], small: [8, 4, 2.4] };
const JOBS = [
  ...['wide', 'tall'].flatMap((shape) =>
    ['day', 'evening', 'night'].map((time) => [`sky-${shape}-${time}`, `${shape}-${time}`, 'map']),
  ),
  ...['donkey', 'sheep', 'cat', 'sails'].map((name) => [name, name, 'small']),
];

/** The width and the height are in the head of each PNG file. */
const sizeOf = (png) => [png.readUInt32BE(16), png.readUInt32BE(20)];

export async function paintFiles(folder) {
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  );
  for (const [from, to, brushes] of JOBS) {
    const file = path.join(folder, `${from}.png`);
    if (!existsSync(file)) continue;
    const png = readFileSync(file);
    const [width, height] = sizeOf(png);
    const href = `data:image/png;base64,${png.toString('base64')}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image href="${href}" width="${width}" height="${height}"/></svg>`;
    const page = await browser.newPage();
    await page.addScriptTag({ content: painter });
    const data = await page.evaluate((input) => window.bake(input), {
      svg,
      width,
      height,
      style: { brushes: BRUSHES[brushes], threshold: 30, keep: 0.45, jitter: 7, grain: 0.04 },
      quality: 1,
    });
    writeFileSync(
      path.join(folder, `painted-${to}.png`),
      Buffer.from(data.split(',')[1], 'base64'),
    );
    await page.close();
    console.log(`painted ${to}`);
  }
  await browser.close();
}
