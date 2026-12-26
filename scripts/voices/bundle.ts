/**
 * Runs after "vite build" (vite.config.ts). Packs dist/audio/voice into bundles,
 * writes dist/audio/voice-index.json and removes the single files. See docs/voices.md.
 * Usage: tsx scripts/voices/bundle.ts <dist folder>
 */
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, sep } from 'node:path';
import { loadContent } from '../../src/content/load';
import voiceFilesJson from '../../src/content/voiceFiles.json';
import { findVoiceFile, type VoiceFiles } from '../../src/content/voiceKey';
import { collectVoiceLines } from '../../src/content/voiceLines';
import { planBundles, type VoiceIndex } from './bundlePlan';

/** Cloudflare Workers Free: 20,000 files in one version. Keep room for new art. */
const MAX_DEPLOYED_FILES = 18_000;

const dist = process.argv[2] ?? 'dist';
const voiceDir = join(dist, 'audio', 'voice');
const bundleDir = join(dist, 'audio', 'vb');
const FILE = /^audio\/voice\/(.+)\.mp3$/;

if (!existsSync(voiceDir)) {
  console.log('voice bundles: no voice files in the build.');
  process.exit(0);
}

/** File -> group of the first line that uses it, in content order. */
const groupOf = new Map<string, string>();
for (const line of collectVoiceLines(loadContent({ checkAssets: false }).bundle)) {
  const path = findVoiceFile(voiceFilesJson as VoiceFiles, line.text, line.speaker);
  const file = path ? FILE.exec(path)?.[1] : undefined;
  if (file && !groupOf.has(file)) groupOf.set(file, line.group);
}

const files = readdirSync(voiceDir)
  .filter((name) => name.endsWith('.mp3'))
  .map((name) => ({ file: name.slice(0, -4), bytes: statSync(join(voiceDir, name)).size }));
const plan = planBundles(files, groupOf);

mkdirSync(bundleDir, { recursive: true });
const index: VoiceIndex = { bundles: [], files: {} };
for (const bundle of plan) {
  const parts = bundle.files.map(({ file }) => readFileSync(join(voiceDir, `${file}.mp3`)));
  const data = Buffer.concat(parts);
  // The content hash: a new index never reads an old bundle from a browser's cache.
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
  const path = `audio/vb/${bundle.name}-${hash}.bin`;
  writeFileSync(join(dist, path), data);
  let offset = 0;
  bundle.files.forEach(({ file }, i) => {
    const length = parts[i]?.length ?? 0;
    index.files[file] = [index.bundles.length, offset, length];
    offset += length;
  });
  index.bundles.push(path);
}
writeFileSync(join(dist, 'audio', 'voice-index.json'), JSON.stringify(index));
rmSync(voiceDir, { recursive: true });

// "Download all files" (src/app/offlineFiles.ts) now gets the bundles.
const offlinePath = join(dist, 'offline-files.json');
if (existsSync(offlinePath)) {
  const offline = JSON.parse(readFileSync(offlinePath, 'utf8')) as { files: string[] };
  const list = [
    ...offline.files.filter((file) => !FILE.test(file)),
    ...index.bundles,
    'audio/voice-index.json',
  ].sort();
  const bytes = list.reduce((sum, file) => sum + statSync(join(dist, file)).size, 0);
  writeFileSync(offlinePath, JSON.stringify({ bytes, files: list }));
}

const deployed = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((e) =>
  e.isFile(),
).length;
const mb = (
  plan.reduce((sum, b) => sum + b.files.reduce((s, f) => s + f.bytes, 0), 0) / 1e6
).toFixed(0);
console.log(
  `voice bundles: ${files.length} voice files in ${plan.length} bundles (${mb} MB). ${deployed} files in ${relative('.', dist).split(sep).join('/') || '.'}.`,
);
if (deployed > MAX_DEPLOYED_FILES) {
  console.error(`The build has more than ${MAX_DEPLOYED_FILES} files. Cloudflare allows 20,000.`);
  process.exit(1);
}
