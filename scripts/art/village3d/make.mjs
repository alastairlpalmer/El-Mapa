/**
 * Makes the pictures of the village map from the 3D model:  npm run art:village
 * Options: --fast (small and rough), --shape wide|tall, --time day|evening|night, --only animals|paint, --render (no paint)
 * Needs `uv` (it gets Blender as a Python package) and the Chromium of Playwright, for the brush strokes.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paintFiles } from './paint.mjs';
import { PLANS } from '../../../src/village/plan.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const out = path.join(tmpdir(), 'el-mapa-village');
const flag = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const fast = process.argv.includes('--fast');
const only = flag('only');

mkdirSync(out, { recursive: true });
const scenery = JSON.parse(readFileSync(path.join(here, 'scenery.json'), 'utf8'));
const plan = path.join(out, 'plan.json');
writeFileSync(
  plan,
  JSON.stringify(
    Object.fromEntries(Object.entries(PLANS).map(([k, v]) => [k, { ...v, ...scenery[k] }])),
  ),
);

function python(file, ...args) {
  const uv = ['run', '--no-project', '--python', '3.13'];
  for (const p of ['bpy==5.3.1', 'scipy', 'pillow']) uv.push('--with', p);
  const { status } = spawnSync('uv', [...uv, path.join(here, file), ...args], { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

if (!only) {
  for (const shape of flag('shape') ? [flag('shape')] : ['wide', 'tall']) {
    for (const time of flag('time') ? [flag('time')] : ['day', 'evening', 'night']) {
      const args = ['--plan', plan, '--root', root, '--shape', shape, '--time', time];
      args.push('--out', path.join(out, `${shape}-${time}.png`));
      args.push('--samples', fast ? '8' : '24');
      args.push('--scale', fast ? '0.6' : shape === 'wide' ? '1.25' : '1.3');
      if (time === 'day') args.push('--masks');
      python('render.py', ...args);
    }
  }
}
if (process.argv.includes('--render')) process.exit();
if (!only || only === 'animals')
  python('animals.py', '--out', out, '--samples', fast ? '16' : '96');
python('finish.py', out, root, 'sky');
await paintFiles(out);
python('finish.py', out, root, 'files');
