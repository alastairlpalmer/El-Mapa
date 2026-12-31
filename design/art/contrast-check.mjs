// Contrast check for the art bible (section 4.5) and src/ui/tokens.css.
// Run: node design/art/contrast-check.mjs
// Formula: WCAG 2.x relative luminance and contrast ratio.
// The script reads the hex values from src/ui/tokens.css, so the table cannot drift from the tokens.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cssPath = fileURLToPath(new URL('../../src/ui/tokens.css', import.meta.url));
const css = readFileSync(cssPath, 'utf8');

function block(selectorStart) {
  const i = css.indexOf(selectorStart);
  if (i < 0) throw new Error('Block not found: ' + selectorStart);
  const open = css.indexOf('{', i);
  const close = css.indexOf('\n}', open);
  const out = {};
  for (const m of css.slice(open, close).matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;/g))
    out[m[1]] = m[2].toUpperCase();
  return out;
}
const base = block(':root {');
const high = { ...base, ...block("[data-contrast='high'] {") };

const lum = (h) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// [foreground token, background token, minimum ratio, use]
const text = [
  ['--color-text', '--color-surface', 7, 'Body text and Spanish lines on a panel'],
  ['--color-text', '--color-surface-raised', 7, 'Text on cards, word tiles, inputs'],
  ['--color-text', '--color-bg', 7, 'Text on the page background'],
  ['--color-text', '--color-surface-sunken', 7, 'Text in wells and the accent bar'],
  ['--color-text-muted', '--color-surface', 7, 'English hints, captions, labels'],
  ['--color-text-muted', '--color-surface-raised', 7, 'Hints on cards'],
  ['--color-text-muted', '--color-bg', 7, 'Hints on the page background'],
  ['--color-text-muted', '--color-surface-sunken', 4.5, 'Small labels in wells (not body text)'],
  ['--color-on-accent', '--color-accent', 7, 'Primary button label'],
  ['--color-on-accent', '--color-accent-hover', 7, 'Primary button label, hover and pressed'],
  ['--color-accent', '--color-surface', 7, 'Links and secondary button label'],
  ['--color-accent', '--color-accent-bg', 4.5, 'Selected option label'],
  ['--color-text', '--color-accent-bg', 7, 'Selected option text'],
  ['--color-correct', '--color-correct-bg', 7, 'Correct feedback text'],
  ['--color-text', '--color-correct-bg', 7, 'Spanish answer inside correct feedback'],
  ['--color-correct', '--color-surface', 7, 'Correct text on a panel'],
  ['--color-wrong', '--color-wrong-bg', 7, 'Hint text after a wrong answer'],
  ['--color-text', '--color-wrong-bg', 7, 'Spanish answer inside wrong feedback'],
  ['--color-wrong', '--color-surface', 7, 'Wrong text on a panel'],
  ['--color-gold-deep', '--color-gold-bg', 7, 'Mastered label, reward text'],
  ['--color-gold-deep', '--color-surface', 7, 'Gold text on a panel'],
  ['--color-text', '--color-gold', 7, 'Text on a gold badge or coin'],
  ['--color-gold', '--color-night', 7, 'Gold restored word over the dark scrim'],
  ['--color-on-night', '--color-night', 7, 'Captions on the dark scrim'],
  ['--color-ink', '--color-letter', 7, 'Handwriting on letter paper'],
  ['--color-text', '--color-letter', 7, 'Clean-font letter text'],
  ['--color-text', '--color-diary', 7, 'Notebook page text'],
  ['--color-diary', '--color-cover', 7, 'Label on the notebook cover'],
  ['--color-lettering', '--color-lettering-edge', 7, 'Names that are written on the village map'],
  ['--color-sepia-600', '--color-sepia-100', 7, 'Ink on a sepia still (decorative captions only)'],
];
const nonText = [
  ['--color-border', '--color-surface', 3, 'Panel, input and button outlines'],
  ['--color-border', '--color-surface-raised', 3, 'Card outlines'],
  ['--color-border', '--color-bg', 3, 'Outlines on the page background'],
  ['--color-border', '--color-surface-sunken', 3, 'Key outlines in the accent bar'],
  ['--color-correct-mark', '--color-correct-bg', 3, 'Tick icon and correct border'],
  ['--color-correct-mark', '--color-surface', 3, 'Tick icon on a panel'],
  ['--color-wrong-mark', '--color-wrong-bg', 3, 'Hint icon and wrong border'],
  ['--color-wrong-mark', '--color-surface', 3, 'Hint icon on a panel'],
  ['--color-focus', '--color-surface', 3, 'Focus ring (outer) on a panel'],
  ['--color-focus', '--color-focus-inner', 3, 'Focus ring (outer) against its inner ring'],
  ['--color-gold-deep', '--color-gold', 3, 'Outline of gold marks on light surfaces'],
];

const row =
  (set) =>
  ([f, b, min, use]) => {
    if (!set[f] || !set[b]) throw new Error(`Missing token ${f} or ${b}`);
    const r = ratio(set[f], set[b]);
    return {
      line: `| ${use} | \`${f}\` ${set[f]} | \`${b}\` ${set[b]} | ${r.toFixed(2)}:1 | ${min}:1 | ${r >= min ? 'Pass' : '**FAIL**'} |`,
      ok: r >= min,
    };
  };
const head =
  '| Use | Foreground | Background | Ratio | Minimum | Result |\n| --- | --- | --- | --- | --- | --- |';
let fails = 0;
const print = (title, set, pairs) => {
  console.log(`\n**${title}**\n\n${head}`);
  for (const p of pairs) {
    const r = row(set)(p);
    if (!r.ok) fails++;
    console.log(r.line);
  }
};
print('Standard theme: text', base, text);
print('Standard theme: icons, borders and focus (non-text, minimum 3:1)', base, nonText);
print('High-contrast theme: text', high, text);
print('High-contrast theme: icons, borders and focus', high, nonText);
console.log(fails ? `\n${fails} pair(s) FAIL` : '\nAll pairs pass.');
process.exit(fails ? 1 : 0);
