/**
 * The app icon (assets/icons/) and the picture for shared links (assets/icons/share.jpg).
 * Run: npm run art:brand. The share picture is the only image with text: links show it outside the game.
 */
/* global window, document */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import {
  C,
  circle,
  clip,
  ell,
  g,
  lin,
  line,
  path,
  patches,
  pool,
  rad,
  rect,
  rng,
  svg,
} from './lib.mjs';
import { street, titleScroll } from './sources/book.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const icons = resolve(here, '../../assets/icons');

const SPAIN =
  'M92 62Q110 46 140 52Q176 44 208 54Q232 52 250 66Q276 70 306 72Q318 78 308 90Q288 102 276 118Q262 132 264 146Q272 160 256 172Q248 188 228 194Q204 194 190 204Q172 214 160 204Q142 198 134 186L122 184L128 150L120 122L126 88L100 84Q84 76 92 62Z';

/** Spain on a teal sea, with a road and a red pin. `k` = how much of the square the land takes. */
function icon(k) {
  const r = rng('icon');
  const [ds, fs] = rad([
    [0, '#2F8A92'],
    [0.6, '#1D5F66'],
    [1, '#123F48'],
  ]);
  const [dl, fl] = lin([
    [0, '#B9C072'],
    [0.4, '#EBCB82'],
    [1, '#D08E4C'],
  ]);
  const waves = [
    [60, 96],
    [400, 60],
    [420, 400],
    [70, 420],
    [230, 474],
    [250, 40],
  ]
    .map(([x, y]) => line(`M${x} ${y}q13 -13 26 0t26 0`, '#7FC3C4', 6, 'opacity="0.55"'))
    .join('');
  const land =
    path(SPAIN, '#0C2F38', 'transform="translate(4 7)" opacity="0.5"') +
    path(SPAIN, '#FFF3D2', 'stroke="#FFF3D2" stroke-width="9" stroke-linejoin="round"') +
    dl +
    path(SPAIN, fl) +
    clip(
      path(SPAIN, '#000'),
      patches(r, 80, 40, 240, 180, ['#93A05A', '#F3DC9C', '#C67A40'], 26, [16, 44], [0.2, 0.42]),
    ) +
    line('M120 74Q150 96 172 112T204 150', '#8E1F2A', 5.4, 'stroke-dasharray="1 11"');
  const pin =
    ell(206, 156, 15, 5, '#5A2A16', 'opacity="0.45"') +
    path(
      'M206 156Q176 120 176 98A30 30 0 0 1 236 98Q236 120 206 156Z',
      '#8E1F2A',
      'transform="translate(2 1)"',
    ) +
    path('M206 154Q177 119 177 97A29 29 0 0 1 235 97Q235 119 206 154Z', C.geranium) +
    path(
      'M184 94A23 23 0 0 1 202 75',
      'none',
      'stroke="#FF9C8C" stroke-width="6" stroke-linecap="round"',
    ) +
    circle(206, 97, 11.5, '#FFF3D2');
  const s = 2.02 * k;
  return svg(
    512,
    512,
    ds +
      rect(0, 0, 512, 512, fs) +
      pool(256, 230, 230, 200, '#8FE0DA', 0.28) +
      waves +
      g(land + pin, `transform="translate(${256 - 200 * s} ${262 - 128 * s}) scale(${s})"`),
  );
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: readFileSync(resolve(here, 'painter.js'), 'utf8') });
const paint = (image, width, height, style) =>
  page.evaluate((input) => window.bake(input), { svg: image, width, height, style, quality: 0.95 });
const BRUSH = { brushes: [12, 6, 3], threshold: 28, keep: 0.62, jitter: 5, grain: 0.03 };

const shot = async (html, width, height, file, options = {}) => {
  const view = await browser.newPage({ viewport: { width, height } });
  await view.setContent(`<style>*{margin:0}body{overflow:hidden}</style>${html}`);
  await view.evaluate(() =>
    Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]),
  );
  await view.screenshot({ path: resolve(icons, file), ...options });
  await view.close();
};
const full = await paint(icon(1), 1024, 1024, { ...BRUSH, brushes: [22, 11, 5] });
// Android cuts a maskable icon to a circle of 80%: the land is smaller there.
const safe = await paint(icon(0.8), 1024, 1024, { ...BRUSH, brushes: [22, 11, 5] });
const image = (src, size, extra = '') =>
  `<img src="${src}" width="${size}" height="${size}" style="display:block;${extra}">`;
for (const size of [192, 512])
  await shot(image(full, size, `border-radius:${size * 0.2}px`), size, size, `icon-${size}.png`, {
    omitBackground: true,
  });
await shot(image(full, 48, 'border-radius:10px'), 48, 48, 'favicon-48.png', {
  omitBackground: true,
});
await shot(image(safe, 512), 512, 512, 'icon-maskable-512.png');
await shot(image(full, 180), 180, 180, 'apple-touch-icon.png');
writeFileSync(
  resolve(icons, 'icon.svg'),
  `${icon(1)
    .replace(/<svg /, '<svg ')
    .replace(
      /(<svg [^>]*>)/,
      '$1<clipPath id="round"><rect width="512" height="512" rx="102"/></clipPath><g clip-path="url(#round)">',
    )
    .replace(/<\/svg>$/, '</g></svg>')}\n`,
);

// The share picture: the street of La Casa, the title scroll, one line of text.
const font = (name, file) =>
  `@font-face{font-family:${name};src:url(data:font/woff2;base64,${readFileSync(resolve(here, '../../node_modules/@fontsource-variable', file)).toString('base64')});font-weight:100 900}`;
const scene = await paint(street('60 -60 1720 903', 1200, 630), 1200, 630, {
  brushes: [16, 8, 4],
  threshold: 30,
  keep: 0.5,
  jitter: 7,
  grain: 0.04,
});
const banner = await paint(titleScroll(), 1120, 336, BRUSH);
await shot(
  `<style>${font('Title', 'fraunces/files/fraunces-latin-wght-normal.woff2')}${font('Text', 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')}
  .all{position:relative;width:1200px;height:630px;background:url(${scene}) center/cover}
  .title{position:absolute;left:180px;top:36px;width:840px;height:252px;display:grid;place-items:center;background:url(${banner}) center/100% 100%;font:700 62px Title;color:#2b2a4a}
  .line{position:absolute;left:0;right:0;bottom:36px;text-align:center}.line span{display:inline-block;padding:14px 34px;font:700 36px Text;color:#2a241f;background:#fffdf8;border-radius:99px;box-shadow:0 6px 20px rgb(27 36 64/.35)}</style>
  <div class="all"><div class="title">El Mapa del Tiempo</div><p class="line"><span>Learn the Spanish of Spain inside a story</span></p></div>`,
  1200,
  630,
  'share.jpg',
  { type: 'jpeg', quality: 84 },
);
await browser.close();
console.log('assets/icons: done');
