/* global window */
/**
 * Makes the painted art of the game.
 *
 *   npm run art              all images
 *   npm run art -- plaza     images with "plaza" in the path
 *
 * Input: drawings in code (scripts/art/sources). Output: WebP files in assets/art/.
 * A drawing becomes a gouache painting in painter.js, in a headless browser.
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { ART } from './sources/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const assets = resolve(here, '../../assets');
const painter = readFileSync(resolve(here, 'painter.js'), 'utf8');

/** Brush sets (pixels of the output image). */
const STYLES = {
  scene: { brushes: [26, 12, 6, 3], threshold: 34, keep: 0.38, jitter: 9, grain: 0.05 },
  soft: { brushes: [30, 14], threshold: 30, keep: 0.2, jitter: 7, grain: 0.03 },
  sprite: { brushes: [14, 7, 3.5], threshold: 30, keep: 0.5, jitter: 7, grain: 0.045 },
  figure: { brushes: [12, 6, 3], threshold: 28, keep: 0.62, jitter: 5, grain: 0.035 },
  engraving: { gap: 7, wash: 0.7, grain: 0.03 },
  'engraving-figure': { gap: 5.6, wash: 0.8, edge: 0.9, from: 0.25, grain: 0.02, paper: false },
  'engraving-word': { gap: 4.4, wash: 0.85, edge: 0.9, from: 0.24, grain: 0.02, paper: false },
  'engraving-book': { gap: 4.6, wash: 0.75, grain: 0.02 },
  'engraving-face': { gap: 3.6, wash: 0.8, edge: 0.8, from: 0.3, grain: 0.02 },
  poster: { tones: 11, grain: 0.028 },
  clean: null,
};

const filters = process.argv.slice(2);
const jobs = ART.filter((a) => filters.length === 0 || filters.some((f) => a.file.includes(f)));
if (jobs.length === 0) throw new Error(`No art matches: ${filters.join(', ')}`);

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const queue = [...jobs].sort((a, b) => b.width * b.height - a.width * a.height);
let total = 0;
await Promise.all(
  Array.from({ length: Math.min(4, cpus().length, queue.length) }, async () => {
    const page = await browser.newPage();
    await page.addScriptTag({ content: painter });
    for (let job = queue.shift(); job; job = queue.shift()) {
      const scale = job.scale ?? 1;
      const data = await page
        .evaluate((input) => window.bake(input), {
          svg: job.draw(),
          width: Math.round(job.width * scale),
          height: Math.round(job.height * scale),
          style: STYLES[job.style ?? 'sprite'],
          quality: job.quality ?? 0.86,
        })
        .catch((error) => {
          throw new Error(`${job.file}: ${error.message}`);
        });
      const file = resolve(assets, job.file);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
      total += statSync(file).size;
    }
  }),
);
await browser.close();
console.log(`${jobs.length} images, ${(total / 1024 / 1024).toFixed(1)} MB`);
